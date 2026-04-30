"use client"

import Link from "next/link"
import { BookOpen, Plus, ScrollText, ShieldCheck, Sparkles, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ConversationList } from "@/components/conversations/ConversationList"
import { useConversations } from "@/contexts/conversations-context"
import { cn } from "@/lib/utils"

interface SidebarProps {
  className?: string
}

const NAV_LINKS = [
  { href: "/inria", label: "Le projet INRIA", icon: ScrollText },
  { href: "/sources", label: "Sources de données", icon: BookOpen },
  { href: "/methodologie", label: "Méthode anti-hallucination", icon: ShieldCheck },
] as const

export function Sidebar({ className }: SidebarProps) {
  const { conversations, startNewConversation, clearAll } = useConversations()
  const hasConversations = conversations.length > 0

  const handleClearAll = () => {
    if (
      typeof window !== "undefined" &&
      window.confirm("Effacer définitivement tout l'historique de cet appareil ?")
    ) {
      clearAll()
      toast.success("Historique effacé", {
        description: "Plus aucune conversation sur cet appareil.",
      })
    }
  }

  return (
    <aside
      aria-label="Navigation principale OrientAI"
      className={cn(
        "flex h-full flex-col gap-4 border-r border-sidebar-border bg-sidebar px-4 py-5 text-sidebar-foreground",
        className,
      )}
    >
      <div className="flex flex-col gap-1.5">
        <Link
          href="/"
          className="flex items-baseline gap-2 text-lg font-bold tracking-tight text-sidebar-foreground outline-none focus-visible:underline"
        >
          OrientAI
          <Sparkles aria-hidden="true" className="size-4 text-accent" />
        </Link>
        <Badge
          variant="outline"
          className="w-fit border-sidebar-border bg-sidebar-accent text-[10px] font-medium uppercase tracking-wide text-sidebar-foreground/85"
        >
          MVP démo INRIA
        </Badge>
      </div>

      <Button
        type="button"
        size="lg"
        onClick={startNewConversation}
        className="w-full justify-start gap-2 bg-accent text-accent-foreground shadow-sm hover:bg-accent/90 focus-visible:ring-accent/50"
      >
        <Plus aria-hidden="true" className="size-4" />
        Nouvelle conversation
      </Button>

      <Separator className="bg-sidebar-border" />

      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.18em] text-sidebar-foreground/65">
            Historique
          </h2>
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-sidebar-foreground/50">localStorage</span>
            {hasConversations && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      onClick={handleClearAll}
                      aria-label="Effacer tout l'historique"
                      className="text-sidebar-foreground/55 hover:bg-sidebar-accent hover:text-destructive"
                    />
                  }
                >
                  <Trash2 className="size-3" />
                </TooltipTrigger>
                <TooltipContent>Tout effacer</TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>
        <ConversationList />
      </div>

      <Separator className="bg-sidebar-border" />

      <nav aria-label="Liens annexes" className="flex flex-col gap-0.5 text-sm">
        {NAV_LINKS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group/link flex items-center gap-2 rounded-md px-2 py-2 text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:bg-sidebar-accent focus-visible:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            <Icon
              aria-hidden="true"
              className="size-4 opacity-70 group-hover/link:opacity-100"
            />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <p className="text-[10.5px] leading-relaxed text-sidebar-foreground/55">
        Aucun compte. Aucun tracking. RGPD strict — l&apos;historique reste sur ton
        appareil.
      </p>
    </aside>
  )
}
