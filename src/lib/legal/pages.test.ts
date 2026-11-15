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

  // Lot 8 de la mémoire (ordre 2026-11-14-1855, go Matteo 15495 ; docs/memoire/reference/LEGAL-SITE.md, sections 1 et 2), publié avant
  // d'allumer CLAIRIERE_MEMOIRE. Chaque point est cherché dans sa section, pas n'importe où dans la page.
  it("la politique dit la mémoire de Claire, section par section ; les conditions disent ce que le compte apporte", () => {
    const { html } = pageLegale("politique-confidentialite")
    const section = (n: number) => html.slice(html.indexOf(`data-ancre="section-${n}"`), n < 10 ? html.indexOf(`data-ancre="section-${n + 1}"`) : undefined)
    expect(section(2)).toContain("La mémoire de Claire (chiffrée)")
    expect(section(2)).toContain("Votre liste de formations (chiffrée)")
    expect(section(2)).toContain("L'état de chaque conversation en cours (chiffré)")
    expect(section(2)).toContain("au plus 2 heures après votre dernier message")
    expect(section(3)).toContain("Si vous parlez de votre santé, Claire ne retient plus rien")
    expect(section(4)).toContain("Ce que Claire a retenu de vous")
    expect(section(5)).toContain("ni la mémoire de Claire, ni votre liste")
    expect(section(6)).toContain("La mémoire de Claire fonctionne de la même façon à partir de 15 ans")
    expect(section(8)).toContain("désactiver sa mémoire")
    expect(section(9)).toContain("la mémoire de Claire et votre liste sont chiffrés")
    expect(pageLegale("conditions-utilisation").html).toContain("Sans compte, Claire ne retient rien de vous.")
  })
})
