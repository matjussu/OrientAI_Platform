/**
 * Helpers purs pour la page /calendrier.
 *
 * Tout est testable en isolation — aucun accès localStorage, fetch, ni date "live".
 * Le `today` est toujours injecté en paramètre (permet de tester n'importe quelle
 * fenêtre temporelle déterministe).
 */

import type {
  CalendarAudience,
  CalendarEvent,
  CrossFlowWarning,
  EtudiantSubcase,
} from "./timeline"

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * Parse "YYYY-MM-DD" en Date UTC à minuit (évite les sauts d'heure d'été).
 * Toutes les comparaisons de jours s'appuient sur cette base UTC stable.
 */
function parseDay(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1))
}

/**
 * Normalise une Date à minuit UTC (drop l'heure locale du moment courant).
 */
function startOfDayUTC(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

/**
 * Nombre de jours (entiers, signés) entre `today` et `target`.
 * Positif = `target` dans le futur. Négatif = `target` dans le passé.
 */
export function daysBetween(today: Date, target: Date): number {
  const a = startOfDayUTC(today).getTime()
  const b = startOfDayUTC(target).getTime()
  return Math.round((b - a) / MS_PER_DAY)
}

/**
 * Jours jusqu'à la deadline (`end`) d'un événement.
 * - Positif = futur
 * - 0 = aujourd'hui (date butoir = today)
 * - Négatif = passé (l'événement est terminé)
 */
export function getDaysUntilEnd(event: CalendarEvent, today: Date): number {
  return daysBetween(today, parseDay(event.end))
}

/**
 * Jours jusqu'à l'ouverture (`start`) d'un événement.
 */
export function getDaysUntilStart(event: CalendarEvent, today: Date): number {
  return daysBetween(today, parseDay(event.start))
}

/**
 * Un événement est "actif" (en cours) si today ∈ [start, end].
 */
export function isActive(event: CalendarEvent, today: Date): boolean {
  const startD = getDaysUntilStart(event, today)
  const endD = getDaysUntilEnd(event, today)
  return startD <= 0 && endD >= 0
}

/**
 * Filtrage strict par audience + sous-cas étudiant.
 * - Lycéen → events dont `audiences` inclut "lyceen"
 * - Étudiant + sous-cas X → events dont `audiences` inclut "etudiant" ET
 *   (etudiantSubcase est absent OU contient X)
 */
export function filterByAudience(
  events: readonly CalendarEvent[],
  audience: CalendarAudience,
  etudiantSubcase?: EtudiantSubcase,
): CalendarEvent[] {
  return events.filter((ev) => {
    if (!ev.audiences.includes(audience)) return false
    if (audience === "etudiant" && etudiantSubcase && ev.etudiantSubcase) {
      return ev.etudiantSubcase.includes(etudiantSubcase)
    }
    return true
  })
}

export interface CalendarBuckets {
  thisWeek: CalendarEvent[]
  thisMonth: CalendarEvent[]
  later: CalendarEvent[]
  done: CalendarEvent[]
}

/**
 * Range les événements en 4 buckets selon la proximité de leur deadline (`end`).
 *
 * Règles :
 * - `done` : event.end < today (révolu). Exclu de la timeline visible.
 * - `thisWeek` : actif (start ≤ today ≤ end) ET end-today ≤ 7,
 *   OU upcoming avec start-today ≤ 7.
 * - `thisMonth` : 7 < days ≤ 31 (jusqu'à fin du mois suivant approximativement).
 * - `later` : > 31 jours.
 *
 * Tri interne : par `end` croissant (le plus urgent en haut de chaque bucket).
 */
export function bucketize(
  events: readonly CalendarEvent[],
  audience: CalendarAudience,
  today: Date,
  etudiantSubcase?: EtudiantSubcase,
): CalendarBuckets {
  const filtered = filterByAudience(events, audience, etudiantSubcase)
  const buckets: CalendarBuckets = { thisWeek: [], thisMonth: [], later: [], done: [] }

  for (const ev of filtered) {
    const endD = getDaysUntilEnd(ev, today)
    if (endD < 0) {
      buckets.done.push(ev)
      continue
    }
    const active = isActive(ev, today)
    const referenceDays = active ? endD : getDaysUntilStart(ev, today)

    if (referenceDays <= 7) {
      buckets.thisWeek.push(ev)
    } else if (referenceDays <= 31) {
      buckets.thisMonth.push(ev)
    } else {
      buckets.later.push(ev)
    }
  }

  const byEnd = (a: CalendarEvent, b: CalendarEvent) =>
    parseDay(a.end).getTime() - parseDay(b.end).getTime()
  buckets.thisWeek.sort(byEnd)
  buckets.thisMonth.sort(byEnd)
  buckets.later.sort(byEnd)
  buckets.done.sort(byEnd)

  return buckets
}

/**
 * Retourne l'événement à mettre en avant en hero "Prochaine échéance".
 *
 * Stratégie :
 * 1. Priorité absolue : événement actif avec criticité `blocking` qui finit le plus tôt.
 * 2. Sinon : événement upcoming le plus proche dans le temps (par `start`).
 * 3. Sinon : `null` (rien d'urgent — affichage fallback côté UI).
 */
export function getNextEvent(
  events: readonly CalendarEvent[],
  audience: CalendarAudience,
  today: Date,
  etudiantSubcase?: EtudiantSubcase,
): CalendarEvent | null {
  const filtered = filterByAudience(events, audience, etudiantSubcase).filter(
    (ev) => getDaysUntilEnd(ev, today) >= 0,
  )
  if (filtered.length === 0) return null

  const blockingActive = filtered.filter(
    (ev) => ev.criticality === "blocking" && isActive(ev, today),
  )
  if (blockingActive.length > 0) {
    return blockingActive.sort(
      (a, b) => parseDay(a.end).getTime() - parseDay(b.end).getTime(),
    )[0]
  }

  return filtered.sort((a, b) => {
    const aRef = isActive(a, today)
      ? parseDay(a.end).getTime()
      : parseDay(a.start).getTime()
    const bRef = isActive(b, today)
      ? parseDay(b.end).getTime()
      : parseDay(b.start).getTime()
    return aRef - bRef
  })[0]
}

/**
 * Filtre les warnings cross-flow actifs aujourd'hui pour l'audience.
 */
export function activeCrossFlowWarnings(
  warnings: readonly CrossFlowWarning[],
  audience: CalendarAudience,
  today: Date,
): CrossFlowWarning[] {
  return warnings.filter((w) => {
    if (!w.audiences.includes(audience)) return false
    const startD = daysBetween(today, parseDay(w.start))
    const endD = daysBetween(today, parseDay(w.end))
    return startD <= 0 && endD >= 0
  })
}

/**
 * Format français relatif à `today`.
 * - 0 = "Aujourd'hui"
 * - 1 = "Demain"
 * - -1 = "Hier"
 * - 2-7 = "Dans N jours" / "Il y a N jours"
 * - 8+ = "Le 12 mars" (date absolue, mois en lettres)
 */
const MONTH_FR = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
]

