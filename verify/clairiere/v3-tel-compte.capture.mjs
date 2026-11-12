/**
 * Chantier B3 (Mon compte, Réglages, offres au téléphone), ordre 2026-11-07-2016. États propres au chantier, même forme que
 * verify/clairiere/v3-telephone.capture.mjs : doublure de /api/v1/**, horloge fixe, mouvement réduit (sauf MOUVEMENT=1).
 *   node verify/clairiere/v3-tel-compte.capture.mjs <BASE> <LxH> <sortie>     ETATS=<regex> restreint la liste.
 * Par état : image, DOM visible, erreurs de la console sans filtre, débordement de côté.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const [BASE, TAILLE, OUT] = process.argv.slice(2)
const [w, h] = TAILLE.split("x").map(Number)
mkdirSync(OUT, { recursive: true })
const MOUVEMENT = process.env.MOUVEMENT === "1"

const moiDe = (o) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: !o?.mineur, relecture_montree: !o?.mineur, ...o })
const VISITEUR = { connecte: false, offre: "gratuit", reste: 1, retour_le: null, pause: null, mineur: null, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: null, prenom: null, classe: null, voie: null, notifications: false, appareil_marque: null, relecture: false, relecture_montree: false }
const t = "2026-11-07T09:00:00.000Z"
const CONV = JSON.stringify({ version: 2, conversations: [{ id: "c1", title: "Licence ou BUT en informatique ?", createdAt: t, updatedAt: t, messages: [{ id: "m1", role: "user", content: "Licence ou BUT en informatique ?", createdAt: t }, { id: "m2", role: "assistant", content: "Les deux mènent à l'informatique.", createdAt: t }] }] })
const OFFRES = { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } }

// [nom, chemin, moi, stockage, geste, etatPaiement]
const ETATS = [
  // Mon compte, réel (doublure du serveur)
  ["compte-gratuit", "/compte", moiDe({}), {}],
  ["compte-gratuit-bas", "/compte", moiDe({}), {}, "bas"],
  ["compte-premium", "/compte", moiDe({ offre: "mois" }), {}],
  ["compte-pack-lycee", "/compte", moiDe({ offre: "pack", classe: "Terminale", fin_le: "2027-09-09" }), {}],
  ["compte-pack-master", "/compte", moiDe({ offre: "pack", classe: "Licence 2" }), {}],
  ["compte-resilie", "/compte", moiDe({ offre: "mois", resiliation_le: "2026-12-07" }), {}],
  ["compte-mineur", "/compte", moiDe({ mineur: true }), {}],
  ["compte-parent-attente", "/compte", moiDe({ mineur: true }), {}, null, "attente"],
  ["compte-parent-ok", "/compte", moiDe({ mineur: true, offre: "mois", payeur: "parent" }), {}, null, "parentok"],
  ["compte-parent-refuse", "/compte", moiDe({ mineur: true }), {}, null, "refuse"],
  ["compte-deconnecter", "/compte", moiDe({}), {}, "deconnecter"],
  // Mon compte, maquettes de l'atelier (Compte-1 à 7 -tel)
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => [`atelier-compte-${n}`, `/essai-scene/compte?ecran=Compte-${n}-tel`, moiDe({}), {}]),
  // Réglages
  ["reglages-visiteur", "/reglages", VISITEUR, {}],
  ["reglages-connecte", "/reglages", moiDe({}), {}],
  ["reglages-bas", "/reglages", moiDe({}), {}, "bas"],
  ["reglages-tres-grand", "/reglages", moiDe({}), { orientai_history_v2: CONV }, "tres-grand"],
  ["reglages-effacer", "/reglages", VISITEUR, { orientai_history_v2: CONV }, "effacer"],
  ["reglages-historique", "/reglages", VISITEUR, { orientai_history_v2: CONV }, "historique"],
  // Offres et paiement
  ["offres-terminale", "/offres?depuis=visite", moiDe({}), {}],
  ["offres-terminale-bas", "/offres?depuis=visite", moiDe({}), {}, "bas"],
  ["offres-licence2", "/offres?depuis=visite", moiDe({ classe: "licence2" }), {}],
  ["offres-licence2-bas", "/offres?depuis=visite", moiDe({ classe: "licence2" }), {}, "bas"],
  // Libellés de classe tels que le profil les écrit (« Terminale », « Licence 2 ») : le témoin commun passe « terminale »,
  // que la machine ne lit pas comme une classe du lycée (elle compare aux libellés), d'où Mon Master en Terminale.
  ["offres-Terminale", "/offres?depuis=visite", moiDe({ classe: "Terminale" }), {}],
  ["offres-Terminale-bas", "/offres?depuis=visite", moiDe({ classe: "Terminale" }), {}, "bas"],
  ["offres-Licence2-bas", "/offres?depuis=visite", moiDe({ classe: "Licence 2" }), {}, "bas"],
  ...["I10-1", "I10-1b", "I10-2", "I10-3", "I10-3b", "I10-4", "I10-5", "I10-6", "I10-7", "I10-7b"].map((e) => [`atelier-${e}`, `/essai-scene?ecran=${e}-tel&nu=1`, moiDe({}), {}]),
]

async function capturer(nav, [nom, chemin, moi, stockage, geste, etatPaiement]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: MOUVEMENT ? "no-preference" : "reduce", deviceScaleFactor: 1, hasTouch: w < 768, isMobile: false })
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
    if (u === "/api/v1/paiement/etat") return json(r, 200, { etat: etatPaiement ?? "" })
    return json(r, 200, { ok: true })
  })
  await page.addInitScript((s) => { try { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v) } catch {} }, stockage)
  await page.goto(BASE + chemin, { waitUntil: "networkidle" }).catch(() => {})
  await page.waitForTimeout(1800)
  const essai = async (f) => { try { await f() } catch (e) { erreurs.push("geste: " + e.message.split("\n")[0]) } }
  if (geste === "bas") {
    await page.evaluate(() => {
      for (const el of document.querySelectorAll(".cq-tel *, .bas-defile, [data-parcours] *")) {
        const cs = getComputedStyle(el)
        if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 4) el.scrollTop = el.scrollHeight
      }
      window.scrollTo(0, document.documentElement.scrollHeight)
    })
    await page.waitForTimeout(700)
  }
  if (geste === "tres-grand") { await essai(() => page.locator('.cq-tel .segment-r button:has-text("Très grand")').click({ timeout: 4000 })); await page.waitForTimeout(700) }
  if (geste === "effacer") { await essai(() => page.locator('.cq-tel button:has-text("Tout effacer sur cet appareil")').click({ timeout: 4000 })); await page.waitForTimeout(900) }
  if (geste === "historique") { await essai(() => page.locator(".cq-tel button:has-text(\"Effacer l'historique des questions\")").click({ timeout: 4000 })); await page.waitForTimeout(900) }
  if (geste === "deconnecter") { await essai(() => page.locator('.cq-tel button.co-b:has-text("Se déconnecter")').click({ timeout: 4000 })); await page.waitForTimeout(900) }
  const dom = await page.evaluate(() => {
    const out = []
    const visite = (n, prof) => {
      if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, " ").trim(); if (t) out.push(" ".repeat(prof) + JSON.stringify(t)); return }
      if (n.nodeType !== 1) return
      const tag = n.tagName.toLowerCase()
      if (["script", "style", "link", "meta", "noscript", "next-route-announcer", "template"].includes(tag)) return
      if (getComputedStyle(n).display === "none") return
      const attrs = [...n.attributes].filter((a) => !(tag === "iframe" && a.name === "name")).map((a) => `${a.name}=${JSON.stringify(a.value.replace(/localhost(%3A|:)\d+/g, "localhost"))}`).sort().join(" ")
      out.push(" ".repeat(prof) + `<${tag} ${attrs}>`)
      for (const c of n.childNodes) visite(c, prof + 1)
    }
    visite(document.body, 0)
    return out.join("\n")
  })
  const deborde = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth))
  await page.screenshot({ path: `${OUT}/${nom}.png` })
  writeFileSync(`${OUT}/${nom}.dom.txt`, dom)
  const adresse = page.url()
  await ctx.close()
  return { etat: nom, erreurs, adresse, deborde }
}

const seulement = process.env.ETATS ? new RegExp(process.env.ETATS) : null
const nav = await chromium.launch()
const resultats = []
for (const e of ETATS) {
  if (seulement && !seulement.test(e[0])) continue
  const r = await capturer(nav, e)
  resultats.push(r)
  console.log(e[0], "| erreurs:", r.erreurs.length, "| déborde:", r.deborde)
}
await nav.close()
if (!resultats.length) throw new Error("aucun état capturé : une preuve sur zéro état ne prouve rien")
writeFileSync(`${OUT}/resultats.json`, JSON.stringify(resultats, null, 2))
