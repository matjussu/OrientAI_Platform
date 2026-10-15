"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { useConversations } from "@/contexts/conversations-context"
import type { Formations } from "@/lib/api/forme-schemas"
import type { ApiError, Source } from "@/lib/api/schemas"
import { DoneClairiereSchema } from "@/lib/clairiere/reponse"
import { askOrientiaStream } from "@/lib/orientia-stream-client"

import type { EtapeAffichee } from "./VueConversation"

/**
 * Un tour de conversation avec le moteur (flux SSE relayé par la route Hono, contrat d'interface v2 et contrats
 * Clairière C1 à C4). Logique reprise de src/app/home-chat.tsx (fb1ca08) : historique de 6 messages, délai de 180 s,
 * jamais de réponse vide enregistrée, arrêt par AbortController ; sans le récit structuré ni la fidélité, que le v2
 * n'émet pas (PROPOSITION.md §1).
 */
const STREAM_ENDPOINT = "/api/v1/ask/stream"
const STREAM_TIMEOUT_MS = 180_000

/** Question posée depuis l'accueil, à lancer par la page de la conversation (passage de main, sans stockage). */
const enAttente = new Map<string, string>()
export const mettreEnAttente = (conversationId: string, question: string) => enAttente.set(conversationId, question)
export const prendreEnAttente = (conversationId: string) => {
  const q = enAttente.get(conversationId)
  enAttente.delete(conversationId)
  return q
}

export type Panne = { genre: "arretee" | "reseau" | "indisponible" | "vide"; erreur?: ApiError }

export function useTour(conversationId: string) {
  const { activeConversation, appendUserMessage, appendAssistantMessage, setStatus, registerInflightAbort } = useConversations()
  const [enCours, setEnCours] = useState(false)
  const [etapes, setEtapes] = useState<EtapeAffichee[]>([])
  const [panne, setPanne] = useState<Panne | null>(null)
  const abort = useRef<AbortController | null>(null)

  useEffect(() => () => abort.current?.abort(), [])

  const lancer = useCallback(
    async (question: string, dejaAjoutee = false) => {
      const messages = activeConversation?.messages ?? []
      const avant = dejaAjoutee ? messages.slice(0, -1) : messages
      const history = avant.slice(-6).map((m) => ({ role: m.role, content: m.content }))
      if (!dejaAjoutee) appendUserMessage(question)
      setEnCours(true)
      setPanne(null)
      setEtapes([])
      setStatus("loading")
      const controller = new AbortController()
      abort.current = controller
      registerInflightAbort(controller)

      let contenu = ""
      let sources: Source[] = []
      let formations: Formations | undefined
      try {
        for await (const e of askOrientiaStream(
          { question, conversation_id: conversationId, ...(history.length ? { history } : {}) },
          { endpointUrl: STREAM_ENDPOINT, signal: controller.signal, timeoutMs: STREAM_TIMEOUT_MS },
        )) {
          if (e.type === "etape") setEtapes((l) => [...l, { n: e.n ?? l.length + 1, texte: e.texte, fin: null }])
          else if (e.type === "etape_fin") setEtapes((l) => l.map((x) => (x.n === e.n ? { ...x, fin: e.texte || null } : x)))
          else if (e.type === "sources") sources = [...e.sources]
          else if (e.type === "formations") formations = { blocs: e.blocs, tableaux_remplaces: e.tableaux_remplaces }
          else if (e.type === "token") contenu += e.content
          else if (e.type === "done") {
            if (!contenu.trim()) {
              setPanne({ genre: "vide" })
              break
            }
            const lu = DoneClairiereSchema.safeParse(e)
            appendAssistantMessage({
              content: contenu,
              sources: sources.length ? sources : undefined,
              formations,
              verification: e.verification,
              ...(lu.success ? { clairiere: lu.data } : {}),
            })
          } else if (e.type === "error") {
            setPanne({ genre: "indisponible", erreur: { error: e.error, code: (e.code as ApiError["code"]) ?? "INTERNAL", ...(e.request_id ? { request_id: e.request_id } : {}) } })
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") setPanne({ genre: "arretee" })
        else setPanne({ genre: "reseau" })
      } finally {
        abort.current = null
        registerInflightAbort(null)
        setEnCours(false)
        setStatus("idle")
      }
    },
    [activeConversation, appendUserMessage, appendAssistantMessage, conversationId, registerInflightAbort, setStatus],
  )

  const arreter = useCallback(() => abort.current?.abort(), [])
  return { lancer, arreter, enCours, etapes, panne }
}
