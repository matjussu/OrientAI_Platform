"use client"

import { useEffect, useRef, useState } from "react"
import { motion } from "motion/react"
import { ArrowDown } from "lucide-react"
import { toast } from "sonner"

import { allerALaFin, Conversation } from "@/components/chat/Conversation"
import { EmptyStateHero, EmptyStatePrompts } from "@/components/chat/EmptyState"
import { MessageInput } from "@/components/chat/MessageInput"
import { PrototypeNotice } from "@/components/chat/PrototypeNotice"
import type { MessageData } from "@/components/chat/Message"
import { useConversations } from "@/contexts/conversations-context"
import { useProfile } from "@/contexts/profile-context"
import { useA11yPrefs } from "@/hooks/use-a11y-prefs"
import type { Formations } from "@/lib/api/forme-schemas"
import type { ApiError, Source } from "@/lib/api/schemas"
import { shouldFallbackToMarkdown, type NarrativeResponse } from "@/lib/api/narrative-schemas"
import { askOrientiaStream } from "@/lib/orientia-stream-client"

/**
 * Entry animation MessageInput — alignée Hero + PromptCard + booking-enter.
 * duration 0.6s · ease easeOutExpo · y 8 · blur 4px → 0 · delay 70ms (entre Hero et cards).
 */
