import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { FicheSchema, type Fiche } from "@/lib/api/fiches-schemas"

import {
  CHOIX_DEFINITION_NON_SELECTIVE, METROPOLE, TAUX_ACCES_MASTER, TAUX_ACCES_PSUP, nomSource, admission, apres, ariaMentions, cout, etiquettes, mentions, noteSources, projeter, promo, tendance, vignette,
} from "./fiche"

// Le contrat lui-même (vecteurs produits par scripts/refonte-clairiere/vecteurs_c5.py), jamais une copie tapée.
const CONTRAT = JSON.parse(readFileSync(join(__dirname, "../../../docs/refonte-clairiere/contrats/vecteurs/C5-fiche.json"), "utf8"))
type Vecteur = { id: string; fiche: unknown; affichage: Record<string, unknown> }
const VECTEURS: Vecteur[] = CONTRAT.vecteurs
const fiche = (id: string): Fiche => FicheSchema.parse(VECTEURS.find((v) => v.id === id)!.fiche)
const texteCout = (f: Fiche) => cout(f)?.morceaux.map((m) => m.texte).join("") ?? null

describe("Fiche : la route plus C5, pour chaque vecteur du contrat", () => {
  it("toutes les fiches des vecteurs passent le schéma du site", () => {
    expect(VECTEURS.length).toBeGreaterThan(5)
    for (const v of VECTEURS) expect(() => FicheSchema.parse(v.fiche), v.id).not.toThrow()
  })

  it("vignette, tendance, promo de C5 : celles que le contrat fixe (affichage)", () => {
    for (const v of VECTEURS) {
      const f = FicheSchema.parse(v.fiche)
      const a = v.affichage as { vignette: unknown; tendance: { valeurs: string[]; annees: string[]; aria: string } | null; promo_c5: Record<string, string> }
      expect(vignette(f), v.id).toEqual(a.vignette)
      const t = tendance(f)
      expect(t && { valeurs: t.valeurs, annees: t.annees, aria: t.aria }, v.id).toEqual(a.tendance)
      const p = Object.fromEntries(promo(f).filter((x) => x.libelle !== "bac général").map((x) => [x.libelle === "boursiers" ? "boursiers" : "academie", x.valeur]))
      expect(p, v.id).toEqual(a.promo_c5)
    }
  })

  it("témoin : les mêmes comparaisons, sur la fiche du repli, contredisent les attendus de C5-V1", () => {
    const r1 = fiche("C5-R1")
    const a = VECTEURS[0].affichage as { vignette: unknown; tendance: unknown }
    expect(VECTEURS[0].id).toBe("C5-V1")
    expect(vignette(r1)).not.toEqual(a.vignette)
    expect(tendance(r1)).not.toEqual(a.tendance)
    expect(projeter(43.6, 1.44)).not.toEqual(CONTRAT.projection_vignette.repere_psup_4188)
  })

  it("projection et boîte de la métropole : les constantes du contrat", () => {
    expect([METROPOLE.latMin, METROPOLE.latMax, METROPOLE.lonMin, METROPOLE.lonMax]).toEqual(CONTRAT.regles.metropole)
    const l = (VECTEURS[0].fiche as { lieu: { lat: number; lon: number } }).lieu
    expect(projeter(l.lat, l.lon)).toEqual(CONTRAT.projection_vignette.repere_psup_4188)
  })
})

describe("Note des sources", () => {
  it("chaque source des vecteurs du contrat a un nom court (aucun nom ne disparaît en silence)", () => {
    const ids = new Set<string>()
    const relever = (x: unknown): void => {
      if (Array.isArray(x)) return x.forEach(relever)
      if (x && typeof x === "object") {
        const o = x as Record<string, unknown>
        if (o.source && typeof o.source === "object" && "id" in (o.source as object)) ids.add((o.source as { id: string }).id)
        if (typeof o.source_id === "string") ids.add(o.source_id)
        Object.values(o).forEach(relever)
      }
    }
    VECTEURS.forEach((v) => relever(v.fiche))
    expect(ids.size).toBeGreaterThan(3)
    expect([...ids].filter((i) => !nomSource(i))).toEqual([])
  })
})

