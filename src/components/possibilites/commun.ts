/**
 * Teintes par domaine du panneau de fiche (PanneauFiche.tsx), seul lecteur restant depuis que Mes possibilités est
 * passée à la refonte Clairière (lot 2, 16/10) ; à retirer avec le panneau, au profit de la fiche 2.4.
 */
import type { Domaine } from "@/lib/panneau/domaines"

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
