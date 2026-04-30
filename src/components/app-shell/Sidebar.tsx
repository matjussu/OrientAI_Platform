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
        "flex h-full flex-col gap-4 border-r border-primary/10 bg-secondary/30 px-4 py-5",
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        <Link
          href="/"
          className="flex items-baseline gap-2 text-lg font-bold tracking-tight text-primary outline-none focus-visible:underline"
        >
          OrientAI
          <Sparkles aria-hidden="true" className="size-4 text-accent" />
        </Link>
        <Badge
          variant="outline"
          className="w-fit border-primary/20 bg-background text-[10px] font-medium uppercase tracking-wide text-primary"
        >
          MVP démo INRIA
        </Badge>
      </div>

      <Button
        type="button"
        size="lg"
        onClick={startNewConversation}
        className="w-full justify-start gap-2 bg-accent text-accent-foreground hover:bg-accent/90 focus-visible:ring-accent/40"
      >
        <Plus aria-hidden="true" className="size-4" />
        Nouvelle conversation
      </Button>

      <Separator className="bg-primary/10" />

      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Historique
          </h2>
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-muted-foreground/70">localStorage</span>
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
                      className="text-muted-foreground hover:text-destructive"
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

      <Separator className="bg-primary/10" />

      <nav aria-label="Liens annexes" className="flex flex-col gap-1 text-sm">
        {NAV_LINKS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group/link flex items-center gap-2 rounded-md px-2 py-2 text-muted-foreground transition-colors hover:bg-primary/8 hover:text-primary focus-visible:bg-primary/8 focus-visible:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <Icon
              aria-hidden="true"
              className="size-4 opacity-70 group-hover/link:opacity-100"
            />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <p className="text-[11px] leading-relaxed text-muted-foreground/80">
        Aucun compte. Aucun tracking. Aucune donnée serveur. Conformité RGPD stricte —
        l&apos;historique reste sur ton appareil.
      </p>
    </aside>
  )
}
