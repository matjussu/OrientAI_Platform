import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { placer } from "@/lib/panneau/durees"
import type { Instantane, Item } from "@/lib/storage/possibilites"

import {
  FAMILLE_DU_TYPE, SANS_CHIFFRES, cases, chiffres, colonnes, couloirs, famille, legende, libellePiste, libelleRetirer,
  lieu, nom, questionAstuce, suites,
} from "./possibilites"

// Les quatre formations de l'atelier (5.1) ; textes attendus recopiés de Pos-1-parcours-ordi.dc.html.
const LICENCE: Instantane = {
  nom: "Licence Informatique", etablissement: "Université Toulouse III", commune: "Toulouse", espace: "psup",
  type: "licence", type_libelle: "Licence", domaine: "informatique",
  places: { valeur: 294, session: "2025" }, taux_acces: { valeur: 45, session: "2025" },
}
const BUT_TLS: Instantane = {
  nom: "BUT Informatique", etablissement: "IUT de Toulouse", commune: "Toulouse", espace: "psup",
  type: "but", type_libelle: "BUT", domaine: "informatique",
  places: { valeur: 148, session: "2025" }, taux_acces: { valeur: 32, session: "2025" },
}
const INSA: Instantane = {
  nom: "Diplôme d'ingénieur", etablissement: "INSA Toulouse", commune: "Toulouse", espace: "psup",
  type: "ecole_ingenieur", type_libelle: "Formation d'ingénieur Bac + 5 - recrutement post-bac (bac + 5)", domaine: "informatique",
}
const item = (id: string, instantane: Instantane): Item => ({ id, ajoute_le: "2026-10-16", maj_le: "2026-10-16", instantane })

describe("Mes possibilités : textes de l'atelier", () => {
  it("chiffres, avec et sans", () => {
    expect(chiffres(LICENCE)).toBe("294 places · 45 % ont reçu une proposition")
    expect(chiffres(INSA)).toBe(SANS_CHIFFRES)
    expect(SANS_CHIFFRES).toBe("Pas de chiffres Parcoursup ici")
    expect(chiffres({ ...LICENCE, taux_acces: null })).toBe("294 places")
  })

  it("suites jointes par « , ou », dont celle du BUT au mot près", () => {
    expect(suites(LICENCE)).toBe("Master")
    expect(suites(BUT_TLS)).toBe("Master, ou école d'ingénieurs en admission parallèle")
    expect(suites(INSA)).toBe("Emploi, ou doctorat")
  })

  it("nom, lieu, croix, piste", () => {
    expect(nom(LICENCE)).toBe("Licence Informatique")
    // Ville répétée retirée, écart à l'atelier déclaré (décision Jarvis 16/10, ecarts-acceptes-lot2.json).
    expect(lieu(BUT_TLS)).toBe("IUT de Toulouse")
    expect(libelleRetirer(INSA)).toBe("Retirer Diplôme d'ingénieur, INSA Toulouse")
    expect(libellePiste(placer(LICENCE)!, LICENCE)).toBe("3 ans, puis Master")
    expect(libellePiste(placer(INSA)!, INSA)).toBe("5 ans, puis Emploi, ou doctorat")
  })

  it("cases et colonnes de 5.1 (licence 3 ans, école 5 ans)", () => {
    expect(cases(placer(LICENCE)!, true)).toEqual(["plein", "plein", "plein", "pointille", "pointille", "vide"])
    expect(cases(placer(INSA)!, true)).toEqual(["plein", "plein", "plein", "plein", "plein", "pointille"])
    expect(colonnes(placer(LICENCE)!)).toEqual({ barre: "2 / 5", croix: "4", suite: "5 / 7" })
    expect(colonnes(placer(INSA)!)).toEqual({ barre: "2 / 7", croix: "6", suite: "7 / 8" })
  })

  it("invitation de 5.3", () => {
    expect(questionAstuce(LICENCE)).toBe("Quelles autres formations en informatique près de Toulouse ?")
  })
})

describe("Légende (règle déduite de 5.1 et 5.3)", () => {
  const atelier = [
    { famille: "licence", libelle: "Licence" },
    { famille: "but", libelle: "BUT" },
    { famille: "ecole", libelle: "École d'ingénieurs" },
  ]
  it("5.1 (licence, BUT, école) et 5.3 (licence seule) : les trois de l'atelier", () => {
    expect(legende(["licence", "but", "but", "ecole_ingenieur"])).toEqual(atelier)
    expect(legende(["licence"])).toEqual(atelier)
  })
  it("les autres types rejoignent leur famille ; santé et autre seulement s'ils sont là", () => {
    expect(legende(["bts", "las", "pass", "cpge", "autre"])).toEqual([
      { famille: "licence", libelle: "Licence" },
      { famille: "but", libelle: "BUT, BTS" },
      { famille: "ecole", libelle: "École d'ingénieurs, Prépa (CPGE)" },
      { famille: "sante", libelle: "LAS, PASS" },
      { famille: "autre", libelle: "Autre" },
    ])
  })
})

describe("Familles (décision 12807)", () => {
  it("chaque type des cartes réelles a une famille déclarée, aucun ne tombe dans « autre » par défaut", () => {
    // Types extraits des trames réelles du dépôt (419 cartes), pas tapés.
    const types = new Set<string>()
    const parcourir = (x: unknown): void => {
      if (Array.isArray(x)) return x.forEach(parcourir)
      if (x && typeof x === "object") {
        const o = x as Record<string, unknown>
        if (o.type === "formations") for (const b of o.blocs as { formations: { type?: string }[] }[]) for (const f of b.formations) if (f.type) types.add(f.type)
        Object.values(o).forEach(parcourir)
      }
    }
    for (const l of readFileSync(join(__dirname, "../api/__fixtures__/trames_v2f_72.jsonl"), "utf8").split("\n").filter(Boolean)) parcourir(JSON.parse(l))
    expect(types.size).toBeGreaterThan(0)
    expect([...types].filter((t) => !(t in FAMILLE_DU_TYPE))).toEqual([])
  })
  it("LAS avec la santé, prépas avec les écoles, BTS et titres pro avec le BUT", () => {
    expect([famille("las"), famille("cpge"), famille("cupge"), famille("bts"), famille("titre_pro")]).toEqual(["sante", "ecole", "ecole", "but", "but"])
    expect(famille(null)).toBe("autre")
  })
})

describe("Couloirs", () => {
  it("5.1 : un couloir INFORMATIQUE, ordre de sauvegarde à début égal", () => {
    const c = couloirs([item("a", LICENCE), item("b", BUT_TLS), item("c", INSA)])
    expect(c.map((x) => x.libelle)).toEqual(["INFORMATIQUE"])
    expect(c[0].formations.map((f) => f.item.id)).toEqual(["a", "b", "c"])
    expect(c[0].formations.map((f) => f.famille)).toEqual(["licence", "but", "ecole"])
  })
  it("un master (bac+4) passe après une licence sauvegardée après lui ; sans durée en dernier", () => {
    const master: Instantane = { ...LICENCE, nom: "Master Informatique", type: "master", type_libelle: "Master", espace: "mm" }
    const sans: Instantane = { ...LICENCE, nom: "Titre", type: "autre", type_libelle: "Cybersécurité" }
    const c = couloirs([item("s", sans), item("m", master), item("l", LICENCE)])
    expect(c[0].formations.map((f) => f.item.id)).toEqual(["l", "m", "s"])
    expect(c[0].formations[2].placement).toBeNull()
  })
})
