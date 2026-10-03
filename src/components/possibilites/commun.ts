/**
 * Libellés et classes partagés par les deux frises de « Mes possibilités » (ordinateur et téléphone).
 */
import type { Domaine } from "@/lib/panneau/domaines"
import { SANS_DUREE, texteDuree } from "@/lib/panneau/durees"
import type { EntreeFrise } from "@/lib/panneau/frise"
import { nomLisible } from "@/lib/panneau/noms"

export const DISPARUE = "Cette formation n'est plus dans nos données"

/** Classes Tailwind par domaine affiché ; `null` (domaine non précisé) prend le neutre. */
export const TEINTE: Record<Domaine | "aucun", { fond: string; trait: string; texte: string; bordure: string }> = {
  info: { fond: "bg-dom-info-bg", trait: "bg-dom-info", texte: "text-dom-info", bordure: "border-dom-info" },
  sante: { fond: "bg-dom-sante-bg", trait: "bg-dom-sante", texte: "text-dom-sante", bordure: "border-dom-sante" },
  sci: { fond: "bg-dom-sci-bg", trait: "bg-dom-sci", texte: "text-dom-sci", bordure: "border-dom-sci" },
  maths: { fond: "bg-dom-maths-bg", trait: "bg-dom-maths", texte: "text-dom-maths", bordure: "border-dom-maths" },
  physique_chimie: { fond: "bg-dom-physique-chimie-bg", trait: "bg-dom-physique-chimie", texte: "text-dom-physique-chimie", bordure: "border-dom-physique-chimie" },
  ingenieur: { fond: "bg-dom-ingenieur-bg", trait: "bg-dom-ingenieur", texte: "text-dom-ingenieur", bordure: "border-dom-ingenieur" },
  vie: { fond: "bg-dom-vie-bg", trait: "bg-dom-vie", texte: "text-dom-vie", bordure: "border-dom-vie" },
  sport: { fond: "bg-dom-sport-bg", trait: "bg-dom-sport", texte: "text-dom-sport", bordure: "border-dom-sport" },
  eco_gestion: { fond: "bg-dom-eco-gestion-bg", trait: "bg-dom-eco-gestion", texte: "text-dom-eco-gestion", bordure: "border-dom-eco-gestion" },
  droit: { fond: "bg-dom-droit-bg", trait: "bg-dom-droit", texte: "text-dom-droit", bordure: "border-dom-droit" },
  lettres_com: { fond: "bg-dom-lettres-com-bg", trait: "bg-dom-lettres-com", texte: "text-dom-lettres-com", bordure: "border-dom-lettres-com" },
  sciences_humaines: { fond: "bg-dom-sciences-humaines-bg", trait: "bg-dom-sciences-humaines", texte: "text-dom-sciences-humaines", bordure: "border-dom-sciences-humaines" },
  arts: { fond: "bg-dom-arts-bg", trait: "bg-dom-arts", texte: "text-dom-arts", bordure: "border-dom-arts" },
  aucun: { fond: "bg-soft", trait: "bg-muted-foreground", texte: "text-muted-foreground", bordure: "border-muted-foreground" },
}

export const teinte = (d: Domaine | null) => TEINTE[d ?? "aucun"]

/** Nom lisible (voie b de Matteo, 11169) ; l'intitulé officiel reste dans la fiche. */
export const nom = (e: EntreeFrise) => nomLisible(e.item.instantane)

export function lieu(e: EntreeFrise): string {
  const i = e.item.instantane
  return [i.etablissement, i.commune].filter(Boolean).join(" · ")
}

const nombre = (v: number | string) => (typeof v === "number" ? v.toLocaleString("fr-FR") : v)

/** « accès 30 % » ; rien quand l'instantané n'a pas le chiffre. */
export function acces(e: EntreeFrise): string | null {
  const t = e.item.instantane.taux_acces
  return t ? `${nombre(t.valeur)} %` : null
}

/** « 78 places » ou, sur MonMaster, « 125 pl. (capacité) » (libellés de la maquette). */
export function places(e: EntreeFrise): string | null {
  const p = e.item.instantane.places
  if (!p) return null
  return `${nombre(p.valeur)} ${e.item.instantane.espace === "mm" ? "pl. (capacité)" : "places"}`
}

export function duree(e: EntreeFrise): string {
  return e.placement ? texteDuree(e.placement) : SANS_DUREE.toLowerCase()
}

/** Libellé complet d'une barre ou d'une ligne : nom, établissement, ville, durée, puis l'action (contrat 5.4). */
export function libelleOuvrir(e: EntreeFrise): string {
  const i = e.item.instantane
  const parties = [nom(e), i.etablissement, i.commune, duree(e)].filter(Boolean)
  return `${parties.join(", ")}${e.item.disparue_le ? `. ${DISPARUE}` : ""}. Ouvrir la fiche`
}
