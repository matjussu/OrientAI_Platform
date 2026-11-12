/**
 * Frise Échelle, correctifs de l'ordre 2026-11-11-1246 : la hampe et le soleil, au pixel, au repos et survolé.
 *   node verify/clairiere/frise-hampe.capture.mjs <BASE> <LxH> <sortie>
 * Même doublure que frise-echelle.capture.mjs (compte connecté, terminale, horloge fixe), mêmes cinq cas. Pour chaque
 * date et chaque état (repos ; survol à la souris, mouvement permis ; survol en mouvement réduit), une vignette de 32 x 46
 * px centrée sur le point de la date, du haut de la hampe à 12 px sous le trait, est prise deux fois : telle quelle (A),
 * puis avec les hampes et les crans de mois masqués (B). Ce qui diffère entre A et B est donc une hampe ou un cran.
 * Contrôles, tous comptés dans le rouge :
 *   hampe   drapeau du haut : aucune différence A/B du haut du disque jusqu'en bas de la vignette (dans le disque, sur
 *           le trait, de l'autre côté) ; drapeau du bas : aucune différence du haut de la vignette jusqu'au bas du trait.
 *           Colonnes : le point de la date, 4 px de chaque côté. Lignes exemptées : les deux premières lignes du disque
 *           (son bord adouci et la première pleine) et celle juste au-dessus du trait. Mesuré le 11/11 sur le correctif (1024 px) : 7 écarts
 *           de 1 ou 2 px, tous dans ces deux lignes, en teintes de disque (jusqu'à 58 en somme RVB), dont un sous un
 *           drapeau du BAS où aucune hampe n'approche ; le même bruit qu'entre deux captures de la même page (voir
 *           « reduit »). Une hampe qui entre dans le disque ou passe le trait couvre plusieurs lignes : elle reste vue.
 *   trait   les deux lignes du trait, sur 12 px de chaque côté du point (bornées à la longueur du trait : une date à
 *           3 jours est à moins de 12 px de son début), sont de la couleur du trait (A) : aucun cran ni aucune hampe
 *           ne le coupe.
 *   vide    dans la colonne du point, aucune ligne entre le bas du disque et le trait. Seule la colonne du point : à
 *           côté, un disque tangent au trait (soleil levé) finit à moins d'un pixel du trait et son bord adouci comptait
 *           comme vide (mesuré le 11/11 sur main). Le vide du survol de main (3 lignes) reste rouge dans cette colonne.
 *   reduit  en mouvement réduit, le haut du disque survolé est à la même ligne qu'au repos (colonne du point). Pas
 *           de comparaison au pixel : deux captures de la même page varient de 16 à 26, parfois plus de 40 (somme RVB),
 *           sur 1 ou 2 pixels du bord du disque (anticrénelage, mesuré le 11/11 sur main, 5 dates sur 60).
 * Leviers de falsification (chacun doit rougir) :
 *   SABOTAGE=hampe  la hampe du haut descend 6 px sous le trait, celle du bas monte 12 px à travers le trait ;
 *   SABOTAGE=vide   au survol, le soleil entier monte de 3 px (le dessin de main) ;
 *   SABOTAGE=reduit le soleil monte de 3 px au survol, même en mouvement réduit.
 * Témoin : la build de main (1cc3504) doit rougir sur « trait » (cran du 1er avril et du 1er juin) et sur « vide » au
 * survol, avant toute correction. Sortie : resultats.json, vignettes brutes (pour les planches), une ligne par cas.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const [BASE, TAILLE, OUT] = process.argv.slice(2)
const [w, h] = TAILLE.split("x").map(Number)
mkdirSync(OUT, { recursive: true })
const SABOTAGE = process.env.SABOTAGE

const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } })
const RDV = JSON.stringify({ date: "2027-02-18", libelle: "18 févr.", quoi: "Visio avec Ella", heure: "18:00", avec: "Ella" })
const OFFRES = { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } }
const CAS = [
  ["4-dates", "2026-11-10T10:00:00+01:00", {}],
  ["2-dates", "2027-03-20T10:00:00+01:00", {}],
  ["1-date", "2027-04-15T10:00:00+02:00", {}],
  ["proche", "2027-01-15T10:00:00+01:00", {}],
  ["rendez-vous", "2027-02-10T10:00:00+01:00", { clairiere_rendez_vous_v1: RDV }],
]

/** Masque des hampes et des crans pour l'image B ; il ne touche ni au soleil, ni au trait, ni aux textes. */
const SANS_HAMPE = `.ech .ech-texte { border-color: transparent !important }
.ech .ech-texte::after, .ech .ech-texte::before, .ech .ech-cran { visibility: hidden !important }`
const LEVIERS = {
  hampe: `.ech [data-cote="haut"] .ech-texte::after { bottom: -34px !important; height: 34px !important }
.ech [data-cote="bas"] .ech-texte::before { content: ""; position: absolute; left: -2px; top: -12px; width: 2px; height: 12px; background: var(--r-ligne) }
.ech [data-cote="bas"][data-ancre="fin"] .ech-texte::before { left: auto; right: -2px }`,
  vide: `.ech .ech-date:hover .ech-soleil { translate: 0 -3px }`,
  reduit: `.ech .ech-date:hover .ech-soleil { translate: 0 -3px }`,
}
const VW = 32, HAUT = 34, BAS = 12

