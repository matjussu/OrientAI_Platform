"use client"

/**
 * Les tours de conversation vivent ICI, au-dessus des pages (contrat de reprise, docs/reponse-retrouvee/CONTRACT.md, 7.2 ;
 * lot S1 de l'ordre 2026-11-16-1105). Avant, le tour vivait dans la page de la conversation : la quitter coupait le flux
 * et la réponse était perdue, alors que le moteur allait au bout et la payait (PHASE1-MESURE.md, constat 3).
 *
 * Logique d'un tour reprise de use-tour.ts (flux SSE relayé, contrats Clairière C1 à C4, historique de 6 messages, délai
 * de 270 s, jamais de réponse vide rangée) ; seule différence : tout est indexé par conversation, et la réponse se range
 * dans SA conversation, jamais dans celle qui est ouverte.
 *
 * Levier de falsification (règle 9), jamais posé en prod : CLAIRIERE_SABOTAGE_REPRISE=tour_dans_la_page, figé au build
 * (next.config.ts) ; la page qui se démonte coupe de nouveau son tour, comme avant.
 */
import { useRouter } from "next/navigation"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"

import type { GenrePanne } from "@/components/clairiere/conversation/LignePanne"
import type { EtapeAffichee } from "@/components/clairiere/conversation/VueConversation"
import type { MurOuvert } from "@/components/parcours/Mur"
import { useConversations } from "@/contexts/conversations-context"
import { useDroits } from "@/contexts/droits-context"
import type { Formations } from "@/lib/api/forme-schemas"
import type { ApiError, Source } from "@/lib/api/schemas"
import { fluxAvecReprise } from "@/lib/clairiere/attente-tour"
import { lireMemoireDuTour, type DoneMemoire } from "@/lib/clairiere/memoire-tour"
import { lent, RYTHME } from "@/lib/clairiere/mouvement"
import { DoneClairiereSchema, modeleReponse } from "@/lib/clairiere/reponse"
import { RythmeEtapes } from "@/lib/clairiere/rythme-etapes"
import { comptesOuverts } from "@/lib/comptes/interrupteur"
import { askOrientiaStream } from "@/lib/orientia-stream-client"
import { deriveTitle, generateId } from "@/lib/storage/conversations"

const STREAM_ENDPOINT = "/api/v1/ask/stream"
// Chaîne des délais (OrientIA docs/prod/CONTRAT-interface-v2.md, section 4, décision de Matteo 14054 et 14056) : échéance
// du moteur 210 s < route 240 s < ce client 270 s < maxDuration du relais 300 s.
const STREAM_TIMEOUT_MS = 270_000
const TITRE_DELAI_MS = 8000

/** Panne d'un tour (écrans 4.2 à 4.4, LignePanne) ; `question` est celle du tour, gardée dans la conversation. */
export type Panne = { genre: GenrePanne; question: string; erreur?: ApiError }

/**
 * Arrivée de la réponse (charte du prototype, l. 1404-1410 et tableau l. 996), ordre 2026-10-17-1610 : respiration
 * (« pause »), repli des étapes (« repli », 240 ms), cascade (« montre »). Seulement pour un tour dont la page est affichée
 * à l'arrivée ; une réponse arrivée pendant que l'élève était ailleurs est là, sans animation, à son retour.
 */
export type Arrivee = "pause" | "repli" | "montre" | null
const REPLI_MS = 240 + 80
const reduit = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

export interface EtatTour {
  enCours: boolean
  etapes: EtapeAffichee[]
  panne: Panne | null
  mur: MurOuvert | null
  titreEnAttente: boolean
  arrivee: Arrivee
  reprise: boolean
  // Ce que la dernière réponse dit de la mémoire (lot 6) : dans l'écran seulement, jamais rangé (S1, memoire-tour.ts).
  memoireTour: { tourId: string; memoire: DoneMemoire } | null
  /** Réponse arrivée pendant que la page de la conversation n'était pas affichée, pas encore vue (signe, lot S3). */
  nouvelle: boolean
}

export const TOUR_VIDE: EtatTour = { enCours: false, etapes: [], panne: null, mur: null, titreEnAttente: false, arrivee: null, reprise: false, memoireTour: null, nouvelle: false }

interface ToursValue {
  etats: Readonly<Record<string, EtatTour>>
  lancer: (conversationId: string, question: string, dejaAjoutee?: boolean) => Promise<void>
  arreter: (conversationId: string) => void
  fermerMur: (conversationId: string) => void
  /** La page de la conversation s'affiche ou se démonte : l'arrivée animée et le signe « nouvelle réponse » en dépendent. */
  montrer: (conversationId: string) => void
  cacher: (conversationId: string) => void
}

const ToursContext = createContext<ToursValue | null>(null)

