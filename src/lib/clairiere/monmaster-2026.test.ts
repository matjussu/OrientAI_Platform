import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { DATES_MONMASTER_2026, DATES_MONMASTER_REPORTEES_2027, JALONS_MONMASTER_REPORTES } from "./monmaster-2026"

const source = readFileSync(join(process.cwd(), "docs/comptes/sources/calendrier-monmaster-2026.txt"), "utf8")
const plat = source.replace(/’/g, "'").replace(/\s+/g, " ").toLowerCase()
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
const jourMois = (iso: string) => {
  const [, m, j] = iso.split("-").map(Number)
  return `${j} ${MOIS[m - 1]}`
}

describe("Calendrier Mon Master 2026 confronté à la copie du guide officiel", () => {
  it("six étapes, comme les six numéros du guide", () => {
    expect(DATES_MONMASTER_2026).toHaveLength(6)
  })

  it("chaque borne et chaque intitulé se lisent dans la copie du guide", () => {
    // Le guide écrit « 17 février > 16 mars 2026 » : chaque borne y figure en toutes lettres, intitulé compris.
    for (const d of DATES_MONMASTER_2026) {
      expect(source, d.quand).toContain(jourMois(d.debut))
      if (d.fin) expect(source, d.quand).toContain(jourMois(d.fin))
      // Intitulé : chaque morceau de part et d'autre de « et », dans le texte du guide remis sur une ligne.
      for (const morceau of d.quoi.toLowerCase().split(" et ")) expect(plat, d.quoi).toContain(morceau)
    }
  })

  it("aucune date 2027 : le calendrier 2027 n'est pas publié (02/12)", () => {
    expect(DATES_MONMASTER_2026.every((d) => d.debut.startsWith("2026-") && (!d.fin || d.fin.startsWith("2026-")))).toBe(true)
  })

  it("le texte affiché dit les mêmes jours que les bornes", () => {
    for (const d of DATES_MONMASTER_2026) {
      const [, , j] = d.debut.split("-").map(Number)
      expect(d.quand).toMatch(new RegExp(`\\b${j}\\b`))
    }
  })

  it("dates reportées : chaque date de 2026 au même jour et au même mois de 2027, rien d'autre", () => {
    expect(DATES_MONMASTER_REPORTEES_2027).toHaveLength(DATES_MONMASTER_2026.length)
    DATES_MONMASTER_REPORTEES_2027.forEach((d, i) => {
      const o = DATES_MONMASTER_2026[i]
      expect(d).toEqual({ ...o, debut: o.debut.replace("2026-", "2027-"), ...(o.fin ? { fin: o.fin.replace("2026-", "2027-") } : {}) })
    })
  })

  it("jalons de la frise : le début de chaque étape reportée, libellé du même jour", () => {
    const MOIS_COURT = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]
    expect(JALONS_MONMASTER_REPORTES.map((j) => j.date)).toEqual(DATES_MONMASTER_REPORTEES_2027.map((d) => d.debut))
    for (const j of JALONS_MONMASTER_REPORTES) {
      const [, m, jour] = j.date.split("-").map(Number)
      expect(j.libelle).toBe(`${jour === 1 ? "1er" : jour} ${MOIS_COURT[m - 1]}`)
      expect(j.demarche).toBe("monmaster")
    }
  })
})
