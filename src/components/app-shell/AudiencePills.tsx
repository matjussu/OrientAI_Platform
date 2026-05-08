"use client"

import { Briefcase, GraduationCap, BookOpen } from "lucide-react"

import { type Audience, useProfile } from "@/contexts/profile-context"
import { cn } from "@/lib/utils"

interface AudienceDef {
  id: Audience
  label: string
  Icon: typeof GraduationCap
}

const AUDIENCES: readonly AudienceDef[] = [
  { id: "lyceen", label: "Lycéen", Icon: GraduationCap },
  { id: "etudiant", label: "Étudiant", Icon: BookOpen },
  { id: "salarie", label: "Salarié", Icon: Briefcase },
] as const

export function AudiencePills({ className }: { className?: string }) {
  const { profile, setAudience } = useProfile()
  const current = profile?.audience ?? null

  return (
    <div
      role="radiogroup"
      aria-label="Choix de profil pour adapter les suggestions"
      className={cn("flex items-center gap-1.5", className)}
    >
      {AUDIENCES.map(({ id, label, Icon }) => {
        const active = current === id
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setAudience(id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-[13px] font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              active
                ? "border-ink bg-ink text-background"
                : "border-border bg-transparent text-ink hover:border-ink/40",
            )}
          >
            <Icon aria-hidden="true" className="size-3.5" />
            <span>{label}</span>
          </button>
        )
      })}
    </div>
  )
}
