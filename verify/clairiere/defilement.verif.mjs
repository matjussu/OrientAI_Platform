#!/usr/bin/env node
// Témoin du gardien du défilement (defilement.mjs), joué sur l'atelier lui-même : l'écran 7.1 ordinateur, dont le
// conteneur de page (.poss) est passé en overflow auto comme le sera la page servie. Trois passages :
//   sans levier       : le gardien doit trouver 0 boîte différente (mesure du 15/10 : 0 sur 292) ;
//   levier decalage   : il doit en trouver (tout le contenu descend d'1 px) ;
//   levier taille     : il doit en trouver exactement 1, le dernier enfant qui grandit sans bouger.
// Sort en code 1 si l'un des trois n'a pas le résultat attendu.
// Usage : node verify/clairiere/defilement.verif.mjs
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { mkdtempSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"

import { construirePage } from "./references.mjs"
import { figerDefilement } from "./defilement.mjs"
import { servirPoliceLocale } from "./police.mjs"

const ECRAN = "Ech-1-annee-ordi.dc.html"
const tmp = mkdtempSync(join(tmpdir(), "clairiere-defilement-"))
const b = await chromium.launch()
let echecs = 0

for (const [levier, attendu] of [[null, (n) => n === 0], ["decalage", (n) => n > 0], ["taille", (n) => n === 1]]) {
  const p = await b.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 })
  await servirPoliceLocale(p)
  await p.goto(construirePage(ECRAN, tmp).url)
  await p.evaluate(() => document.fonts.ready)
  await p.addStyleTag({ content: ".poss{overflow-y:auto;scrollbar-width:none}" })
  const r = await figerDefilement(p, [{ selecteur: ".poss", position: "haut" }], levier)
  const ok = r.total > 20 && attendu(r.differences.length)
  if (!ok) echecs++
  console.log(`${ok ? "OK   " : "ÉCHEC"} levier ${levier ?? "aucun"} : ${r.differences.length} boîte(s) différente(s) sur ${r.total}${r.differences.length ? ` (${r.differences[0]}${r.differences.length > 1 ? ", ..." : ""})` : ""}`)
  await p.close()
}
await b.close()
if (echecs) process.exit(1)
