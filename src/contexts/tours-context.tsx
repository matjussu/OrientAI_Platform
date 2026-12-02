"use client"

/**
 * Les tours de conversation vivent ICI, au-dessus des pages (contrat de reprise, docs/reponse-retrouvee/CONTRACT.md, 7 ; lots S1 et S2
 * de l'ordre 2026-11-16-1105). Avant, le tour vivait dans la page de la conversation : la quitter coupait le flux et la réponse était
 * perdue, alors que le moteur allait au bout et la payait (PHASE1-MESURE.md, constat 3).
 *
 * S1 : un tour ne dépend plus de la page affichée, et sa réponse se range dans SA conversation. S2 (reprise ouverte) : la question
 * porte la clé de son tour ; si le flux se perd (rechargement, onglet fermé, réseau, Safari en arrière-plan), le client rouvre une
 * fenêtre sur le même tour (`/api/v1/ask/reprise`) à l'ouverture, au retour au premier plan, au retour du réseau, et après une coupure.
 * Un seul onglet lit un tour à la fois (verrou du navigateur) ; la réponse arrive dans les autres par la synchronisation du stockage.
 *
 * Logique d'un tour reprise de use-tour.ts (flux SSE relayé, contrats Clairière C1 à C4, historique de 6 messages, délai de 270 s,
 * jamais de réponse vide rangée).
 *
 * Levier de falsification (règle 9), jamais posé en prod : CLAIRIERE_SABOTAGE_REPRISE, figé au build (next.config.ts) :
 * `tour_dans_la_page` (la page qui se démonte coupe son tour) ; `sans_reprise` (aucune reprise automatique).
 */
import { useRouter } from "next/navigation"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"

import type { GenrePanne } from "@/components/clairiere/conversation/LignePanne"
import type { EtapeAffichee } from "@/components/clairiere/conversation/VueConversation"
import type { MurOuvert } from "@/components/parcours/Mur"
import { useConversations } from "@/contexts/conversations-context"
import { useDroits } from "@/contexts/droits-context"
import type { Formations } from "@/lib/api/forme-schemas"
import type { ApiError, QuestionInput, Source, StreamEvent } from "@/lib/api/schemas"
import { fluxAvecReprise } from "@/lib/clairiere/attente-tour"
import { lireMemoireDuTour, type DoneMemoire } from "@/lib/clairiere/memoire-tour"
import { lent, RYTHME } from "@/lib/clairiere/mouvement"
import { DoneClairiereSchema, modeleReponse } from "@/lib/clairiere/reponse"
import { cedeSaPlace, RythmeEtapes } from "@/lib/clairiere/rythme-etapes"
import { comptesOuverts } from "@/lib/comptes/interrupteur"
import { askOrientiaStream, realSSEStream } from "@/lib/orientia-stream-client"
import { QUITTER_APPAREIL } from "@/lib/clairiere/effacement"
import { repriseOuverte } from "@/lib/reprise/interrupteur"
import { deriveTitle, generateId, type StoredMessage } from "@/lib/storage/conversations"

const STREAM_ENDPOINT = "/api/v1/ask/stream"
const REPRISE_ENDPOINT = "/api/v1/ask/reprise"
const ARRET_ENDPOINT = "/api/v1/ask/arret"
// Chaîne des délais (OrientIA docs/prod/CONTRAT-interface-v2.md, section 4, décision de Matteo 14054 et 14056) : échéance
// du moteur 210 s < route 240 s < ce client 270 s < maxDuration du relais 300 s.
const STREAM_TIMEOUT_MS = 270_000
const TITRE_DELAI_MS = 8000
/** Essais de reprise après une coupure (contrat, 7.3) ; ensuite, toutes les 30 s tant que l'onglet est visible et en ligne. */
const RELANCES_MS = [1_000, 3_000, 10_000] as const
const RELANCE_LENTE_MS = 30_000
/** Codes de la reprise qui disent que la réponse ne reviendra pas (contrat, 4.2 et 6.1). */
const INTROUVABLES = new Set(["TOUR_INCONNU", "REPRISE_COUPEE"])
/** Codes d'une reprise à refaire plus tard : moteur en redémarrage, relais saturé, question pas encore lancée au moteur (contrat, 6.1). */
const PASSAGERS = new Set(["ORIENTIA_UNAVAILABLE", "RATE_LIMITED", "ORIENTIA_TIMEOUT", "TOUR_EN_PREPARATION"])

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
const levier = (nom: string) => process.env.NEXT_PUBLIC_CLAIRIERE_SABOTAGE_REPRISE === nom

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
  /** La page de la conversation s'affiche ou se démonte : l'arrivée animée, le signe « nouvelle réponse » et la reprise en dépendent. */
  montrer: (conversationId: string) => void
  cacher: (conversationId: string) => void
}

