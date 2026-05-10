"use client"

import { type KeyboardEvent, useState } from "react"
import { Check, MessageSquare, Pencil, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { StoredConversation } from "@/lib/storage/conversations"

interface ConversationItemProps {
  conversation: StoredConversation
  active: boolean
  onSelect: (id: string) => void
  onRename: (id: string, title: string) => void
  onDelete: (id: string) => void
}

export function ConversationItem({
  conversation,
  active,
  onSelect,
  onRename,
  onDelete,
}: ConversationItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [draftTitle, setDraftTitle] = useState(conversation.title)

  const commit = () => {
    const next = draftTitle.trim()
    if (next && next !== conversation.title) onRename(conversation.id, next)
    setIsEditing(false)
  }

  const cancel = () => {
    setDraftTitle(conversation.title)
    setIsEditing(false)
  }

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault()
      commit()
    } else if (event.key === "Escape") {
      event.preventDefault()
      cancel()
    }
  }

  return (
    <div
      className={cn(
        "group/item relative flex items-start gap-2 rounded-md border border-transparent px-2.5 py-2 text-sm transition-all",
        active
          ? "border-l-2 border-l-accent bg-sidebar-accent text-sidebar-foreground"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground",
      )}
    >
      <MessageSquare
        aria-hidden="true"
        className={cn(
          "mt-0.5 size-3.5 shrink-0",
          active ? "text-accent" : "text-sidebar-foreground/55",
        )}
      />

      {isEditing ? (
        <div className="flex flex-1 items-center gap-1">
          {/* autoFocus volontaire : déclenché par une action utilisateur explicite
              (clic sur "Renommer"), comportement attendu pour un mode édition inline.
              Sans focus auto, l'utilisateur clavier perd le contexte d'édition. */}
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onKeyDown={handleKey}
            onBlur={commit}
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            maxLength={120}
            aria-label="Renommer la conversation"
            className="min-w-0 flex-1 rounded border border-sidebar-border bg-background/10 px-1.5 py-0.5 text-xs text-sidebar-foreground outline-none placeholder:text-sidebar-foreground/40 focus-visible:ring-2 focus-visible:ring-accent/50"
          />
          <button
            type="button"
            onClick={commit}
            aria-label="Valider"
            className="rounded p-0.5 text-accent hover:bg-sidebar-accent"
          >
            <Check className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={cancel}
            aria-label="Annuler"
            className="rounded p-0.5 text-sidebar-foreground/65 hover:bg-sidebar-accent"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => onSelect(conversation.id)}
            className="focus-ring-strong-dark min-w-0 flex-1 rounded-sm text-left focus-visible:underline"
          >
            <span
              className={cn(
                "block truncate text-[13px] font-medium",
                active ? "text-sidebar-foreground" : "text-sidebar-foreground/90",
              )}
              title={conversation.title}
            >
              {conversation.title}
            </span>
            <span className="block text-[11px] text-sidebar-foreground/55">
              {conversation.messages.length} message
              {conversation.messages.length === 1 ? "" : "s"}
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover/item:opacity-100 focus-within:opacity-100">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    onClick={() => setIsEditing(true)}
                    aria-label="Renommer cette conversation"
                    className="text-sidebar-foreground/65 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  />
                }
              >
                <Pencil className="size-3" />
              </TooltipTrigger>
              <TooltipContent>Renommer</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    onClick={() => {
                      onDelete(conversation.id)
                      toast.success("Conversation supprimée", {
                        description: "Elle a été retirée de ton appareil uniquement.",
                      })
                    }}
                    aria-label="Supprimer cette conversation"
                    className="text-sidebar-foreground/65 hover:bg-sidebar-accent hover:text-destructive"
                  />
                }
              >
                <Trash2 className="size-3" />
              </TooltipTrigger>
              <TooltipContent>Supprimer</TooltipContent>
            </Tooltip>
          </div>
        </>
      )}
    </div>
  )
}
