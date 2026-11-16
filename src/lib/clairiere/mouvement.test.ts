import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { CASCADE, COURBES, DUREES, RELAIS } from "./mouvement"

// Jetons de :root du prototype (charte du mouvement), lus dans le fichier, jamais retapés ici.
const prototype = readFileSync(join(__dirname, "../../../docs/refonte-clairiere/prototype/prototype-clairiere.html"), "utf8")
const racine = prototype.match(/:root\{[\s\S]*?\}/)?.[0] ?? ""
const jeton = (nom: string) => racine.match(new RegExp(`--${nom}:([^;]+);`))?.[1].trim()

// Levier de falsification : CLAIRIERE_SABOTAGE=mouvement décale une durée, le test doit rougir.
const sabote = process.env.CLAIRIERE_SABOTAGE === "mouvement"

describe("charte du mouvement", () => {
  it("lit bien les jetons du prototype (garde contre une lecture vide)", () => {
    expect(racine.length).toBeGreaterThan(100)
    expect(jeton("d-ample")).toBeDefined()
  })

  it("reprend les durées du prototype", () => {
    for (const [nom, ms] of Object.entries(DUREES)) {
      expect(jeton(`d-${nom}`), nom).toBe(`calc(${sabote && nom === "ample" ? ms + 1 : ms}ms * var(--lent))`)
    }
    expect(jeton("cascade")).toBe(`calc(${CASCADE}ms * var(--lent))`)
  })

  it("reprend les courbes du prototype", () => {
    for (const [nom, courbe] of Object.entries(COURBES)) expect(jeton(`c-${nom}`), nom).toBe(courbe)
  })
})

// Source unique (étape 2b, ordre Jarvis 2026-10-16-2355) : mouvement.css porte les jetons du prototype, et aucune durée
// ni courbe n'est écrite en dur dans les styles et les composants de Clairière. Exceptions motivées ci-dessous ; une
// exception qui ne trouve plus rien est une erreur (déclaration périmée).
const racineProjet = join(__dirname, "../../..")
// Levier : CLAIRIERE_SABOTAGE=mouvement-brut ajoute une transition en dur au contenu lu de lot1.css ; le test doit rougir.
const lire = (f: string) =>
  readFileSync(join(racineProjet, f), "utf8") +
  (process.env.CLAIRIERE_SABOTAGE === "mouvement-brut" && f.endsWith("lot1.css") ? "\n.levier { transition: opacity 150ms ease-out }\n" : "")
