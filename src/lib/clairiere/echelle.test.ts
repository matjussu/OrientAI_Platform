/**
 * Frise Échelle (echelle.ts). Leviers de falsification (CLAIRIERE_SABOTAGE), qui cassent la propriété protégée et doivent
 * faire rougir le test :
 *   CLAIRIERE_SABOTAGE=fin        le trait finit sur la dernière date (règle de fin retirée)
 *   CLAIRIERE_SABOTAGE=drapeaux   les textes sont posés sans chercher (alternance et ancre « debut » imposées)
 *   CLAIRIERE_SABOTAGE=crans      tous les crans sont gardés, même sous un soleil
 *   CLAIRIERE_SABOTAGE=jour       les dates d'un même jour restent deux drapeaux (le dessin de main, casse 7 du rapport break-ui)
 */
import { describe, expect, it } from "vitest"

import { JALONS_ACCUEIL, prochainesDates, jourIso } from "./dates"
import { cransDegages, echelle, grouperParJour as vraiGrouper, joursEntre, placerDrapeaux, soleilLeve, CRAN_DEGAGE, ECART, SEPARATEUR_JOUR, type Drapeau } from "./echelle"

const SABOTAGE = process.env.CLAIRIERE_SABOTAGE
const dates = (jour: string) => prochainesDates(new Date(`${jour}T12:00:00`)).map((d) => d.date)
const ech = (jour: string, ds: string[]) => {
  const e = echelle(jour, ds)
  return SABOTAGE === "fin" ? { ...e, x: ds.map((d) => joursEntre(jour, d) / joursEntre(jour, ds[ds.length - 1])) } : e
}
const grouperParJour: typeof vraiGrouper = (ds) =>
  SABOTAGE === "jour" ? ds.map((d) => ({ date: d.date, libelle: d.libelle, quoi: d.quoi, rdv: d.demarche === "rendez-vous" })) : vraiGrouper(ds)
const placer: typeof placerDrapeaux = (j, w, o) =>
  SABOTAGE === "drapeaux" ? { drapeaux: j.map((_, i): Drapeau => ({ cote: i % 2 ? "bas" : "haut", ancre: "debut" })), serre: false } : placerDrapeaux(j, w, o)

describe("échelle du temps", () => {
  it("les jours se comptent sans glisser d'un changement d'heure", () => {
    expect(joursEntre("2027-03-20", "2027-04-01")).toBe(12)
    expect(joursEntre("2026-10-20", "2026-11-10")).toBe(21)
  })

  it("les dates sont rangées dans l'ordre et à leur place : l'écart sur le trait suit l'écart en jours", () => {
    const ds = dates("2026-11-10")
    expect(ds).toHaveLength(4)
    const { x } = ech("2026-11-10", ds)
    for (let i = 1; i < x.length; i++) expect(x[i]).toBeGreaterThan(x[i - 1])
    // 11 mars → 1er avril (21 jours) est plus court que 18 janv. → 11 mars (52 jours), dans le même rapport.
    expect((x[2] - x[1]) / (x[1] - x[0])).toBeCloseTo(21 / 52, 5)
  })

  it("la dernière date n'est jamais au bord droit, avec 1, 2 ou 4 dates", () => {
    for (const jour of ["2026-11-10", "2027-03-20", "2027-04-15", "2027-01-15", "2027-05-31"]) {
      const ds = dates(jour)
      expect(ds.length).toBeGreaterThan(0)
      const { x } = ech(jour, ds)
      expect(x[x.length - 1]).toBeLessThanOrEqual(0.81)
    }
  })

  it("un cran par début de mois, tous sur le trait", () => {
    const { crans } = echelle("2026-11-10", dates("2026-11-10"))
    // Du 10/11/2026 au 1er juin 2027 plus un quart : déc., janv., fév., mars, avr., mai, juin, juil.
    expect(crans.length).toBeGreaterThanOrEqual(7)
    for (const c of crans) expect(c).toBeGreaterThan(0)
    for (const c of crans) expect(c).toBeLessThan(1)
  })

  it("aucun cran sous un soleil : le 1er avril et le 1er juin perdent le leur, les autres restent", () => {
    const ds = dates("2026-11-10")
    const { x, crans } = echelle("2026-11-10", ds)
    const degages = SABOTAGE === "crans" ? crans : cransDegages(crans, x, 684)
    // Témoin : sans le filtre, deux crans tombent exactement sur une date (1er avril, 1er juin).
    expect(crans.filter((c) => x.some((d) => Math.abs(c - d) < 1e-9))).toHaveLength(2)
    expect(degages.length).toBe(crans.length - 2)
    for (const c of degages) for (const d of x) expect(Math.abs(c - d) * 684).toBeGreaterThanOrEqual(CRAN_DEGAGE)
  })

  it("soleil levé à 14 jours ou moins, à moitié au-delà", () => {
    expect(soleilLeve("2027-01-15", "2027-01-18")).toBe(true)
    expect(soleilLeve("2027-01-04", "2027-01-18")).toBe(true)
    expect(soleilLeve("2027-01-03", "2027-01-18")).toBe(false)
    expect(soleilLeve(jourIso(new Date("2026-11-10T12:00:00")), JALONS_ACCUEIL[0].date)).toBe(false)
  })
})

