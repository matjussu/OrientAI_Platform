"use client"

import { TITRE_NEUTRE } from "@/lib/clairiere/titre-conversation"
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import {
  generateId,
  loadHistory,
  rotateOldest,
  saveHistory,
  type StoredConversation,
  type StoredHistory,
  type StoredMessage,
} from "@/lib/storage/conversations"
import { comptesOuverts } from "@/lib/comptes/interrupteur"
import { arrivee, effacerSurLeServeur, envoyerChangements, idsLocales } from "@/lib/comptes/synchro"
import { QUITTER_APPAREIL } from "@/lib/clairiere/effacement"

type ConversationStatus = "idle" | "loading" | "error"

interface ConversationsContextValue {
  conversations: StoredConversation[]
  activeId: string | null
  activeConversation: StoredConversation | null
  status: ConversationStatus
  hydrated: boolean
  setActiveId: (id: string | null) => void
  startNewConversation: () => void
  /** Rend aussi l'id de la conversation, connu tout de suite (le v2 le reçoit avec la question). */
  appendUserMessage: (content: string) => StoredMessage & { conversationId: string }
  appendAssistantMessage: (
    message: Omit<StoredMessage, "id" | "role" | "createdAt">,
  ) => string | null
  /**
   * Question et réponse rangées dans LA conversation du tour, pas dans celle qui est ouverte : un tour vit au-dessus des
   * pages (tours-context.tsx, contrat de reprise) et sa réponse peut arriver pendant que l'élève regarde autre chose.
   */
  ajouterQuestion: (conversationId: string, content: string, tourCle?: string) => void
  /** La dernière question de la conversation : sa clé de tour, ou son issue (`null` l'efface). Contrat de reprise, 7.1. */
  marquerQuestion: (conversationId: string, patch: { tour_cle?: string; issue?: "arretee" | "introuvable" | "perdue" | "echec" | null }) => void
  ajouterReponse: (conversationId: string, message: Omit<StoredMessage, "id" | "role" | "createdAt">) => string
  deleteConversation: (id: string) => void
  /** Retire la dernière question d'une conversation : refusée à l'envoi, elle retourne dans la barre (D13 A). */
  retirerDerniereQuestion: (id: string) => void
  renameConversation: (id: string, title: string) => void
  /** Réponse signalée (refonte Clairière, écran 4.6) ; ne change ni l'ordre ni la date de la conversation. */
  marquerSignale: (conversationId: string, messageId: string) => void
  clearAll: () => void
  /** Une connexion vient d'avoir lieu sans chargement de page : `arrivee` ne se joue sinon qu'une fois par page. */
  relireCompte: () => void
  setStatus: (status: ConversationStatus) => void
}

const ConversationsContext = createContext<ConversationsContextValue | null>(null)

