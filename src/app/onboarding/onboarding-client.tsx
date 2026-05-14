"use client"

import { type FormEvent, useEffect, useId, useRef, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { ArrowRight, Briefcase, BookOpen, Check, GraduationCap } from "lucide-react"

import { type Audience, useProfile } from "@/contexts/profile-context"
import { cn } from "@/lib/utils"

interface ProfileDef {
  id: Audience
  label: string
  sub: string
  Icon: typeof GraduationCap
}

const PROFILES: readonly ProfileDef[] = [
  {
    id: "lyceen",
    label: "Lycéen",
    sub: "Je prépare l'après-bac, Parcoursup, mes vœux.",
    Icon: GraduationCap,
  },
  {
    id: "etudiant",
    label: "Étudiant",
    sub: "Je suis dans le supérieur, je veux me réorienter ou poursuivre.",
    Icon: BookOpen,
  },
  {
    id: "salarie",
    label: "Salarié",
    sub: "Je travaille et j'envisage une reconversion ou une formation.",
    Icon: Briefcase,
  },
] as const

export function OnboardingClient() {
  const router = useRouter()
  const { profile, hydrated, setProfile } = useProfile()
  const nameId = useId()
  const profileGroupId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState("")
  const [audience, setAudience] = useState<Audience | null>(null)

  const ready = name.trim().length > 0 && audience !== null

  // Autofocus après hydration (sinon collision avec le skip-link au mount)
  useEffect(() => {
    if (hydrated) inputRef.current?.focus()
  }, [hydrated])

  // Si l'utilisateur a déjà un profil, le rediriger immédiatement vers la home
  useEffect(() => {
    if (hydrated && profile) router.replace("/")
  }, [hydrated, profile, router])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!ready || !audience) return
    setProfile({ firstName: name.trim(), audience })
    router.replace("/")
  }

  return (
    <main
      id="main"
      tabIndex={-1}
      className="relative flex min-h-screen flex-col text-ink outline-none"
    >
      {/* Top bar — logo + tagline */}
      <header className="flex items-center justify-between gap-4 px-6 py-5 sm:px-8">
        <div className="flex items-center gap-2.5 text-[15px] font-bold tracking-tight">
          <span className="block size-8 shrink-0 overflow-hidden rounded-[9px] bg-soft ring-1 ring-inset ring-border/40">
            <Image
              src="/logo-orientai.png"
              alt=""
              width={96}
              height={96}
              priority
              className="size-full object-cover"
            />
          </span>
          <span>
            Orient<span className="text-accent">AI</span>
          </span>
        </div>
        <p className="hidden text-[12px] text-muted-foreground sm:block">
          Demo for the AI Grand Challenge 2026
        </p>
      </header>

      {/* Centered card */}
      <div className="flex flex-1 items-center justify-center px-6 pb-16 pt-10 sm:px-8">
        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-[560px] flex-col gap-8"
          aria-labelledby="onboarding-heading"
        >
          {/* Heading */}
          <div className="flex flex-col gap-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              Bienvenue sur OrientAI
            </span>
            <h1
              id="onboarding-heading"
              className="font-heading text-[24px] font-normal italic leading-[1.15] tracking-[-0.02em] text-ink sm:text-[28px] md:text-[34px]"
            >
              Faisons connaissance.
            </h1>
            <p className="max-w-[460px] text-[15px] leading-relaxed text-muted-foreground">
              Deux questions pour adapter nos conseils, nos formations et nos rendez-vous à votre
              situation.
            </p>
          </div>

          {/* Name */}
          <div className="flex flex-col gap-2">
            <label htmlFor={nameId} className="text-[13.5px] font-semibold text-ink">
              Comment vous appelez-vous&nbsp;?
            </label>
            <input
              ref={inputRef}
              id={nameId}
              name="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Votre prénom"
              autoComplete="given-name"
              maxLength={60}
              required
              className="w-full rounded-xl border border-border bg-paper px-4 py-3.5 text-[15.5px] text-ink shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>

          {/* Profile radio group */}
          <fieldset className="flex flex-col gap-2.5">
            <legend className="text-[13.5px] font-semibold text-ink">
              Quel est votre profil&nbsp;?
            </legend>
            <div
              role="radiogroup"
              aria-labelledby={profileGroupId}
              className="flex flex-col gap-2"
            >
              <span id={profileGroupId} className="sr-only">
                Quel est votre profil ?
              </span>
              {PROFILES.map((p) => {
                const selected = audience === p.id
                const Icon = p.Icon
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setAudience(selected ? null : p.id)}
                    className={cn(
                      "group/profile flex items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-all",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      selected
                        ? "border-primary bg-primary text-primary-foreground shadow-[0_0_0_1px_var(--primary)]"
                        : "border-border bg-paper text-ink hover:border-primary",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-[10px] transition-colors",
                        selected ? "bg-primary-foreground/15 text-primary-foreground" : "bg-soft text-primary",
                      )}
                    >
                      <Icon className="size-[17px]" />
                    </span>
                    <span className="flex flex-1 flex-col gap-0.5">
                      <span className="text-[14.5px] font-semibold">{p.label}</span>
                      <span
                        className={cn(
                          "text-[12.5px] leading-snug",
                          selected ? "text-primary-foreground/80" : "text-muted-foreground",
                        )}
                      >
                        {p.sub}
                      </span>
                    </span>
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-primary-foreground text-primary"
                      >
                        <Check className="size-[13px] stroke-[2.4]" />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </fieldset>

          {/* CTA */}
          <div className="flex flex-col gap-3">
            <button
              type="submit"
              disabled={!ready}
              className={cn(
                "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-[14.5px] font-semibold transition-all",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                ready
                  ? "bg-primary text-primary-foreground hover:opacity-95 active:scale-[0.99]"
                  : "cursor-not-allowed bg-soft text-muted-foreground",
              )}
            >
              Commencer
              <ArrowRight aria-hidden="true" className="size-[15px] stroke-[2]" />
            </button>
            <p className="text-center text-[11.5px] leading-relaxed text-muted-foreground">
              Vos réponses restent privées. Aucune donnée n&apos;est partagée sans votre accord.
            </p>
          </div>
        </form>
      </div>
    </main>
  )
}
