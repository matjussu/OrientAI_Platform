// @vitest-environment node
/**
 * La fiche de mise en service est le seul endroit où Matteo lira ce qu'il faut poser : une variable oubliée n'y plante rien, elle attend le jour de l'ouverture. Ce test lit le code, pas une liste recopiée.
 * Le compte de variables trouvées est contrôlé : une extraction qui ne trouverait rien serait verte sur zéro.
 */
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"

import { describe, expect, it } from "vitest"

const lireVariables = () => {
  const sortie = execFileSync(
    "grep",
    ["-rhoE", String.raw`\benv\.[A-Z][A-Z0-9_]+|process\.env\["[A-Z][A-Z0-9_]+"\]|entier\("[A-Z][A-Z0-9_]+"`, "src", "next.config.ts", "--include=*.ts", "--include=*.tsx", "--exclude-dir=__tests__", "--exclude=*.test.ts", "--exclude=*.test.tsx"],
    { encoding: "utf8", maxBuffer: 1 << 24 },
  )
  return [...new Set(sortie.split("\n").flatMap((l) => l.match(/[A-Z][A-Z0-9_]{3,}/g) ?? []))].sort()
}

describe("la fiche de mise en service", () => {
  it("cite chaque variable que le code lit", () => {
    const fiche = readFileSync("docs/comptes/PROCEDURE-mise-en-service.md", "utf8")
    const variables = lireVariables()
    expect(variables.length).toBeGreaterThan(30)
    expect(variables).toContain("CRON_SECRET")
    expect(variables).toContain("CLAIRIERE_STRIPE_REEL")
    expect(variables.filter((v) => !fiche.includes(v))).toEqual([])
  })

  it("cite chaque événement que le webhook traite : un événement non abonné ne fait jamais rien, sans le dire", () => {
    const fiche = readFileSync("docs/comptes/PROCEDURE-mise-en-service.md", "utf8")
    const code = readFileSync("src/lib/comptes/paiement.ts", "utf8")
    const corps = code.slice(code.indexOf("export async function traiterEvenement"), code.indexOf("async function compteDeLaCharge"))
    const evenements = [...corps.matchAll(/case "([a-z_.]+)":/g)].map((m) => m[1])
    expect(evenements.length).toBeGreaterThan(5)
    expect(evenements).toContain("invoice.payment_failed")
    expect(evenements.filter((e) => !fiche.includes(e))).toEqual([])
  })

  it("nomme le chemin que `vercel.json` déclare", () => {
    const { crons } = JSON.parse(readFileSync("vercel.json", "utf8")) as { crons: { path: string; schedule: string }[] }
    const fiche = readFileSync("docs/comptes/PROCEDURE-mise-en-service.md", "utf8")
    expect(crons.length).toBe(1)
    expect(fiche).toContain(crons[0].path)
    expect(fiche).toContain(crons[0].schedule)
  })
})