const ToursContext = createContext<ToursValue | null>(null)

/** Les états des tours dont la conversation existe encore (relecture du 16/11, constat 7). Avant hydratation, tout : rien n'est encore lu. */
export function etatsVisibles(etats: Readonly<Record<string, EtatTour>>, conversations: readonly { id: string }[], hydrated: boolean): Readonly<Record<string, EtatTour>> {
  if (!hydrated || process.env.NEXT_PUBLIC_CLAIRIERE_SABOTAGE_REPRISE === "etats_orphelins") return etats
  const ids = new Set(conversations.map((c) => c.id))
  return Object.fromEntries(Object.entries(etats).filter(([cid]) => ids.has(cid)))
}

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

/** Une seule lecture d'un tour par navigateur (contrat, 7.5). Sans l'API (navigateur ancien), la lecture part sans verrou. */
async function avecVerrou(cle: string, occupe: () => void, f: () => Promise<void>) {
  const verrous = typeof navigator !== "undefined" ? navigator.locks : undefined
  if (!verrous) return f()
  let pris = false
  await verrous.request(`clairiere-tour:${cle}`, { ifAvailable: true }, async (v) => {
    if (!v) return
    pris = true
    await f()
  })
  if (pris) return
  occupe()
  await verrous.request(`clairiere-tour:${cle}`, f)
}

/** Ce qu'un tour a rendu, pour la suite : relancer une reprise, ou marquer la question. */
type Issue = "fini" | "reseau" | "arretee" | "introuvable" | "perdue" | "echec" | "retiree"

interface Vivant {
  abort: AbortController | null
  rythme: RythmeEtapes<EtapeAffichee> | null
  minuterie: ReturnType<typeof setTimeout> | null
  relance: ReturnType<typeof setTimeout> | null
  essais: number
  reprise: boolean
}

/** La question de la conversation qui attend encore sa réponse (contrat, 7.1) : la dernière, avec sa clé, sans issue. */
function enAttenteDe(messages: StoredMessage[] | undefined) {
  const q = messages?.at(-1)
  if (!q || q.role !== "user" || !q.tour_cle || q.issue) return null
  return { question: q.content, tourCle: q.tour_cle, premiere: messages!.filter((m) => m.role === "user").length === 1 }
}

