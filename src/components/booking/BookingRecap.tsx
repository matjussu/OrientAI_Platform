"use client"

import {
  ArrowRight,
  Building2,
  Calendar,
  Clock,
  Compass,
  Mail,
  MessageSquare,
  Phone,
  Sparkles,
  Video,
} from "lucide-react"

import { type ConversationContext } from "@/lib/booking/schemas"
import {
  type BookingDay,
  type BookingMode,
  type Counselor,
  formatLongDate,
} from "@/lib/booking/seeds"
import { cn } from "@/lib/utils"

import { Avatar } from "./Avatar"

interface BookingRecapProps {
  counselor: Counselor
  mode: BookingMode | null
  day: BookingDay | null
  time: string | null
  context: ConversationContext | null
  ready: boolean
  /** Labels des étapes encore à remplir (ex: ["Format", "Date"]) */
  missingSteps: string[]
  /**
   * Mode démonstration : conseillers fictifs, RDV non réellement réservable.
   * Force le bouton submit en disabled + change label & hint. Cohérent avec le
   * DemoBanner affiché en tête de page (cf booking-client.tsx).
   */
  demoMode?: boolean
}

export function BookingRecap({
  counselor,
  mode,
  day,
  time,
  context,
  ready,
  missingSteps,
  demoMode = false,
}: BookingRecapProps) {
  const contextLabel =
    context?.type === "conversation"
      ? context.conversationTitle
      : context?.type === "freeform"
        ? context.topicTag ?? truncate(context.text, 48)
        : null

  return (
    <aside
      className="sticky top-6 flex animate-in flex-col gap-3 motion-safe:slide-in-from-right-6 motion-safe:duration-500"
      aria-label="Récapitulatif du rendez-vous"
    >
      <div className="flex flex-col gap-3.5 rounded-[14px] border border-border bg-paper p-5">
        <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
          Récapitulatif
        </p>

        {/* Counselor */}
        <div className="flex items-center gap-3">
          <Avatar initials={counselor.initials} tone={counselor.tone} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold">{counselor.name}</p>
            <p className="truncate text-[12px] text-muted-foreground">{counselor.title}</p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-border pt-3 text-[13px]">
          <RecapRow
            Icon={mode === "presentiel" ? Building2 : Video}
            label="Format"
            value={
              mode === "visio"
                ? "Visioconférence"
                : mode === "presentiel"
                  ? "Sur place"
                  : null
            }
          />
          <RecapRow
            Icon={Calendar}
            label="Date & créneau"
            value={day && time ? `${formatLongDate(day)} · ${time}` : null}
          />
          <RecapRow Icon={Clock} label="Durée" value="45 minutes" />
          <RecapRow
            Icon={context?.type === "conversation" ? Sparkles : Compass}
            label="Contexte"
            value={contextLabel}
          />
        </div>

        {/* Aperçu du résumé pour conseiller — visible quand conversation choisie */}
        {context?.type === "conversation" && context.summary.length > 0 && (
          <div className="flex flex-col gap-1.5 rounded-[10px] bg-soft p-3 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
              <MessageSquare aria-hidden="true" className="size-[12px] text-primary" />
              Transmis au conseiller
            </p>
            <p className="line-clamp-3 text-[12.5px] leading-snug text-ink">
              {context.summary}
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={!ready || demoMode}
          aria-disabled={demoMode || !ready}
          title={demoMode ? "Démonstration · Réservation non disponible" : undefined}
          className={cn(
            "mt-1 inline-flex items-center justify-center gap-2 rounded-[10px] px-4 py-3 text-[14px] font-semibold transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            ready && !demoMode
              ? "bg-primary text-primary-foreground hover:opacity-95 active:scale-[0.99]"
              : "cursor-not-allowed bg-soft text-muted-foreground",
          )}
        >
          {demoMode ? "Démonstration — non réservable" : "Confirmer le rendez-vous"}
          {!demoMode && <ArrowRight aria-hidden="true" className="size-[15px] stroke-[2]" />}
        </button>

        {demoMode ? (
          <p className="text-center text-[11.5px] leading-snug text-muted-foreground">
            Cette page montre l&apos;expérience cible. Le bouton est volontairement
            désactivé.
          </p>
        ) : ready ? (
          <p className="text-center text-[11.5px] leading-snug text-muted-foreground">
            Annulation gratuite jusqu&apos;à 12h avant le rendez-vous.
          </p>
        ) : (
          <p className="text-center text-[11.5px] leading-snug text-muted-foreground">
            Encore {missingSteps.length} étape{missingSteps.length > 1 ? "s" : ""}{" "}
            <span className="text-ink/70">·</span>{" "}
            <span className="font-medium text-ink/80">
              {missingSteps.join(" · ")}
            </span>
          </p>
        )}
      </div>

      {/* Contact fallback */}
      <div className="rounded-[12px] border border-border bg-soft p-3.5 text-[12.5px] leading-relaxed text-ink">
        <p className="font-semibold">Besoin d&apos;aide pour réserver&nbsp;?</p>
        <p className="mt-0.5 mb-2 text-muted-foreground">
          Notre équipe répond du lundi au vendredi, 9h–18h.
        </p>
        <ul className="flex flex-col gap-1.5">
          <li>
            <a
              href="tel:+33800000000"
              className="focus-ring-strong inline-flex items-center gap-2 rounded-sm text-ink hover:underline"
            >
              <Phone aria-hidden="true" className="size-[13px] text-primary" />
              0 800 OrientAI <span className="text-muted-foreground">(gratuit)</span>
            </a>
          </li>
          <li>
            <a
              href="mailto:aide@orientai.gouv.fr"
              className="focus-ring-strong inline-flex items-center gap-2 rounded-sm text-ink hover:underline"
            >
              <Mail aria-hidden="true" className="size-[13px] text-primary" />
              aide@orientai.gouv.fr
            </a>
          </li>
        </ul>
      </div>
    </aside>
  )
}

function RecapRow({
  Icon,
  label,
  value,
}: {
  Icon: typeof Calendar
  label: string
  value: string | null
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-soft text-primary"
      >
        <Icon className="size-[14px]" />
      </span>
      <div className="min-w-0">
        <p className="text-[11.5px] text-muted-foreground">{label}</p>
        <p className={cn("font-medium truncate", value ? "text-ink" : "text-muted-foreground/70")}>
          {value ?? "À choisir"}
        </p>
      </div>
    </div>
  )
}

function truncate(value: string, max: number): string {
  const trimmed = value.trim().replace(/\s+/g, " ")
  return trimmed.length > max ? `${trimmed.slice(0, max - 1)}…` : trimmed
}
