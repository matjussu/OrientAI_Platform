/**
 * Transitions marquantes, filmées à côté de l'atelier (consigne de Matteo 14300 : les passages marquants seulement). Même geste des deux
 * côtés, mouvement normal. Le site est joué sur /essai-scene : même machine et même style que le parcours réel, sans serveur.
 *   BASE=http://localhost:4421 SORTIE=docs/refonte-clairiere/videos-comptes node verify/clairiere/parcours-videos.mjs
 */
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { chromium } from "@playwright/test"

import { routerAtelier, urlAtelier } from "./parcours-reference.mjs"

const BASE = process.env.BASE || "http://localhost:4421"
const SORTIE = process.env.SORTIE || "docs/refonte-clairiere/videos-comptes"
mkdirSync(SORTIE, { recursive: true })
const nav = await chromium.launch()
const carte = async (p) => {
  await p.locator("#pa-num").pressSequentially("4242424242424242", { delay: 5 })
  await p.locator("#pa-exp").pressSequentially("1234", { delay: 5 })
  await p.locator("#pa-cvc").pressSequentially("123", { delay: 5 })
  await p.locator(".pa-pay").click()
}
const PASSAGES = [
  { nom: "onboarding-classe", ecran: "I9-2", geste: (p) => p.getByRole("button", { name: "Terminale" }).click(), duree: 1800 },
  { nom: "offres-vers-paiement", ecran: "I9-5", geste: (p) => p.getByRole("button", { name: "Choisir au mois" }).click(), duree: 2200 },
  { nom: "paiement-sceau", ecran: "I10-1", geste: carte, duree: 4200 },
  { nom: "mur-ouverture", ecran: "I11-2", geste: async (p) => { await p.locator("#q-mur").fill("Comment je demande une bourse ?"); await p.getByRole("button", { name: "Envoyer" }).first().click() }, duree: 1800 },
]
async function film(url, passage, routeur) {
  const dossier = mkdtempSync(join(tmpdir(), "clairiere-film-"))
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, recordVideo: { dir: dossier, size: { width: 390, height: 844 } } })
  const p = await ctx.newPage()
  if (routeur) await routeur(p)
  await p.goto(url)
  await p.waitForSelector(".scene")
  await p.waitForTimeout(2500)
  await passage.geste(p)
  await p.waitForTimeout(passage.duree)
  await p.close()
  await ctx.close()
  return join(dossier, readdirSync(dossier)[0])
}
for (const passage of PASSAGES) {
  const e = `${passage.ecran}-tel`
  const a = await film(urlAtelier(e), passage, routerAtelier)
  const s = await film(`${BASE}/essai-scene?ecran=${e}&nu=1`, passage)
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-sseof", `-${(passage.duree + 800) / 1000}`, "-i", a, "-sseof", `-${(passage.duree + 800) / 1000}`, "-i", s, "-filter_complex", "[0:v]pad=iw+10:ih:0:0:magenta[g];[g][1:v]hstack", "-c:v", "libx264", "-crf", "32", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(SORTIE, `${passage.nom}.mp4`)])
  rmSync(a, { force: true })
  rmSync(s, { force: true })
  console.log("filmé :", passage.nom)
}
await nav.close()
