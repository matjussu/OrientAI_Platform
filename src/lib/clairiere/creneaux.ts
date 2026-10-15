/**
 * Créneaux de l'équipe pour les échanges en visio (Rendez-vous, sous-lot 3c).
 *
 * SOURCE PROVISOIRE : l'outil d'agenda réel est à choisir (Matteo 12674 ; options et recommandation dans
 * ~/projets/_orientai-ref/clairiere-lot3-3c/options-outil-agenda-2026-10-15.md). L'interface ne connaît que
 * ServiceCreneaux : l'outil réel le remplacera (appels à une route serveur, jetons côté serveur) sans toucher à la page.
 * L'implémentation ci-dessous est FICTIVE : 12 jours ouvrés à partir du lendemain (la semaine en montre 7, le mois
 * tous ; atelier 8.4 et 8.1 bis : du 11 au 26 février), 17 h 30, 18 h 00 et 18 h 30, le deuxième jour complet (le
 * vendredi 12 de l'atelier). Elle ne réserve rien chez personne.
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

export interface ServiceCreneaux {
  /** Jours ouverts à la réservation à partir du lendemain, dans l'ordre ; un jour absent n'est pas proposé. */
  disponibilites(personne: IdPersonne, aujourdhui: string): Promise<Jour[]>
  reserver(r: Reservation): Promise<{ id: string }>
  annuler(id: string): Promise<void>
}

const p2 = (n: number) => String(n).padStart(2, "0")
const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`

/** Les n jours ouvrés (lundi à vendredi) qui suivent le jour donné. */
export function joursOuvres(aujourdhui: string, n = 7): string[] {
  const [a, m, j] = aujourdhui.split("-").map(Number)
  const d = new Date(a, m - 1, j)
  const out: string[] = []
  while (out.length < n) {
    d.setDate(d.getDate() + 1)
    if (d.getDay() !== 0 && d.getDay() !== 6) out.push(iso(d))
  }
  return out
}

export const creneauxFictifs: ServiceCreneaux = {
  async disponibilites(_personne, aujourdhui) {
    return joursOuvres(aujourdhui, 12).map((date, i) => ({ date, heures: i === 1 ? [] : ["17:30", "18:00", "18:30"] }))
  },
  async reserver() {
    return { id: `fictif-${Math.random().toString(36).slice(2, 10)}` }
  },
  async annuler() {},
}

/** Le service en service : à remplacer par l'outil réel. */
export const serviceCreneaux: ServiceCreneaux = creneauxFictifs
