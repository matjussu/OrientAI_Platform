/**
 * Trois domaines affichés (choix K2 de Matteo, 11143) pour les cinq de la base : cybersécurité et données-IA sont
 * rangées en Informatique, comme dans la maquette validée (OrientIA docs/panneau/CONTRAT-panneau.md, section 0).
 */
export type Domaine = "info" | "sante" | "sci"

export const LIBELLE_DOMAINE: Record<Domaine, string> = {
  info: "Informatique",
  sante: "Santé",
  sci: "Maths et sciences",
}

export const ORDRE_DOMAINES: readonly Domaine[] = ["info", "sante", "sci"]

/** `null` quand la base ne dit rien (message stocké avant la v1.2) : l'appelant le dit, il ne devine pas. */
export function domaineAffiche(domaineBase: string | null | undefined): Domaine | null {
  if (!domaineBase) return null
  if (domaineBase === "sante") return "sante"
  if (domaineBase === "sciences_fondamentales") return "sci"
  if (["informatique", "cyber", "data_ia"].includes(domaineBase)) return "info"
  return null
}
