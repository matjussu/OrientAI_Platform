/**
 * Tests du lot 0 de la refonte Clairière. Chaque garantie a son levier de falsification
 * (CLAIRIERE_SABOTAGE), qui casse la propriété protégée et doit faire rougir le test :
 *   CLAIRIERE_SABOTAGE=copie      clairiere.css du site n'est plus la copie de l'atelier
 *   CLAIRIERE_SABOTAGE=cle        une clé de stockage du code manque à CLES_STOCKAGE
 *   CLAIRIERE_SABOTAGE=jour       le jour fictif tombe après le 18 janvier
 */
import { createHash } from "node:crypto"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { JALONS_ACCUEIL, JOUR_FICTIF_ACCUEIL, phraseDate, prochainesDates } from "./dates"
import { grouperHistorique, libelleJour } from "./historique"
import { CLES_STOCKAGE, CLES_SURVIVANTES } from "./stockage"

const SABOTAGE = process.env.CLAIRIERE_SABOTAGE
const racine = process.cwd()
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex")

describe("clairiere.css", () => {
  it("est la copie à l'octet de celle de l'atelier", () => {
    const atelier = readFileSync(join(racine, "docs/refonte-clairiere/atelier/clairiere.css"))
    let site = readFileSync(join(racine, "src/styles/clairiere/clairiere.css"))
    if (SABOTAGE === "copie") site = Buffer.concat([site, Buffer.from(" ")])
    expect(atelier.length).toBeGreaterThan(50_000) // une copie vide ne prouverait rien
    expect(sha(site)).toBe(sha(atelier))
  })
})

describe("clés de stockage", () => {
  it("CLES_STOCKAGE et CLES_SURVIVANTES contiennent toutes les clés écrites par le code (Tout effacer, lot 3)", () => {
    const vues = new Set<string>()
    const parcourir = (d: string) => {
      for (const n of readdirSync(d)) {
        const p = join(d, n)
        if (statSync(p).isDirectory()) {
          if (n !== "__fixtures__") parcourir(p)
        } else if (/\.(ts|tsx)$/.test(n) && !/\.test\./.test(n)) {
          for (const m of readFileSync(p, "utf8").matchAll(/["'`]((?:orientai|clairiere)_[a-z0-9_]+_v\d+(?:_[a-z]+)?)["'`]/g)) vues.add(m[1])
        }
      }
    }
    parcourir(join(racine, "src"))
    if (SABOTAGE === "cle") vues.add("orientai_cle_oubliee_v1")
    expect(vues.size).toBeGreaterThan(5) // un balayage qui ne trouve rien ne prouverait rien
    expect([...vues].sort()).toEqual([...CLES_STOCKAGE, ...CLES_SURVIVANTES].sort())
  })
})

describe("dates de l'accueil", () => {
  const jour = new Date(SABOTAGE === "jour" ? "2027-01-19T12:00:00" : `${JOUR_FICTIF_ACCUEIL}T12:00:00`)

  it("au jour fictif, la frise montre les 4 jalons de l'écran 1.1 dans l'ordre", () => {
    expect(JALONS_ACCUEIL).toHaveLength(4)
    expect(prochainesDates(jour).map((d) => d.libelle)).toEqual(["18 janv.", "11 mars", "1er avril", "1er juin"])
  })

  it("un rendez-vous à venir devient une des dates (écran 1.6)", () => {
    const rdv = { date: "2027-02-18", libelle: "18 févr.", quoi: "Visio avec Ella", heure: "18 h 00", avec: "Ella" as const }
    const d = prochainesDates(new Date("2027-02-10T12:00:00"), 4, rdv)
    expect(d[0].libelle).toBe("18 févr.")
    expect(d.map((x) => x.libelle)).toEqual(["18 févr.", "11 mars", "1er avril", "1er juin"])
  })

  it("phrase de la carte du téléphone", () => {
    expect(phraseDate(prochainesDates(jour)[0])).toBe("18 janv. : ouverture des vœux")
  })
})

describe("historique", () => {
  const vendredi = new Date("2027-01-15T12:00:00")
  it("groupe aujourd'hui, cette semaine, plus ancien", () => {
    const g = grouperHistorique(
      [
        { id: "a", titre: "A", quand: "2027-01-15T09:00:00" },
        { id: "b", titre: "B", quand: "2027-01-12T09:00:00" },
        { id: "c", titre: "C", quand: "2027-01-02T09:00:00" },
      ],
      vendredi,
    )
    expect(g.map((x) => [x.libelle, x.entrees.map((e) => e.id)])).toEqual([
      ["AUJOURD'HUI", ["a"]],
      ["CETTE SEMAINE", ["b"]],
      ["PLUS ANCIEN", ["c"]],
    ])
  })
  it("libellé des cartes du téléphone (écran 1.5 : AUJOURD'HUI, MARDI)", () => {
    expect(libelleJour("2027-01-15T08:00:00", vendredi)).toBe("AUJOURD'HUI")
    expect(libelleJour("2027-01-12T08:00:00", vendredi)).toBe("MARDI")
  })
})
