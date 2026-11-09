/**
 * Les quatre pages légales (pièce D) : adresse, texte et titre. Le titre est la première ligne « # » du texte, retirée du corps (la page
 * le porte déjà). Rendu côté serveur, une fois par page.
 */
import { markdownVersHtml } from "./markdown"
import { TEXTES } from "./textes.gen"

export const PAGES_LEGALES = {
  "/conditions-utilisation": "conditions-utilisation",
  "/conditions-vente": "conditions-vente",
  "/confidentialite": "politique-confidentialite",
  "/mentions-legales": "mentions-legales",
} as const satisfies Record<string, keyof typeof TEXTES>

export function pageLegale(cle: keyof typeof TEXTES): { titre: string; html: string; version: string } {
  const { md, version } = TEXTES[cle]
  const [premiere, ...reste] = md.split("\n")
  const titre = premiere.replace(/^#\s+/, "").trim()
  if (!premiere.startsWith("# ") || !titre) throw new Error(`texte légal sans titre : ${cle}`)
  return { titre, html: markdownVersHtml(reste.join("\n")), version }
}
