"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Building2, Check, Info, Shield, Video } from "lucide-react"

import { BookingConfirmation } from "@/components/booking/BookingConfirmation"
import { BookingRecap } from "@/components/booking/BookingRecap"
import { BookingStepper, type BookingStep } from "@/components/booking/BookingStepper"
import { ConversationContextPicker } from "@/components/booking/ConversationContextPicker"
import { CounselorCard } from "@/components/booking/CounselorCard"
import { DateStrip } from "@/components/booking/DateStrip"
import { TimeChips } from "@/components/booking/TimeChips"
import {
  type BookingMode,
  COUNSELORS,
  buildDays,
  formatLongDate,
  slotsFor,
} from "@/lib/booking/seeds"
import {
  ConversationContextSchema,
  type ConversationContext,
} from "@/lib/booking/schemas"
import { cn } from "@/lib/utils"

type SectionId = "counselor" | "mode" | "date" | "time" | "context"

export function BookingClient() {
  const [counselorId, setCounselorId] = useState<string | null>(null)
  const [mode, setMode] = useState<BookingMode | null>(null)
  const [dayKey, setDayKey] = useState<string | null>(null)
  const [time, setTime] = useState<string | null>(null)
  const [context, setContext] = useState<ConversationContext | null>(null)
  const [confirmed, setConfirmed] = useState(false)

  const days = useMemo(() => buildDays(new Date()), [])
  const counselor = COUNSELORS.find((c) => c.id === counselorId) ?? null
  const day = days.find((d) => d.isoKey === dayKey) ?? null
  const slots = day ? slotsFor(counselorId, dayKey, mode) : []

  // Refs sections — utilisés par l'auto-scroll vers la prochaine étape incomplète
  const sectionRefs = useRef<Record<SectionId, HTMLDivElement | null>>({
    counselor: null,
    mode: null,
    date: null,
    time: null,
    context: null,
  })

  // Cascade reset gérée dans les handlers (React 19 préfère cette approche aux
  // useEffect+setState chained, qui déclenchent des re-renders cascade inutiles).
  const handleSelectCounselor = (id: string | null) => {
    setCounselorId(id)
    setDayKey(null)
    setTime(null)
  }

  const handleSelectMode = (next: BookingMode | null) => {
    setMode(next)
    setDayKey(null)
    setTime(null)
  }

  const handleSelectDay = (key: string | null) => {
    setDayKey(key)
    setTime(null)
  }

  // Étape contexte = complète quand le schéma Zod valide (résumé non-vide ou
  // texte freeform suffisant). Le picker garantit déjà cette cohérence en interne.
  const contextValid = useMemo(() => {
    if (!context) return false
    return ConversationContextSchema.safeParse(context).success
  }, [context])

  // Label affiché dans le stepper et le recap pour l'étape 5.
  // - conversation → titre de la conversation choisie
  // - freeform → topicTag si présent, sinon début du texte tronqué
  const contextLabel = useMemo<string | null>(() => {
    if (!context) return null
    if (context.type === "conversation") return context.conversationTitle
    if (context.topicTag) return context.topicTag
    if (context.text.trim().length > 0) {
      const trimmed = context.text.trim().replace(/\s+/g, " ")
      return trimmed.length > 48 ? `${trimmed.slice(0, 45)}…` : trimmed
    }
    return null
  }, [context])

  // Steps + valeurs preview (affichées dans les section headers + stepper + recap)
  const steps = useMemo<Array<BookingStep & { id: SectionId; value: string | null }>>(
    () => [
      {
        id: "counselor",
        label: "Conseiller",
        complete: !!counselor,
        value: counselor?.name ?? null,
      },
      {
        id: "mode",
        label: "Format",
        complete: !!mode,
        value: mode === "visio" ? "Visioconférence" : mode === "presentiel" ? "Sur place" : null,
      },
      {
        id: "date",
        label: "Date",
        complete: !!day,
        value: day ? formatLongDate(day) : null,
      },
      { id: "time", label: "Créneau", complete: !!time, value: time },
      { id: "context", label: "Contexte", complete: contextValid, value: contextLabel },
    ],
    [counselor, mode, day, time, contextValid, contextLabel],
  )

  const completedCount = steps.filter((s) => s.complete).length
  const ready = completedCount === steps.length
  const missingSteps = steps.filter((s) => !s.complete).map((s) => s.label)

  // Auto-scroll vers la prochaine section incomplète quand on vient de cocher une étape.
  // Délai 250ms : laisse le user voir le feedback de sélection avant de scroller.
  // `prefers-reduced-motion` est respecté nativement par scrollIntoView smooth.
  // Cleanup obligatoire pour ne pas tenter un scroll après unmount (test/refresh).
  const prevCompletedRef = useRef(0)
  useEffect(() => {
    const prev = prevCompletedRef.current
    prevCompletedRef.current = completedCount

    if (completedCount <= prev) return
    const nextStep = steps.find((s) => !s.complete)
    if (!nextStep) return
    const target = sectionRefs.current[nextStep.id]
    if (!target) return

    const timeoutId = window.setTimeout(() => {
      try {
        target.scrollIntoView({ behavior: "smooth", block: "start" })
      } catch {
        // JSDOM / vieux navigateurs : fallback silencieux
      }
    }, 250)
    return () => window.clearTimeout(timeoutId)
  }, [completedCount, steps])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // Démonstration : la réservation n'est pas réellement bookable. Le bouton
    // submit est marqué disabled visuellement + aria, ce noop est une sécurité
    // supplémentaire au cas où un keyboard handler bypasse l'état disabled.
  }

  const handleReset = () => {
    setCounselorId(null)
    setMode(null)
    setDayKey(null)
    setTime(null)
    setContext(null)
    setConfirmed(false)
  }

  if (confirmed && counselor && mode && day && time && context && contextValid) {
    return (
      <BookingConfirmation
        counselor={counselor}
        mode={mode}
        day={day}
        time={time}
        context={context}
        onBack={handleReset}
      />
    )
  }

  const showRecap = !!counselorId

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-label="Formulaire de prise de rendez-vous"
      className="mx-auto w-full max-w-[1320px] px-6 py-6 sm:py-8"
    >
      <DemoBanner />

      {/* Page title — entry animation 0ms */}
      <header className="booking-enter mb-6 max-w-[720px]">
        <h1 className="font-heading text-[42px] font-bold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[52px]">
          Prendre rendez-vous
          <br />
          <span className="italic text-muted-foreground">
            avec un conseiller d&apos;orientation.
          </span>
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          Gratuit, confidentiel, et toujours avec un humain. En visio ou sur place — vous
          choisissez.
        </p>
      </header>

      {/* Stepper — entry +60ms */}
      <div className="booking-enter" style={{ animationDelay: "70ms" }}>
        <BookingStepper steps={steps} />
      </div>

      <div
        className={cn(
          "grid gap-6 transition-[grid-template-columns] duration-300 ease-out",
          showRecap ? "lg:grid-cols-[1fr_320px]" : "grid-cols-1",
        )}
      >
        {/* CENTER : steps */}
        <section className="flex min-w-0 flex-col gap-7">
          {/* 1 — Counselors — entry +120ms */}
          <div
            ref={(el) => {
              sectionRefs.current.counselor = el
            }}
            className="booking-enter scroll-mt-6"
            style={{ animationDelay: "140ms" }}
          >
            <SectionHeader
              index={1}
              title="Conseiller"
              hint={`${COUNSELORS.length} disponibles · faites défiler →`}
              done={steps[0].complete}
              value={steps[0].value}
            />
            {/* py vertical = breathing room pour absorber le lift hover (-translate-y-0.5)
                + le shadow halo des cards sélectionnées sans clipping par overflow-x-auto.
                mask-image = fade gauche/droite pour signaler la possibilité de scroll
                horizontal sans afficher de barre permanente (cohérent design crème). */}
            <div
              role="radiogroup"
              aria-label="Choix du conseiller"
              className="-ml-0.5 flex gap-3 overflow-x-auto pb-3 pl-0.5 pt-2 snap-x snap-mandatory [mask-image:linear-gradient(to_right,transparent_0,#000_24px,#000_calc(100%-24px),transparent_100%)]"
            >
              {COUNSELORS.map((c) => (
                <CounselorCard
                  key={c.id}
                  counselor={c}
                  selected={counselorId === c.id}
                  onSelect={() => handleSelectCounselor(counselorId === c.id ? null : c.id)}
                />
              ))}
            </div>
            <p className="mt-2.5 flex items-start gap-2.5 rounded-[12px] bg-soft px-3.5 py-2.5 text-[12.5px] leading-snug text-ink">
              <Shield aria-hidden="true" className="mt-0.5 size-[15px] shrink-0 text-primary" />
              <span>
                Tous les conseillers sont agréés par l&apos;Éducation nationale ou France Travail.
                Confidentialité garantie.
              </span>
            </p>
          </div>

          {/* 2 — Mode — entry +180ms */}
          <div
            ref={(el) => {
              sectionRefs.current.mode = el
            }}
            className="booking-enter scroll-mt-6"
            style={{ animationDelay: "210ms" }}
          >
            <SectionHeader
              index={2}
              title="Format"
              done={steps[1].complete}
              value={steps[1].value}
            />
            <div
              role="radiogroup"
              aria-label="Format du rendez-vous"
              className="grid gap-3 sm:grid-cols-2"
            >
              <ModeCard
                Icon={Video}
                title="En visio"
                sub="Depuis chez vous, lien Whereby envoyé par e-mail."
                meta="Recommandé · disponibilités plus larges"
                selected={mode === "visio"}
                onSelect={() => handleSelectMode(mode === "visio" ? null : "visio")}
              />
              <ModeCard
                Icon={Building2}
                title="Sur place"
                sub={counselor ? `Au ${counselor.org}` : "Dans un centre près de chez vous"}
                meta="Métro Voltaire · 15 min à pied"
                selected={mode === "presentiel"}
                onSelect={() => handleSelectMode(mode === "presentiel" ? null : "presentiel")}
              />
            </div>
          </div>

          {/* 3 — Date — entry +240ms */}
          <div
            ref={(el) => {
              sectionRefs.current.date = el
            }}
            className="booking-enter scroll-mt-6"
            style={{ animationDelay: "280ms" }}
          >
            <SectionHeader
              index={3}
              title="Date"
              hint="2 prochaines semaines"
              done={steps[2].complete}
              value={steps[2].value}
            />
            <DateStrip
              days={days}
              selectedKey={dayKey}
              hasSlotsForKey={(k) => slotsFor(counselorId, k, mode).length > 0}
              onSelect={handleSelectDay}
            />
          </div>

          {/* 4 — Time — entry +300ms */}
          <div
            ref={(el) => {
              sectionRefs.current.time = el
            }}
            className="booking-enter scroll-mt-6"
            style={{ animationDelay: "350ms" }}
          >
            <SectionHeader
              index={4}
              title="Créneau"
              done={steps[3].complete}
              value={steps[3].value}
            />
            {!day ? (
              <p className="rounded-[12px] border border-dashed border-border bg-paper px-4 py-7 text-center text-[13.5px] text-muted-foreground">
                Choisissez d&apos;abord une date pour voir les créneaux disponibles.
              </p>
            ) : slots.length === 0 ? (
              <p className="rounded-[12px] border border-border bg-paper px-4 py-7 text-center text-[13.5px] text-muted-foreground">
                Aucun créneau ce jour-là. Essayez un autre jour.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                <p className="text-[13px] capitalize text-muted-foreground">
                  {formatLongDate(day)} — {slots.length} créneaux
                </p>
                <TimeChips slots={slots} selected={time} onSelect={setTime} />
              </div>
            )}
          </div>

          {/* 5 — Contexte conseiller — entry +360ms */}
          <div
            ref={(el) => {
              sectionRefs.current.context = el
            }}
            className="booking-enter scroll-mt-6"
            style={{ animationDelay: "420ms" }}
          >
            <SectionHeader
              index={5}
              title="Contexte pour le conseiller"
              done={steps[4].complete}
              value={steps[4].value}
            />
            <ConversationContextPicker value={context} onChange={setContext} />
          </div>
        </section>

        {/* RIGHT : recap */}
        {showRecap && counselor && (
          <BookingRecap
            counselor={counselor}
            mode={mode}
            day={day}
            time={time}
            context={context}
            ready={ready}
            missingSteps={missingSteps}
            demoMode
          />
        )}
      </div>
    </form>
  )
}

