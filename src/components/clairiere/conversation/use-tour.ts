"use client"

import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

import type { MurOuvert } from "@/components/parcours/Mur"

import { useConversations } from "@/contexts/conversations-context"
import { useDroits } from "@/contexts/droits-context"
import { comptesOuverts } from "@/lib/comptes/interrupteur"
import type { Formations } from "@/lib/api/forme-schemas"
import type { ApiError, Source } from "@/lib/api/schemas"
import { fluxAvecReprise } from "@/lib/clairiere/attente-tour"
import { lent, RYTHME } from "@/lib/clairiere/mouvement"
import { lireMemoireDuTour, type DoneMemoire } from "@/lib/clairiere/memoire-tour"
import { DoneClairiereSchema, modeleReponse } from "@/lib/clairiere/reponse"
import { RythmeEtapes } from "@/lib/clairiere/rythme-etapes"
import { deriveTitle, generateId } from "@/lib/storage/conversations"
import { askOrientiaStream } from "@/lib/orientia-stream-client"

import type { GenrePanne } from "./LignePanne"
import { usePhraseAttente } from "./use-phrase-attente"
import type { EtapeAffichee } from "./VueConversation"

/**
 * Un tour de conversation avec le moteur (flux SSE relayé par la route Hono, contrat d'interface v2 et contrats
 * Clairière C1 à C4). Logique reprise de src/app/home-chat.tsx (fb1ca08) : historique de 6 messages, délai de 270 s,
 * jamais de réponse vide enregistrée, arrêt par AbortController ; sans le récit structuré ni la fidélité, que le v2
 * n'émet pas (PROPOSITION.md §1).
 */
const STREAM_ENDPOINT = "/api/v1/ask/stream"
// Chaîne des délais (OrientIA docs/prod/CONTRAT-interface-v2.md, section 4, décision de Matteo 14054 et 14056) : échéance
// du moteur 210 s < route 240 s < ce client 270 s < maxDuration du relais 300 s. Déployé AVANT le moteur : un client plus
// patient ne casse rien. Sous les 280 s tenues à la sonde du 02/11 (route.ts).
const STREAM_TIMEOUT_MS = 270_000

/** Question posée depuis l'accueil, à lancer par la page de la conversation (passage de main, sans stockage). */
const enAttente = new Map<string, string>()
export const mettreEnAttente = (conversationId: string, question: string) => enAttente.set(conversationId, question)
export const prendreEnAttente = (conversationId: string) => {
  const q = enAttente.get(conversationId)
  enAttente.delete(conversationId)
  return q
}

const TITRE_DELAI_MS = 8000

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

/** Panne d'un tour (écrans 4.2 à 4.4, LignePanne) ; `question` est celle du tour, gardée dans la conversation. */
export type Panne = { genre: GenrePanne; question: string; erreur?: ApiError }

/**
 * Arrivée de la réponse (charte du prototype, l. 1404-1410 et tableau l. 996). Ordre 2026-10-17-1610 (« trop
 * rapide ») : d'abord une respiration (« pause », RYTHME.respiration) où toutes les étapes sont cochées et le symbole
 * part vers la place de Vérifié ; puis les étapes se replient (« repli », 240 ms), et la réponse arrive en cascade
 * (« montre ») 80 ms plus tard. Seulement pour un tour joué en direct ; en mouvement réduit, directement « montre »
 * (fondu). Une conversation relue depuis le stockage n'a pas de phase. --lent ralentit ces minuteries comme le CSS.
 */
export type Arrivee = "pause" | "repli" | "montre" | null
const REPLI_MS = 240 + 80
const reduit = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