describe("placement des textes", () => {
  /** Textes de même côté : au moins ECART entre eux, et tous dans le trait. */
  function propre(j: { px: number; largeur: number }[], w: number, d: Drapeau[]) {
    const e = d.map((x, i) => ({ cote: x.cote, g: x.ancre === "debut" ? j[i].px - 1 : j[i].px + 1 - j[i].largeur, d: x.ancre === "debut" ? j[i].px - 1 + j[i].largeur : j[i].px + 1 }))
    for (const a of e) if (a.g < 0 || a.d > w) return false
    for (let i = 0; i < e.length; i++) for (let k = i + 1; k < e.length; k++) if (e[i].cote === e[k].cote && Math.min(e[i].d, e[k].d) + ECART > Math.max(e[i].g, e[k].g)) return false
    return true
  }

  it("quatre dates sur un trait de 684 px (fenêtre de 1024) : aucun texte n'en touche un autre ni ne sort", () => {
    const w = 684
    const { x } = echelle("2026-11-10", dates("2026-11-10"))
    const j = x.map((v) => ({ px: 11 + v * (w - 22), largeur: 190 }))
    const { drapeaux, serre } = placer(j, w)
    expect(serre).toBe(false)
    expect(propre(j, w, drapeaux)).toBe(true)
  })

  it("préfère l'alternance haut, bas quand elle tient, et le texte qui part vers la droite", () => {
    const j = [100, 400, 700, 1000].map((px) => ({ px, largeur: 190 }))
    expect(placer(j, 1200).drapeaux).toEqual([
      { cote: "haut", ancre: "debut" },
      { cote: "bas", ancre: "debut" },
      { cote: "haut", ancre: "debut" },
      { cote: "bas", ancre: "debut" },
    ])
  })

  it("contourne un obstacle (le repère « aujourd'hui ») : le texte change de côté", () => {
    const j = [{ px: 60, largeur: 190 }, { px: 500, largeur: 190 }]
    // Sans obstacle : haut puis bas. Avec le haut occupé de 0 à 90 px, la première date passe en bas.
    expect(placer(j, 900).drapeaux[0].cote).toBe("haut")
    const { drapeaux, serre } = placer(j, 900, [{ cote: "haut", g: 0, d: 90 }])
    expect(serre).toBe(false)
    expect(drapeaux[0].cote).toBe("bas")
  })

  it("trait trop court : le placement le dit (serre), il ne prétend pas avoir réussi", () => {
    const j = [10, 20, 30, 40].map((px) => ({ px, largeur: 190 }))
    expect(placerDrapeaux(j, 200).serre).toBe(true)
  })
})

describe("dates du même jour (casse 7 du rapport break-ui, ordre 2026-11-11-2131)", () => {
  const rdv = { date: "2027-01-18", libelle: "18 janv.", quoi: "Échange en visio avec Matteo", heure: "18:00", avec: "Matteo" as const }

  it("un rendez-vous le jour de l'ouverture des vœux, vu ce jour-là : un seul drapeau, le rendez-vous d'abord", () => {
    const ds = prochainesDates(new Date("2027-01-18T10:00:00"), 4, rdv)
    const jalons = grouperParJour(ds)
    expect(jalons).toHaveLength(ds.length - 1)
    expect(jalons[0]).toEqual({ date: "2027-01-18", libelle: "18 janv.", quoi: `Échange en visio avec Matteo${SEPARATEUR_JOUR}Ouverture des vœux`, rdv: true })
    // Un seul point sur le trait pour ce jour, à aujourd'hui.
    const { x } = echelle("2027-01-18", jalons.map((j) => j.date))
    expect(x.filter((v) => v === 0)).toHaveLength(1)
  })

  it("des jours différents restent des drapeaux distincts", () => {
    const ds = prochainesDates(new Date("2027-01-10T10:00:00"), 4, { ...rdv, date: "2027-02-18", libelle: "18 févr." })
    expect(grouperParJour(ds).map((j) => j.date)).toEqual(["2027-01-18", "2027-02-18", "2027-03-11", "2027-04-01"])
  })

  it("le seul drapeau du jour, au bord gauche, passe au-dessus du trait, loin du repère « aujourd'hui » (dessous)", () => {
    // Un drapeau posé à aujourd'hui dépasse toujours d'un pixel à gauche (bordure à -1 px) : le placement le dit serré,
    // comme sur main pour une date du jour seule. Ce qui compte ici : aucun texte du même côté que le repère, au même point.
    const jalons = grouperParJour(prochainesDates(new Date("2027-01-18T10:00:00"), 4, rdv))
    const { x } = echelle("2027-01-18", jalons.map((j) => j.date))
    const { drapeaux } = placer(x.map((v) => ({ px: v * 1100, largeur: 300 })), 1100, [{ cote: "bas", g: 0, d: 80 }])
    expect(x.filter((v) => v === 0)).toHaveLength(1)
    expect(drapeaux[x.indexOf(0)].cote).toBe("haut")
  })
})
