import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"

import { describe, expect, it } from "vitest"

import { echeancesPour } from "@/lib/comptes/envoi-memoire"
import { RAPPELS } from "@/lib/comptes/rappels-dates"

import { DATES_MONMASTER_REPORTEES_2027, JALONS_MONMASTER_REPORTES } from "./monmaster-2026"

/**
 * Les dates Mon Master de 2026 reportées sur 2027 ne sont pas officielles (monmaster-2026.ts ; ordre 2026-12-02-0910, C1,
 * Matteo 16267 et 16271 ; backlog B809). Elles s'affichent sur la frise et la page Échéances, et nulle part ailleurs : pas
 * en rappel par e-mail, pas en agenda, pas dans le bloc `memoire` envoyé à Claire, qui les répéterait comme vraies.
 * Relevé des chemins possibles le 02/12 (87107fd) : ics.ts n'exporte que les rendez-vous ; rappels-dates.ts et
 * envoi-memoire.ts ne lisent que RAPPELS (Parcoursup, Terminale seule) ; dates.ts nourrit la frise de l'accueil.
 */
const SRC = join(process.cwd(), "src")
function fichiers(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? fichiers(p) : /\.(ts|tsx|mjs)$/.test(n) && !/\.test\.(ts|tsx)$/.test(n) ? [p] : []
  })
}
const SOURCES = fichiers(SRC).map((p) => ({ chemin: relative(process.cwd(), p), texte: readFileSync(p, "utf8") }))
const importent = (motif: RegExp) => SOURCES.filter((f) => motif.test(f.texte)).map((f) => f.chemin).sort()

describe("Dates Mon Master reportées : aucune fuite hors de la frise et de la page Échéances", () => {
  it("le relevé porte sur tout src (une preuve sur zéro fichier ne prouve rien)", () => {
    expect(SOURCES.length).toBeGreaterThan(200) // 249 fichiers le 02/12
    expect(SOURCES.some((f) => f.chemin.endsWith("envoi-memoire.ts"))).toBe(true)
  })

  it("seuls dates.ts, la règle par classe et la page Échéances lisent monmaster-2026.ts", () => {
    expect(importent(/from ["'](?:@\/lib\/clairiere\/|\.\/)monmaster-2026["']/)).toEqual([
      "src/components/clairiere/echeances/Echeances.tsx",
      "src/lib/clairiere/dates.ts",
      "src/lib/clairiere/regle-classe.ts",
    ])
  })

  it("seul l'accueil demande à dates.ts les jalons d'une frise Mon Master", () => {
    expect(importent(/\bjalonsDe\b/)).toEqual(["src/components/clairiere/Accueil.tsx", "src/lib/clairiere/dates.ts"])
  })

  it("aucune date reportée dans les rappels par e-mail", () => {
    const reportees = new Set([...DATES_MONMASTER_REPORTEES_2027.flatMap((d) => [d.debut, d.fin ?? ""]), ...JALONS_MONMASTER_REPORTES.map((j) => j.date)])
    expect(RAPPELS.length).toBeGreaterThan(0)
    for (const r of RAPPELS) for (const d of r.dates) expect(reportees.has(d.iso), `${r.id} ${d.iso}`).toBe(false)
    expect(JSON.stringify(RAPPELS)).not.toMatch(/mon ?master/i)
  })

  it("aucune échéance envoyée à Claire pour une Licence 3 ou un BUT, à aucun jour de 2027", () => {
    for (const classe of ["Licence 3", "BUT"])
      for (let t = Date.UTC(2026, 11, 1); t <= Date.UTC(2027, 8, 30); t += 86_400_000) expect(echeancesPour(classe, new Date(t)), `${classe} ${new Date(t).toISOString()}`).toEqual([])
  })

  it("l'agenda (.ics) ne sert qu'aux rendez-vous", () => {
    expect(importent(/from ["']@\/lib\/clairiere\/ics["']/)).toEqual(["src/components/clairiere/rendez-vous/RendezVous.tsx"])
  })
})
