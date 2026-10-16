import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { nomLisible, type SourceNom } from "./noms"

/** Les 3 945 formations de la base, noms rendus par la route (`forme.nom_affiche`), extraites par
 * OrientIA docs/panneau/mesures/noms_base.py le 02/10/2026 ; lignes identiques regroupées avec leur compte. */
const JEU = JSON.parse(readFileSync(join(__dirname, "../api/__fixtures__/noms_base.json"), "utf8")) as {
  formations: number
  lignes: (SourceNom & { type: string; n: number })[]
}

const mots = (s: string) =>
  new Set(
    s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^a-z0-9]+/).filter((m) => m.length > 1),
  )

/** Mots que chaque règle a le droit de retirer de l'intitulé : ceux du type lui-même, dits autrement dans le nom. */
const PERMIS: Record<string, string[]> = {
  bts: ["production", "services"],
  las: ["licence", "portail"],
  pass: ["licence", "parcours", "acces", "specifique", "sante"],
  cpge: ["cpge"],
  cupge: ["cycle", "universitaire", "preparatoire", "aux", "grandes", "ecoles", "ingenieur", "ingenieurs", "classe"],
  ifsi: ["de"],
  diplome_sante: ["de"],
  ecole_ingenieur: ["formation", "bac", "bachelors"],
  titre_pro: ["formation", "professionnelle"],
}

const specialiteSansPrefixe = (s: string) => s.replace(/^(option|majeure|spécialité|mention|voie)\s+/i, "").replace(/^portail\s+/i, "")

describe("nom lisible, sur les 3 945 formations de la base", () => {
  it("le jeu couvre toute la base", () => {
    expect(JEU.formations).toBe(3945)
    expect(JEU.lignes.reduce((t, l) => t + l.n, 0)).toBe(3945)
  })

  it("aucun nom vide", () => {
    const vides = JEU.lignes.filter((l) => !nomLisible(l).trim())
    expect(vides).toEqual([])
  })

  it("« en apprentissage » dit une fois au plus, et toujours quand la formation l'est", () => {
    const fautifs = JEU.lignes.filter((l) => {
      const n = (nomLisible(l).match(/apprentissage/gi) ?? []).length
      return n > 1 || (l.apprentissage && n === 0)
    })
    expect(fautifs.map((l) => nomLisible(l))).toEqual([])
  })

  it("aucun nom ne perd sa spécialité", () => {
    const perdues = JEU.lignes
      .filter((l) => l.specialite)
      .filter((l) => {
        const avant = mots(specialiteSansPrefixe(l.specialite!))
        const apres = mots(nomLisible(l))
        return [...avant].some((m) => !apres.has(m))
      })
      .map((l) => `${l.type} | ${l.nom} | ${l.specialite} => ${nomLisible(l)}`)
    expect(perdues).toEqual([])
  })

  it("aucun mot de l'intitulé ne se perd, hors des mots de type déclarés par règle", () => {
    const pertes = JEU.lignes
      .map((l) => {
        const apres = mots(nomLisible(l))
        const permis = new Set(PERMIS[l.type] ?? [])
        // Master MonMaster à sigle : la mention en toutes lettres est remplacée par le sigle qu'elle porte.
        const sigle = l.type === "master" ? /-\s*([A-Z]{3,})\s*-/.exec(l.nom)?.[1] : undefined
        if (sigle) for (const m of mots(l.nom.split(/\s+-\s+/)[0])) permis.add(m)
        const perdus = [...mots(l.nom)].filter((m) => !apres.has(m) && !permis.has(m))
        return perdus.length ? `${l.type} | ${l.nom} => ${nomLisible(l)} [${perdus.join(", ")}]` : null
      })
      .filter(Boolean)
    expect(pertes).toEqual([])
  })

  it("aucun mot écrit deux fois de suite, aucun morceau de l'intitulé redit (accents, casse et parenthèse mis à part)", () => {
    // Mesure du 16/10 avant la règle : 4 mots doublés (« Portail Portail », « option option ») et 32 noms qui redisaient un
    // morceau de leur intitulé (« Droit, Droit, Grenoble », MIASHS, STAPS). Le comptage porte sur toute la base.
    const cle = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s*\([^()]*\)\s*$/, "").trim()
    const doubles: string[] = []
    const redits: string[] = []
    for (const l of JEU.lignes) {
      const n = nomLisible(l)
      if (/(?<!\p{L})(\p{L}{2,})\s+\1(?!\p{L})/iu.test(n)) doubles.push(n)
      // Morceaux de l'intitulé brut, préfixe de type retiré, retrouvés côte à côte dans le nom.
      const morceaux = l.nom.replace(/^(Licence|BUT|BTS|CPGE)\s+-\s+(Portail\s+)?/, "").split(/\s+-\s+/).map(cle).filter(Boolean)
      const dits = n.split(/,\s+/).map(cle)
      if (morceaux.some((m, k) => morceaux.indexOf(m) !== k && dits.filter((d) => d === m || d.endsWith(` ${m}`)).length > 1)) redits.push(n)
    }
    expect(doubles).toEqual([])
    expect(redits).toEqual([])
  })

  it("exemples de la maquette v1", () => {
    const f = (type: string, nom: string, extra: Partial<SourceNom> = {}) => nomLisible({ type, nom, espace: "psup", ...extra })
    expect(f("but", "BUT - Informatique")).toBe("BUT Informatique")
    expect(f("cpge", "CPGE - MP2I")).toBe("Prépa MP2I")
    expect(f("ifsi", "D.E Infirmier")).toBe("Infirmier (IFSI)")
    expect(f("ifsi", "D.E Infirmier - Réservé aux personnes en situation de handicap")).toBe(
      "Infirmier (IFSI), Réservé aux personnes en situation de handicap",
    )
    expect(f("master", "INFORMATIQUE - Cryptologie et sécurité informatique", { espace: "mm" })).toBe(
      "Master Informatique, Cryptologie et sécurité informatique",
    )
    expect(
      f("master", "METHODES INFORMATIQUES APPLIQUEES A LA GESTION DES ENTREPRISES-MIAGE - Sciences du numérique et management", { espace: "mm" }),
    ).toBe("Master MIAGE, Sciences du numérique et management")
    expect(f("master", "INFORMATIQUE - Informatique", { espace: "mm" })).toBe("Master Informatique")
    expect(f("bts", "BTS - Services - Services informatiques aux organisations - en apprentissage", { apprentissage: true })).toBe(
      "BTS Services informatiques aux organisations, en apprentissage",
    )
  })
})