export function formatRelativeFr(days: number, isoDate?: string): string {
  if (days === 0) return "Aujourd'hui"
  if (days === 1) return "Demain"
  if (days === -1) return "Hier"
  if (days >= 2 && days <= 7) return `Dans ${days} jours`
  if (days <= -2 && days >= -7) return `Il y a ${Math.abs(days)} jours`

  if (isoDate) {
    const d = parseDay(isoDate)
    return `Le ${d.getUTCDate()} ${MONTH_FR[d.getUTCMonth()]}`
  }
  return days > 0 ? `Dans ${days} jours` : `Il y a ${Math.abs(days)} jours`
}

/**
 * Format date absolue longue : "12 mars 2026".
 */
export function formatAbsoluteFr(isoDate: string): string {
  const d = parseDay(isoDate)
  return `${d.getUTCDate()} ${MONTH_FR[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

/**
 * Format court "DD mois" sans année (ex: "31 mai", "1 avril").
 * Utilisé dans la status line fusionnée — l'année est implicite.
 */
function formatShortDateFr(isoDate: string): string {
  const d = parseDay(isoDate)
  return `${d.getUTCDate()} ${MONTH_FR[d.getUTCMonth()]}`
}

/**
 * Status line unifiée pour un événement.
 *
 * Remplace l'ancien triple affichage (`EN COURS · CLOTURE` / `Dans 3 jours` /
 * `1er avril 2026`) par une seule phrase naturelle. Réduit la charge cognitive
 * tout en gardant la double information urgence + date absolue.
 *
 * Cas couverts (l'ordre du switch reflète la criticité décroissante) :
 *   - en cours, deadline aujourd'hui   → "Clôture aujourd'hui"
 *   - en cours, deadline demain        → "Clôture demain"
 *   - en cours, deadline ≤ 7 jours     → "Clôture dans N jours · 31 mai"
 *   - en cours, deadline plus loin     → "Ouvert jusqu'au 31 mai"
 *   - upcoming, ouverture aujourd'hui  → "S'ouvre aujourd'hui"
 *   - upcoming, ouverture demain       → "S'ouvre demain"
 *   - upcoming, ouverture ≤ 7 jours    → "S'ouvre dans N jours · 2 juin"
 *   - upcoming, ouverture plus loin    → "S'ouvre le 2 juin"
 */
export function formatStatusLine(event: CalendarEvent, today: Date): string {
  const startD = getDaysUntilStart(event, today)
  const endD = getDaysUntilEnd(event, today)
  const active = isActive(event, today)

  if (active) {
    if (endD === 0) return "Clôture aujourd'hui"
    if (endD === 1) return "Clôture demain"
    if (endD <= 7) return `Clôture dans ${endD} jours · ${formatShortDateFr(event.end)}`
    return `Ouvert jusqu'au ${formatShortDateFr(event.end)}`
  }

  if (startD === 0) return "S'ouvre aujourd'hui"
  if (startD === 1) return "S'ouvre demain"
  if (startD <= 7) return `S'ouvre dans ${startD} jours · ${formatShortDateFr(event.start)}`
  return `S'ouvre le ${formatShortDateFr(event.start)}`
}