const MESSAGE_INPUT_REVEAL = {
  initial: { opacity: 0, y: 8, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { duration: 0.6, delay: 0.07, ease: [0.16, 1, 0.3, 1] as const },
}

/**
 * ID stable du message en cours de streaming. Distinct des UUID générés par
 * `appendAssistantMessage` — vit uniquement dans le state local de HomeChat,
 * jamais persisté en localStorage (cleanup automatique sur unmount via
 * AbortController qui rejette le stream avant le `done` event).
 */
const STREAMING_MESSAGE_ID = "__stream-pending__"

/** Endpoint Hono qui proxy l'upstream FastAPI SSE (cf route.ts). */
const STREAM_ENDPOINT = "/api/v1/ask/stream"
const STREAM_TIMEOUT_MS = 180_000

export function HomeChat() {
  const {
    activeConversation,
    status,
    setStatus,
    appendUserMessage,
    appendAssistantMessage,
    deleteConversation,
    registerInflightAbort,
  } = useConversations()
  const { prefs } = useA11yPrefs()
  const { profile } = useProfile()

  const [draft, setDraft] = useState("")
  // Fin de la conversation dans la vue ? Sinon, bouton « Aller à la fin » (ordre 2026-10-02-1541).
  const [finVisible, setFinVisible] = useState(true)
  const [error, setError] = useState<ApiError | undefined>(undefined)

  // freshAssistantId vestigial — utilisé par le typewriter pour les messages
  // post-réponse non-streaming. Avec le SSE wiring le typewriter est désactivé
  // par défaut (le stream lui-même = animation progressive naturelle), donc
  // on ne le set plus. Conservé pour rétro-compat avec Conversation.tsx props.
  const [freshAssistantId] = useState<string | null>(null)

  /**
   * Message en cours d'arrivée côté SSE — state local non-persisté. Apparait
   * concaténé à la fin de `messages` dans la liste rendue. À `done` event,
   * le message est persisté via `appendAssistantMessage` et streamingMessage
   * reset à null.
   *
   * Pourquoi pas dans `ConversationsContext` ? Évite de polluer localStorage
   * avec des messages incomplets si user navigate ou stop mid-stream. Cleanup
   * automatique sur unmount + cancellation.
   */
  const [streamingMessage, setStreamingMessage] = useState<MessageData | null>(null)

  /** Dernière phrase d'étape du backend v2 (événement `etape`), affichée par le loader pendant l'attente. */
  const [etape, setEtape] = useState<string | null>(null)

  /**
   * AbortController du stream en cours. Permet :
   * - Cleanup sur unmount (useEffect return) — résout "réponse fantôme silencieuse"
   * - Stop button user (MessageInput onStop) — UX cancellation explicite
   * - Switch conversation (ConversationsContext.setActiveId / startNewConversation
   *   abort le controller via registerInflightAbort)
   */
  const abortControllerRef = useRef<AbortController | null>(null)

  // Cleanup sur unmount : abort le stream si en cours.
  // Critical pour résoudre :
  //   (a) nav vers /rendez-vous mid-stream → réponse silencieuse dans historique
  //   (b) HMR dev → warning React "state update on unmounted component"
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const messages: MessageData[] = (activeConversation?.messages ?? []) as MessageData[]

  // Le streamingMessage est concatené à la fin de la liste pour rendu live
  // dans Conversation. Quand done event → persistance via appendAssistantMessage
  // + streamingMessage = null → la conversation contient le message final.
  const renderedMessages: MessageData[] = streamingMessage
    ? [...messages, streamingMessage]
    : messages

  const isEmpty =
    messages.length === 0 && status !== "loading" && !streamingMessage

  const askOrientAI = async (question: string) => {
    // Capture l'historique AVANT d'ajouter la nouvelle question pour éviter
    // de la dupliquer. Cap à 6 messages : aligné avec le `max_length=6` du
    // backend FastAPI (anti prompt-injection, cf src/api/schemas.py OrientIA).
    const historyPayload = messages
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }))

    // L'id de la conversation part avec la question : le backend v2 garde l'état de la conversation par cet id
    // (OrientIA docs/prod/CONTRAT-interface-v2.md, section 1). Le v1 l'ignore.
    const { conversationId } = appendUserMessage(question)
    setDraft("")
    setStatus("loading")
    setError(undefined)
    setEtape(null)

    const controller = new AbortController()
    abortControllerRef.current = controller
    registerInflightAbort(controller)

    const baseTimestamp = new Date().toISOString()
    let accContent = ""
    let accSources: Source[] = []
    let accScore: number | null = null
    let accVerdict: "FIDELE" | "INFIDELE" | null = null
    let accStructured: NarrativeResponse | undefined
    let accFormations: Formations | undefined

    try {
      for await (const event of askOrientiaStream(
        {
          question,
          audience: profile?.audience,
          conversation_id: conversationId,
          ...(historyPayload.length > 0 ? { history: historyPayload } : {}),
        },
        // 180 s : au-dessus du budget de la route v2 (150 s), lui-même au-dessus de l'échéance du cerveau (120 s)
        // (OrientIA docs/prod/CONTRAT-interface-v2.md, section 4). Sans effet sur le v1, qui coupe à 55 s.
        { endpointUrl: STREAM_ENDPOINT, signal: controller.signal, timeoutMs: STREAM_TIMEOUT_MS },
      )) {
        switch (event.type) {
          case "etape": {
            setEtape(event.texte)
            break
          }
          case "etape_fin": {
            // Une erreur d'outil se dit comme telle (« recherche refusée, je la reformule ») ; un résultat normal
            // laisse la phrase en place jusqu'à l'étape suivante (contrat lot B, 5.1).
            if (event.erreur) setEtape(event.texte)
            break
          }
          case "formations": {
            accFormations = { blocs: event.blocs, tableaux_remplaces: event.tableaux_remplaces }
            break
          }
          case "sources": {
            accSources = [...event.sources]
            setStreamingMessage({
              id: STREAMING_MESSAGE_ID,
              role: "assistant",
              content: accContent,
              sources: accSources,
              faithfulness_score: accScore,
              faithfulness_verdict: accVerdict,
              createdAt: baseTimestamp,
            })
            break
          }
          case "token": {
            accContent += event.content
            setStreamingMessage((prev) =>
              prev
                ? { ...prev, content: accContent }
                : {
                    id: STREAMING_MESSAGE_ID,
                    role: "assistant",
                    content: accContent,
                    sources: accSources,
                    faithfulness_score: accScore,
                    faithfulness_verdict: accVerdict,
                    createdAt: baseTimestamp,
                  },
            )
            break
          }
          case "faithfulness": {
            accScore = event.score
            accVerdict = event.verdict ?? null
            setStreamingMessage((prev) =>
              prev
                ? {
                    ...prev,
                    faithfulness_score: accScore,
                    faithfulness_verdict: accVerdict,
                  }
                : prev,
            )
            break
          }
          case "structured": {
            // Récit structuré (ordre 1738) : si la structure dérivée est exploitable
            // (shouldFallbackToMarkdown=false), on la garde -> StructuredAnswer rend
            // les cartes/timeline au repos. Sinon undefined -> fallback markdown plat
            // (zéro régression). Message.tsx gate déjà sur !isTyping.
            accStructured = shouldFallbackToMarkdown(event.structured)
              ? undefined
              : event.structured
            setStreamingMessage((prev) =>
              prev ? { ...prev, structured: accStructured } : prev,
            )
            break
          }
          case "done": {
            // Jamais de message vide enregistré : l'historique exige au moins 1 caractère par message, et un seul
            // message vide faisait échouer en 400 toutes les questions suivantes de la conversation (mesuré le 28/09,
            // schemas.ts HistoryMessageSchema). Le backend v2 ne doit pas l'envoyer (REPONSE_VIDE) : défense en profondeur.
            if (accContent.trim().length === 0) {
              const vide: ApiError = {
                error: "OrientAI n'a pas produit de réponse. Réessaie dans un instant.",
                code: "REPONSE_VIDE",
              }
              setError(vide)
              setStatus("error")
              toast.error("OrientAI n'a pas pu répondre", { description: vide.error })
              setStreamingMessage(null)
              setEtape(null)
              break
            }
            // Persiste le message complet. PAS de setFreshAssistantId — le user
            // a déjà vu le contenu streamer live, pas besoin de re-jouer le
            // typewriter par-dessus (double animation).
            appendAssistantMessage({
              content: accContent,
              sources: accSources.length > 0 ? accSources : undefined,
              faithfulness_score: accScore,
              faithfulness_verdict: accVerdict,
              structured: accStructured,
              formations: accFormations,
              verification: event.verification,
            })
            setStreamingMessage(null)
            setStatus("idle")
            setEtape(null)
            break
          }
          case "error": {
            const apiErr: ApiError = {
              error: event.error,
              code: (event.code as ApiError["code"]) ?? "INTERNAL",
              ...(event.request_id ? { request_id: event.request_id } : {}),
            }
            setError(apiErr)
            setStatus("error")
            toast.error("OrientAI n'a pas pu répondre", { description: apiErr.error })
            setStreamingMessage(null)
            break
          }
        }
      }
    } catch (err) {
      // AbortError = cancellation user-initiated (Stop button, navigation,
      // new conversation, unmount). Pas une vraie erreur : on persiste le
      // contenu partiel marqué "(génération interrompue)" pour que le user
      // retrouve son contexte au retour. Si rien n'a été streamé, on drop.
      if (err instanceof DOMException && err.name === "AbortError") {
        if (accContent.trim().length > 0) {
          appendAssistantMessage({
            content: `${accContent}\n\n*(génération interrompue)*`,
            sources: accSources.length > 0 ? accSources : undefined,
            faithfulness_score: accScore,
            faithfulness_verdict: accVerdict,
          })
        }
        setStreamingMessage(null)
        setStatus("idle")
        return
      }

      // Autres erreurs réseau (fetch reject hors abort, parsing failure, etc.)
      const fallback: ApiError = {
        error: "Connexion impossible. Vérifie ta connexion réseau et réessaie.",
        code: "ORIENTIA_UNAVAILABLE",
      }
      setError(fallback)
      setStatus("error")
      toast.error("Erreur réseau", { description: fallback.error })
      setStreamingMessage(null)
      console.error("[HomeChat] stream failure", err)
    } finally {
      // Toujours désinscrire l'abort controller du context (sinon une session
      // ultérieure "Nouvelle conversation" essaiera d'abort un controller stale).
      abortControllerRef.current = null
      registerInflightAbort(null)
    }
  }

  const handleStop = () => {
    abortControllerRef.current?.abort()
  }

  const handleRetry = () => {
    if (!activeConversation) return
    const lastUser = [...activeConversation.messages].reverse().find((m) => m.role === "user")
    if (!lastUser) return

    if (activeConversation.messages.length === 1) {
      const id = activeConversation.id
      const content = lastUser.content
      deleteConversation(id)
      void askOrientAI(content)
      return
    }

    void askOrientAI(lastUser.content)
  }

  if (isEmpty) {
    return (
      <div className="flex flex-1 flex-col px-6 py-10 sm:py-14">
        <div className="mx-auto flex w-full max-w-[880px] flex-col gap-7">
          <EmptyStateHero />
          <PrototypeNotice />
          <motion.div {...MESSAGE_INPUT_REVEAL}>
            <MessageInput
              value={draft}
              onValueChange={setDraft}
              onSubmit={askOrientAI}
              isLoading={false}
              sticky={false}
              impact
              placeholder="Posez votre question à OrientAI…"
              className="max-w-[880px]"
            />
          </motion.div>
          <EmptyStatePrompts onSelectSuggestion={setDraft} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col">
      {/* Titre de page pour les lecteurs d'écran : la vue conversation n'en avait pas (axe page-has-heading-one,
          mesuré dans Chromium le 02/10). */}
      <h1 className="sr-only">Conversation avec OrientAI</h1>
      <div className="flex-1 overflow-y-auto">
        <Conversation
          messages={renderedMessages}
          status={status}
          error={error}
          onRetry={handleRetry}
          freshAssistantId={freshAssistantId}
          streamingMessageId={streamingMessage?.id ?? null}
          streamingDisabled={prefs.streamingDisabled}
          voiceOutput={prefs.voiceOutput}
          etape={etape}
          onFinVisible={setFinVisible}
        />
      </div>
      <MessageInput
        value={draft}
        onValueChange={setDraft}
        onSubmit={askOrientAI}
        onStop={handleStop}
        isLoading={status === "loading"}
        sticky
        auDessus={
          !finVisible && (
            <button
              type="button"
              onClick={allerALaFin}
              aria-label="Aller à la fin de la conversation"
              className="focus-ring-strong inline-flex size-11 items-center justify-center rounded-full border border-border bg-card text-ink shadow-md transition-colors hover:bg-soft"
            >
              <ArrowDown aria-hidden="true" className="size-5" />
            </button>
          )
        }
      />
    </div>
  )
}
