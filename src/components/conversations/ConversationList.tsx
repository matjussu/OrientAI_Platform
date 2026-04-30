"use client"

import { ListPlus } from "lucide-react"

import { ScrollArea } from "@/components/ui/scroll-area"
import { useConversations } from "@/contexts/conversations-context"

import { ConversationItem } from "./ConversationItem"

export function ConversationList() {
  const {
    conversations,
    activeId,
    hydrated,
    setActiveId,
    deleteConversation,
    renameConversation,
  } = useConversations()

  if (!hydrated) {
    return (
      <p className="rounded-md border border-dashed border-primary/15 bg-background/60 px-3 py-4 text-xs text-muted-foreground">
        Chargement…
      </p>
    )
  }

  if (conversations.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-primary/15 bg-background/60 px-3 py-4 text-xs text-muted-foreground">
        <ListPlus aria-hidden="true" className="mb-2 size-4 text-primary/60" />
        <span className="block font-medium text-foreground">
          Pas encore de conversation.
        </span>
        <span className="mt-1 block">
          Pose ta première question, elle apparaîtra ici sur cet appareil uniquement.
        </span>
      </p>
    )
  }

  return (
    <ScrollArea className="flex-1 pr-2">
      <ul className="flex flex-col gap-1 px-1 py-1">
        {conversations.map((conversation) => (
          <li key={conversation.id}>
            <ConversationItem
              conversation={conversation}
              active={conversation.id === activeId}
              onSelect={setActiveId}
              onRename={renameConversation}
              onDelete={deleteConversation}
            />
          </li>
        ))}
      </ul>
    </ScrollArea>
  )
}
