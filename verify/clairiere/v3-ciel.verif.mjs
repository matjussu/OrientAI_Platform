/**
 * Témoin du ciel de l'accueil V3 à l'ordinateur (ordre 2026-11-07-1603, défaut vu par Jarvis sur la préversion de #150 : un
 * nuage du fond 11v coupé par le haut du bloc, fenêtre de 1920 x 911 px CSS). À chaque taille, aucun nuage ni vol d'oiseaux
 * VISIBLE ne doit être à cheval sur le bord du haut du bloc ; le vol est compté avec sa dérive de 18 px vers le haut.
 * Les nuages sont repérés par leur couleur de dessin (#2A9160, NUAGE de gen_fond_v3.py), pas par la classe qu'ajoute le
 * correctif : sinon le témoin ne voyait rien sur la version fautive (mesuré le 07/11).
 *   node verify/clairiere/v3-ciel.verif.mjs <base> [dossier de captures]
 *   TAILLES=1568x744,1920x911 (sinon un balayage de 258 tailles : 6 largeurs, hauteurs de 600 à 1440 par pas de 20) ; AVANT=1 : JavaScript coupé (rendu serveur, avant
 *   l'hydratation) ; CHEMIN=/?style=recent3&fond=11v pour la maquette.
 * Mesuré le 07/11 : rouge sur la maquette validée (1920x911 nuage, 1920x760 vol, 1568x744 nuage) ; vert sur la branche, 0
 * élément coupé sur les 258 tailles du balayage, avant et après hydratation.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
const [BASE, OUT] = process.argv.slice(2)
let tailles = process.env.TAILLES?.split(",").map((t) => t.split("x").map(Number))
if (!tailles) { tailles = []; for (const w of [1280, 1366, 1536, 1568, 1920, 2560]) for (let h = 600; h <= 1440; h += 20) tailles.push([w, h]) }
const b = await chromium.launch()
const coupes = [], visibles = { nuages: 0, vol: 0 }
// AVANT=1 : JavaScript coupé, l'état du rendu serveur, celui qu'on voit avant l'hydratation.
const avant = process.env.AVANT === "1"
for (const [w, h] of tailles) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", javaScriptEnabled: !avant })).newPage()
  await p.route("**/api/v1/moi", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"connecte":false}' }))
  await p.goto(`${BASE}${process.env.CHEMIN || "/"}`); await p.waitForSelector(".cq-ordi .v3f", { state: "attached" }); if (!avant) await p.waitForSelector(".cq-ordi .v3f[data-ciel]", { state: "attached" }); await p.waitForTimeout(200)
  const r = await p.evaluate(() => {
    const hr = document.querySelector(".cq-ordi .heros").getBoundingClientRect()
    return [...document.querySelectorAll('.cq-ordi .v3f [fill="#2A9160"], .cq-ordi .v3f .v3f-vol')].map((f) => {
      const q = f.getBoundingClientRect(), vol = f.classList.contains("v3f-vol")
      return { vol, vu: getComputedStyle(f).visibility !== "hidden", haut: q.top - hr.top - (vol ? 18 : 0), bas: q.bottom - hr.top }
    })
  })
  for (const e of r) {
    if (e.vu && e.haut < 0 && e.bas > 0) coupes.push(`${w}x${h} ${e.vol ? "vol" : "nuage"} (${Math.round(e.haut)}..${Math.round(e.bas)})`)
    if (e.vu && e.bas > 0) visibles[e.vol ? "vol" : "nuages"]++
  }
  if (OUT) await p.locator(".cq-ordi .heros").screenshot({ path: `${OUT}/heros-${w}x${h}.png` })
  await p.close()
}
await b.close()
if (!r_ok()) process.exit(1)
function r_ok() {
  console.log(`${tailles.length} tailles ; éléments coupés et visibles : ${coupes.length} ${coupes.slice(0, 12).join(" ")}`)
  console.log(`éléments montrés en entier : nuages ${visibles.nuages}, vol ${visibles.vol}`)
  if (!tailles.length) throw new Error("aucune taille jouée")
  return coupes.length === 0
}