/**
 * Banner annonçant explicitement que la page est une démonstration et que les
 * conseillers / créneaux affichés sont fictifs. Désamorce le risque de
 * tromperie utilisateur (lycéen qui essaierait de prendre un vrai RDV) et de
 * malentendu jury INRIA. Cohérent avec le pattern du callout warning de /llm
 * et du badge "Démo" de /demo.
 */
function DemoBanner() {
  return (
    <div
      role="note"
      aria-label="Information démonstration"
      className="booking-enter mb-5 flex items-start gap-3 rounded-[12px] border border-accent/35 bg-accent/10 px-4 py-3 text-[13.5px] leading-snug text-ink sm:items-center"
    >
      <span
        aria-hidden="true"
        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-accent/15 text-accent sm:mt-0"
      >
        <Info className="size-4 stroke-[2.2]" />
      </span>
      <p className="min-w-0">
        <strong className="font-semibold text-accent">Démonstration.</strong>{" "}
        Les conseillers, disponibilités et créneaux affichés sont fictifs — la page
        montre l&apos;expérience cible. Aucun rendez-vous n&apos;est réellement
        réservable depuis cette maquette.
      </p>
    </div>
  )
}

interface SectionHeaderProps {
  index: number
  title: string
  hint?: string
  /** Affiché à droite quand la section est remplie, en remplacement du hint */
  value?: string | null
  /** Active le style "complété" (couleur emerald + checkmark animé) */
  done?: boolean
}