const ecart = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2])

async function pixels(page, buf) {
  return page.evaluate(async (b64) => {
    const o = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    const bm = await createImageBitmap(new Blob([o], { type: "image/png" }))
    const c = new OffscreenCanvas(bm.width, bm.height)
    const x = c.getContext("2d")
    x.drawImage(bm, 0, 0)
    return { w: bm.width, h: bm.height, d: Array.from(x.getImageData(0, 0, bm.width, bm.height).data) }
  }, buf.toString("base64"))
}
const px = (im, x, y) => { const i = (y * im.w + x) * 4; return [im.d[i], im.d[i + 1], im.d[i + 2]] }

async function ouvrir(nav, [, horloge, stockage], reduit) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: reduit ? "reduce" : "no-preference", deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date(horloge))
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  const json = (r, c) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(c) })
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    return json(r, u === "/api/v1/moi" ? MOI : u === "/api/v1/offres" ? OFFRES : u === "/api/v1/paiement/etat" ? { etat: "" } : { ok: true })
  })
  await page.addInitScript((s) => { try { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v) } catch {} }, { orientai_profile_v1: PROFIL, ...stockage })
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {})
  await page.waitForSelector(".cq-ordi .frise.ech .ech-soleil", { timeout: 15000 }).catch((e) => erreurs.push("attente: " + e.message))
  await settle(page, { extraMs: 600 })
  if (LEVIERS[SABOTAGE]) await page.addStyleTag({ content: LEVIERS[SABOTAGE] })
  return { ctx, page, erreurs }
}

/** Vignette A (telle quelle) et B (sans hampes ni crans) autour de la date i, dans l'état courant de la page. */
async function vignettes(page, i) {
  const g = await page.evaluate((i) => {
    const li = document.querySelectorAll(".cq-ordi .ech-date")[i]
    const t = document.querySelector(".cq-ordi .ech-trait").getBoundingClientRect()
    return { cx: li.getBoundingClientRect().left, axe: t.top, tg: t.left, td: t.right, cote: li.dataset.cote, ancre: li.dataset.ancre, leve: li.querySelector(".ech-soleil").hasAttribute("data-leve"), texte: li.textContent }
  }, i)
  const clip = { x: Math.round(g.cx) - VW / 2, y: Math.round(g.axe) - HAUT, width: VW, height: HAUT + BAS }
  const large = { x: Math.round(g.cx) - 48, y: Math.round(g.axe) - 40, width: 96, height: 64 }
  const a = await page.screenshot({ clip })
  const aLarge = await page.screenshot({ clip: large })
  const tag = await page.addStyleTag({ content: SANS_HAMPE })
  const b = await page.screenshot({ clip })
  await tag.evaluate((n) => n.remove())
  return { g, a, b, aLarge, cxV: Math.round(g.cx - clip.x - 0.5), traitG: Math.ceil(g.tg - clip.x), traitD: Math.floor(g.td - clip.x) - 1 }
}

/** Couleurs des jetons (accueil-v3.css) : --r-vert (soleil vert et trait) et --r-soleil (prochaine date). */
const VERT = [18, 122, 73], JAUNE = [246, 196, 69]
const estSoleil = (p) => ecart(p, VERT) <= 40 || ecart(p, JAUNE) <= 40

/**
 * Le disque dans la colonne du point, cherché en REMONTANT depuis la ligne au-dessus du trait : la plus basse ligne de
 * couleur soleil, puis les lignes contiguës au-dessus. Pas depuis le haut de la vignette : le texte d'un drapeau du haut
 * peut passer au-dessus d'une date du bas (mesuré le 11/11 à 1024 px, la recherche s'arrêtait sur le texte).
 */
function disque(I, c, axe) {
  let bas = axe - 1
  while (bas >= 0 && !estSoleil(px(I, c, bas))) bas--
  if (bas < 0) return null
  let haut = bas
  while (haut > 0 && estSoleil(px(I, c, haut - 1))) haut--
  return { haut, bas }
}

