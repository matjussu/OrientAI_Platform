/**
 * Témoin de la V3 à l'ordinateur (ordre 2026-11-07-1603). Deux comparaisons, écran par écran, avec une doublure du serveur de
 * comptes (page.route, forme de parcours-reel.verif.mjs), horloge fixe, mouvement réduit :
 *   - téléphone : A = main, B = la branche, 390x844 ; DOM visible (éléments affichés, hors scripts) ET image doivent être égaux ;
 *   - ordinateur : A = la maquette validée (branche locale maquette/accueil-meme-structure, avec ?style=recent3), B = la branche
 *     sans paramètre, 1536x695 et 1920x840 ; l'image doit être égale (le DOM diffère par construction : chemins des logos,
 *     paramètres d'adresse).
 *   node verify/clairiere/v3-ordinateur.temoin.mjs <A> <B> <LxH> <sortie> [paramètre de A]
 *   python3 verify/clairiere/v3-ordinateur-images.py <sortie>
 * Comptes ouverts aux deux builds (CLAIRIERE_COMPTES=on), comme la prod. Levier de falsification : SABOTAGE=dom (un attribut
 * en plus dans B) ou SABOTAGE=image (un contour de 1 px dans B) ; le témoin doit rougir (mesuré le 07/11 : DOM différent et
 * 34 pixels). Bruit mesuré le 07/11 : 34 pixels sur Échéances au téléphone, aussi de main contre main. Limite : l'attente est fixe
 * (1,8 s) ; sous charge (moyenne de 10 sur 4 cœurs, 07/11), une scène du parcours de main n'était pas encore rendue : faux rouge
 * de 329 160 pixels sur « filiere », 0 au rejeu. Un écart massif se rejoue avant de se lire.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const [A, B, TAILLE, OUT, PARAM_A = ""] = process.argv.slice(2)
const [w, h] = TAILLE.split("x").map(Number)
mkdirSync(OUT, { recursive: true })
const SABOTAGE = process.env.SABOTAGE // "dom" : B reçoit un attribut en plus ; "image" : B reçoit un trait de 1 px. Le témoin doit rougir.

const moiDe = (o) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: !o?.mineur, relecture_montree: !o?.mineur, ...o })
const VISITEUR = { connecte: false, offre: "gratuit", reste: 1, retour_le: null, pause: null, mineur: null, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: null, prenom: null, classe: null, voie: null, notifications: false, appareil_marque: null, relecture: false, relecture_montree: false }
const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } })
const t = "2026-11-07T09:00:00.000Z"
const CONV = JSON.stringify({ version: 2, conversations: [{ id: "c1", title: "Licence ou BUT en informatique ?", createdAt: t, updatedAt: t, messages: [{ id: "m1", role: "user", content: "Licence ou BUT en informatique ?", createdAt: t }, { id: "m2", role: "assistant", content: "Les deux mènent à l'informatique. Le BUT est plus appliqué, la licence plus théorique.", createdAt: t }] }] })

// [nom, chemin, moi, stockage, geste]
const ECRANS = [
  ["accueil-visiteur", "/", VISITEUR, {}],
  ["accueil-connecte-profil", "/", moiDe({}), { orientai_profile_v1: PROFIL }],
  ["accueil-connecte-sans-profil", "/", moiDe({}), {}],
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

async function capturer(base, param, [nom, chemin, moi, stockage, geste], cote, etiquette) {
  const nav = await chromium.launch()
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", deviceScaleFactor: 1 })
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
  const sep = chemin.includes("?") ? "&" : "?"
  const url = base + chemin + (param ? sep + param + (chemin === "/" ? "&fond=11v" : "") : "")
  await page.goto(url, { waitUntil: "networkidle" }).catch(() => {})
  await page.waitForTimeout(1800)
  const zoneRdv = cote === "tel" ? '[data-rdv="tel"]' : '[data-rdv="ordi"]'
  if (geste === "prevenir") {
    await page.locator(`${zoneRdv} button:has-text("Me prévenir")`).first().click().catch((e) => erreurs.push("geste: " + e.message))
    await page.waitForTimeout(900)
  }
  if (geste === "invitation") {
    const sel = cote === "tel" ? null : '.cq-ordi .side a:has-text("Se connecter"), .cq-ordi .side button:has-text("Se connecter")'
    if (sel) await page.locator(sel).first().click().catch((e) => erreurs.push("geste: " + e.message))
    else {
      await page.locator('.cq-tel button[aria-label="Menu"]').first().click().catch(() => {})
      await page.waitForTimeout(600)
      await page.locator('button:has-text("Se connecter"), a:has-text("Se connecter")').last().click().catch((e) => erreurs.push("geste: " + e.message))
    }
    await page.waitForTimeout(900)
  }
  if (SABOTAGE && etiquette === "B") {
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
      const attrs = [...n.attributes].map((a) => `${a.name}=${JSON.stringify(a.value)}`).sort().join(" ")
      out.push(" ".repeat(prof) + `<${tag} ${attrs}>`)
      for (const c of n.childNodes) visite(c, prof + 1)
    }
    visite(document.body, 0)
    return out.join("\n")
  })
  const png = `${OUT}/${nom}-${etiquette}.png`
  await page.screenshot({ path: png })
  const adresse = page.url()
  await nav.close()
  return { dom, png, erreurs, adresse }
}

const cote = w < 768 ? "tel" : "ordi"
const resultats = []
const seulement = process.env.ECRANS ? new RegExp(process.env.ECRANS) : null
for (const e of ECRANS) {
  if (seulement && !seulement.test(e[0])) continue
  const a = await capturer(A, PARAM_A, e, cote, "A")
  const b = await capturer(B, "", e, cote, "B")
  writeFileSync(`${OUT}/${e[0]}-A.dom.txt`, a.dom)
  writeFileSync(`${OUT}/${e[0]}-B.dom.txt`, b.dom)
  resultats.push({ ecran: e[0], dom_identique: a.dom === b.dom, lignes_dom: [a.dom.split("\n").length, b.dom.split("\n").length], erreurs_A: a.erreurs, erreurs_B: b.erreurs, adresse_A: a.adresse, adresse_B: b.adresse })
  console.log(e[0], a.dom === b.dom ? "DOM =" : "DOM ≠", "| erreurs B:", b.erreurs.length)
}
writeFileSync(`${OUT}/resultats.json`, JSON.stringify(resultats, null, 2))
