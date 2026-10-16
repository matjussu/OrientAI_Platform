/**
 * Vue agrandie de la carte (fiche 2.4, F3) : vignette de l'atelier devenue bouton, vue du prototype, vrai fond MapLibre
 * + PMTiles chargé au geste seulement, repli sur le contour du prototype.
 *
 * Mesuré, sur la fiche de l'état 2.4 (Conv-5-fiche, doublure de la route des fiches ; le fond vient du vrai magasin) :
 * - fiche ouverte : 0 requête vers le magasin et 0 octet de MapLibre (chargement au geste seulement) ;
 * - vignette : bouton nommé « Voir sur la carte : ... » ; un clic ouvre la vue, focus au retour, reste de la fiche
 *   inerte ; Échap ferme la vue (pas la fiche), focus rendu à la vignette ; un second Échap ferme la fiche ;
 * - FOND=ok : le vrai fond s'affiche (data-fond="carte"), épingle et mention OpenStreetMap posées ; zoom - et + ;
 * - FOND=absent (404), coupe (réseau coupé), invalide (200 qui n'est pas un PMTiles) : leviers sur la route du
 *   magasin ; la vue reste sur le contour (data-fond="contour"), la fiche reste entière, 0 erreur de la page ; le
 *   message réseau que le navigateur écrit lui-même pour une requête échouée est compté à part (au plus 1, vers le
 *   magasin) ; témoin FOND=vendor (MapLibre en 404) : repli tenu, et « 0 erreur de la page » ROUGE ;
 * - relevé des requêtes du magasin (statut, octets, x-vercel-cache) et des octets de MapLibre, dans RELEVE.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   NAV=chromium|firefox|webkit VUE=ordi|tel FOND=ok|absent|coupe|invalide|vendor [ENTREE=conversation|possibilites]
 *   [PLANCHES=dossier] node verify/clairiere/carte-agrandie.verif.mjs
 * [FICHE_REELLE=<fiches.json>:<id>] : avec ENTREE=possibilites, la fiche vient du vrai /api/v2/fiches (contrôle de prod).
 * ENTREE=possibilites ouvre la même fiche (C5-V1) depuis Mes possibilités : sous Firefox, l'état de la conversation
 * (fetch remplacé dans la page, etats-lot1.mjs) n'affiche jamais Claire (mesuré le 16/10, attente de 30 s expirée),
 * défaut du décor et non de la fiche.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"

import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { ETATS } from "./etats-lot2.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const NAV = process.env.NAV || "chromium"
const VUE = process.env.VUE || "ordi"
const FOND = process.env.FOND || "ok"
const PLANCHES = process.env.PLANCHES || null
const ENTREE = process.env.ENTREE || "conversation"
const HOTE = "https://ejzv3ahvid01ign1.public.blob.vercel-storage.com"
const { check, done } = makeCheck()
// axe comme fiche-tel.verif.mjs : axe-core de vitest-axe, mêmes règles.
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]
const axe = async (page) => {
  await page.addScriptTag({ path: AXE })
  return page.evaluate(async (t) => (await window.axe.run(document, { runOnly: { type: "tag", values: t } })).violations.map((v) => `${v.id} (${v.nodes.length})`), TAGS)
}

const ordi = VUE === "ordi"
const etat = ETATS[ordi ? "Conv-5-fiche-ordi.dc.html" : "Conv-5-fiche-tel.dc.html"]
const s = await launchPage({ device: ordi ? { width: 1280, height: 800 } : { width: 390, height: 844 }, hasTouch: !ordi, navigateur: NAV, webgl: true })
const p = s.page
const consoleTout = []
// Erreurs à la console, avec leur origine : un échec réseau est écrit par le navigateur lui-même (« Failed to load
// resource », CORS sous Firefox), sans qu'aucun code de la page ne puisse l'empêcher ; il est compté à part, et
// seulement s'il vise l'hôte du magasin. Toute autre erreur reste une erreur de la page.
const erreurs = []
p.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") consoleTout.push(`${m.type()} : ${m.text()}`)
  if (m.type() !== "error") return
  const reseau = /^Failed to load resource: /.test(m.text()) || /Cross-Origin Request Blocked.*CORS request did not succeed/.test(m.text())
  const visee = m.location()?.url || (m.text().match(/https:\/\/[^\s]+/) ?? [""])[0]
  erreurs.push({ texte: m.text(), reseauMagasin: reseau && visee.startsWith(HOTE) })
})
const erreursPage = []
p.on("pageerror", (e) => erreursPage.push(String(e)))

// Leviers de panne, sur la route du magasin seulement.
if (FOND === "absent") await p.route(`${HOTE}/**`, (r) => r.fulfill({ status: 404, contentType: "text/plain", body: "Not Found" }))
if (FOND === "coupe") await p.route(`${HOTE}/**`, (r) => r.abort("internetdisconnected"))
// Témoin du tri des messages : MapLibre introuvable (404 sur nos fichiers). Le repli doit tenir, et le contrôle
// « 0 erreur de la page » doit ROUGIR : un échec réseau hors du magasin n'est pas excusé.
if (FOND === "vendor") await p.route("**/vendor/maplibre-gl-*/**", (r) => r.fulfill({ status: 404, contentType: "text/plain", body: "Not Found" }))
if (FOND === "invalide") await p.route(`${HOTE}/**`, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>pas un pmtiles</title>" }))

const magasin = []
const maplibre = []
p.on("response", async (r) => {
  const u = r.url()
  if (u.startsWith(HOTE)) {
    const h = r.headers()
    // Octets servis lus dans Content-Range (le corps d'une réponse annulée n'est plus lisible) ; sinon Content-Length.
    const cr = /bytes (\d+)-(\d+)\//.exec(h["content-range"] ?? "")
    const octets = cr ? Number(cr[2]) - Number(cr[1]) + 1 : Number(h["content-length"] ?? 0)
    magasin.push({ statut: r.status(), range: r.request().headers().range ?? null, octets, cache: h["x-vercel-cache"] ?? null, t: Date.now() })
  }
  if (u.includes("/vendor/maplibre-gl-")) {
    let octets = null
    try { octets = (await r.body()).length } catch { octets = null }
    maplibre.push({ fichier: u.split("/").pop(), statut: r.status(), octets })
  }
})
p.on("requestfailed", (r) => { if (r.url().startsWith(HOTE)) magasin.push({ statut: "échec", erreur: r.failure()?.errorText, t: Date.now() }) })

// Déploiement protégé (prévisualisation Vercel) : PARTAGE = lien de partage, ouvert d'abord pour poser le cookie.
if (process.env.PARTAGE) await p.goto(process.env.PARTAGE)
if (ENTREE === "possibilites") {
  // FICHE_REELLE=<fichier json>:<id> : fiche réelle, demandée au vrai /api/v2/fiches (contrôle de prod), sans doublure ;
  // l'instantané de Mes possibilités est tiré de ce fichier (fiches relevées sur la prod).
  const reelle = process.env.FICHE_REELLE?.match(/^(.*):((?:psup|psup_app|mm):.+)$/)
  const C5 = JSON.parse(readFileSync(new URL("../../docs/refonte-clairiere/contrats/vecteurs/C5-fiche.json", import.meta.url), "utf8"))
  const f = reelle
    ? JSON.parse(readFileSync(reelle[1], "utf8")).fiches.find((x) => x.id === reelle[2])
    : { ...C5.vecteurs.find((x) => x.id === "C5-V1").fiche, id: "psup:c5-v1" }
  const t = "2027-02-10T10:00:00.000Z"
  if (!reelle) await p.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [f], inconnus: [] }) }))
  await p.goto(BASE + "/accessibilite")
  await p.evaluate((it) => { localStorage.clear(); localStorage.setItem("orientai_possibilites_v1", JSON.stringify({ version: 1, items: it })) },
    [{ id: f.id, ajoute_le: t, maj_le: t, instantane: { nom: f.nom, etablissement: f.etablissement, commune: f.commune, espace: f.espace, type: f.type, type_libelle: f.type_libelle, domaine: f.domaine } }])
  await p.goto(BASE + "/mes-possibilites")
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator(ordi ? ".cq-ordi .frise-p button.barre" : ".cq-tel .ligne-p button").first().click()
  await p.locator(`${ordi ? ".cq-ordi" : ".cq-tel"} .fiche .f-acces`).waitFor()
  await settle(p)
} else {
  await p.clock.setFixedTime(new Date(etat.jour))
  const stockage = await etat.stockage(p)
  await p.goto(BASE + "/accessibilite")
  await p.evaluate((kv) => { localStorage.clear(); for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, JSON.stringify(v)) }, stockage)
  await p.goto(BASE + etat.route)
  await p.waitForSelector('html[data-coquille="prete"]')
  await etat.geste(p)
  await settle(p)
}
// clock.setFixedTime fige Date ; MapLibre anime par requestAnimationFrame et performance.now, non figés.

const mise = ordi ? ".cq-ordi" : ".cq-tel"
const fiche = p.locator(`${mise} .fiche`)
const vignette = fiche.locator(".f-carte")
const carte = fiche.locator(".carte-grande")
const scene = carte.locator(".cg-scene")
const planche = async (nom) => {
  if (!PLANCHES) return
  mkdirSync(PLANCHES, { recursive: true })
  await fiche.screenshot({ path: join(PLANCHES, `${NAV}-${VUE}-${FOND}${ENTREE === "possibilites" ? "-poss" : ""}-${nom}.png`) })
}

// ---- Fiche ouverte, vue fermée : rien n'est chargé ----------------------------------------------------------------
await p.waitForTimeout(1500)
check(magasin.length === 0 && maplibre.length === 0, `fiche ouverte : 0 requête au magasin (${magasin.length}), 0 fichier de MapLibre (${maplibre.length})`)
const v = await vignette.evaluate((e) => ({ balise: e.localName, nom: e.getAttribute("aria-label"), type: e.getAttribute("type") }))
check(v.balise === "button" && v.type === "button" && /^Voir sur la carte : /.test(v.nom ?? ""), `vignette : bouton nommé (« ${v.nom} »)`)
await planche("fiche")

// ---- Ouverture ---------------------------------------------------------------------------------------------------
const t0 = Date.now()
await vignette.click()
await carte.waitFor()
check(await p.evaluate(() => document.activeElement?.getAttribute("aria-label") === "Revenir à la fiche"), "ouverture : focus au bouton « Revenir à la fiche »")
const inertes = await fiche.evaluate((f) => [...f.children].filter((c) => !c.classList.contains("carte-grande")).map((c) => c.inert))
check(inertes.length > 0 && inertes.every(Boolean), `ouverture : le reste de la fiche est inerte (${inertes.join(",")})`)
check((await carte.getAttribute("aria-label"))?.startsWith("Carte : "), `vue nommée (« ${await carte.getAttribute("aria-label")} »)`)

let fondFinal
if (FOND === "ok") {
  const vu = await scene.evaluate((e) => new Promise((ok) => {
    if (e.dataset.fond === "carte") return ok(true)
    const o = new MutationObserver(() => e.dataset.fond === "carte" && (o.disconnect(), ok(true)))
    o.observe(e, { attributes: true })
    setTimeout(() => (o.disconnect(), ok(false)), 20000)
  }))
  check(vu, `FOND=ok : le vrai fond s'affiche (${Date.now() - t0} ms après le clic)`)
  await p.waitForTimeout(1200)
  await settle(p, { extraMs: 600 })
  check((await carte.locator(".cg-osm").textContent()) === "© OpenStreetMap", "mention « © OpenStreetMap » posée")
} else {
  await p.waitForTimeout(6000)
}
fondFinal = await scene.getAttribute("data-fond")
check(fondFinal === (FOND === "ok" ? "carte" : "contour"), `FOND=${FOND} : data-fond = ${fondFinal}`)
check((await scene.getAttribute("data-niveau")) === "2", "zoomée sur le lieu après l'ouverture (niveau 2)")
const epingle = await carte.locator(".cg-pin").evaluate((e) => {
  const r = e.getBoundingClientRect(), sc = e.closest(".cg-scene").getBoundingClientRect()
  return { texte: e.textContent.trim(), dedans: r.left >= sc.left && r.right <= sc.right && r.top >= sc.top && r.bottom <= sc.bottom }
})
check(epingle.dedans && epingle.texte.length > 0, `épingle dans la scène (« ${epingle.texte} »)`)
await planche("zoomee")
const violations = await axe(p)
check(violations.length === 0, `axe, vue ouverte : ${violations.length} violation(s) ${violations.join(", ")}`)
// Coût d'une ouverture simple (vue ouverte et zoomée, sans autre geste) : relevé avant les boutons de zoom.
const resume = (l) => ({ reponses: l.filter((x) => x.statut !== "échec").length, annulees: l.filter((x) => x.statut === "échec").length, octets: l.filter((x) => x.statut !== "échec").reduce((a, x) => a + (x.octets ?? 0), 0), cache: l.reduce((a, x) => (x.statut === "échec" ? a : ((a[x.cache ?? "-"] = (a[x.cache ?? "-"] ?? 0) + 1), a)), {}) })
const ouverture = resume(magasin)

// Zoom : deux fois moins, la France ; deux fois plus, retour au lieu.
await carte.getByRole("button", { name: "Dézoomer", exact: true }).click()
await carte.getByRole("button", { name: "Dézoomer", exact: true }).click()
await p.waitForTimeout(900)
check((await scene.getAttribute("data-niveau")) === "0" && (await carte.getByRole("button", { name: "Dézoomer", exact: true }).isDisabled()), "dézoom jusqu'à la France (niveau 0, bouton désactivé)")
await settle(p, { extraMs: 600 })
await planche("france")
await carte.getByRole("button", { name: "Zoomer", exact: true }).click()
await carte.getByRole("button", { name: "Zoomer", exact: true }).click()
await p.waitForTimeout(900)
check((await scene.getAttribute("data-niveau")) === "2", "zoom de retour sur le lieu (niveau 2)")

// ---- Fermeture -----------------------------------------------------------------------------------------------------
await p.keyboard.press("Escape")
await carte.waitFor({ state: "detached" })
check((await fiche.count()) === 1, "Échap ferme la vue, pas la fiche")
await p.waitForFunction(() => document.activeElement?.classList.contains("f-carte"))
check(true, "focus rendu à la vignette")
const reInertes = await fiche.evaluate((f) => [...f.children].map((c) => c.inert))
check(reInertes.every((x) => !x), "fiche de nouveau active")
await p.keyboard.press("Escape")
await fiche.waitFor({ state: "detached" })
check(true, "second Échap : la fiche se ferme")

const autres = erreurs.filter((e) => !e.reseauMagasin)
const reseau = erreurs.filter((e) => e.reseauMagasin)
check(erreursPage.length === 0 && autres.length === 0, `0 erreur de la page (exceptions ${erreursPage.length}, console ${autres.length}) ${[...erreursPage, ...autres.map((e) => e.texte)].slice(0, 3).join(" | ")}`)
// Fond réel : aucun échec réseau ; panne : au plus un message, celui de la lecture de l'en-tête (la carte n'est pas créée).
check(FOND === "ok" ? reseau.length === 0 : reseau.length <= 1, `messages réseau du navigateur vers le magasin : ${reseau.length} (${reseau.map((e) => e.texte.slice(0, 80)).join(" | ")})`)

const releve = {
  nav: NAV, vue: VUE, fond: FOND, entree: ENTREE, le: new Date().toISOString(),
  magasin_ouverture: ouverture,
  magasin_total: resume(magasin),
  maplibre: { fichiers: maplibre.length, octets: maplibre.reduce((a, x) => a + (x.octets ?? 0), 0), detail: maplibre },
  console: consoleTout,
  reseau_magasin: reseau.length,
}
console.log("RELEVE", JSON.stringify(releve))
if (PLANCHES) writeFileSync(join(PLANCHES, `${NAV}-${VUE}-${FOND}${ENTREE === "possibilites" ? "-poss" : ""}-releve.json`), JSON.stringify({ ...releve, detail_magasin: magasin }, null, 1))
await s.browser.close()
done()
