import { describe, expect, it } from "vitest"

import { pageLegale, PAGES_LEGALES } from "./pages"

describe("pages légales (pièce D)", () => {
  it("les quatre textes se rendent, titre retiré du corps, version portée", () => {
    const titres = Object.values(PAGES_LEGALES).map((cle) => {
      const p = pageLegale(cle)
      expect(p.html).not.toContain("<h1>")
      expect(p.html.length).toBeGreaterThan(500)
      expect(p.version).toMatch(/^[0-9a-f]{12}$/)
      // Textes publiables du 10/11 : plus aucune marque de brouillon, de crochet à compléter ni de note pour l'avis.
      expect(p.html).not.toMatch(/BROUILLON|NON VALIDÉ|\[À COMPLÉTER|\[Note|\[réf\./)
      return p.titre
    })
    expect(titres).toEqual(["Conditions d'utilisation", "Conditions générales de vente", "Politique de confidentialité", "Mentions légales"])
  })
  it("les conditions de vente portent le formulaire type, astérisques intacts", () => {
    expect(pageLegale("conditions-vente").html).toContain("Je/nous (*) vous notifie/notifions (*)")
  })

  it("Mon compte renvoie vers /confidentialite#section-4 : la section existe et parle du réglage « Aider à améliorer Claire »", () => {
    const { html } = pageLegale("politique-confidentialite")
    const debut = html.indexOf('data-ancre="section-4"')
    expect(debut).toBeGreaterThan(-1)
    const section = html.slice(debut, html.indexOf('data-ancre="section-5"'))
    expect(section).toContain("Aider à améliorer Claire")
  })
})
