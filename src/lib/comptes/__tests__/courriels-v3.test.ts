/**
 * E-mails à la direction artistique V3 (ordre 2026-11-08-1420, version B « Vallon » choisie par Matteo, 14723).
 * Garantie centrale : aucun texte ne change sans qu'on le voie. Référence : `fixtures/courriels-textes.json` (sujet, texte brut, texte
 * visible du HTML), tirée de main 36e1464, puis mise à jour par la passe des textes du 08/11 (DECISIONS-TEXTES.md, branche
 * feat/emails-textes) : son diff montre chaque changement, un par un.
 *
 * Deux leviers hors des tests ordinaires :
 * - `CLAIRIERE_FIGER_TEXTES=1` réécrit la référence (à ne lancer que sur un état dont les textes font foi) ;
 * - `CLAIRIERE_PLANCHE_COURRIELS=<dossier>` écrit le HTML de chaque e-mail dans ce dossier, pour la planche des rendus.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { CATALOGUE, EXPORTS, texteVisible } from "./catalogue-courriels"

const REFERENCE = path.join(__dirname, "fixtures", "courriels-textes.json")
const textes = () => Object.fromEntries(CATALOGUE.map(({ nom, courriel: c }) => [nom, { genre: c.genre, sujet: c.sujet, texte: c.texte, visible: texteVisible(c.html) }]))

describe("catalogue des e-mails", () => {
  it("couvre toutes les fonctions d'e-mail exportées", () => {
    // 17 dans gabarits.ts sur main 36e1464 ; passe des textes du 08/11 : 2 supprimées (jamais appelées), 1 ajoutée (remerciement d'achat).
    // 2 dans gabarits-parent.ts. Une nouvelle fonction fait rougir ce test tant qu'elle n'est pas au catalogue.
    // Rétractation (ordre 2026-11-09-1455, pièce A) : l'accusé de réception, 1 ajoutée.
    expect(EXPORTS).toEqual({ gabarits: 17, parent: 2 })
  })

  it.skipIf(!process.env.CLAIRIERE_FIGER_TEXTES)("fige la référence des textes", () => {
    mkdirSync(path.dirname(REFERENCE), { recursive: true })
    writeFileSync(REFERENCE, JSON.stringify(textes(), null, 2) + "\n")
  })

  it.skipIf(!process.env.CLAIRIERE_PLANCHE_COURRIELS)("écrit le HTML de chaque e-mail pour la planche", () => {
    const dossier = process.env.CLAIRIERE_PLANCHE_COURRIELS as string
    mkdirSync(dossier, { recursive: true })
    for (const { nom, courriel } of CATALOGUE) writeFileSync(path.join(dossier, `${nom}.html`), courriel.html)
    writeFileSync(path.join(dossier, "index.json"), JSON.stringify(CATALOGUE.map(({ nom, courriel }) => ({ nom, sujet: courriel.sujet, genre: courriel.genre })), null, 2))
  })
})

describe("aucun texte ne change", () => {
  const reference = JSON.parse(readFileSync(REFERENCE, "utf8")) as Record<string, { genre: string; sujet: string; texte: string; visible: string }>
  const actuels = textes()

  it("même liste d'e-mails que la référence", () => expect(Object.keys(actuels).sort()).toEqual(Object.keys(reference).sort()))

  for (const nom of Object.keys(reference)) {
    it(`${nom} : genre, sujet, texte brut et texte visible du HTML identiques`, () => {
      expect(actuels[nom]).toEqual(reference[nom])
    })
  }

  it("la référence n'est pas vide (une comparaison sur zéro e-mail ne prouverait rien)", () => {
    expect(Object.keys(reference).length).toBe(CATALOGUE.length)
    for (const r of Object.values(reference)) expect(r.visible.length).toBeGreaterThan(20)
  })
})
