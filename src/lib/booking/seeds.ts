/**
 * Seeds booking — données mock pour la page /rendez-vous (MVP démo INRIA).
 * Pas de backend : les conseillers, créneaux et confirmations sont locaux.
 * Coordination future avec Claudette (Sprint+1) pour intégration réelle.
 */

export type BookingMode = "visio" | "presentiel"

export interface Counselor {
  id: string
  name: string
  title: string
  org: string
  tags: readonly string[]
  note: string
  rating: number
  sessions: number
  initials: string
  /** Couleur d'avatar (hex) — palette Direction A */
  tone: string
}

export const COUNSELORS: readonly Counselor[] = [
  {
    id: "cl",
    name: "Claire Lefèvre",
    title: "Conseillère d'orientation",
    org: "CIO Paris 11ᵉ",
    tags: ["Parcoursup", "Voies générales", "Prépa"],
    note: "Spécialiste lycéens · 12 ans d'expérience",
    rating: 4.9,
    sessions: 312,
    initials: "CL",
    tone: "#E55A3C",
  },
  {
    id: "mn",
    name: "Mehdi Naceri",
    title: "Psychologue de l'Éducation nationale",
    org: "Académie de Versailles",
    tags: ["Réorientation", "Bilan", "Master"],
    note: "Approche bilan de compétences",
    rating: 4.8,
    sessions: 198,
    initials: "MN",
    tone: "#1F3FB5",
  },
  {
    id: "ar",
    name: "Anne Rousseau",
    title: "Conseillère France Travail",
    org: "Agence Paris 13ᵉ",
    tags: ["Reconversion", "Premier emploi", "Alternance"],
    note: "Métiers de la transition · numérique",
    rating: 4.9,
    sessions: 421,
    initials: "AR",
    tone: "#16513A",
  },
  {
    id: "jb",
    name: "Julien Bertrand",
    title: "Conseiller PsyEN",
    org: "CIO Lyon 3ᵉ",
    tags: ["BUT", "BTS", "Apprentissage"],
    note: "Expert voies technologiques et professionnelles",
    rating: 4.7,
    sessions: 256,
    initials: "JB",
    tone: "#0E2A47",
  },
  {
    id: "sd",
    name: "Sophie Delcour",
    title: "Coach en bilan de compétences",
    org: "CIBC Île-de-France",
    tags: ["Bilan", "Reconversion", "40+"],
    note: "Accompagnement personnalisé 12 semaines",
    rating: 5.0,
    sessions: 142,
    initials: "SD",
    tone: "#C8A96A",
  },
  {
    id: "kt",
    name: "Karim Tahiri",
    title: "Conseiller Mission Locale",
    org: "ML Marseille Centre",
    tags: ["16-25 ans", "NEET", "Insertion"],
    note: "Spécialiste jeunes en recherche de voie",
    rating: 4.8,
    sessions: 389,
    initials: "KT",
    tone: "#16513A",
  },
  {
    id: "ev",
    name: "Émilie Vasseur",
    title: "Conseillère internationale",
    org: "Campus France",
    tags: ["Études à l'étranger", "Erasmus+", "Visa"],
    note: "Mobilité EU, USA, Canada, Asie",
    rating: 4.9,
    sessions: 217,
    initials: "EV",
    tone: "#1F3FB5",
  },
] as const

export const TOPICS: readonly string[] = [
  "Choix d'études après le bac",
  "Stratégie Parcoursup",
  "Réorientation en cours d'année",
  "Recherche d'alternance",
  "Bilan d'orientation",
  "Reconversion professionnelle",
  "Autre sujet",
] as const

const ALL_SLOTS: readonly string[] = [
  "09:00", "09:30",
  "10:00", "10:30",
  "11:00", "11:30",
  "14:00", "14:30",
  "15:00", "15:30",
  "16:00", "16:30",
  "17:00",
] as const

export const WD_SHORT = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."] as const
export const WD_FULL = [
  "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche",
] as const
export const MO_SHORT = [
  "janv.", "févr.", "mars", "avr.", "mai", "juin",
  "juil.", "août", "sept.", "oct.", "nov.", "déc.",
] as const
export const MO_FULL = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
] as const

export interface BookingDay {
  date: Date
  /** Indice jour de la semaine (0=lundi, 6=dimanche) */
  weekday: number
  isoKey: string
}

/**
 * Génère 14 jours ouvrés à partir de `start`, en sautant les dimanches.
 */
export function buildDays(start: Date): BookingDay[] {
  const out: BookingDay[] = []
  const d0 = new Date(start)
  d0.setHours(0, 0, 0, 0)
  for (let i = 0; i < 21 && out.length < 14; i++) {
    const d = new Date(d0)
    d.setDate(d0.getDate() + i)
    const wd = (d.getDay() + 6) % 7
    if (wd === 6) continue // skip dimanche
    out.push({ date: d, weekday: wd, isoKey: d.toISOString().slice(0, 10) })
  }
  return out
}

/**
 * Renvoie une liste de créneaux pseudo-aléatoires mais déterministes pour
 * un couple (counselor, jour, mode). Hash simple, 4-8 créneaux par jour.
 */
export function slotsFor(
  counselorId: string | null,
  isoKey: string | null,
  mode: BookingMode | null,
): string[] {
  if (!counselorId || !isoKey || !mode) return []
  const seed = `${counselorId}|${isoKey}|${mode}`
  let h = 0
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0
  }
  const count = 4 + (h % 5)
  const taken = new Set<string>()
  let cur = h
  while (taken.size < count) {
    cur = (cur * 1103515245 + 12345) >>> 0
    const idx = cur % ALL_SLOTS.length
    taken.add(ALL_SLOTS[idx])
  }
  return ALL_SLOTS.filter((s) => taken.has(s))
}

export function formatLongDate(day: BookingDay): string {
  return `${WD_FULL[day.weekday]} ${day.date.getDate()} ${MO_FULL[day.date.getMonth()]}`
}