describe("C5-V1 : les textes de l'atelier 2.4 (Licence Informatique, Toulouse III)", () => {
  const f = fiche("C5-V1")
  it("en-tête", () => {
    expect(etiquettes(f)).toEqual([{ texte: "3 ans" }, { texte: "Public" }, { texte: "Non sélective", info: true }])
  })
  it("admission", () => {
    const a = admission(f)!
    expect([a.titre, a.taux, a.detail]).toEqual(["ADMISSION 2025", 45, "294 places pour 3 054 candidats"])
    expect(a.tendance!.hauteurs).toEqual([23, 25, 20])
  })
  it("taux d'accès : la phrase Parcoursup de Matteo (16149), N remplacé par le taux de la fiche", () => {
    const a = admission(f)!
    expect(f.plateforme).toBe("parcoursup")
    expect(a.phrase).toBe(
      "Sur tous les candidats qui ont postulé à cette formation, 45 % ont reçu une proposition d'admission, ou en auraient reçu une s'ils n'étaient pas déjà partis ailleurs. Certains l'ont acceptée, d'autres l'ont refusée.",
    )
    expect(a.aria).toBe("Taux d'accès : 45 %")
  })
  it("qui est admis", () => {
    const m = mentions(f)!
    expect(m.map((s) => [s.legende, s.valeur])).toEqual([["Sans mention", 49], ["AB", 34], ["B", 15], ["TB", 2]])
    expect(ariaMentions(m)).toBe("Mention au bac des admis : sans mention 49\u00a0%, assez bien 34\u00a0%, bien 15\u00a0%, très bien 2\u00a0%")
    expect(promo(f)).toEqual([{ valeur: "97\u00a0%", libelle: "bac général" }, { valeur: "21\u00a0%", libelle: "boursiers" }, { valeur: "68\u00a0%", libelle: "de l'académie" }])
  })
  it("coût et après", () => {
    expect(texteCout(f)).toBe("178 € par an, plus 105 € de CVEC")
    expect(apres(f)).toEqual({ titre: "APRÈS LA LICENCE", faits: [], vide: "Pas encore de chiffres d'insertion pour cette licence." })
  })
  it("note des sources : les vrais noms (le droit d'inscription vient du tableau ministériel, pas de Service-public)", () => {
    expect(noteSources(f)).toBe("Parcoursup 2023 à 2025, Ministère de l'Enseignement supérieur, Service-public.fr")
  })
})

describe("Taux d'accès : une phrase par plateforme (ordre 2026-12-01-0951)", () => {
  const base = fiche("C5-V1")
  const avec = (plateforme: Fiche["plateforme"], valeur: number): Fiche => ({ ...base, plateforme, rubriques: { ...base.rubriques, taux_acces: { ...base.rubriques.taux_acces!, valeur } } })
  it("master (MonMaster, 16172) : rapportée aux candidatures", () => {
    expect(admission(avec("monmaster", 12))!.phrase).toBe(TAUX_ACCES_MASTER.replace("N %", "12 %"))
    expect(TAUX_ACCES_MASTER.startsWith("Sur toutes les candidatures reçues par cette formation")).toBe(true)
  })
  it("plateforme sans définition connue : le seul nom du chiffre, jamais la phrase d'une autre", () => {
    for (const p of ["universite", "ecole"] as const) expect(admission(avec(p, 30))!.phrase).toBe("Taux d'accès")
  })
  it("chaque phrase porte « N % » une fois, et le texte rendu n'en garde aucun", () => {
    for (const t of [TAUX_ACCES_PSUP, TAUX_ACCES_MASTER]) expect(t.split("N %").length).toBe(2)
    for (const p of ["parcoursup", "monmaster"] as const) expect(admission(avec(p, 7))!.phrase).not.toContain("N %")
  })
  it("sans taux : ni phrase ni nom d'anneau", () => {
    const sans = { ...base, rubriques: { ...base.rubriques, taux_acces: undefined } }
    expect([admission(sans)!.phrase, admission(sans)!.aria]).toEqual([null, null])
  })
})

describe("C5-V2 : Blagnac, l'insertion du prototype (C5-bis)", () => {
  it("« 33 % en emploi 12 mois après » (pourcentage, décision Matteo 12865), 41, 21", () => {
    expect(apres(fiche("C5-V2")).faits).toEqual([
      { valeur: "33\u00a0%", libelle: "en emploi 12 mois après" },
      { valeur: "41", libelle: "ont poursuivi leurs études" },
      { valeur: "21", libelle: "entrés dans la vie active" },
    ])
  })
})

describe("C5-R1 : moteur sans C5, rien de C5 à l'écran", () => {
  const f = fiche("C5-R1")
  it("ni Non sélective, ni vignette, ni tendance, ni promo de C5, ni insertion", () => {
    expect(etiquettes(f).map((e) => e.texte)).toEqual(["3 ans", "Public"])
    expect(vignette(f)).toBeNull()
    expect(admission(f)!.tendance).toBeNull()
    expect(promo(f).map((p) => p.libelle)).toEqual(["bac général"])
    expect(apres(f).faits).toEqual([])
  })
})

describe("Typographie (Jarvis 16/10)", () => {
  it("définition 6.5 : insécables à l'intérieur des guillemets, rien ne se coupe après « ni avant »", () => {
    expect(CHOIX_DEFINITION_NON_SELECTIVE).toContain("«\u00a0oui\u00a0»")
    expect(CHOIX_DEFINITION_NON_SELECTIVE).toContain("«\u00a0oui-si\u00a0»")
    expect(CHOIX_DEFINITION_NON_SELECTIVE).not.toMatch(/« | »/)
  })
})

describe("Pourcentages de la fiche (décision Matteo 12865)", () => {
  it("espace insécable devant « % », jamais une espace ordinaire, sur tous les vecteurs", () => {
    const textes = VECTEURS.flatMap((v) => {
      const f = FicheSchema.parse(v.fiche)
      const a = admission(f)
      return [...apres(f).faits, ...promo(f)].map((x) => x.valeur).concat(a?.tendance?.valeurs ?? [], a?.tendance?.aria ?? [], ariaMentions(mentions(f) ?? []))
    })
    const pourcents = textes.filter((t) => t.includes("%"))
    expect(pourcents.length).toBeGreaterThan(10)
    expect(pourcents.filter((t) => /\s%/.test(t.replace(/\u00a0%/g, "")))).toEqual([])
  })
})