export function useTour(conversationId: string) {
  const { activeConversation, appendUserMessage, appendAssistantMessage, retirerDerniereQuestion, renameConversation, setStatus, registerInflightAbort } = useConversations()
  const [titreEnAttente, setTitreEnAttente] = useState(false)
  const [enCours, setEnCours] = useState(false)
  const [etapes, setEtapes] = useState<EtapeAffichee[]>([])
  const [panne, setPanne] = useState<Panne | null>(null)
  const [mur, setMur] = useState<MurOuvert | null>(null)
  const droits = useDroits()
  const router = useRouter()
  const [arrivee, setArrivee] = useState<Arrivee>(null)
  // Ce que la dernière réponse dit de la mémoire (lot 6) : dans l'écran seulement, jamais rangé (S1, memoire-tour.ts). Effacé à la question suivante.
  const [memoireTour, setMemoireTour] = useState<{ tourId: string; memoire: DoneMemoire } | null>(null)
  // Le tour abandonné finit côté moteur, le nouveau attend le verrou (B365, attente-tour.ts).
  const [reprise, setReprise] = useState(false)
  const phrase = usePhraseAttente(enCours, etapes, reprise)
  const abort = useRef<AbortController | null>(null)
  const minuterie = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Étapes du moteur montrées une à une (rythme-etapes.ts) : elles arrivent d'un bloc, avec leur fin.
  const rythme = useRef<RythmeEtapes<EtapeAffichee> | null>(null)

  useEffect(
    () => () => {
      abort.current?.abort()
      rythme.current?.arreter()
      if (minuterie.current) clearTimeout(minuterie.current)
    },
    [],
  )

  const lancer = useCallback(
    async (question: string, dejaAjoutee = false) => {
      const messages = activeConversation?.messages ?? []
      const avant = dejaAjoutee ? messages.slice(0, -1) : messages
      const history = avant.slice(-6).map((m) => ({ role: m.role, content: m.content }))
      // Une clé par question, la même à chaque reprise après un 409 (docs/comptes/CONTRACT.md, 2.2).
      const tourCle = generateId().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64)
      // Première question de la conversation : son titre part à la première trame du flux, en parallèle de la suite. Le moteur
      // n'accepte un titre que pour un tour lancé (contrat, section 5) : plus tôt, il répondrait « tour inconnu ».
      const premiere = avant.every((m) => m.role !== "user")
      let titre: Promise<string | null> | null = null
      if (premiere) setTitreEnAttente(true)
      if (!dejaAjoutee) appendUserMessage(question)
      setEnCours(true)
      setPanne(null)
      setMemoireTour(null)
      setMur(null)
      setEtapes([])
      setArrivee(null)
      if (minuterie.current) clearTimeout(minuterie.current)
      setStatus("loading")
      const controller = new AbortController()
      abort.current = controller
      registerInflightAbort(controller)
      rythme.current?.arreter()
      const k = lent()
      const r = new RythmeEtapes<EtapeAffichee>({ pas: RYTHME.pasEtape * k, pasPresse: RYTHME.pasEtapePresse * k, poser: () => setEtapes(r.visibles) })
      rythme.current = r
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
              { question, conversation_id: conversationId, tour_cle: tourCle, ...(history.length ? { history } : {}) },
              { endpointUrl: STREAM_ENDPOINT, signal: controller.signal, timeoutMs: STREAM_TIMEOUT_MS },
            ),
          { signal: controller.signal, surReprise: setReprise },
        )) {
          if (premiere && !titre && e.type !== "error" && e.type !== "mur") titre = demanderTitre(question, tourCle, conversationId)
          if (e.type === "etape") r.ajouter({ n: e.n ?? r.recues.length + 1, texte: e.texte, fin: null })
          else if (e.type === "etape_fin") {
            if (typeof e.n === "number") r.finir(e.n, e.texte || null)
          }
          else if (e.type === "sources") sources = [...e.sources]
          else if (e.type === "formations") formations = { blocs: e.blocs, tableaux_remplaces: e.tableaux_remplaces }
          else if (e.type === "token") contenu += e.content
          else if (e.type === "done") {
            fini = true
            droits.rafraichir()
            if (!contenu.trim()) {
              r.arreter()
              setPanne({ genre: "vide", question })
              break
            }
            // Les étapes encore en file passent au pas pressé, et la dernière est vue avant la réponse.
            await r.vider()
            const lu = DoneClairiereSchema.safeParse(e)
            const memoire = lireMemoireDuTour(e)
            if (memoire && lu.success && lu.data.tour_id) setMemoireTour({ tourId: lu.data.tour_id, memoire })
            appendAssistantMessage({
              content: contenu,
              sources: sources.length ? sources : undefined,
              formations,
              verification: e.verification,
              ...(lu.success ? { clairiere: lu.data } : {}),
            })
            if (reduit()) setArrivee("montre")
            else {
              setArrivee("pause")
              minuterie.current = setTimeout(() => {
                setArrivee("repli")
                minuterie.current = setTimeout(() => setArrivee("montre"), REPLI_MS * k)
              }, RYTHME.respiration * k)
            }
            // Titre posé à la fin du tour, jamais après une crise ni un court-circuit du moteur de prod (titre neutre).
            setEnCours(false)
            setStatus("idle")
            if (titre) {
              const neutre = modeleReponse(contenu, lu.success ? lu.data : {}).titreNeutre
              const t = await titre
              if (!neutre) renameConversation(conversationId, t ?? deriveTitle(question))
            }
          } else if (e.type === "mur") {
            // Refus à l'envoi (D13 A, contrat 3.2) : le texte revient dans la barre, la question sort du fil, et le serveur a déjà
            // laissé passer une détresse. C'est le seul endroit où le mur s'ouvre : tous les points d'entrée passent par ce tour.
            fini = true
            r.arreter()
            // Comptes fermés : rien n'est dessiné pour ce refus (pause du moteur, L1), donc la ligne de panne. La question reste dans la conversation, Réessayer la renvoie.
            if (!comptesOuverts()) setPanne({ genre: "indisponible", question, erreur: { error: "Pause.", code: e.code, ...(e.request_id ? { request_id: e.request_id } : {}) } })
            else {
              retirerDerniereQuestion(conversationId)
              setMur({ code: e.code, motif: e.motif ?? null, aide: e.aide === true, question })
              droits.rafraichir()
            }
          } else if (e.type === "error") {
            fini = true
            r.arreter()
            // Compte sans date de naissance : aucune question ne part (contrat 3.4). Retour à l'étape qui manque.
            if (e.code === "ONBOARDING_REQUIS") {
              retirerDerniereQuestion(conversationId)
              router.push(`/bienvenue/${droits.moi?.onboarding ?? "naissance"}`)
              return
            }
            // Erreur du moteur (ORIENTIA_TIMEOUT, MODELE_EN_PANNE, INTERNAL, REPONSE_VIDE), du relais (HTTP) ou délai du
            // client : écran 4.3. Le message et l'identifiant ne sont pas montrés (README de l'atelier, Pannes) ; ils
            // restent dans l'état pour le journal du navigateur.
            setPanne({ genre: "indisponible", question, erreur: { error: e.error, code: (e.code as ApiError["code"]) ?? "INTERNAL", ...(e.request_id ? { request_id: e.request_id } : {}) } })
          }
        }
        // Flux fermé sans `done` ni `error` (coupure côté serveur, par exemple la durée maximale d'une fonction Vercel) :
        // sans cette ligne, la question restait sans réponse et sans rien dessous.
        if (!fini) {
          r.arreter()
          setPanne({ genre: "indisponible", question })
        }
      } catch (err) {
        r.arreter()
        // Arrêt de l'élève (bouton Arrêter) : 4.4. Échec du réseau côté élève (fetch rejeté, lecture coupée) : 4.2.
        if (err instanceof DOMException && err.name === "AbortError") setPanne({ genre: "arretee", question })
        else setPanne({ genre: "reseau", question })
      } finally {
        setTitreEnAttente(false)
        setReprise(false)
        abort.current = null
        registerInflightAbort(null)
        setEnCours(false)
        setStatus("idle")
      }
    },
    [activeConversation, appendUserMessage, appendAssistantMessage, renameConversation, conversationId, registerInflightAbort, setStatus, retirerDerniereQuestion, droits, router],
  )

  const arreter = useCallback(() => abort.current?.abort(), [])
  /** Réessayer, Relancer (4.2 à 4.4) : la question en panne, déjà dans la conversation, sans nouvelle bulle. */
  const reessayer = useCallback((question: string) => void lancer(question, true), [lancer])
  return { lancer, arreter, reessayer, enCours, etapes, panne, mur, fermerMur: () => setMur(null), titreEnAttente, arrivee, reprise, phrase, memoireTour }
}
