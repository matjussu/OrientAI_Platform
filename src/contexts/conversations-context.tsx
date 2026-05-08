"use client"

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

import {
  deriveTitle,
  generateId,
  loadHistory,
  rotateOldest,
  saveHistory,
  type StoredConversation,
  type StoredHistory,
  type StoredMessage,
} from "@/lib/storage/conversations"

type ConversationStatus = "idle" | "loading" | "error"

interface ConversationsContextValue {
  conversations: StoredConversation[]
  activeId: string | null
  activeConversation: StoredConversation | null
  status: ConversationStatus
  hydrated: boolean
  setActiveId: (id: string | null) => void
  startNewConversation: () => void
  appendUserMessage: (content: string) => StoredMessage
  appendAssistantMessage: (message: Omit<StoredMessage, "id" | "role" | "createdAt">) => void
  deleteConversation: (id: string) => void
  renameConversation: (id: string, title: string) => void
  clearAll: () => void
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

  // Hydration depuis localStorage côté client uniquement
  useEffect(() => {
    const loaded = loadHistory()
    setHistory(loaded)
    setHydrated(true)
  }, [])

  // Persist tout changement après hydration
  useEffect(() => {
    if (hydrated) saveHistory(history)
  }, [history, hydrated])

  // Sync cross-tab via storage event
  useEffect(() => {
    if (typeof window === "undefined") return
    const handler = (event: StorageEvent) => {
      if (event.key !== "orientai_history_v1") return
      setHistory(loadHistory())
    }
    window.addEventListener("storage", handler)
    return () => window.removeEventListener("storage", handler)
  }, [])

  const conversations = useMemo(() => sortByUpdatedDesc(history.conversations), [history])

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  )

  const setActiveId = useCallback((id: string | null) => {
    setActiveIdState(id)
    setStatus("idle")
  }, [])

  const startNewConversation = useCallback(() => {
    setActiveIdState(null)
    setStatus("idle")
  }, [])

  const appendUserMessage = useCallback(
    (content: string): StoredMessage => {
      const now = new Date().toISOString()
      const message: StoredMessage = {
        id: generateId(),
        role: "user",
        content,
        createdAt: now,
      }

      setHistory((prev) => {
        const existing = prev.conversations.find((c) => c.id === activeId)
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
          id: generateId(),
          title: deriveTitle(content),
          messages: [message],
          createdAt: now,
          updatedAt: now,
        }
        setActiveIdState(newConv.id)
        return {
          ...prev,
          conversations: rotateOldest([newConv, ...prev.conversations]),
        }
      })

      return message
    },
    [activeId],
  )

  const appendAssistantMessage = useCallback<
    ConversationsContextValue["appendAssistantMessage"]
  >(
    (message) => {
      if (!activeId) return
      const now = new Date().toISOString()
      setHistory((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id === activeId
            ? {
                ...c,
                updatedAt: now,
                messages: [
                  ...c.messages,
                  {
                    id: generateId(),
                    role: "assistant",
                    createdAt: now,
                    ...message,
                  },
                ],
              }
            : c,
        ),
      }))
    },
    [activeId],
  )

  const deleteConversation = useCallback(
    (id: string) => {
      setHistory((prev) => ({
        ...prev,
        conversations: prev.conversations.filter((c) => c.id !== id),
      }))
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

  const clearAll = useCallback(() => {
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
      deleteConversation,
      renameConversation,
      clearAll,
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
      deleteConversation,
      renameConversation,
      clearAll,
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
