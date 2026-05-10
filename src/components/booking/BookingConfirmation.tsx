"use client"

import {
  Building2,
  Calendar,
  Check,
  Compass,
  MessageSquare,
  Sparkles,
  Video,
} from "lucide-react"

import { useProfile } from "@/contexts/profile-context"
import { type ConversationContext } from "@/lib/booking/schemas"
import {
  type BookingDay,
  type BookingMode,
  type Counselor,
  formatLongDate,
} from "@/lib/booking/seeds"

import { Avatar } from "./Avatar"

interface BookingConfirmationProps {
  counselor: Counselor
  mode: BookingMode
  day: BookingDay
  time: string
  context: ConversationContext
  onBack: () => void
}

/**
 * Génère un fichier .ics conforme RFC 5545 pour ajout au calendrier.
 * Format UTC (toISOString → "Z") = compatible Google Cal / Outlook / Apple Cal.
 */
function buildIcs(opts: {
  title: string
  description: string
  start: Date
  durationMinutes: number
  location: string
}): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
  const end = new Date(opts.start.getTime() + opts.durationMinutes * 60_000)
  const escape = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n")
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//OrientAI//Booking//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${Date.now()}-${Math.random().toString(36).slice(2)}@orientai.gouv.fr`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(opts.start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${escape(opts.title)}`,
    `DESCRIPTION:${escape(opts.description)}`,
    `LOCATION:${escape(opts.location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n")
}

function downloadIcs(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function describeContext(context: ConversationContext): {
  shortLabel: string
  longText: string
} {
  if (context.type === "conversation") {
    return {
      shortLabel: context.conversationTitle,
      longText: context.summary,
    }
  }
  return {
    shortLabel: context.topicTag ?? "Échange libre",
    longText: context.text,
  }
}

export function BookingConfirmation({
  counselor,
  mode,
  day,
  time,
  context,
  onBack,
}: BookingConfirmationProps) {
  const { profile } = useProfile()
  const firstName = profile?.firstName ?? "vous"
  const { shortLabel, longText } = describeContext(context)
  const isConversationContext = context.type === "conversation"

  const handleAddToCalendar = () => {
    // day.isoKey = "YYYY-MM-DD", time = "HH:MM" (heure locale Paris)
    const start = new Date(`${day.isoKey}T${time}:00`)
    const ics = buildIcs({
      title: `Rendez-vous orientation avec ${counselor.name}`,
      description: `Sujet : ${shortLabel}\n\n${
        isConversationContext ? "Résumé transmis au conseiller :\n" : "Notes :\n"
      }${longText}\n\nFormat : ${
        mode === "visio" ? "Visioconférence (lien envoyé par e-mail)" : `Sur place — ${counselor.org}`
      }\n\nConseiller : ${counselor.name} (${counselor.title})`,
      start,
      durationMinutes: 45,
      location: mode === "visio" ? "Visioconférence" : counselor.org,
    })
    downloadIcs(`rendez-vous-orientai-${day.isoKey}.ics`, ics)
  }

  return (
    <div className="mx-auto flex max-w-[640px] flex-col items-center gap-4 px-6 py-16 text-center motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-500">
      {/* Check halo primary — bg blue + ring concentriques + glow */}
      <div
        aria-hidden="true"
        className="relative flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_0_8px_rgba(31,63,181,0.10),0_0_0_16px_rgba(31,63,181,0.05),0_12px_30px_-6px_rgba(31,63,181,0.45)] motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-500"
      >
        <Check className="size-7 stroke-[2.4]" />
      </div>

      <h1 className="font-heading text-[36px] font-normal italic leading-[1.1] tracking-[-0.02em] text-ink motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700 motion-safe:delay-150">
        C&apos;est confirmé.
      </h1>

      <p className="max-w-[480px] text-[15.5px] leading-relaxed text-muted-foreground motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700 motion-safe:delay-200">
        {firstName === "vous" ? "Votre" : `${firstName}, votre`} rendez-vous avec{" "}
        <strong className="text-ink">{counselor.name}</strong> est programmé pour le{" "}
        <strong className="text-ink">
          {formatLongDate(day)} à {time}
        </strong>
        .
      </p>

      <div className="w-full rounded-[14px] border border-border bg-paper p-5 text-left shadow-[0_4px_16px_-6px_rgba(0,0,0,0.06)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500 motion-safe:delay-300">
        <div className="flex items-center gap-3">
          <Avatar initials={counselor.initials} tone={counselor.tone} size={40} />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold">{counselor.name}</p>
            <p className="truncate text-[12.5px] text-muted-foreground">{counselor.title}</p>
          </div>
        </div>

        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-2 border-t border-border pt-3 text-[13.5px]">
          <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Calendar aria-hidden="true" className="size-[14px]" />
            Date
          </dt>
          <dd className="text-ink">
            {formatLongDate(day)} · {time}
          </dd>

          <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
            {mode === "visio" ? (
              <Video aria-hidden="true" className="size-[14px]" />
            ) : (
              <Building2 aria-hidden="true" className="size-[14px]" />
            )}
            Format
          </dt>
          <dd className="text-ink">
            {mode === "visio"
              ? "Visioconférence (lien envoyé par e-mail)"
              : `Sur place — ${counselor.org}`}
          </dd>

          <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Compass aria-hidden="true" className="size-[14px]" />
            Contexte
          </dt>
          <dd className="text-ink">{shortLabel}</dd>
        </dl>

        {/* Résumé/note transmis(e) au conseiller */}
        <div className="mt-3 flex flex-col gap-1.5 border-t border-border pt-3">
          <p className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
            {isConversationContext ? (
              <Sparkles aria-hidden="true" className="size-[12px] text-primary" />
            ) : (
              <MessageSquare aria-hidden="true" className="size-[12px] text-primary" />
            )}
            Transmis au conseiller
          </p>
          <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink">
            {longText}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2.5 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500 motion-safe:delay-500">
        <button
          type="button"
          onClick={handleAddToCalendar}
          className="inline-flex items-center gap-2 rounded-[10px] border border-border bg-paper px-4 py-2.5 text-[13.5px] font-medium text-ink transition-colors hover:border-ink/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <Calendar aria-hidden="true" className="size-[14px]" />
          Ajouter à mon agenda
        </button>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-[10px] border border-transparent bg-ink px-4 py-2.5 text-[13.5px] font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          Retour à l&apos;accueil
        </button>
      </div>

      <p className="text-[12px] text-muted-foreground">
        Un e-mail de confirmation a été envoyé.
      </p>
    </div>
  )
}
