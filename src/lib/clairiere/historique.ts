/**
 * Historique « Vos questions » de la coquille Clairière (barre latérale, écran 1.5 ; menu téléphone,
 * écran 1.5 menu ouvert). Les conversations viennent du stockage local existant
 * (orientai_history_v2, src/lib/storage/conversations.ts).
 *
 * Bornes des groupes : SUPPOSÉES, l'atelier ne les définit pas. « Aujourd'hui » = même jour local ;
 * « Cette semaine » = les 6 jours précédents ; « Plus ancien » = le reste. Sur la carte du téléphone,
 * un jour de la semaine (« MARDI ») pour les 6 jours précédents, sinon la date courte.
 */
export interface EntreeHistorique {
  id: string
  titre: string
  quand: string
}

export interface GroupeHistorique {
  libelle: "AUJOURD'HUI" | "CETTE SEMAINE" | "PLUS ANCIEN"
  entrees: EntreeHistorique[]
}

const JOUR_MS = 86_400_000
const minuit = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

function ecartJours(quand: string, aujourdhui: Date): number {
  return Math.round((minuit(aujourdhui) - minuit(new Date(quand))) / JOUR_MS)
}

export function grouperHistorique(entrees: EntreeHistorique[], aujourdhui: Date): GroupeHistorique[] {
  const groupes: GroupeHistorique[] = [
    { libelle: "AUJOURD'HUI", entrees: [] },
    { libelle: "CETTE SEMAINE", entrees: [] },
    { libelle: "PLUS ANCIEN", entrees: [] },
  ]
  for (const e of entrees) {
    const n = ecartJours(e.quand, aujourdhui)
    groupes[n <= 0 ? 0 : n <= 6 ? 1 : 2].entrees.push(e)
  }
  return groupes.filter((g) => g.entrees.length > 0)
}

const JOURS = ["DIMANCHE", "LUNDI", "MARDI", "MERCREDI", "JEUDI", "VENDREDI", "SAMEDI"]
const MOIS = ["JANV.", "FÉVR.", "MARS", "AVRIL", "MAI", "JUIN", "JUIL.", "AOÛT", "SEPT.", "OCT.", "NOV.", "DÉC."]

export function libelleJour(quand: string, aujourdhui: Date): string {
  const n = ecartJours(quand, aujourdhui)
  const d = new Date(quand)
  if (n <= 0) return "AUJOURD'HUI"
  if (n <= 6) return JOURS[d.getDay()]
  return `${d.getDate()} ${MOIS[d.getMonth()]}`
}