const sortByUpdatedDesc = (list: StoredConversation[]) =>
  [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

export function ConversationsProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<StoredHistory>({ version: 2, conversations: [] })
  const [activeId, setActiveIdState] = useState<string | null>(null)
  const [status, setStatus] = useState<ConversationStatus>("idle")
  const [hydrated, setHydrated] = useState(false)

  // Shadow ref for activeId — required to avoid stale closure bug when
  // `appendUserMessage` creates a fresh conversation (sets activeId async)
  // and `appendAssistantMessage` is called later in the same render's
  // closure (still has activeId=null). The ref is updated synchronously
  // inside `appendUserMessage` so the callback can read the latest id.
  const activeIdRef = useRef<string | null>(null)

  // Hydration depuis localStorage côté client uniquement. setState dans
  // useEffect est intentionnel : on doit attendre le mount pour accéder à
  // window.localStorage (indisponible en SSR). useSyncExternalStore serait plus
  // propre mais nécessiterait un refacto étendu — à traiter dans une PR dédiée.
  useEffect(() => {
    const loaded = loadHistory(idsLocales())
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHistory(loaded)
    setHydrated(true)
  }, [])

  // Garder le ref synchro avec l'état React (en cas de set externe)
  useEffect(() => {
    activeIdRef.current = activeId
  }, [activeId])

  // Fin de session : plus rien n'est écrit, ni sur l'appareil ni vers le compte, jusqu'au chargement qui suit (effacement.ts).
  const fige = useRef(false)
  useEffect(() => {
    const figer = () => {
      if (process.env.NEXT_PUBLIC_CLAIRIERE_SABOTAGE_REPRISE !== "pas_de_gel") fige.current = true
    }
    window.addEventListener(QUITTER_APPAREIL, figer)
    return () => window.removeEventListener(QUITTER_APPAREIL, figer)
  }, [])

  // Persist tout changement après hydration
  useEffect(() => {
    if (hydrated && !fige.current) saveHistory(history)
  }, [history, hydrated])

  // Comptes (docs/comptes/CONTRACT.md, 7.2) : première connexion, puis une écriture par conversation changée. Sans compte, rien ne part.
  useEffect(() => {
    // Comptes fermés : aucun appel, et surtout rien d'effacé sur un `connecte: false` qui ne dirait rien.
    if (!hydrated || !comptesOuverts()) return
    void arrivee(history.conversations, setHistory)
    // Une fois par page : `arrivee` se protège elle-même, et l'envoi suit le changement ci-dessous.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated])
  useEffect(() => {
    if (hydrated && !fige.current) envoyerChangements(history.conversations)
  }, [history, hydrated])
  const historyRef = useRef(history)
  useEffect(() => {
    historyRef.current = history
  }, [history])
  const relireCompte = useCallback(() => {
    if (!comptesOuverts()) return
    void arrivee(historyRef.current.conversations, setHistory)
  }, [])

  // Sync cross-tab via storage event
  useEffect(() => {
    if (typeof window === "undefined") return
    const handler = (event: StorageEvent) => {
      if (event.key !== "orientai_history_v2") return
      setHistory(loadHistory(idsLocales()))
    }
    window.addEventListener("storage", handler)
    return () => window.removeEventListener("storage", handler)
  }, [])

  const conversations = useMemo(() => sortByUpdatedDesc(history.conversations), [history])

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  )

  // Changer de conversation ne coupe plus le tour en cours : il range sa réponse dans sa propre conversation
  // (`ajouterReponse`). Avant le contrat de reprise, on coupait le flux ici, et la réponse était perdue (phase 1, constat 3).
  const setActiveId = useCallback((id: string | null) => {
    setActiveIdState(id)
    activeIdRef.current = id
    setStatus("idle")
  }, [])

  const startNewConversation = useCallback(() => {
    setActiveIdState(null)
    activeIdRef.current = null
    setStatus("idle")
  }, [])


  const appendUserMessage = useCallback(
    (content: string): StoredMessage & { conversationId: string } => {
      const now = new Date().toISOString()
      const message: StoredMessage = {
        id: generateId(),
        role: "user",
        content,
        createdAt: now,
      }

      // Lit l'id actuel via ref pour éviter de capturer une valeur stale
      // dans le closure (ex : 1ère question d'une nouvelle session, activeId
      // était null au render précédent mais peut avoir été créé ailleurs).
      const currentId = activeIdRef.current
      // L'id de la conversation est fixé ICI, pas dans l'updater de setHistory : React peut exécuter l'updater plus
      // tard, et l'appelant en a besoin tout de suite pour l'envoyer au backend v2 (ordre 2026-09-28-1525, lot 2).
      const conversationId = currentId ?? generateId()
      activeIdRef.current = conversationId

      setHistory((prev) => {
        const existing = prev.conversations.find((c) => c.id === currentId)
        if (existing) {
          return {
            ...prev,
            conversations: prev.conversations.map((c) =>
              c.id === existing.id
                ? { ...c, messages: [...c.messages, message], updatedAt: now }
                : c,
            ),
          }
        }
        const newConv: StoredConversation = {
          id: conversationId,
          // Refonte Clairière (lot 1b) : titre neutre jusqu'à la fin du premier tour. Une question de crise ne doit
          // jamais apparaître en titre ni dans l'historique (README de l'atelier, cas sensibles ; contrat C1) ; la page
          // de la conversation pose le vrai titre quand `done` dit qu'il n'y a pas de crise (titre-conversation.ts).
          title: TITRE_NEUTRE,
          messages: [message],
          createdAt: now,
          updatedAt: now,
        }
        // Met à jour ref ET state — le ref est nécessaire pour qu'un
        // appendAssistantMessage chained immédiatement (même dans un
        // closure stale) puisse retrouver la bonne conversation.
        activeIdRef.current = newConv.id
        setActiveIdState(newConv.id)
        return {
          ...prev,
          conversations: rotateOldest([newConv, ...prev.conversations], idsLocales()),
        }
      })

      return { ...message, conversationId }
    },
    [],
  )

  const appendAssistantMessage = useCallback<
    ConversationsContextValue["appendAssistantMessage"]
  >(
    (message) => {
      // Lit le ref synchronisé pour éviter le stale closure bug : quand
      // l'utilisateur pose sa 1ère question, `appendUserMessage` crée la
      // conversation et set activeIdRef.current synchroniquement. Sans le
      // ref, ce closure aurait `activeId=null` (capturé au render précédent
      // l'await fetch) → early return silencieux → réponse jamais affichée.
      const id = activeIdRef.current
      if (!id) return null
      const now = new Date().toISOString()
      const newMessageId = generateId()
      setHistory((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id === id
            ? {
                ...c,
                updatedAt: now,
                messages: [
                  ...c.messages,
                  {
                    id: newMessageId,
                    role: "assistant",
                    createdAt: now,
                    ...message,
                  },
                ],
              }
            : c,
        ),
      }))
      return newMessageId
    },
    [],
  )

  const ajouterQuestion = useCallback((conversationId: string, content: string, tourCle?: string) => {
    const now = new Date().toISOString()
    const message: StoredMessage = { id: generateId(), role: "user", content, createdAt: now, ...(tourCle ? { tour_cle: tourCle } : {}) }
    setHistory((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => (c.id === conversationId ? { ...c, messages: [...c.messages, message], updatedAt: now } : c)),
    }))
  }, [])

  const marquerQuestion = useCallback((conversationId: string, patch: { tour_cle?: string; issue?: "arretee" | "introuvable" | "perdue" | "echec" | null }) => {
    setHistory((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => {
        if (c.id !== conversationId) return c
        const i = c.messages.findLastIndex((m) => m.role === "user")
        if (i < 0) return c
        const { issue: _ancienne, ...q } = c.messages[i]
        const issue = patch.issue === undefined ? _ancienne : patch.issue ?? undefined
        const marquee: StoredMessage = { ...q, ...(patch.tour_cle ? { tour_cle: patch.tour_cle } : {}), ...(issue ? { issue } : {}) }
        return { ...c, messages: c.messages.map((m, j) => (j === i ? marquee : m)) }
      }),
    }))
  }, [])

  const ajouterReponse = useCallback((conversationId: string, message: Omit<StoredMessage, "id" | "role" | "createdAt">) => {
    const now = new Date().toISOString()
    const id = generateId()
    const tourId = message.clairiere?.tour_id
    setHistory((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => {
        if (c.id !== conversationId) return c
        // Contrat de reprise, 7.5 : une réponse se range une fois par tour, même si deux onglets ou une reprise la reçoivent.
        if (tourId && c.messages.some((m) => m.role === "assistant" && m.clairiere?.tour_id === tourId)) return c
        return { ...c, updatedAt: now, messages: [...c.messages, { id, role: "assistant", createdAt: now, ...message }] }
      }),
    }))
    return id
  }, [])

  const retirerDerniereQuestion = useCallback((id: string) => {
    setHistory((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => {
        if (c.id !== id || c.messages.at(-1)?.role !== "user") return c
        return { ...c, messages: c.messages.slice(0, -1) }
      }),
    }))
  }, [])

  const deleteConversation = useCallback(
    (id: string) => {
      setHistory((prev) => ({
        ...prev,
        conversations: prev.conversations.filter((c) => c.id !== id),
      }))
      effacerSurLeServeur(id)
      if (activeId === id) setActiveIdState(null)
    },
    [activeId],
  )

  const renameConversation = useCallback((id: string, title: string) => {
    const safeTitle = title.trim().slice(0, 120)
    if (!safeTitle) return
    setHistory((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === id ? { ...c, title: safeTitle, updatedAt: new Date().toISOString() } : c,
      ),
    }))
  }, [])

  const marquerSignale = useCallback((conversationId: string, messageId: string) => {
    setHistory((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId ? { ...c, messages: c.messages.map((m) => (m.id === messageId ? { ...m, signale: true } : m)) } : c,
      ),
    }))
  }, [])

  const clearAll = useCallback(() => {
    effacerSurLeServeur("*")
    setHistory({ version: 2, conversations: [] })
    setActiveIdState(null)
    setStatus("idle")
  }, [])

  const value = useMemo<ConversationsContextValue>(
    () => ({
      conversations,
      activeId,
      activeConversation,
      status,
      hydrated,
      setActiveId,
      startNewConversation,
      appendUserMessage,
      appendAssistantMessage,
      ajouterQuestion,
      marquerQuestion,
      ajouterReponse,
      deleteConversation,
      retirerDerniereQuestion,
      renameConversation,
      marquerSignale,
      clearAll,
      relireCompte,
      setStatus,
    }),
    [
      conversations,
      activeId,
      activeConversation,
      status,
      hydrated,
      setActiveId,
      startNewConversation,
      appendUserMessage,
      appendAssistantMessage,
      ajouterQuestion,
      marquerQuestion,
      ajouterReponse,
      deleteConversation,
      retirerDerniereQuestion,
      renameConversation,
      marquerSignale,
      clearAll,
      relireCompte,
    ],
  )

  return <ConversationsContext value={value}>{children}</ConversationsContext>
}

export function useConversations() {
  const ctx = useContext(ConversationsContext)
  if (!ctx) {
    throw new Error("useConversations must be used inside <ConversationsProvider>")
  }
  return ctx
}
