/**
 * Captures du témoin de la V3 au téléphone (ordre 2026-11-07-2016). Un seul serveur à la fois sur la machine (5 Go de RAM) :
 * on capture A, puis B, chacun dans son dossier, et `v3-telephone-compare.py` compare les deux dossiers.
 *   node verify/clairiere/v3-telephone.capture.mjs <BASE> <LxH> <sortie>
 * Par écran : image (mouvement réduit, horloge fixe, doublure du serveur de comptes, forme de v3-ordinateur.temoin.mjs),
 * DOM visible (éléments affichés, hors scripts) et erreurs de la console, sans filtre. Les états sont ceux du témoin de
 * l'ordinateur, plus le menu du téléphone. ECRANS=<regex> restreint la liste.
 * Levier de falsification : SABOTAGE=dom (un attribut en plus) ou SABOTAGE=image (un contour de 1 px), sur la capture ;
 * la comparaison doit rougir.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const [BASE, TAILLE, OUT] = process.argv.slice(2)
const [w, h] = TAILLE.split("x").map(Number)
mkdirSync(OUT, { recursive: true })
const SABOTAGE = process.env.SABOTAGE

const moiDe = (o) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: !o?.mineur, relecture_montree: !o?.mineur, ...o })
const VISITEUR = { connecte: false, offre: "gratuit", reste: 1, retour_le: null, pause: null, mineur: null, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: null, prenom: null, classe: null, voie: null, notifications: false, appareil_marque: null, relecture: false, relecture_montree: false }
const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } })
const t = "2026-11-07T09:00:00.000Z"
const CONV = JSON.stringify({ version: 2, conversations: [{ id: "c1", title: "Licence ou BUT en informatique ?", createdAt: t, updatedAt: t, messages: [{ id: "m1", role: "user", content: "Licence ou BUT en informatique ?", createdAt: t }, { id: "m2", role: "assistant", content: "Les deux mènent à l'informatique. Le BUT est plus appliqué, la licence plus théorique.", createdAt: t }] }] })

// [nom, chemin, moi, stockage, geste]
export const ECRANS = [
  ["accueil-visiteur", "/", VISITEUR, {}],
  ["accueil-connecte-profil", "/", moiDe({}), { orientai_profile_v1: PROFIL }],
  ["accueil-connecte-sans-profil", "/", moiDe({}), {}],
  ["menu-visiteur", "/", VISITEUR, {}, "menu"],
  ["menu-connecte", "/", moiDe({}), { orientai_profile_v1: PROFIL, orientai_history_v2: CONV }, "menu"],
  ["conversation", "/conversation/c1", moiDe({}), { orientai_profile_v1: PROFIL, orientai_history_v2: CONV }],
  ["echeances-visiteur", "/echeances", VISITEUR, {}],
  ["echeances-terminale", "/echeances", moiDe({}), {}],
  ["echeances-licence2", "/echeances", moiDe({ classe: "licence2" }), {}],
  ["possibilites-vide", "/mes-possibilites", moiDe({}), {}],
  ["reglages-visiteur", "/reglages", VISITEUR, {}],
  ["reglages-connecte", "/reglages", moiDe({}), {}],
  ["rendez-vous", "/rendez-vous", moiDe({}), {}],
  ["rendez-vous-prevenu", "/rendez-vous", moiDe({}), {}, "prevenir"],
  ["compte", "/compte", moiDe({}), {}],
  ["inscription", "/inscription", VISITEUR, {}],
  ["connexion", "/connexion", VISITEUR, {}],
  ["classe", "/bienvenue/classe", moiDe({ onboarding: "classe", prenom: null, classe: null, voie: null }), {}],
  ["filiere", "/bienvenue/filiere", moiDe({ onboarding: "filiere", prenom: null, voie: null }), {}],
  ["prenom", "/bienvenue/prenom", moiDe({ onboarding: "prenom", prenom: null }), {}],
  ["offres-terminale", "/offres?depuis=visite", moiDe({}), {}],
  ["offres-licence2", "/offres?depuis=visite", moiDe({ classe: "licence2" }), {}],
  ["invitation-barre", "/", VISITEUR, {}, "invitation"],
  ["accessibilite", "/accessibilite", VISITEUR, {}],
]

const OFFRES = { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } }

async function capturer(nav, [nom, chemin, moi, stockage, geste]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", deviceScaleFactor: 1, hasTouch: w < 768, isMobile: false })
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date("2026-11-07T10:00:00+01:00"))
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  const json = (r, s, c) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(c) })
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    if (u === "/api/v1/moi") return json(r, 200, moi)
    if (u === "/api/v1/offres") return json(r, 200, OFFRES)
    if (u === "/api/v1/paiement/etat") return json(r, 200, { etat: "" })
    return json(r, 200, { ok: true })
  })
  await page.addInitScript((s) => { try { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v) } catch {} }, stockage)
  await page.goto(BASE + chemin, { waitUntil: "networkidle" }).catch(() => {})
  await page.waitForTimeout(1800)
  const tel = w < 768
  if (geste === "prevenir") {
    await page.locator(`${tel ? '[data-rdv="tel"]' : '[data-rdv="ordi"]'} button:has-text("Me prévenir")`).first().click().catch((e) => erreurs.push("geste: " + e.message))
    await page.waitForTimeout(900)
  }
  if (geste === "menu") {
    await page.locator('.cq-tel button[aria-label="Menu"]').first().click().catch((e) => erreurs.push("geste: " + e.message))
    await page.waitForTimeout(900)
  }
  if (geste === "invitation") {
    if (!tel) await page.locator('.cq-ordi .side a:has-text("Se connecter"), .cq-ordi .side button:has-text("Se connecter")').first().click().catch((e) => erreurs.push("geste: " + e.message))
    else {
      await page.locator('.cq-tel button[aria-label="Menu"]').first().click().catch(() => {})
      await page.waitForTimeout(600)
      await page.locator('button:has-text("Se connecter"), a:has-text("Se connecter")').last().click().catch((e) => erreurs.push("geste: " + e.message))
    }
    await page.waitForTimeout(900)
  }
  if (SABOTAGE) {
    await page.evaluate((s) => {
      const el = [...document.querySelectorAll("body *")].find((e) => e.getClientRects().length && getComputedStyle(e).display !== "none" && e.offsetWidth > 100)
      if (s === "dom") el?.setAttribute("data-sabotage", "")
      if (s === "image" && el) el.style.outline = "1px solid #f0f"
    }, SABOTAGE)
  }
  const dom = await page.evaluate(() => {
    const out = []
    const visite = (n, prof) => {
      if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, " ").trim(); if (t) out.push(" ".repeat(prof) + JSON.stringify(t)); return }
      if (n.nodeType !== 1) return
      const tag = n.tagName.toLowerCase()
      if (["script", "style", "link", "meta", "noscript", "next-route-announcer", "template"].includes(tag)) return
      const cs = getComputedStyle(n)
      if (cs.display === "none") return
      // Iframe de mesure de Stripe : nom aléatoire à chaque chargement (bruit relevé le 07/11).
      // Le port du serveur (dans l'adresse de l'iframe de Stripe) change d'une capture à l'autre : il est retiré.
      const attrs = [...n.attributes].filter((a) => !(tag === "iframe" && a.name === "name")).map((a) => `${a.name}=${JSON.stringify(a.value.replace(/localhost(%3A|:)\d+/g, "localhost"))}`).sort().join(" ")
      out.push(" ".repeat(prof) + `<${tag} ${attrs}>`)
      for (const c of n.childNodes) visite(c, prof + 1)
    }
    visite(document.body, 0)
    return out.join("\n")
  })
  // Débordement horizontal de la page (un écran de téléphone ne défile jamais de côté).
  const deborde = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth))
  await page.screenshot({ path: `${OUT}/${nom}.png` })
  writeFileSync(`${OUT}/${nom}.dom.txt`, dom)
  const adresse = page.url()
  await ctx.close()
  return { ecran: nom, erreurs, adresse, deborde }
}

const seulement = process.env.ECRANS ? new RegExp(process.env.ECRANS) : null
const nav = await chromium.launch()
const resultats = []
for (const e of ECRANS) {
  if (seulement && !seulement.test(e[0])) continue
  const r = await capturer(nav, e)
  resultats.push(r)
  console.log(e[0], "| erreurs:", r.erreurs.length, "| déborde:", r.deborde)
}
await nav.close()
if (!resultats.length) throw new Error("aucun écran capturé : une preuve sur zéro écran ne prouve rien")
writeFileSync(`${OUT}/resultats.json`, JSON.stringify(resultats, null, 2))
