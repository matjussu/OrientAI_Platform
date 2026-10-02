"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Bookmark, Calendar, Compass, FileText, Plus, Settings, Star } from "lucide-react"
import { toast } from "sonner"

import { useConversations } from "@/contexts/conversations-context"
import { usePossibilites } from "@/contexts/possibilites-context"
import { type Audience, useProfile } from "@/contexts/profile-context"
import { cn } from "@/lib/utils"

const AUDIENCE_LABELS: Record<Audience, string> = {
  lyceen: "Lycéen",
  etudiant: "Étudiant",
  salarie: "Salarié",
}

function getInitials(firstName: string): string {
  const trimmed = firstName.trim()
  if (!trimmed) return "?"
  const parts = trimmed.split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return trimmed.slice(0, 2).toUpperCase()
}

interface ResourceItem {
  id: string
  label: string
  Icon: typeof Calendar
  href?: string
  badge?: number
  accent?: boolean
}

const RESOURCES: readonly ResourceItem[] = [
  { id: "booking", label: "Prendre rendez-vous", Icon: Calendar, href: "/rendez-vous" },
  // Badge `7` reste hardcodé en MVP — branchement dynamique (count par persona +
  // bucketize today) prévu Sprint 12+.
  { id: "calendar", label: "Calendrier", Icon: Calendar, href: "/calendrier", badge: 7 },
] as const

interface SidebarProps {
  className?: string
  onSettingsClick?: () => void
  /** Appelé quand un item doit aussi fermer la sheet mobile */
  onNavigate?: () => void
}

