/**
 * Créneaux de l'équipe pour les échanges en visio (Rendez-vous, sous-lot 3c).
 *
 * SOURCE PROVISOIRE : l'outil d'agenda réel est à choisir (Matteo 12674 ; options et recommandation dans
 * ~/projets/_orientai-ref/clairiere-lot3-3c/options-outil-agenda-2026-10-15.md). L'interface ne connaît que
 * ServiceCreneaux : l'outil réel le remplacera (appels à une route serveur, jetons côté serveur) sans toucher à la page.
 * La grille est décidée (Matteo 12755, 15/10) : du lundi au vendredi, 17 h 30, 18 h 00 et 18 h 30, au moins 24 h à
 * l'avance, deux semaines proposées. L'implémentation ci-dessous est FICTIVE : elle applique la grille, marque complet le
 * deuxième jour proposé (le vendredi 12 de l'atelier) et ne réserve rien chez personne.
 */
export type IdPersonne = "ella" | "matteo"

export interface Personne {
  id: IdPersonne
  prenom: "Ella" | "Matteo"
  role: string
  initiale: string
  couleur: string
}

/** Personnes de l'atelier (écran 8.4 : nom, rôle, couleur de la pastille). */
export const PERSONNES: readonly Personne[] = [
  { id: "ella", prenom: "Ella", role: "Cofondatrice de Clairière", initiale: "E", couleur: "#5E8A5A" },
  { id: "matteo", prenom: "Matteo", role: "Cofondateur de Clairière", initiale: "M", couleur: "#7A5410" },
]

export const DUREE_MINUTES = 20

export interface Jour {
  /** AAAA-MM-JJ */
  date: string
  /** Heures libres, HH:MM ; vide = complet. */
  heures: string[]
}

export interface Reservation {
  personne: IdPersonne
  /** AAAA-MM-JJTHH:MM, heure locale. */
  debut: string
  email: string
  /** Le résumé ne part PAS chez l'outil d'agenda (options, 15/10) : il reste à Clairière. */
}

/** Grille de l'équipe (Matteo 12755). */
export const GRILLE = {
  /** 1 = lundi … 5 = vendredi (Date.getDay). */
  jours: [1, 2, 3, 4, 5],
  heures: ["17:30", "18:00", "18:30"],
  delaiMinimumHeures: 24,
  horizonJours: 14,
} as const

export interface ServiceCreneaux {
  /** Jours ouverts à la réservation dans l'horizon de la grille, dans l'ordre ; un jour absent n'est pas proposé. */
  disponibilites(personne: IdPersonne, maintenant: Date): Promise<Jour[]>
  reserver(r: Reservation): Promise<{ id: string }>
  annuler(id: string): Promise<void>
}

const p2 = (n: number) => String(n).padStart(2, "0")
const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`

/** Les jours de la grille dans les `horizonJours` jours qui suivent aujourd'hui (lendemain compris). */
export function joursDeLaGrille(maintenant: Date): string[] {
  const d = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate())
  const out: string[] = []
  for (let i = 0; i < GRILLE.horizonJours; i++) {
    d.setDate(d.getDate() + 1)
    if ((GRILLE.jours as readonly number[]).includes(d.getDay())) out.push(iso(d))
  }
  return out
}

/** Heures de la grille pour ce jour qui respectent le délai minimum. */
export function heuresPossibles(date: string, maintenant: Date): string[] {
  const limite = maintenant.getTime() + GRILLE.delaiMinimumHeures * 3_600_000
  return GRILLE.heures.filter((h) => new Date(`${date}T${h}:00`).getTime() >= limite)
}

export const creneauxFictifs: ServiceCreneaux = {
  async disponibilites(_personne, maintenant) {
    return joursDeLaGrille(maintenant)
      .map((date, i) => ({ date, heures: i === 1 ? [] : heuresPossibles(date, maintenant) }))
      .filter((j, i) => i === 1 || j.heures.length > 0)
  },
  async reserver() {
    return { id: `fictif-${Math.random().toString(36).slice(2, 10)}` }
  },
  async annuler() {},
}

/** Le service en service : à remplacer par l'outil réel. */
export const serviceCreneaux: ServiceCreneaux = creneauxFictifs