function SectionHeader({ index, title, hint, value, done }: SectionHeaderProps) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.08em]">
        <span
          className={cn(
            "transition-colors duration-300",
            done ? "text-emerald-700" : "text-muted-foreground",
          )}
        >
          {index}
        </span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">{title}</span>
        {done && (
          <Check
            aria-hidden="true"
            className="ml-0.5 size-[13px] stroke-[3] text-emerald-700 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-50 motion-safe:duration-300"
          />
        )}
      </h2>
      {done && value ? (
        <p className="max-w-[55%] truncate text-[12.5px] font-medium text-ink motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-2 motion-safe:duration-300">
          {value}
        </p>
      ) : hint ? (
        <p className="text-[11.5px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

interface ModeCardProps {
  Icon: typeof Video
  title: string
  sub: string
  meta: string
  selected: boolean
  onSelect: () => void
}

function ModeCard({ Icon, title, sub, meta, selected, onSelect }: ModeCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex flex-col gap-2.5 rounded-[14px] border p-4 text-left transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        selected
          ? "border-primary bg-primary text-primary-foreground shadow-[0_10px_28px_-10px_rgba(31,63,181,0.45)]"
          : "border-border bg-paper text-ink hover:border-primary hover:shadow-[0_4px_12px_-4px_rgba(0,0,0,0.06)]",
      )}
    >
      <div className="flex items-center justify-between">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-9 items-center justify-center rounded-[10px]",
            selected ? "bg-primary-foreground/15 text-primary-foreground" : "bg-soft text-primary",
          )}
        >
          <Icon className="size-[18px]" />
        </span>
      </div>
      <p className="text-[15px] font-semibold leading-snug">{title}</p>
      <p
        className={cn(
          "text-[12.5px] leading-relaxed",
          selected ? "text-primary-foreground/85" : "text-muted-foreground",
        )}
      >
        {sub}
      </p>
      <p
        className={cn(
          "mt-auto pt-1.5 text-[11.5px] font-medium",
          selected ? "text-primary-foreground/75" : "text-muted-foreground",
        )}
      >
        {meta}
      </p>
    </button>
  )
}
