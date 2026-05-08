"use client"

import { Menu, Settings2 } from "lucide-react"

import { useConversations } from "@/contexts/conversations-context"
import { cn } from "@/lib/utils"

import { AudiencePills } from "./AudiencePills"

interface TopBarProps {
  className?: string
  onMenuClick?: () => void
  onSettingsClick?: () => void
  /** Breadcrumb override — sinon dérivé de la conversation active */
  breadcrumb?: string
}

export function TopBar({
  className,
  onMenuClick,
  onSettingsClick,
  breadcrumb,
}: TopBarProps) {
  const { activeConversation } = useConversations()

  const computedBreadcrumb =
    breadcrumb ?? (activeConversation ? activeConversation.title : "Nouveau")

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-border bg-background px-4 sm:px-6",
        className,
      )}
    >
      {/* Left : burger + breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Ouvrir la navigation"
          className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-paper text-ink transition-colors hover:border-ink/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:size-8"
        >
          <Menu aria-hidden="true" className="size-4" />
        </button>

        <p className="hidden min-w-0 items-center gap-2 text-[13px] sm:flex">
          <span className="text-muted-foreground">Conversation</span>
          <span aria-hidden="true" className="text-muted-foreground">
            ·
          </span>
          <span className="truncate font-medium text-ink">{computedBreadcrumb}</span>
        </p>
      </div>

      {/* Right : audience pills + a11y settings (mobile only) */}
      <div className="flex items-center gap-2">
        <AudiencePills />
        <button
          type="button"
          onClick={onSettingsClick}
          aria-label="Paramètres d'accessibilité"
          className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-paper text-ink transition-colors hover:border-ink/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
        >
          <Settings2 aria-hidden="true" className="size-4" />
        </button>
      </div>
    </header>
  )
}
