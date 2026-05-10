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
 * Hero éditorial — la signature visuelle de la page.
 *
 * Pas une card. Pas de border. Pas d'icône portail. Juste de la typographie
 * qui respire, un grand chiffre qui ancre l'œil, et une action claire.
 *
 * Mobile : layout vertical, le chiffre est centré et énorme.
 * Desktop : layout 2 colonnes. Texte à gauche, chiffre flottant à droite.
 *
 * Animation : un fade-up cascade au mount, désactivé si prefers-reduced-motion.
 */
export function EditorialHero({ event, today, firstName }: EditorialHeroProps) {
  const reduceMotion = useReducedMotion()
  const monthLabel = `${MONTHS_FR[today.getUTCMonth()]} ${today.getUTCFullYear()}.`

  if (!event) {
    return <EmptyHero today={today} firstName={firstName} reduceMotion={reduceMotion ?? false} />
  }

  return (
    <FullHero
      event={event}
      today={today}
      firstName={firstName}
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
    transition: { staggerChildren: 0.18, delayChildren: 0.1 },
  },
}

const ITEM: Variants = {
  hidden: { opacity: 0, y: 12, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
  },
}

const BIG_NUMBER: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.92 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] },
  },
}

interface FullHeroProps {
  event: CalendarEvent
  today: Date
  firstName?: string | null
  monthLabel: string
  reduceMotion: boolean
}

function FullHero({ event, today, monthLabel, reduceMotion }: FullHeroProps) {
  const active = isActive(event, today)
  const days = active ? getDaysUntilEnd(event, today) : getDaysUntilStart(event, today)
  const targetIso = active ? event.end : event.start
  const portalLabel = PORTAL_LABEL_INLINE[event.portal] ?? event.portal

  // Headline contextuelle selon urgence
  const headline = catchPhrase(days, active)

  // Sous-titre contextuel : "clôture le 31 mai" / "ouverture le 2 juin"
  const dateTagline = active
    ? `Clôture le ${formatAbsoluteFr(targetIso).replace(/ \d{4}$/, "")}.`
    : `Ouverture le ${formatAbsoluteFr(targetIso).replace(/ \d{4}$/, "")}.`

  // Numéro affiché — 0 → "Aujourd'hui", 1 → "Demain", sinon le chiffre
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
      className="grid gap-8 py-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12"
    >
      {/* Colonne gauche : eyebrow + headline + action + CTA */}
      <div className="flex flex-col gap-5 lg:gap-7">
        <motion.p
          variants={ITEM}
          className="font-heading text-[14.5px] italic tracking-[0.04em] text-muted-foreground"
        >
          {monthLabel}
        </motion.p>

        <motion.h1
          variants={ITEM}
          className="font-heading text-[34px] font-normal italic leading-[1.05] tracking-[-0.015em] text-ink sm:text-[44px] lg:text-[56px]"
        >
          {headline}
        </motion.h1>

        {/* Chiffre J-N — visible sur mobile (avant l'action) */}
        <motion.div
          variants={BIG_NUMBER}
          className="flex items-baseline gap-3 lg:hidden"
        >
          <span className="font-heading text-[88px] font-normal italic leading-none text-accent sm:text-[112px]">
            {numberDisplay.big}
          </span>
          {numberDisplay.unit && (
            <span className="font-heading text-[20px] italic text-muted-foreground sm:text-[24px]">
              {numberDisplay.unit}
            </span>
          )}
        </motion.div>

        <motion.div variants={ITEM} className="flex flex-col gap-1">
          <p className="font-heading text-[20px] italic leading-snug text-ink sm:text-[24px]">
            {event.title}
          </p>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            {dateTagline} {event.action.toLowerCase().endsWith(".") ? event.action : `${event.action}.`}
          </p>
        </motion.div>

        <motion.div variants={ITEM} className="pt-1">
          <a
            href={event.detailUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ouvrir sur ${portalLabel} (nouvel onglet)`}
            className="focus-ring-strong group/cta inline-flex items-center gap-2 text-[15px] font-semibold text-primary underline-offset-[5px] hover:underline"
          >
            <span aria-hidden="true">→</span>
            Ouvrir sur {portalLabel}
            <span aria-hidden="true" className="text-[12px] opacity-70">
              ↗
            </span>
          </a>
        </motion.div>

        {event.warning && (
          <motion.p
            variants={ITEM}
            className="mt-2 max-w-[520px] border-l-2 border-accent/40 pl-4 text-[13.5px] italic leading-relaxed text-muted-foreground"
          >
            {event.warning}
          </motion.p>
        )}
      </div>

      {/* Colonne droite : grand chiffre — visible desktop uniquement */}
      <motion.div
        variants={BIG_NUMBER}
        aria-hidden="true"
        className="hidden flex-col items-end justify-end leading-none lg:flex"
      >
        <span className="font-heading text-[180px] font-normal italic leading-[0.85] text-accent xl:text-[224px]">
          {numberDisplay.big}
        </span>
        {numberDisplay.unit && (
          <span className="font-heading -mt-1 pr-2 text-[28px] italic text-muted-foreground">
            {numberDisplay.unit}
          </span>
        )}
      </motion.div>
    </motion.section>
  )
}

interface EmptyHeroProps {
  today: Date
  firstName?: string | null
  reduceMotion: boolean
}

function EmptyHero({ today, firstName, reduceMotion }: EmptyHeroProps) {
  const monthLabel = `${MONTHS_FR[today.getUTCMonth()]} ${today.getUTCFullYear()}.`

  return (
    <motion.section
      initial={reduceMotion ? "visible" : "hidden"}
      animate="visible"
      variants={CONTAINER}
      aria-label="Pas d'échéance imminente"
      className="flex flex-col gap-5 py-6 sm:py-10"
    >
      <motion.p
        variants={ITEM}
        className="font-heading text-[14.5px] italic tracking-[0.04em] text-muted-foreground"
      >
        {monthLabel}
      </motion.p>
      <motion.h1
        variants={ITEM}
        className="font-heading text-[34px] font-normal italic leading-[1.1] tracking-[-0.015em] text-ink sm:text-[44px] lg:text-[52px]"
      >
        {firstName ? `Tu peux respirer, ${firstName}.` : "Tu peux respirer."}
      </motion.h1>
      <motion.p
        variants={ITEM}
        className="max-w-[540px] text-[15.5px] leading-relaxed text-muted-foreground"
      >
        Rien d&apos;urgent en ce moment. C&apos;est le bon moment pour explorer une formation
        ou poser une question à OrientAI.
      </motion.p>
    </motion.section>
  )
}

// ────────────────────────────────────────────────────────────────────────────

function catchPhrase(days: number, active: boolean): string {
  if (days <= 0) return "Aujourd'hui, ça compte."
  if (days === 1) return "Demain, ça se joue."
  if (active && days <= 7) return "Une seule chose compte cette semaine."
  if (!active && days <= 7) return "Une étape s'ouvre cette semaine."
  if (days <= 31) return "Une étape arrive ce mois-ci."
  return "Voilà ce qui se prépare."
}
