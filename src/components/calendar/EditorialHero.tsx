"use client"

import { motion, useReducedMotion, type Variants } from "motion/react"

import {
  formatAbsoluteFr,
  getDaysUntilEnd,
  getDaysUntilStart,
  isActive,
} from "@/lib/calendar/buckets"
import type { CalendarEvent, Portal } from "@/lib/calendar/timeline"

const PORTAL_LABEL_INLINE: Record<Portal, string> = {
  parcoursup: "Parcoursup",
  monmaster: "MonMaster",
  dse: "messervices.etudiant.gouv",
  cvec: "cvec.etudiant.gouv",
  caf: "caf.fr",
  ameli: "ameli.fr",
  etablissement: "ton établissement",
  etudiant_gouv: "etudiant.gouv",
}

const MONTHS_FR = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
]

interface EditorialHeroProps {
  event: CalendarEvent | null
  today: Date
  firstName?: string | null
}

/**
 * Hero — typo signature limitée au strict nécessaire.
 *
 * Instrument Serif italic est utilisée UNIQUEMENT sur :
 *   - le grand chiffre J-N (ancrage visuel)
 *   - la headline d'urgence ("Cette semaine, …")
 * Tout le reste passe en Inter sans-serif pour rester lisible et direct.
 *
 * Eyebrow "MAI 2026" en uppercase tracking — clair, factuel, pas littéraire.
 */
export function EditorialHero({ event, today, firstName }: EditorialHeroProps) {
  const reduceMotion = useReducedMotion()
  const monthLabel = `${MONTHS_FR[today.getUTCMonth()]} ${today.getUTCFullYear()}`

  if (!event) {
    return <EmptyHero firstName={firstName} reduceMotion={reduceMotion ?? false} monthLabel={monthLabel} />
  }

  return (
    <FullHero
      event={event}
      today={today}
      monthLabel={monthLabel}
      reduceMotion={reduceMotion ?? false}
    />
  )
}

// ────────────────────────────────────────────────────────────────────────────

const CONTAINER: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.16, delayChildren: 0.1 },
  },
}

const ITEM: Variants = {
  hidden: { opacity: 0, y: 10, filter: "blur(3px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
  },
}

const BIG_NUMBER: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.94 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
  },
}

interface FullHeroProps {
  event: CalendarEvent
  today: Date
  monthLabel: string
  reduceMotion: boolean
}

function FullHero({ event, today, monthLabel, reduceMotion }: FullHeroProps) {
  const active = isActive(event, today)
  const days = active ? getDaysUntilEnd(event, today) : getDaysUntilStart(event, today)
  const targetIso = active ? event.end : event.start
  const portalLabel = PORTAL_LABEL_INLINE[event.portal] ?? event.portal

  const headline = catchPhrase(days, active)

  const dateTagline = active
    ? `Clôture le ${formatAbsoluteFr(targetIso).replace(/ \d{4}$/, "")}.`
    : `Ouverture le ${formatAbsoluteFr(targetIso).replace(/ \d{4}$/, "")}.`

  const numberDisplay: { big: string; unit?: string } =
    days === 0
      ? { big: "Aujourd'hui" }
      : days === 1
        ? { big: "Demain" }
        : { big: String(days), unit: days > 1 ? "jours" : "jour" }

  return (
    <motion.section
      initial={reduceMotion ? "visible" : "hidden"}
      animate="visible"
      variants={CONTAINER}
      aria-label="Prochaine étape"
      className="grid gap-7 py-4 sm:py-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12"
    >
      <div className="flex flex-col gap-4 lg:gap-6">
        <motion.p
          variants={ITEM}
          className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
        >
          {monthLabel}
        </motion.p>

        <motion.h1
          variants={ITEM}
          className="font-heading text-[28px] font-normal italic leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px] lg:text-[44px]"
        >
          {headline}
        </motion.h1>

        {/* Chiffre J-N — visible sur mobile (avant l'action) */}
        <motion.div
          variants={BIG_NUMBER}
          className="flex items-baseline gap-3 lg:hidden"
        >
          <span className="font-heading text-[72px] font-normal italic leading-none text-accent sm:text-[88px]">
            {numberDisplay.big}
          </span>
          {numberDisplay.unit && (
            <span className="text-[18px] font-medium text-muted-foreground sm:text-[20px]">
              {numberDisplay.unit}
            </span>
          )}
        </motion.div>

        <motion.div variants={ITEM} className="flex flex-col gap-1">
          <p className="text-[17px] font-semibold leading-snug text-ink sm:text-[19px]">
            {event.title}
          </p>
          <p className="text-[14.5px] leading-relaxed text-muted-foreground">
            {dateTagline}{" "}
            {event.action.toLowerCase().endsWith(".") ? event.action : `${event.action}.`}
          </p>
        </motion.div>

        <motion.div variants={ITEM} className="pt-1">
          <a
            href={event.detailUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ouvrir sur ${portalLabel} (nouvel onglet)`}
            className="focus-ring-strong inline-flex items-center gap-2 text-[14.5px] font-semibold text-primary underline-offset-[5px] hover:underline"
          >
            <span aria-hidden="true">→</span>
            Ouvrir sur {portalLabel}
            <span aria-hidden="true" className="text-[11px] opacity-70">
              ↗
            </span>
          </a>
        </motion.div>
      </div>

      {/* Colonne droite : grand chiffre — visible desktop uniquement */}
      <motion.div
        variants={BIG_NUMBER}
        aria-hidden="true"
        className="hidden flex-col items-end justify-end leading-none lg:flex"
      >
        <span className="font-heading text-[140px] font-normal italic leading-[0.85] text-accent xl:text-[160px]">
          {numberDisplay.big}
        </span>
        {numberDisplay.unit && (
          <span className="-mt-1 pr-2 text-[20px] font-medium text-muted-foreground">
            {numberDisplay.unit}
          </span>
        )}
      </motion.div>
    </motion.section>
  )
}

interface EmptyHeroProps {
  monthLabel: string
  firstName?: string | null
  reduceMotion: boolean
}

function EmptyHero({ monthLabel, firstName, reduceMotion }: EmptyHeroProps) {
  return (
    <motion.section
      initial={reduceMotion ? "visible" : "hidden"}
      animate="visible"
      variants={CONTAINER}
      aria-label="Pas d'échéance imminente"
      className="flex flex-col gap-4 py-4 sm:py-8"
    >
      <motion.p
        variants={ITEM}
        className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
      >
        {monthLabel}
      </motion.p>
      <motion.h1
        variants={ITEM}
        className="font-heading text-[28px] font-normal italic leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px] lg:text-[44px]"
      >
        {firstName ? `Tu peux respirer, ${firstName}.` : "Tu peux respirer."}
      </motion.h1>
      <motion.p
        variants={ITEM}
        className="max-w-[540px] text-[15px] leading-relaxed text-muted-foreground"
      >
        Rien d&apos;urgent en ce moment. C&apos;est le bon moment pour explorer une formation
        ou poser une question à OrientAI.
      </motion.p>
    </motion.section>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// Headlines courtes et directes — pas littéraires.

function catchPhrase(days: number, active: boolean): string {
  if (days <= 0 && active) return "Aujourd'hui, c'est le jour."
  if (days === 1 && active) return "Demain, dernière chance."
  if (days <= 7 && active) return "Cette semaine, action prioritaire."
  if (days <= 7 && !active) return "Cette semaine, ça démarre."
  if (days <= 31) return "Ce mois-ci, à préparer."
  return "Bientôt, à anticiper."
}
