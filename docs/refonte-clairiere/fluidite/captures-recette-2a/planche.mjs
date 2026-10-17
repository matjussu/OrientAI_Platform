// Planche avant / après : AVANT=<dossier> APRES=<dossier> SORTIE=<fichier.png> CAS=<nom> [BANDES=1]
// BANDES=1 : ajoute au-dessus et au-dessous de la capture deux bandes peintes de la couleur du canevas mesurée
// (canevas.json), à la place des zones que Safari 26 peint hors de la page. SIMULATION : c'est la couleur que Safari
// lit, pas un rendu de Safari (Playwright WebKit n'a pas son habillage).
import { createRequire } from "node:module"
import { readFileSync } from "node:fs"

const require = createRequire("/home/matteo_linux/projets/OrientAI_Platform-wt-fluidite/package.json")
const sharp = require("/home/matteo_linux/projets/OrientAI_Platform-wt-fluidite/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp")
const { AVANT, APRES, SORTIE, CAS, BANDES } = process.env
const HAUT = 120, BAS = 180, MARGE = 40, TITRE = 70 // en pixels de capture (DPR 2)

async function colonne(dossier, libelle) {
  const img = sharp(`${dossier}/${CAS}.png`)
  const { width: w, height: h } = await img.metadata()
  const couleur = JSON.parse(readFileSync(`${dossier}/canevas.json`, "utf8"))[CAS]
  const [r, g, b] = couleur.match(/\d+/g).map(Number)
  const hb = BANDES ? HAUT : 0, bb = BANDES ? BAS : 0
  const svg = `<svg width="${w}" height="${TITRE}" xmlns="http://www.w3.org/2000/svg"><text x="0" y="48" font-family="sans-serif" font-size="26" font-weight="700" fill="#1F3D2B">${libelle}${BANDES ? ` : fond ${"#" + couleur.match(/\d+/g).map((v) => Number(v).toString(16).padStart(2, "0")).join("").toUpperCase()}` : ""}</text></svg>`
  const fond = sharp({ create: { width: w, height: TITRE + hb + h + bb, channels: 3, background: { r: 255, g: 255, b: 255 } } })
  const calques = [{ input: Buffer.from(svg), top: 0, left: 0 }]
  if (BANDES) {
    calques.push({ input: { create: { width: w, height: hb, channels: 3, background: { r, g, b } } }, top: TITRE, left: 0 })
    calques.push({ input: { create: { width: w, height: bb, channels: 3, background: { r, g, b } } }, top: TITRE + hb + h, left: 0 })
  }
  calques.push({ input: await img.toBuffer(), top: TITRE + hb, left: 0 })
  return { buf: await fond.composite(calques).png().toBuffer(), w, h: TITRE + hb + h + bb }
}
const a = await colonne(AVANT, "Avant")
const b = await colonne(APRES, "Après")
const piedTexte = BANDES ? "Bandes : SIMULATION avec le fond du document, pas un rendu de Safari." : ""
const pied = 60
const W = a.w + b.w + MARGE * 3, H = Math.max(a.h, b.h) + MARGE * 2 + pied
const svgPied = `<svg width="${W}" height="${pied}" xmlns="http://www.w3.org/2000/svg"><text x="${MARGE}" y="36" font-family="sans-serif" font-size="17" fill="#555">${piedTexte}</text></svg>`
await sharp({ create: { width: W, height: H, channels: 3, background: { r: 255, g: 255, b: 255 } } })
  .composite([{ input: a.buf, top: MARGE, left: MARGE }, { input: b.buf, top: MARGE, left: MARGE * 2 + a.w }, { input: Buffer.from(svgPied), top: H - pied, left: 0 }])
  .png().toFile(SORTIE)
console.log(SORTIE)