export function Sidebar({ className, onSettingsClick, onNavigate }: SidebarProps) {
  const { conversations, activeId, setActiveId, startNewConversation } = useConversations()
  const { profile } = useProfile()
  const pathname = usePathname()
  const router = useRouter()
  const possibilites = usePossibilites()
  // « Mes possibilités » (lot du panneau, contrat 5.2) : compteur des formations enregistrées, 0 en gris. Absent hors
  // du fournisseur (tests de la barre seule).
  const nbPossibilites = possibilites?.pret ? possibilites.donnees.items.length : undefined
  const ressources: readonly ResourceItem[] = [
    { id: "possibilites", label: "Mes possibilités", Icon: Bookmark, href: "/mes-possibilites", badge: nbPossibilites },
    ...RESOURCES,
  ]

  const handleNew = () => {
    startNewConversation()
    if (pathname !== "/") {
      router.push("/")
    }
    onNavigate?.()
  }

  const handleResourceFallback = (label: string) => {
    toast.info("Bientôt disponible", {
      description: `« ${label} » sera activé après la démo INRIA.`,
    })
  }

  return (
    <aside
      aria-label="Navigation principale OrientAI"
      className={cn(
        "sidebar-blue flex h-full w-[280px] flex-col overflow-hidden text-sidebar-foreground",
        className,
      )}
    >
      <div className="flex h-full flex-col gap-5 px-3.5 py-4">
        {/* Logo + tagline */}
        <Link
          href="/"
          aria-label="OrientAI — accueil"
          onClick={onNavigate}
          className="focus-ring-strong-dark flex items-center gap-2.5 rounded-md px-1 py-0.5"
        >
          <span className="block size-8 shrink-0 overflow-hidden rounded-[9px] bg-sidebar-foreground/5 ring-1 ring-inset ring-white/10">
            <Image
              src="/logo-orientai.png"
              alt=""
              width={96}
              height={96}
              priority
              className="size-full object-cover"
            />
          </span>
          <span className="leading-tight">
            <span className="block text-[16px] font-bold tracking-tight">
              Orient<span className="text-accent">AI</span>
            </span>
            <span className="block text-[11px] tracking-wide text-sidebar-foreground/60">
              Demo for the AI Grand Challenge 2026
            </span>
          </span>
        </Link>

        {/* New conversation — navigue vers / si l'utilisateur est sur une autre route (ex: /rendez-vous). */}
        <button
          type="button"
          onClick={handleNew}
          className="inline-flex items-center gap-2 rounded-[10px] border border-sidebar-border bg-transparent px-3 py-2.5 text-[15px] font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent focus-ring-strong-dark"
        >
          <Plus aria-hidden="true" className="size-4" />
          Nouvelle conversation
        </button>

        {/* MES RESSOURCES */}
        <nav aria-label="Mes ressources" className="flex flex-col gap-1.5">
          <h2 className="px-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-sidebar-foreground/60">
            Mes ressources
          </h2>
          <div className="flex flex-col gap-px">
            {ressources.map((item) => {
              const Icon = item.Icon
              const isActive = item.href ? pathname === item.href : false
              const baseClasses =
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[15px] font-medium transition-colors focus-ring-strong-dark"
              const stateClasses = isActive
                ? "bg-sidebar-accent font-semibold"
                : "hover:bg-sidebar-accent"

              const inner = (
                <>
                  <Icon aria-hidden="true" className="size-[15px] shrink-0" />
                  <span className="flex flex-1 items-center gap-2 truncate">
                    <span className="truncate">{item.label}</span>
                    {item.accent && (
                      <span
                        aria-hidden="true"
                        className="size-1.5 shrink-0 rounded-full bg-accent"
                      />
                    )}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={cn(
                        "shrink-0 rounded-full bg-sidebar-accent px-1.5 py-0.5 text-[12.5px] font-semibold",
                        item.badge === 0 && "text-sidebar-foreground/60",
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )

              if (item.href) {
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(baseClasses, stateClasses)}
                  >
                    {inner}
                  </Link>
                )
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleResourceFallback(item.label)}
                  className={cn(baseClasses, stateClasses, "text-left")}
                >
                  {inner}
                </button>
              )
            })}
          </div>
        </nav>

        {/* RÉCENTS */}
        <nav aria-label="Conversations récentes" className="flex min-h-0 flex-1 flex-col gap-1.5">
          <h2 className="px-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-sidebar-foreground/60">
            Récents
          </h2>
          <div className="flex flex-col gap-px overflow-y-auto pr-1">
            {conversations.length === 0 ? (
              <p className="px-2 py-2 text-[14px] text-sidebar-foreground/55">
                Aucune conversation pour l&apos;instant.
              </p>
            ) : (
              conversations.map((conv) => {
                const isActive = conv.id === activeId
                return (
                  <Link
                    key={conv.id}
                    href="/"
                    onClick={() => {
                      setActiveId(conv.id)
                      onNavigate?.()
                    }}
                    className={cn(
                      "flex items-center gap-2 truncate rounded-lg px-2.5 py-1.5 text-[15px] transition-colors focus-ring-strong-dark",
                      isActive
                        ? "bg-sidebar-accent font-semibold"
                        : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                    )}
                  >
                    <span className="truncate">{conv.title}</span>
                  </Link>
                )
              })
            )}
          </div>
        </nav>

        {/* Concours — section dédiée juste au-dessus du footer profil.
            Item de fin, séparé visuellement (border-top léger) pour signaler
            son rôle "candidature institutionnelle" distinct des features
            opérationnelles (Mes ressources). */}
        <nav
          aria-label="Concours et candidatures"
          className="mt-auto flex flex-col gap-1.5 border-t border-sidebar-border pt-3"
        >
          <h2 className="px-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-sidebar-foreground/60">
            Concours
          </h2>
          <Link
            href="/ai-grand-challenge-2026"
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[15px] font-medium transition-colors focus-ring-strong-dark",
              pathname === "/ai-grand-challenge-2026"
                ? "bg-sidebar-accent font-semibold"
                : "hover:bg-sidebar-accent",
            )}
          >
            <FileText aria-hidden="true" className="size-[15px] shrink-0" />
            <span className="truncate">AI Grand Challenge 2026</span>
          </Link>
        </nav>

        {/* Footer profile */}
        {profile && (
          <div className="flex items-center gap-2.5 border-t border-sidebar-border pt-3">
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-accent-foreground"
            >
              {getInitials(profile.firstName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold">{profile.firstName}</p>
              <p className="truncate text-[13px] text-sidebar-foreground/60">
                {AUDIENCE_LABELS[profile.audience]}
              </p>
            </div>
            <button
              type="button"
              onClick={onSettingsClick}
              aria-label="Paramètres d'accessibilité"
              className="rounded-md p-1 text-sidebar-foreground transition-colors hover:bg-sidebar-accent focus-ring-strong-dark"
            >
              <Settings aria-hidden="true" className="size-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
