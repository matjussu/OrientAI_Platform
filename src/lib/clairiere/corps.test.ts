import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { blocs, segments, source, typographie } from "./corps"

describe("blocs", () => {
  it("premier paragraphe essentiel, gras seul en intertitre, puces en liste, le reste en texte", () => {
    const b = blocs("Oui, c'est possible.\n\n**Ce qui les distingue**\n- BTS SIO : services\n- BTS CIEL : réseaux\n\nUne suite.")
    expect(b).toEqual([
      { type: "essentiel", texte: "Oui, c'est possible." },
      { type: "inter", texte: "CE QUI LES DISTINGUE" },
      { type: "liste", items: ["BTS SIO : services", "BTS CIEL : réseaux"] },
      { type: "texte", texte: "Une suite." },
    ])
  })

  it("une ligne en gras suivie de texte dans le même paragraphe (forme du moteur)", () => {
    expect(blocs("Essentiel.\n\n**Tes chances autour de Rennes**\nTaux d'accès 2025 :")).toEqual([
      { type: "essentiel", texte: "Essentiel." },
      { type: "inter", texte: "TES CHANCES AUTOUR DE RENNES" },
      { type: "texte", texte: "Taux d'accès 2025 :" },
    ])
  })

  it("rien n'est perdu sur les réponses réelles du site (fixture v2f) : chaque mot du corps est dans un bloc", () => {
    const lignes = readFileSync(join(__dirname, "../api/__fixtures__/trames_v2f_72.jsonl"), "utf8").split("\n").filter(Boolean)
    let compte = 0
    for (const l of lignes) {
      const d = JSON.parse(l)
      for (const t of (d.trames ?? []) as { type: string; content?: string }[]) {
        if (t.type !== "token" || !t.content) continue
        // Seule perte voulue : les deux-points qui suivent une ligne en gras seule (un intertitre de l'atelier n'en a
        // pas ; trouvé par ce test sur G5-01, « **Licence (3 ans, à l'université)** : »).
        const corps = t.content.split("\n\nSources :\n")[0].replace(/^(\s*\*\*.+?\*\*)\s*:\s*$/gm, "$1")
        const mots = (s: string) => s.replace(/\*\*/g, "").replace(/^\s*[-*•] +/gm, "").split(/\s+/).filter(Boolean).map((m) => m.toLocaleLowerCase("fr-FR"))
        const rendu = blocs(corps).flatMap((b) => (b.type === "liste" ? b.items : [b.texte])).join(" ")
        const [r, c] = [mots(rendu), mots(corps)]
        const i = c.findIndex((m, k) => r[k] !== m)
        expect(r, `${d.id} : premier écart au mot ${i} ${JSON.stringify(c.slice(Math.max(0, i - 3), i + 3))} / ${JSON.stringify(r.slice(Math.max(0, i - 3), i + 3))}`).toEqual(c)
        compte++
      }
    }
    // Une preuve sur zéro réponse ne prouve rien.
    expect(compte).toBeGreaterThan(20)
  })
})

describe("typographie et segments", () => {
  it("insécables avant la ponctuation haute, dans les guillemets, entre nombre et unité", () => {
    expect(typographie("Coût : 178 € par an ? « oui »")).toBe("Coût : 178 € par an ? « oui »")
  })
  it("gras et liens", () => {
    expect(segments("Un **atout** et [Parcoursup](https://www.parcoursup.gouv.fr/x).")).toEqual([
      { texte: "Un " },
      { texte: "atout", gras: true },
      { texte: " et " },
      { texte: "Parcoursup", lien: "https://www.parcoursup.gouv.fr/x" },
      { texte: "." },
    ])
  })
})

describe("source", () => {
  it("nom et lien d'une ligne du bloc Sources du moteur", () => {
    expect(source("Parcoursup : « Comment les formations examinent les candidatures ? | Parcoursup », https://www.parcoursup.gouv.fr/x-1357 (relevé le 2026-09-27)")).toEqual({
      nom: "Parcoursup",
      lien: "https://www.parcoursup.gouv.fr/x-1357",
    })
    expect(source("Ministère de l'Enseignement supérieur : « LP-BUT », https://www.enseignementsup-recherche.gouv.fr/fr/lp-86602 (relevé le 2026-09-27)").nom).toBe(
      "Ministère de l'Enseignement supérieur",
    )
  })
})

describe("phrase d'accueil (3.2, 3.3)", () => {
  const t = "Ce que tu ressens là est dur.\n\nLa fac n'est pas un repli.\n\n**Deux chemins**\n- un\n- deux"
  it("encart complet : le premier paragraphe en texte, l'essentiel au suivant", () => {
    expect(blocs(t, "accueil").slice(0, 2)).toEqual([
      { type: "texte", texte: "Ce que tu ressens là est dur." },
      { type: "essentiel", texte: "La fac n'est pas un repli." },
    ])
  })
  it("sans accueil : la règle commune", () => {
    expect(blocs(t)[0]).toEqual({ type: "essentiel", texte: "Ce que tu ressens là est dur." })
  })
  it("pas de paragraphe de texte juste après : rien ne change", () => {
    expect(blocs("Une seule phrase.\n\n**Intertitre**\n- a", "accueil")[0].type).toBe("essentiel")
  })
})

describe("texte fixe d'un court-circuit (3.5)", () => {
  it("aucun essentiel", () => {
    expect(blocs("Je ne peux pas t'aider.\n\nTu as une question ?", "texte").map((b) => b.type)).toEqual(["texte", "texte"])
  })
})