const cssSansCommentaires = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "")
const tsSansCommentaires = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "")
// 0s est permis (« aucun déplacement ») ; linear-gradient n'est pas une courbe.
const BRUT_CSS = /(?<![\w.-])(?!0s\b)\d+(?:\.\d+)?m?s\b|cubic-bezier\(|\bease(?:-in|-out|-in-out)?\b(?!-)|\blinear\b(?!-)/g
const BRUT_TS = /duration:\s*\d|cubic-bezier\(|easing:\s*["'`]|\d+ms\b/g

export function valeursBrutes(source: string, css: boolean): string[] {
  const lignes = (css ? cssSansCommentaires(source) : tsSansCommentaires(source)).split("\n")
  return lignes.filter((l) => (css ? BRUT_CSS : BRUT_TS).test(l) && ((css ? BRUT_CSS : BRUT_TS).lastIndex = 0, true)).map((l) => l.trim())
}

// Fichiers écartés du contrôle : la copie de l'atelier et la source, par leur NOM. Motif ancré au nom (signalé par
// Claudette 2 le 17/10, mesuré sur copie jetable : sans ancrage, une ligne en dur dans « fiche-mouvement.css » laissait
// le test vert, la même dans appui.css le rougissait).
// parcours.css, compte.css et rdv.css : même nature que clairiere.css, générés depuis les écrans verrouillés de l'atelier par
// parcours-vers-jsx.mjs (exigence de Matteo : reconstruction à l'identique, 05/11). Leurs durées sont celles de l'atelier, pas de la
// charte du site : les réécrire en jetons casserait l'identique, sans jeton équivalent pour 106 d'entre elles (compte du 05/11).
// Feuilles de la V3 de l'ordinateur (base-v3.css, accueil-v3.css, v3-<écran>.css ; ordre 2026-11-07-1603) : leur mouvement
// est celui des maquettes validées par Matteo les 05 et 06/11 (courbes --v3-sortie, --v3-ressort, durées propres), hors de la
// charte du prototype que ce contrôle garde ; 169 valeurs au 07/11. Les réécrire en jetons du prototype changerait des
// temps validés, sans jeton équivalent pour la plupart. Écart à résorber par des jetons propres à la V3 (BACKLOG, « Mouvement
// de la V3 »), décision à Matteo.
export const ecarte = (f: string) => /(^|\/)(clairiere|mouvement|parcours|compte|rdv|base-v3|accueil-v3|v3-[a-z]+)\.css$/.test(f)

// [fichier, fragment de la ligne permise, raison]
const EXCEPTIONS: [string, string, string][] = [
  ["src/styles/clairiere/lot1.css", "animation: eclot 2s", "éclosion du symbole : « 2 s par vague » (tableau de la charte), durée propre hors jetons"],
  ["src/styles/clairiere/lot1.css", "animation-delay: calc((var(--d) * .9 - 2) * 1s)", "décalage de l'éclosion, en secondes du cycle de 2 s"],
  ["src/styles/clairiere/lot1.css", "soleil-pulse 2s", "pulsation du soleil, même cycle de 2 s"],
  ["src/styles/clairiere/lot1.css", "reflet 1.8s linear", "reflet de l'étape en cours, recopié du prototype (l. 486-488) : un balayage continu"],
  ["src/styles/clairiere/signe-reponse.css", "soleil-pulse 2s", "signe « Claire répond » (contrat de reprise, 7.7) : la pulsation du soleil de lot1.css, même cycle de 2 s"],
]

const fichiers = (dossier: string, ext: RegExp): string[] =>
  readdirSync(join(racineProjet, dossier), { recursive: true, encoding: "utf8" })
    .filter((f) => ext.test(f) && !f.includes(".test."))
    .map((f) => join(dossier, f))

describe("source unique du mouvement", () => {
  it("mouvement.css porte les jetons du prototype, à l'identique", () => {
    const css = lire("src/styles/clairiere/mouvement.css")
    const jetons = (racine.match(/--[a-z-]+:[^;]+;/g) ?? []).filter((j) => /^--(lent|d-|c-|cascade)/.test(j))
    expect(jetons.length).toBe(11)
    for (const j of jetons) {
      const [nom, valeur] = j.slice(0, -1).split(/:(.*)/)
      const ici = css.match(new RegExp(`${nom}:\\s*([^;]+);`))?.[1].trim()
      expect(ici?.replace(/\s+/g, " "), nom).toBe(valeur.trim().replace(/\s+/g, " "))
    }
  })

  it("les jetons du site ont la même valeur en CSS et en TypeScript", () => {
    const css = lire("src/styles/clairiere/mouvement.css")
    expect(css.match(/--d-relais:\s*([^;]+);/)?.[1].trim()).toBe(`calc(${sabote ? RELAIS + 1 : RELAIS}ms * var(--lent))`)
  })

  it("n'écarte que la copie de l'atelier, la source et les feuilles de la V3, par leur nom exact", () => {
    expect(ecarte("src/styles/clairiere/mouvement.css")).toBe(true)
    expect(ecarte("src/styles/clairiere/clairiere.css")).toBe(true)
    expect(ecarte("src/styles/clairiere/fiche-mouvement.css")).toBe(false)
    expect(ecarte("src/styles/clairiere/ma-clairiere.css")).toBe(false)
    expect(ecarte("src/styles/clairiere/parcours.css")).toBe(true)
    expect(ecarte("src/styles/clairiere/compte.css")).toBe(true)
    expect(ecarte("src/styles/clairiere/mon-parcours.css")).toBe(false)
    expect(ecarte("src/styles/clairiere/base-v3.css")).toBe(true)
    expect(ecarte("src/styles/clairiere/v3-compte.css")).toBe(true)
    expect(ecarte("src/styles/clairiere/v3.css")).toBe(false)
    expect(ecarte("src/styles/clairiere/fiche-v3-compte.css")).toBe(false)
    expect(ecarte("src/styles/clairiere/v3-compte-bis.css")).toBe(false)
  })

  it("le détecteur voit une valeur brute (témoin positif)", () => {
    expect(valeursBrutes(".x{transition:opacity 150ms ease-out}", true)).toHaveLength(1)
    expect(valeursBrutes(".x{animation:a var(--d-moyen) var(--c-sortie);background:linear-gradient(0deg,#000,#fff);animation-duration:0s}", true)).toHaveLength(0)
    expect(valeursBrutes("el.animate(k, { duration: 240, easing: COURBES.sortie })", false)).toHaveLength(1)
    expect(valeursBrutes("el.animate(k, { duration: DUREES.moyen, easing: COURBES.sortie })", false)).toHaveLength(0)
  })

  it("aucune durée ni courbe en dur dans les styles et les composants de Clairière", () => {
    // clairiere.css est la copie à l'octet de l'atelier (carrousel 12 s) ; mouvement.css et mouvement.ts sont la source.
    const css = fichiers("src/styles/clairiere", /\.css$/).filter((f) => !ecarte(f))
    const ts = [...fichiers("src/components/clairiere", /\.tsx?$/), ...fichiers("src/lib/clairiere", /\.ts$/), ...fichiers("src/app", /\.tsx?$/)].filter((f) => !f.endsWith("mouvement.ts"))
    expect(css.length + ts.length).toBeGreaterThan(20)
    const trouvees: string[] = []
    const utilisees = new Set<number>()
    for (const f of [...css, ...ts]) {
      for (const l of valeursBrutes(lire(f), f.endsWith(".css"))) {
        const i = EXCEPTIONS.findIndex(([fe, frag]) => fe === f && l.includes(frag))
        if (i >= 0) utilisees.add(i)
        else trouvees.push(`${f} : ${l}`)
      }
    }
    expect(trouvees).toEqual([])
    expect([...EXCEPTIONS.keys()].filter((i) => !utilisees.has(i)).map((i) => EXCEPTIONS[i][1])).toEqual([])
  })
})
