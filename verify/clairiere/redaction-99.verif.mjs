/**
 * Étape de rédaction et phrase d'étape la plus longue (contrat moteur-site des phrases d'attente, points 4 et 6 ; ordre
 * 2026-12-02-0910, demande de Jarvis) : au téléphone, une phrase de 99 caractères (« Je cherche des {type} près de {commune} »,
 * commune de 45 caractères, la plus longue de la base d'après le contrat) passe à la ligne sans troncature ni débordement,
 * et la rédaction qui suit est la ligne en cours, sans coche.
 *   node verify/clairiere/redaction-99.verif.mjs <BASE> <dossier des captures>
 * Le flux est doublé (fluxOuvert, etats-lot1.mjs) et reste ouvert : le tour est saisi en cours. /api/v1/moi est doublé en visiteur.
 * Sort en 1 si un contrôle échoue ; écrit une capture par largeur. Témoin : SABOTAGE=nowrap doit le faire sortir en 1.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
import { mkdirSync } from "node:fs"
import { join } from "node:path"

import { fluxOuvert } from "./etats-lot1.mjs"

const [BASE, OUT] = process.argv.slice(2)
if (!BASE || !OUT) throw new Error("usage : <BASE> <dossier des captures>")
mkdirSync(OUT, { recursive: true })

const LONGUE = "Je cherche des écoles d'ingénieurs avec prépa près de Saint-Rémy-en-Bouzemont-Saint-Genest-et-Isson"
const REDIGE = "Je mets tout ça au clair pour toi"
if (LONGUE.length !== 99) throw new Error(`la phrase doit faire 99 caractères, elle en fait ${LONGUE.length}`)
const TRAMES = [
  { type: "etape", texte: LONGUE, n: 1, outil: "chercher_formations" },
  { type: "etape_fin", n: 1, trouve: 3, erreur: null, texte: "3 formations trouvées" },
  { type: "etape", texte: REDIGE, n: 2, outil: "redaction" },
]
const VISITEUR = { connecte: false, offre: "gratuit", reste: 1, retour_le: null, pause: null, mineur: null, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: null, prenom: null, classe: null, voie: null, notifications: false, relecture: false, relecture_montree: false, appareil_marque: null, quota_semaine: 5 }

let echecs = 0
const check = (ok, quoi) => {
  console.log(`${ok ? "OK  " : "KO  "} ${quoi}`)
  if (!ok) echecs++
}
const nav = await chromium.launch()
for (const largeur of [320, 390]) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 844 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: "reduce", baseURL: BASE })
  const page = await ctx.newPage()
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    if (u === "/api/v1/ask/stream") return r.continue()
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(u === "/api/v1/moi" ? VISITEUR : { ok: true }) })
  })
  await fluxOuvert(page, TRAMES)
  await page.goto("/")
  await page.waitForSelector('html[data-coquille="prete"]')
  const champ = page.locator(".cq-tel textarea").first()
  await champ.fill("Quelles écoles d'ingénieurs près de chez moi ?")
  await champ.press("Enter")
  // Deux étapes au pas du site (rythme-etapes.ts) : la longue, puis la rédaction en cours.
  await page.waitForFunction((r) => [...document.querySelectorAll(".cq-tel .etapes .etape.cours")].some((li) => li.textContent.includes(r)), REDIGE, { timeout: 20_000 })
  // Témoin : SABOTAGE=nowrap interdit le retour à la ligne des étapes ; le contrôle de troncature doit alors rougir.
  if (process.env.SABOTAGE === "nowrap") await page.addStyleTag({ content: ".etapes .etape > span:last-child { white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important }" })
  await settle(page)
  await page.screenshot({ path: join(OUT, `redaction-99-tel-${largeur}.png`) })
  const m = await page.evaluate((longue) => {
    const lis = [...document.querySelectorAll(".cq-tel .etapes .etape")]
    const longueLi = lis.find((li) => li.textContent.includes(longue.slice(0, 30)))
    const span = longueLi?.querySelector(":scope > span:last-child")
    const r = longueLi?.getBoundingClientRect()
    const st = span ? getComputedStyle(span) : null
    return {
      lignes: lis.map((li) => ({ cours: li.classList.contains("cours"), coche: !!li.querySelector("svg path"), texte: li.textContent.replace(/\s+/g, " ").trim() })),
      entiere: !!span && span.textContent.replace(/\s+/g, " ").includes(longue),
      deborde_span: span ? span.scrollWidth > span.clientWidth + 1 : null,
      dans_ecran: r ? r.left >= 0 && r.right <= window.innerWidth + 0.5 : null,
      hauteur: r?.height ?? 0,
      ellipse: st ? st.textOverflow === "ellipsis" || st.whiteSpace === "nowrap" : null,
      page_deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    }
  }, LONGUE)
  console.log(`-- ${largeur} px : ${JSON.stringify(m.lignes)}`)
  check(m.entiere, `${largeur} px : la phrase de 99 caractères est là en entier`)
  check(m.deborde_span === false && m.ellipse === false, `${largeur} px : ni débordement ni troncature (nowrap ou points de suspension)`)
  check(m.dans_ecran === true && m.page_deborde === false, `${largeur} px : la ligne tient dans l'écran, la page ne défile pas de côté`)
  check(m.hauteur > 30, `${largeur} px : la phrase passe à la ligne (hauteur ${Math.round(m.hauteur)} px)`)
  const reds = m.lignes.filter((l) => l.texte.includes(REDIGE))
  check(reds.length === 1 && reds[0].cours && m.lignes.at(-1).cours, `${largeur} px : une seule rédaction, ligne en cours, la dernière`)
  check(erreurs.length === 0, `${largeur} px : 0 erreur de console (${erreurs.length})`)
  await ctx.close()
}
await nav.close()
process.exit(echecs ? 1 : 0)
