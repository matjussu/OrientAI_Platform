import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { blocs, espacesFines, sansIdentifiants, segments, source, texteLisible, typographie } from "./corps"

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
        // Et les marques « ## » d'un titre (défaut 2 des planches réelles), qui deviennent un intertitre.
        const corps = t.content.split("\n\nSources :\n")[0].replace(/^(\s*\*\*.+?\*\*)\s*:\s*$/gm, "$1").replace(/^\s*#{1,6}\s+/gm, "")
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

describe("titres « ## » du moteur (planches réelles du 16/10, défaut 2)", () => {
  it("un titre devient un intertitre, et le paragraphe qui suit sur la ligne d'après reste à part", () => {
    expect(blocs("Essentiel.\n\n## BTS CIEL : la voie la plus directe\nDans ma base, 265 formations.")).toEqual([
      { type: "essentiel", texte: "Essentiel." },
      { type: "inter", texte: "BTS CIEL : LA VOIE LA PLUS DIRECTE" },
      { type: "texte", texte: "Dans ma base, 265 formations." },
    ])
    expect(blocs("Essentiel.\n\n### **Les 8 PASS** ##")[1]).toEqual({ type: "inter", texte: "LES 8 PASS" })
  })
})

describe("identifiants internes (planches réelles du 16/10, défaut 3)", () => {
  it("retire [psup:…], [psup_app:…], (mm:…) et un identifiant nu", () => {
    expect(sansIdentifiants("BTS (psup_app:4512) à Lille, master [mm:0751234X-12] et psup:32043 seul")).toBe("BTS à Lille, master et  seul")
  })
  it("ne touche ni les heures, ni les millimètres, ni les liens", () => {
    const t = "Rendez-vous à 10:30, 12 mm, [Parcoursup](https://www.parcoursup.gouv.fr/)"
    expect(sansIdentifiants(t)).toBe(t)
  })
  // Prod v2t du 30/10, tour 2e125c84 (18:14Z, relevé par Jarvis sur clairiere.eu) : le moteur a recopié la forme à un
  // crochet des sorties d'outils pour les fiches nées du site de l'université, restées visibles. Les 130 identifiants
  // `univ:` de la base v2t 2e86c1b31161 ont tous la forme « univ: » + 11 caractères hexadécimaux (relevé par script).
  it("retire [univ:…] et un identifiant univ nu (fiches du site de l'université)", () => {
    expect(sansIdentifiants("- Mathématiques-Informatique [univ:df136697919] : admission de droit")).toBe("- Mathématiques-Informatique : admission de droit")
    expect(sansIdentifiants("MIAGE (univ:d5f50495be4) et univ:d01537c23db seul")).toBe("MIAGE et  seul")
  })
  it("ne touche pas « université » ni un mot qui ressemble sans en être un", () => {
    const t = "L'université Paris Dauphine, univ:abc et univ:d5f50495be4z"
    expect(sansIdentifiants(t)).toBe(t)
  })
})

describe("texte lisible (extraits de recherche, défaut 5)", () => {
  it("retire gras, titres, puces et liens, garde le texte", () => {
    expect(texteLisible("## Titre\n- **BUT** à [Lens](https://x.fr) [psup:1]")).toBe("Titre\nBUT à Lens")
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

describe("espacesFines", () => {
  it("espace simple, double ou insécable avant ? ! : ; -> une espace fine insécable", () => {
    expect(espacesFines("c'est quoi ?")).toBe("c'est quoi\u202f?")
    expect(espacesFines("vraiment  !")).toBe("vraiment\u202f!")
    expect(espacesFines("deux choses : la licence ; le BUT")).toBe("deux choses\u202f: la licence\u202f; le BUT")
    expect(espacesFines("et alors\u00a0?")).toBe("et alors\u202f?")
  })

  it("ponctuation collée au mot, heure, adresse : rien ne change", () => {
    for (const t of ["quoi?", "à 10:30", "https://www.parcoursup.fr", "Licence ou BUT"]) expect(espacesFines(t)).toBe(t)
  })

  it("le « ? » ne peut plus partir seul : plus aucune espace sécable devant lui", () => {
    expect(/\s\?/.test(espacesFines("Licence ou BUT en informatique ?").replace(/\u202f/g, ""))).toBe(false)
  })
})
