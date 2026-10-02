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
