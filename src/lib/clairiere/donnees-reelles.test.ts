/**
 * Propriétés vérifiées sur les réponses réelles du moteur (planches réelles du 16/10,
 * docs/refonte-clairiere/planches-reelles/DEFAUTS.md). Ce fichier n'importe que des fonctions qui existaient avant
 * les correctifs : rejoué sur refonte/clairiere 80290c5 (copie extraite, hors de l'arbre), chaque test rougit sur son
 * assertion (falsification par rejeu, résultat dans la PR). Les comptes de couverture sont à côté de chaque témoin :
 * une preuve sur zéro réponse échoue.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { blocs } from "./corps"
import { dateCourte, ETAPES, prochaineEtape } from "./echeances"
import { rechercher } from "./recherche-historique"
import { badgeVerifie, modeleReponse, panneauVerifie } from "./reponse"

const TOURS: string[] = readFileSync(join(__dirname, "../api/__fixtures__/trames_v2f_72.jsonl"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => (JSON.parse(l).trames as { type: string; content?: string }[]).filter((t) => t.type === "token").map((t) => t.content ?? "").join(""))

describe("défaut 2 : titres « ## » du moteur", () => {
  it("sur les 72 tours réels, les 24 titres deviennent des intertitres et aucun bloc ne garde « # »", () => {
    let titres = 0
    let intertitresDeTitres = 0
    for (const tok of TOURS) {
      const corps = tok.split("\n\nSources :\n")[0]
      const n = (corps.match(/^#{1,6} /gm) ?? []).length
      titres += n
      const b = blocs(corps)
      expect(b.flatMap((x) => (x.type === "liste" ? x.items : [x.texte])).filter((x) => /^#|\s#{2,}\s/.test(x))).toEqual([])
      if (n) intertitresDeTitres += b.filter((x) => x.type === "inter").length - (corps.match(/^\s*\*\*.+?\*\*\s*:?\s*$/gm) ?? []).length
    }
    expect(titres).toBe(24)
    expect(intertitresDeTitres).toBe(24)
  })
})

describe("défaut 3 : identifiants internes", () => {
  // Phrases réelles du moteur de prod (16/10, question « quels BTS d'astrophysique à Brest ? »), 2 identifiants.
  const REEL =
    "Dans ma base, aucun BTS d'astrophysique.\n\n- À Brest, la formation correspondante est la licence portail Physique, chimie de l'université de Brest [psup:36012] : formation non sélective.\n- Autre piste : les prépas, par exemple MPSI au lycée [psup:3759]."
  it("le corps affiché n'en contient aucun, sur la réponse réelle et sur les 72 tours", () => {
    const tous = [REEL, ...TOURS]
    expect(tous.filter((t) => /psup:\d/.test(t))).toHaveLength(1) // couverture : un cas réel porte des identifiants
    for (const t of tous) expect(modeleReponse(t, {}).corps).not.toMatch(/\b(psup_app|psup|mm):\w/)
  })
})

describe("défaut 5 : extraits de la recherche dans l'historique", () => {
  it("sur les 72 réponses réelles, l'extrait cité ne montre ni « ** » ni « ## »", () => {
    let cites = 0
    for (const [i, tok] of TOURS.entries()) {
      // Terme : le premier mot en gras de la réponse, là où le balisage est collé au mot cherché.
      const terme = tok.match(/\*\*([A-Za-zÀ-ÿ]{4,})/)?.[1]
      if (!terme) continue
      const r = rechercher([{ id: `c${i}`, title: "Conversation", updatedAt: "2027-01-15T11:00:00.000Z", messages: [{ role: "user", content: "question" }, { role: "assistant", content: tok }] }], terme)
      const extrait = r[0]?.extrait?.map((m) => m.texte).join("") ?? ""
      expect(extrait, `${i} « ${terme} »`).not.toMatch(/\*\*|#{2,} /)
      if (extrait) cites++
    }
    // Compte mesuré le 16/10 : 53 réponses sur 72 ont un premier mot en gras de 4 lettres ou plus, toutes citées.
    expect(cites).toBe(53)
  })
})

describe("défaut 8 : tête d'Échéances avant l'ouverture des vœux", () => {
  it("au jour réel du relevé (16/10/2026), la date d'ouverture n'est plus annoncée comme un dernier jour", () => {
    const t = prochaineEtape(ETAPES, "2026-10-16")! as ReturnType<typeof prochaineEtape> & { titre?: string }
    expect(dateCourte(t.date)).toBe("20 janv.")
    expect(t.titre ?? t.etape.tete.titre).toBe("Formuler vos vœux sur Parcoursup")
  })
})

describe("défaut 10 : nos propres pages ne sont pas des sources officielles (Matteo 12886)", () => {
  // `verification` réelle du moteur de prod (16/10, « je pleure tous les soirs… ») : une seule page, la nôtre.
  const REEL = {
    etapes: [],
    chiffres_verifies: 0,
    fiches: 0,
    pages_procedure: 1,
    ouvrir: false,
    fiches_lues: [],
    pages: [{ provenance: "Clairière", titre: "Repères et renvois", lien: null }],
    recherches_vides: [],
  }
  it("Clairière seule : ni « Vérifié » ni « officielle », et sa propre section dans le panneau", () => {
    expect(badgeVerifie(REEL)).toBe("D'après les informations de Clairière")
    expect(panneauVerifie(REEL).sections.map((x) => [x.titre, x.lignes.map((l) => l.titre)])).toEqual([["INFORMATIONS DE CLAIRIÈRE", ["Clairière"]]])
  })
  it("mélange : seules les pages officielles comptent, Clairière reste citée à part", () => {
    const v = { ...REEL, pages_procedure: 2, pages: [{ provenance: "Parcoursup", titre: "Formuler ses vœux", lien: "https://www.parcoursup.gouv.fr/" }, ...REEL.pages] }
    expect(badgeVerifie(v)).toBe("Vérifié dans 1\u00a0source officielle")
    expect(panneauVerifie(v).sections.map((x) => x.titre)).toEqual(["PAGE OFFICIELLE", "INFORMATIONS DE CLAIRIÈRE"])
  })
  it("moteur d'avant C4 (pas de liste) : le nombre du moteur, comme avant", () => {
    expect(badgeVerifie({ ...REEL, pages: undefined, pages_procedure: 3 })).toBe("Vérifié dans 3\u00a0sources officielles")
  })
})

describe("ligne « 0 chiffre retrouvé » du panneau Vérifié (décision Jarvis du 16/10)", () => {
  const VERIFS = readFileSync(join(__dirname, "../api/__fixtures__/trames_v2f_72.jsonl"), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => (JSON.parse(l).trames as { type: string; verification?: Parameters<typeof panneauVerifie>[0] }[]).find((t) => t.type === "done")?.verification)
    .filter((v): v is Parameters<typeof panneauVerifie>[0] => Boolean(v))
  it("sans chiffre vérifié, pas de ligne de résumé ; avec, la ligne de l'atelier", () => {
    const sansChiffre = VERIFS.filter((v) => v.chiffres_verifies === 0 && badgeVerifie(v) !== null)
    // Compte mesuré le 16/10 : 7 tours sur 72 ont un panneau sans chiffre vérifié (8 avec la réponse live).
    expect(sansChiffre).toHaveLength(7)
    for (const v of sansChiffre) expect(panneauVerifie(v).resume ?? null).toBeNull()
    const avec = VERIFS.find((v) => v.chiffres_verifies > 1)!
    expect(panneauVerifie(avec).resume).toBe(`${avec.chiffres_verifies} chiffres de cette réponse retrouvés dans les données officielles.`)
  })
})