export function ToursProvider({ children }: { children: ReactNode }) {
  const { conversations, hydrated, ajouterQuestion, marquerQuestion, ajouterReponse, retirerDerniereQuestion, renameConversation, setStatus } = useConversations()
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
  const vivant = useCallback((cid: string): Vivant => {
    let v = vivants.current.get(cid)
    if (!v) vivants.current.set(cid, (v = { abort: null, rythme: null, minuterie: null, relance: null, essais: 0, reprise: false }))
    return v
  }, [])
  const messagesDe = (cid: string) => conversationsRef.current.find((c) => c.id === cid)?.messages

  useEffect(
    () => () => {
      for (const v of vivants.current.values()) {
        v.abort?.abort()
        v.rythme?.arreter()
        if (v.minuterie) clearTimeout(v.minuterie)
        if (v.relance) clearTimeout(v.relance)
      }
    },
    [],
  )

  /**
   * Joue un flux de trames jusqu'à sa fin et range la réponse. Le même code pour le premier envoi et pour une reprise : une reprise
   * rejoue tout depuis la première trame (contrat, 3), donc les étapes et la réponse arrivent comme en direct.
   */
  const jouer = useCallback(
    async (cid: string, ouvrir: (signal: AbortSignal) => AsyncIterable<StreamEvent>, o: { question: string; tourCle: string; premiere: boolean; reprise: boolean }): Promise<Issue> => {
      const v = vivant(cid)
      const { question, tourCle, premiere, reprise } = o
      let titre: Promise<string | null> | null = null
      poser(cid, { enCours: true, panne: null, memoireTour: null, mur: null, etapes: [], arrivee: null, titreEnAttente: premiere, nouvelle: false })
      if (v.minuterie) clearTimeout(v.minuterie)
      setStatus("loading")
      const controller = new AbortController()
      v.abort = controller
      v.rythme?.arreter()
      const k = lent()
      const r = new RythmeEtapes<EtapeAffichee>({ pas: RYTHME.pasEtape * k, pasPresse: RYTHME.pasEtapePresse * k, cede: cedeSaPlace, poser: () => poser(cid, { etapes: r.visibles }) })
      v.rythme = r
      controller.signal.addEventListener("abort", () => r.arreter())

      let contenu = ""
      let issue: Issue | null = null
      let sources: Source[] = []
      let formations: Formations | undefined
      try {
        for await (const e of ouvrir(controller.signal)) {
          if (premiere && !titre && e.type !== "error" && e.type !== "mur") titre = demanderTitre(question, tourCle, cid)
          if (e.type === "etape") r.ajouter({ n: e.n ?? r.recues.length + 1, texte: e.texte, fin: null, ...(e.outil ? { outil: e.outil } : {}) })
          else if (e.type === "etape_fin") {
            if (typeof e.n === "number") r.finir(e.n, e.texte || null)
          } else if (e.type === "sources") sources = [...e.sources]
          else if (e.type === "formations") formations = { blocs: e.blocs, tableaux_remplaces: e.tableaux_remplaces }
          else if (e.type === "token") contenu += e.content
          else if (e.type === "done") {
            issue = "fini"
            droitsRef.current.rafraichir()
            if (!contenu.trim()) {
              r.arreter()
              poser(cid, { panne: { genre: "vide", question } })
              issue = "echec"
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
            const existe = conversationsRef.current.some((c) => c.id === cid)
            const memoireTour = memoire && lu.success && lu.data.tour_id ? { tourId: lu.data.tour_id, memoire } : null
            // Conversation supprimée pendant son tour : pas de point « Nouvelle réponse » pour une conversation qui n'existe plus.
            if (!affichee) poser(cid, { memoireTour, arrivee: null, nouvelle: existe, enCours: false })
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
            r.arreter()
            if (!comptesOuverts()) {
              poser(cid, { panne: { genre: "indisponible", question, erreur: { error: "Pause.", code: e.code, ...(e.request_id ? { request_id: e.request_id } : {}) } } })
              issue = "echec"
            } else {
              retirerDerniereQuestion(cid)
              poser(cid, { mur: { code: e.code, motif: e.motif ?? null, aide: e.aide === true, question } })
              droitsRef.current.rafraichir()
              issue = "retiree"
            }
          } else if (e.type === "error") {
            r.arreter()
            // Compte sans date de naissance : aucune question ne part (contrat 3.4). Retour à l'étape qui manque.
            if (e.code === "ONBOARDING_REQUIS") {
              retirerDerniereQuestion(cid)
              router.push(`/bienvenue/${droitsRef.current.moi?.onboarding ?? "naissance"}`)
              return "retiree"
            }
            if (reprise && INTROUVABLES.has(e.code ?? "")) {
              // « Cette question ne compte pas » seulement si le site l'a vérifié ; sinon, la ligne dit seulement que la réponse est perdue
              // (relecture du 16/11 : REPRISE_COUPEE disait « ne compte pas » sans rien rendre, et Reposer comptait deux fois).
              issue = e.compte === false ? "introuvable" : "perdue"
              poser(cid, { panne: { genre: issue, question } })
            } else if (reprise && PASSAGERS.has(e.code ?? "")) issue = "reseau"
            else if (e.code === "ARRETE" || e.code === "TOUR_ARRETE") {
              poser(cid, { panne: { genre: "arretee", question } })
              issue = "arretee"
            } else {
              // Erreur du moteur, du relais ou délai du client : écran 4.3, sans le message ni l'identifiant à l'écran.
              poser(cid, { panne: { genre: "indisponible", question, erreur: { error: e.error, code: (e.code as ApiError["code"]) ?? "INTERNAL", ...(e.request_id ? { request_id: e.request_id } : {}) } } })
              issue = "echec"
            }
          }
        }
        // Flux fermé sans `done` ni `error` (coupure côté serveur) : reprise ouverte, on rouvrira la fenêtre ; sinon, la ligne de 4.3.
        if (!issue) {
          r.arreter()
          if (repriseOuverte()) issue = "reseau"
          else {
            poser(cid, { panne: { genre: "indisponible", question } })
            issue = "echec"
          }
        }
      } catch (err) {
        r.arreter()
        // Arrêt de l'élève (bouton Arrêter) : 4.4. Échec du réseau côté élève (fetch rejeté, lecture coupée) : 4.2, ou reprise.
        if (err instanceof DOMException && err.name === "AbortError") {
          poser(cid, { panne: { genre: "arretee", question } })
          issue = "arretee"
        } else issue = "reseau"
      } finally {
        if (v.abort === controller) v.abort = null
        poser(cid, { titreEnAttente: false, reprise: false, enCours: false })
        setStatus("idle")
      }
      if (issue === "reseau") poser(cid, { panne: { genre: repriseOuverte() ? "attente_reseau" : "reseau", question } })
      if (repriseOuverte() && (issue === "arretee" || issue === "introuvable" || issue === "perdue" || issue === "echec")) marquerQuestion(cid, { issue })
      return issue
    },
    [ajouterReponse, marquerQuestion, renameConversation, retirerDerniereQuestion, setStatus, router, poser, vivant],
  )

  // `reprendre` et `planifier` s'appellent l'un l'autre : la ref casse le cycle des dépendances.
  const reprendreRef = useRef<(cid: string) => Promise<void>>(async () => {})
  const planifier = useCallback(
    (cid: string) => {
      const v = vivant(cid)
      if (v.relance) clearTimeout(v.relance)
      const delai = RELANCES_MS[v.essais] ?? RELANCE_LENTE_MS
      v.essais += 1
      v.relance = setTimeout(() => {
        v.relance = null
        // Onglet caché ou hors ligne : les déclencheurs (premier plan, réseau revenu) prendront le relais.
        if (document.visibilityState === "visible" && navigator.onLine !== false) void reprendreRef.current(cid)
      }, delai)
    },
    [vivant],
  )

  /** Rouvre la fenêtre sur le tour de la question en attente, si aucun flux de cet onglet ne la lit déjà (contrat, 7.3). */
  const reprendre = useCallback(
    async (cid: string) => {
      if (!repriseOuverte() || levier("sans_reprise")) return
      const v = vivant(cid)
      const attente = enAttenteDe(messagesDe(cid))
      if (!attente || v.abort || v.reprise) return
      v.reprise = true
      if (v.relance) clearTimeout(v.relance)
      v.relance = null
      try {
        let issue: Issue | null = null
        await avecVerrou(
          attente.tourCle,
          // Un autre onglet lit ce tour : l'attente, et la réponse viendra par la synchronisation du stockage.
          () => poser(cid, { enCours: true, panne: null, etapes: [] }),
          async () => {
            // Relu après le verrou : l'onglet qui le tenait a pu ranger la réponse entre-temps.
            const encore = enAttenteDe(messagesDe(cid))
            if (!encore || encore.tourCle !== attente.tourCle) {
              poser(cid, { enCours: false })
              return
            }
            const corps = { conversation_id: cid, tour_cle: attente.tourCle } as unknown as QuestionInput
            issue = await jouer(cid, (signal) => realSSEStream(corps, { endpointUrl: REPRISE_ENDPOINT, signal, timeoutMs: STREAM_TIMEOUT_MS }), { ...attente, reprise: true })
          },
        )
        if (issue === "reseau") planifier(cid)
        else v.essais = 0
      } finally {
        v.reprise = false
      }
    },
    [jouer, planifier, poser, vivant],
  )
  useEffect(() => {
    reprendreRef.current = reprendre
  }, [reprendre])

  const lancer = useCallback(
    async (cid: string, question: string, dejaAjoutee = false) => {
      const v = vivant(cid)
      if (v.relance) clearTimeout(v.relance)
      v.relance = null
      v.essais = 0
      const messages = messagesDe(cid) ?? []
      const avant = dejaAjoutee ? messages.slice(0, -1) : messages
      const history = avant.slice(-6).map((m) => ({ role: m.role, content: m.content }))
      // Une clé par question, la même à chaque reprise après un 409 et à chaque reprise du contrat (docs/comptes/CONTRACT.md, 2.2).
      const tourCle = generateId().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64)
      // Première question : son titre part à la première trame du flux (le moteur n'accepte un titre que pour un tour lancé).
      const premiere = avant.every((m) => m.role !== "user")
      if (!dejaAjoutee) ajouterQuestion(cid, question, repriseOuverte() ? tourCle : undefined)
      else if (repriseOuverte()) marquerQuestion(cid, { tour_cle: tourCle, issue: null })
      let issue: Issue | null = null
      await avecVerrou(tourCle, () => {}, async () => {
        issue = await jouer(
          cid,
          (signal) =>
            fluxAvecReprise(
              () => askOrientiaStream({ question, conversation_id: cid, tour_cle: tourCle, ...(history.length ? { history } : {}) }, { endpointUrl: STREAM_ENDPOINT, signal, timeoutMs: STREAM_TIMEOUT_MS }),
              { signal, surReprise: (reprise) => poser(cid, { reprise }) },
            ),
          { question, tourCle, premiere, reprise: false },
        )
      })
      if (issue === "reseau" && repriseOuverte()) planifier(cid)
    },
    [ajouterQuestion, marquerQuestion, jouer, planifier, poser, vivant],
  )

  const arreter = useCallback(
    (cid: string) => {
      const v = vivants.current.get(cid)
      if (v?.relance) clearTimeout(v.relance)
      const attente = enAttenteDe(messagesDe(cid))
      if (repriseOuverte() && attente) {
        // Contrat, 4.3 : le moteur ferme le tour, la reprise ne le rouvrira plus, et la question ne compte pas sans texte.
        void fetch(ARRET_ENDPOINT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ conversation_id: cid, tour_cle: attente.tourCle }), keepalive: true }).catch(() => {})
        marquerQuestion(cid, { issue: "arretee" })
      }
      v?.abort?.abort()
    },
    [marquerQuestion],
  )
  const fermerMur = useCallback((cid: string) => poser(cid, { mur: null }), [poser])
  const montrer = useCallback(
    (cid: string) => {
      affichees.current.add(cid)
      setEtats((p) => (p[cid]?.nouvelle ? { ...p, [cid]: { ...p[cid], nouvelle: false } } : p))
      if (hydrated) void reprendre(cid)
    },
    [hydrated, reprendre],
  )
  const cacher = useCallback((cid: string) => {
    affichees.current.delete(cid)
  }, [])

  // Fin de session (quitterAppareil, viderCetAppareil) : plus aucun tour ne lit, avant que l'appareil ne soit vidé (relecture du 16/11,
  // constat 6). Le stockage, lui, est figé par le contexte des conversations sur le même signal.
  useEffect(() => {
    const couper = () => {
      for (const v of vivants.current.values()) {
        if (v.relance) clearTimeout(v.relance)
        v.relance = null
        v.abort?.abort()
      }
    }
    window.addEventListener(QUITTER_APPAREIL, couper)
    return () => window.removeEventListener(QUITTER_APPAREIL, couper)
  }, [])

  // Déclencheurs de la reprise (contrat, 7.3) : à l'arrivée sur le site, au retour au premier plan, au retour du réseau, au retour du focus
  // sur l'onglet, et au dégel d'une page gelée (`resume`, Page Lifecycle de Chrome ; non mesuré ici : le gel CDP sans écran ne gèle rien).
  useEffect(() => {
    if (!hydrated || !repriseOuverte()) return
    const toutes = () => {
      for (const c of conversationsRef.current) if (enAttenteDe(c.messages)) void reprendre(c.id)
    }
    const visible = () => {
      if (document.visibilityState === "visible") toutes()
    }
    toutes()
    window.addEventListener("online", toutes)
    window.addEventListener("pageshow", toutes)
    window.addEventListener("focus", toutes)
    document.addEventListener("visibilitychange", visible)
    document.addEventListener("resume", toutes)
    return () => {
      window.removeEventListener("online", toutes)
      window.removeEventListener("pageshow", toutes)
      window.removeEventListener("focus", toutes)
      document.removeEventListener("visibilitychange", visible)
      document.removeEventListener("resume", toutes)
    }
  }, [hydrated, reprendre])

  // Une conversation supprimée emporte l'état de son tour, et son point « Nouvelle réponse » (relecture du 16/11, constat 7). Filtré à la
  // lecture, avant hydratation compris : un tour n'existe que pour une conversation qui existe.
  const visibles = useMemo(() => etatsVisibles(etats, conversations, hydrated), [etats, conversations, hydrated])
  const value = useMemo<ToursValue>(() => ({ etats: visibles, lancer, arreter, fermerMur, montrer, cacher }), [visibles, lancer, arreter, fermerMur, montrer, cacher])
  return <ToursContext value={value}>{children}</ToursContext>
}

/** Sans fournisseur (un composant rendu seul, dans un test), aucun tour : null au lieu d'une erreur. Pour les signes, lot S3. */
export function useToursFacultatif() {
  return useContext(ToursContext)
}

export function useTours() {
  const ctx = useContext(ToursContext)
  if (!ctx) throw new Error("useTours must be used inside <ToursProvider>")
  return ctx
}