function controler(A, B, v) {
  const fautes = []
  const c = v.cxV, axe = HAUT
  const dB = disque(B, c, axe), dA = disque(A, c, axe)
  if (!dB || !dA) return { fautes: ["pas de disque dans la colonne du point"] }
  // Hampe : A et B identiques là où aucune hampe ni aucun cran ne doit paraître. Bords adoucis exemptés (en-tête).
  const bords = new Set([dB.haut - 1, dB.haut, axe - 1])
  const lignes = v.g.cote === "haut" ? [dB.haut - 1, A.h] : [0, axe + 2]
  let diff = 0
  const ou = []
  for (let y = lignes[0]; y < lignes[1]; y++) for (let x = c - 4; x <= c + 4; x++) {
    if (bords.has(y) || ecart(px(A, x, y), px(B, x, y)) <= 6) continue
    diff++
    ou.push([x - c, y - axe, px(A, x, y), px(B, x, y)])
  }
  if (diff) fautes.push(`hampe ${diff} px`)
  // Trait : ses deux lignes, sur 12 px de chaque côté du point et dans sa longueur réelle, sont de la couleur du trait.
  let coupe = 0
  for (const y of [axe, axe + 1]) for (let x = Math.max(c - 12, v.traitG); x <= Math.min(c + 12, v.traitD); x++) if (ecart(px(A, x, y), VERT) > 40) coupe++
  if (coupe) fautes.push(`trait coupé ${coupe} px`)
  // Vide : lignes entre le bas du disque et le trait, colonne du point.
  const vide = axe - 1 - dA.bas
  if (vide) fautes.push(`vide ${vide} px`)
  return { fautes, hautDisque: axe - dB.haut, hautDisqueA: axe - dA.haut, ...(ou.length && { hampeOu: ou.slice(0, 6) }) }
}

const nav = await chromium.launch()
const resultats = []
let rouges = 0
for (const cas of CAS) {
  const libre = await ouvrir(nav, cas, false)
  const reduit = await ouvrir(nav, cas, true)
  const n = await libre.page.locator(".cq-ordi .ech-date").count()
  for (let i = 0; i < n; i++) {
    const ligne = { cas: cas[0], i, etats: {} }
    for (const [etat, p] of [["repos", libre.page], ["survol", libre.page], ["reduit-repos", reduit.page], ["reduit-survol", reduit.page]]) {
      if (etat.endsWith("survol")) await p.locator(".cq-ordi .ech-date").nth(i).locator(".ech-texte").hover()
      else await p.mouse.move(1, 1)
      await p.waitForTimeout(400)
      const v = await vignettes(p, i)
      Object.assign(ligne, { cote: v.g.cote, ancre: v.g.ancre, leve: v.g.leve, texte: v.g.texte })
      const nom = `${cas[0]}-${i}-${etat}`
      writeFileSync(`${OUT}/${nom}.png`, v.aLarge)
      const A = await pixels(p, v.a), B = await pixels(p, v.b)
      ligne.etats[etat] = controler(A, B, v)
    }
    // Mouvement réduit : le haut du disque ne bouge pas au survol.
    const bouge = ligne.etats["reduit-survol"].hautDisqueA - ligne.etats["reduit-repos"].hautDisqueA
    if (bouge) ligne.etats["reduit-survol"].fautes.push(`monte de ${bouge} px en mouvement réduit`)
    const fautes = Object.entries(ligne.etats).flatMap(([k, e]) => e.fautes.map((f) => `${k}: ${f}`))
    ligne.erreurs = [...libre.erreurs, ...reduit.erreurs]
    if (ligne.erreurs.length) fautes.push(`console ${ligne.erreurs.length}`)
    if (fautes.length) rouges++
    resultats.push(ligne)
    console.log(`${cas[0]} #${i} ${ligne.cote}/${ligne.ancre}${ligne.leve ? " levé" : ""} (${ligne.texte}) | disque ${ligne.etats.repos.hautDisque} px au repos, ${ligne.etats.survol.hautDisqueA} survolé${fautes.length ? `  <- ${fautes.join(" ; ")}` : " | vert"}`)
  }
  await libre.ctx.close()
  await reduit.ctx.close()
}
await nav.close()
if (!resultats.length) throw new Error("aucune date contrôlée : une preuve sur zéro date ne prouve rien")
writeFileSync(`${OUT}/resultats.json`, JSON.stringify(resultats, null, 2))
console.log(`${resultats.length} dates, ${rouges} rouges`)
process.exitCode = rouges ? 1 : 0