/** Titre court par le relais (Q17, /api/v1/titre) ; null s'il échoue ou tarde : le site garde la question coupée. */
async function demanderTitre(question: string, tourCle: string, conversationId: string): Promise<string | null> {
  try {
    const r = await fetch("/api/v1/titre", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question, tour_cle: tourCle, conversation_id: conversationId }),
      signal: AbortSignal.timeout(TITRE_DELAI_MS),
    })
    if (!r.ok) return null
    const { titre } = (await r.json()) as { titre?: string }
    return typeof titre === "string" && titre.trim() ? titre.trim() : null
  } catch {
    return null
  }
}

interface Vivant {
  abort: AbortController | null
  rythme: RythmeEtapes<EtapeAffichee> | null
  minuterie: ReturnType<typeof setTimeout> | null
}

export function ToursProvider({ children }: { children: ReactNode }) {
  const { conversations, ajouterQuestion, ajouterReponse, retirerDerniereQuestion, renameConversation, setStatus } = useConversations()
  const droits = useDroits()
  const router = useRouter()
  const [etats, setEtats] = useState<Record<string, EtatTour>>({})
  const vivants = useRef(new Map<string, Vivant>())
  const affichees = useRef(new Set<string>())
  // Les messages lus au lancement : ceux de maintenant, pas ceux du rendu où `lancer` a été créé.
  const conversationsRef = useRef(conversations)
  useEffect(() => {
    conversationsRef.current = conversations
  }, [conversations])
  const droitsRef = useRef(droits)
  useEffect(() => {
    droitsRef.current = droits
  }, [droits])

  const poser = useCallback((cid: string, patch: Partial<EtatTour>) => {
    setEtats((p) => ({ ...p, [cid]: { ...(p[cid] ?? TOUR_VIDE), ...patch } }))
  }, [])
  const vivant = (cid: string): Vivant => {
    let v = vivants.current.get(cid)
    if (!v) vivants.current.set(cid, (v = { abort: null, rythme: null, minuterie: null }))
    return v
  }

  useEffect(
    () => () => {
      for (const v of vivants.current.values()) {
        v.abort?.abort()
        v.rythme?.arreter()
        if (v.minuterie) clearTimeout(v.minuterie)
      }
    },
    [],
  )

  const lancer = useCallback(
    async (cid: string, question: string, dejaAjoutee = false) => {
      const v = vivant(cid)
      const messages = conversationsRef.current.find((c) => c.id === cid)?.messages ?? []
      const avant = dejaAjoutee ? messages.slice(0, -1) : messages
      const history = avant.slice(-6).map((m) => ({ role: m.role, content: m.content }))
      // Une clé par question, la même à chaque reprise après un 409 (docs/comptes/CONTRACT.md, 2.2).
      const tourCle = generateId().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64)
      // Première question : son titre part à la première trame du flux (le moteur n'accepte un titre que pour un tour lancé).
      const premiere = avant.every((m) => m.role !== "user")
      let titre: Promise<string | null> | null = null
      if (!dejaAjoutee) ajouterQuestion(cid, question)
      poser(cid, { enCours: true, panne: null, memoireTour: null, mur: null, etapes: [], arrivee: null, titreEnAttente: premiere, nouvelle: false })
      if (v.minuterie) clearTimeout(v.minuterie)
      setStatus("loading")
      const controller = new AbortController()
      v.abort = controller
      v.rythme?.arreter()
      const k = lent()
      const r = new RythmeEtapes<EtapeAffichee>({ pas: RYTHME.pasEtape * k, pasPresse: RYTHME.pasEtapePresse * k, poser: () => poser(cid, { etapes: r.visibles }) })
      v.rythme = r
      // Arrêt de l'élève pendant que les dernières étapes défilent : tout est montré d'un coup.
      controller.signal.addEventListener("abort", () => r.arreter())

      let contenu = ""
      let fini = false
      let sources: Source[] = []
      let formations: Formations | undefined
      try {
        for await (const e of fluxAvecReprise(
          () =>
            askOrientiaStream(
              { question, conversation_id: cid, tour_cle: tourCle, ...(history.length ? { history } : {}) },
              { endpointUrl: STREAM_ENDPOINT, signal: controller.signal, timeoutMs: STREAM_TIMEOUT_MS },
            ),
          { signal: controller.signal, surReprise: (reprise) => poser(cid, { reprise }) },
        )) {
          if (premiere && !titre && e.type !== "error" && e.type !== "mur") titre = demanderTitre(question, tourCle, cid)
          if (e.type === "etape") r.ajouter({ n: e.n ?? r.recues.length + 1, texte: e.texte, fin: null })
          else if (e.type === "etape_fin") {
            if (typeof e.n === "number") r.finir(e.n, e.texte || null)
          } else if (e.type === "sources") sources = [...e.sources]
          else if (e.type === "formations") formations = { blocs: e.blocs, tableaux_remplaces: e.tableaux_remplaces }
          else if (e.type === "token") contenu += e.content
          else if (e.type === "done") {
            fini = true
            droitsRef.current.rafraichir()
            if (!contenu.trim()) {
              r.arreter()
              poser(cid, { panne: { genre: "vide", question } })
              break
            }
            // Les étapes encore en file passent au pas pressé, et la dernière est vue avant la réponse.
            await r.vider()
            const lu = DoneClairiereSchema.safeParse(e)
            const memoire = lireMemoireDuTour(e)
            ajouterReponse(cid, {
              content: contenu,
              sources: sources.length ? sources : undefined,
              formations,
              verification: e.verification,
              ...(lu.success ? { clairiere: lu.data } : {}),
            })
            const affichee = affichees.current.has(cid)
            const memoireTour = memoire && lu.success && lu.data.tour_id ? { tourId: lu.data.tour_id, memoire } : null
            if (!affichee) poser(cid, { memoireTour, arrivee: null, nouvelle: true, enCours: false })
            else if (reduit()) poser(cid, { memoireTour, arrivee: "montre", enCours: false })
            else {
              poser(cid, { memoireTour, arrivee: "pause", enCours: false })
              v.minuterie = setTimeout(() => {
                poser(cid, { arrivee: "repli" })
                v.minuterie = setTimeout(() => poser(cid, { arrivee: "montre" }), REPLI_MS * k)
              }, RYTHME.respiration * k)
            }
            setStatus("idle")
            // Titre posé à la fin du tour, jamais après une crise ni un court-circuit du moteur de prod (titre neutre).
            if (titre) {
              const neutre = modeleReponse(contenu, lu.success ? lu.data : {}).titreNeutre
              const t = await titre
              if (!neutre) renameConversation(cid, t ?? deriveTitle(question))
            }
          } else if (e.type === "mur") {
            // Refus à l'envoi (D13 A, contrat 3.2) : le texte revient dans la barre, la question sort du fil.
            fini = true
            r.arreter()
            if (!comptesOuverts()) poser(cid, { panne: { genre: "indisponible", question, erreur: { error: "Pause.", code: e.code, ...(e.request_id ? { request_id: e.request_id } : {}) } } })
            else {
              retirerDerniereQuestion(cid)
              poser(cid, { mur: { code: e.code, motif: e.motif ?? null, aide: e.aide === true, question } })
              droitsRef.current.rafraichir()
            }
          } else if (e.type === "error") {
            fini = true
            r.arreter()
            // Compte sans date de naissance : aucune question ne part (contrat 3.4). Retour à l'étape qui manque.
            if (e.code === "ONBOARDING_REQUIS") {
              retirerDerniereQuestion(cid)
              router.push(`/bienvenue/${droitsRef.current.moi?.onboarding ?? "naissance"}`)
              return
            }
            // Erreur du moteur, du relais ou délai du client : écran 4.3, sans le message ni l'identifiant à l'écran.
            poser(cid, { panne: { genre: "indisponible", question, erreur: { error: e.error, code: (e.code as ApiError["code"]) ?? "INTERNAL", ...(e.request_id ? { request_id: e.request_id } : {}) } } })
          }
        }
        // Flux fermé sans `done` ni `error` (coupure côté serveur) : sans cette ligne, la question restait sans rien dessous.
        if (!fini) {
          r.arreter()
          poser(cid, { panne: { genre: "indisponible", question } })
        }
      } catch (err) {
        r.arreter()
        // Arrêt de l'élève (bouton Arrêter) : 4.4. Échec du réseau côté élève (fetch rejeté, lecture coupée) : 4.2.
        if (err instanceof DOMException && err.name === "AbortError") poser(cid, { panne: { genre: "arretee", question } })
        else poser(cid, { panne: { genre: "reseau", question } })
      } finally {
        if (v.abort === controller) v.abort = null
        poser(cid, { titreEnAttente: false, reprise: false, enCours: false })
        setStatus("idle")
      }
    },
    [ajouterQuestion, ajouterReponse, renameConversation, retirerDerniereQuestion, setStatus, router, poser],
  )

  const arreter = useCallback((cid: string) => vivants.current.get(cid)?.abort?.abort(), [])
  const fermerMur = useCallback((cid: string) => poser(cid, { mur: null }), [poser])
  const montrer = useCallback(
    (cid: string) => {
      affichees.current.add(cid)
      setEtats((p) => (p[cid]?.nouvelle ? { ...p, [cid]: { ...p[cid], nouvelle: false } } : p))
    },
    [],
  )
  const cacher = useCallback((cid: string) => {
    affichees.current.delete(cid)
  }, [])

  const value = useMemo<ToursValue>(() => ({ etats, lancer, arreter, fermerMur, montrer, cacher }), [etats, lancer, arreter, fermerMur, montrer, cacher])
  return <ToursContext value={value}>{children}</ToursContext>
}

export function useTours() {
  const ctx = useContext(ToursContext)
  if (!ctx) throw new Error("useTours must be used inside <ToursProvider>")
  return ctx
}
