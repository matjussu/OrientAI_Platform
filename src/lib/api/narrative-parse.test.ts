import { describe, expect, it } from "vitest"

import {
  cleanInlineMarkup,
  derivePisteReason,
  detectStatKind,
  extractSourceMarkers,
  isUnavailableValue,
  mergeSources,
  parseMarkdownLink,
} from "./narrative-parse"

describe("parseMarkdownLink", () => {
  it("extrait titre et url d'un lien markdown", () => {
    const r = parseMarkdownLink(
      "[BUT GEA a l'IUT](https://exemple.fr/fiche?id=7601)",
    )
    expect(r.label).toBe("BUT GEA a l'IUT")
    expect(r.url).toBe("https://exemple.fr/fiche?id=7601")
  })

  it("renvoie le texte brut quand il n'y a pas de lien", () => {
    const r = parseMarkdownLink("BTS Comptabilite-Gestion")
    expect(r.label).toBe("BTS Comptabilite-Gestion")
    expect(r.url).toBeNull()
  })

  it("nettoie une puce de liste residuelle dans le label", () => {
    const r = parseMarkdownLink("- BUT Science des donnees")
    expect(r.label).toBe("BUT Science des donnees")
  })
})

describe("extractSourceMarkers", () => {
  it("sort les marqueurs [source SX] et dedoublonne", () => {
    const r = extractSourceMarkers("53,64 % [source S8] et stable [Source S8]")
    expect(r.text).toBe("53,64 % et stable")
    expect(r.sources).toEqual(["S8"])
  })

  it("gere le format court [SX]", () => {
    const r = extractSourceMarkers("Bac+3 [S1]")
    expect(r.text).toBe("Bac+3")
    expect(r.sources).toEqual(["S1"])
  })

  it("ne touche pas un texte sans marqueur", () => {
    const r = extractSourceMarkers("3 ans")
    expect(r.text).toBe("3 ans")
    expect(r.sources).toEqual([])
  })
})

describe("mergeSources", () => {
  it("fusionne et dedoublonne en preservant l'ordre", () => {
    expect(mergeSources(["S1", "S2"], ["s2", "S3"], undefined)).toEqual([
      "S1",
      "S2",
      "S3",
    ])
  })
})

describe("isUnavailableValue", () => {
  it("detecte la formule d'indisponibilite du pipeline", () => {
    expect(
      isUnavailableValue("information non disponible dans mes sources"),
    ).toBe(true)
    expect(isUnavailableValue("66,93 %")).toBe(false)
  })
})

describe("detectStatKind", () => {
  it("repere un salaire", () => {
    expect(detectStatKind("Salaire median", "2 370 EUR net/mois")).toBe("salary")
  })

  it("repere un taux d'emploi", () => {
    expect(detectStatKind("Insertion a 12 mois", "66,93 %")).toBe("employment")
  })

  it("repere la selectivite", () => {
    expect(
      detectStatKind("Selectivite (taux d'acces Parcoursup 2025)", "40 %"),
    ).toBe("selectivity")
  })

  it("ne flagge pas une valeur indisponible", () => {
    expect(
      detectStatKind("Insertion a 6 mois", "information non disponible dans mes sources"),
    ).toBeNull()
  })

  it("ne flagge pas un critere non statistique", () => {
    expect(detectStatKind("Duree", "3 ans")).toBeNull()
  })
})

describe("cleanInlineMarkup", () => {
  it("retire les puces et convertit les tirets longs", () => {
    expect(cleanInlineMarkup("1. Une formation - publique")).toBe(
      "Une formation - publique",
    )
    expect(cleanInlineMarkup("texte avec em dash — fin")).toBe(
      "texte avec em dash - fin",
    )
  })
})

describe("derivePisteReason", () => {
  it("utilise pourquoi quand il est exploitable et en sort les sources", () => {
    const r = derivePisteReason({
      pourquoi: "formation bac+5 publique a La Rochelle, 20 places [source S1]",
      markdown: "1. **[CMI](https://x.fr)** - formation [source S1].",
      titre: "[CMI](https://x.fr)",
    })
    expect(r.reason).toContain("formation bac+5 publique")
    expect(r.reason).not.toContain("[source")
    expect(r.sources).toEqual(["S1"])
  })

  it("retombe sur le markdown quand pourquoi est vide", () => {
    const r = derivePisteReason({
      pourquoi: "",
      markdown:
        "- **BUT Science des donnees** a l'[IUT de Lille](https://x.fr) : tres recherche [source S2]",
      titre: "IUT de Lille",
    })
    expect(r.reason.length).toBeGreaterThan(0)
    expect(r.reason).not.toContain("https://")
    expect(r.sources).toEqual(["S2"])
  })

  it("renvoie vide quand pourquoi est un artefact markdown pur", () => {
    const r = derivePisteReason({
      pourquoi: "** -",
      markdown: "",
      titre: "Titre",
    })
    expect(r.reason).toBe("")
  })
})
