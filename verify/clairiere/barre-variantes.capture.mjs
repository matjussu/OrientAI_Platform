/**
 * PROTOTYPE, branche maquette/barre-laterale (ordre Jarvis 2026-11-10-2100) : captures de la barre latérale de l'ordinateur,
 * état actuel et variantes de style, mêmes états pour toutes. Même forme que verify/clairiere/v3-tel-compte.capture.mjs :
 * doublure de /api/v1/**, horloge fixe, mouvement réduit, chromium du verify-kit.
 *   node verify/clairiere/barre-variantes.capture.mjs <BASE> <LxH> <sortie>    VARIANTES=avant,A,B,C   ETATS=<regex>
 * « avant » charge la page sans paramètre : c'est la barre de main. Par capture : image de la fenêtre, image de la barre
 * seule, erreurs de la console sans filtre, débordement de côté, variante réellement posée sur la page (lue, pas supposée).
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const [BASE, TAILLE, OUT] = process.argv.slice(2)
const [w, h] = TAILLE.split("x").map(Number)
mkdirSync(OUT, { recursive: true })
const VARIANTES = (process.env.VARIANTES || "avant").split(",")

const moiDe = (o) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "lea.martin@exemple.fr", prenom: "léa", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, ...o })
const VISITEUR = { ...moiDe({}), connecte: false, reste: 1, mineur: null, email: null, prenom: null, classe: null, voie: null }

// Historique sur les trois groupes (Aujourd'hui, Cette semaine, Plus ancien), horloge au 10/11 à 10 h.
const conv = (id, titre, quand) => ({ id, title: titre, createdAt: quand, updatedAt: quand, messages: [{ id: `${id}u`, role: "user", content: titre, createdAt: quand }, { id: `${id}a`, role: "assistant", content: "Réponse.", createdAt: quand }] })
const HISTORIQUE = JSON.stringify({
  version: 2,
  conversations: [
    conv("c1", "Licence ou BUT en informatique ?", "2026-11-10T08:40:00+01:00"),
    conv("c2", "Quelles prépas scientifiques à Rennes ?", "2026-11-10T07:15:00+01:00"),
    conv("c3", "Comment marchent les vœux Parcoursup ?", "2026-11-08T18:00:00+01:00"),
    conv("c4", "BTS SIO ou BUT informatique, lequel choisir ?", "2026-11-06T17:30:00+01:00"),
    conv("c5", "Les écoles d'ingénieurs post-bac en Bretagne", "2026-11-05T12:00:00+01:00"),
    conv("c6", "Bourse sur critères sociaux : qui y a droit ?", "2026-10-21T09:00:00+02:00"),
    conv("c7", "Licence de psychologie à Nantes", "2026-10-12T16:00:00+02:00"),
    conv("c8", "Double licence droit et économie", "2026-10-02T11:00:00+02:00"),
  ],
})

// [nom, chemin, moi, stockage, geste]. Les deux derniers sont en plus de l'ordre : une page de la navigation active, et
// le focus clavier sur la roue des réglages (accessibilité : le focus doit se voir).
const ETATS = [
  ["visiteur", "/", VISITEUR, {}],
  ["connecte-vide", "/", moiDe({}), {}],
  ["connecte-historique", "/", moiDe({}), { orientai_history_v2: HISTORIQUE }],
  ["reglages", "/reglages", moiDe({}), { orientai_history_v2: HISTORIQUE }],
  ["echeances", "/echeances", moiDe({}), { orientai_history_v2: HISTORIQUE }],
  ["focus-reglages", "/", moiDe({}), { orientai_history_v2: HISTORIQUE }, "focus"],
]

async function capturer(nav, variante, [nom, chemin, moi, stockage, geste]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date("2026-11-10T10:00:00+01:00"))
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  const json = (r, s, c) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(c) })
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    if (u === "/api/v1/moi") return json(r, 200, moi)
    return json(r, 200, { ok: true })
  })
  await page.addInitScript((s) => { try { sessionStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v) } catch {} }, stockage)
  // Tour 1 du sélecteur (SelecteurBarre.tsx) : 1 Actuelle, 2 Calme, 3 Relief, 4 Affirmée. Sans paramètre, le sélecteur
  // ouvre le tour 2 sur Calme : « avant » passe donc ?tour=1&v=1, la barre de main (aucun attribut posé).
  // Tour 3 (ordre 2145, précision 2) : 2 Calme vert, 3 Calme blanc, 4 Calme noir.
  const [tour, numero] = { avant: [1, 1], calme: [1, 2], relief: [1, 3], affirmee: [1, 4], "calme-vert": [3, 2], "calme-blanc": [3, 3], "calme-noir": [3, 4] }[variante]
  const url = `${BASE}${chemin}?tour=${tour}&v=${numero}`
  await page.goto(url, { waitUntil: "networkidle" }).catch(() => {})
  await page.waitForSelector('html[data-coquille="prete"]', { timeout: 15000 }).catch(() => erreurs.push("coquille jamais prête"))
  await page.waitForTimeout(1500)
  // Le sélecteur de variantes n'est pas dans le dessin jugé.
  // L'indicateur de Next (mode dev) non plus : il couvrait la carte du compte sur les premières captures.
  await page.addStyleTag({ content: "[data-proto-selecteur],nextjs-portal{display:none!important}" })
  if (geste === "focus") {
    // Une touche d'abord, pour que le navigateur soit en modalité clavier (:focus-visible), puis la roue.
    await page.keyboard.press("Shift")
    await page.locator('.cq-ordi .carte-compte a[aria-label="Réglages"]').focus()
    await page.waitForTimeout(200)
    const visible = await page.evaluate(() => {
      const a = document.activeElement
      const cs = getComputedStyle(a)
      // « auto » : l'anneau natif de Chromium, double (blanc et noir), visible sur le vert (mesuré le 10/11 sur la barre
      // actuelle : outline « auto 1px », lu sur la capture). Le premier critère, largeur >= 2 px seulement, le donnait faux.
      return a?.getAttribute("aria-label") === "Réglages" && a.matches(":focus-visible") && (cs.outlineStyle === "auto" || (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 2))
    })
    if (!visible) erreurs.push("focus de la roue invisible (pas de :focus-visible ou contour < 2 px)")
  }
  const posee = await page.evaluate(() => {
    const d = document.documentElement.dataset
    return (d.protoBarre ?? "avant") + (d.protoTeinte ? `-${d.protoTeinte}` : "")
  })
  const deborde = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth))
  const fichier = `${variante}-${nom}`
  await page.screenshot({ path: `${OUT}/${fichier}.png` })
  await page.locator(".cq-ordi .side").screenshot({ path: `${OUT}/barre-${fichier}.png` }).catch((e) => erreurs.push("barre: " + e.message.split("\n")[0]))
  await ctx.close()
  return { variante, etat: nom, posee, erreurs, deborde }
}

const seulement = process.env.ETATS ? new RegExp(process.env.ETATS) : null
const nav = await chromium.launch()
const resultats = []
for (const v of VARIANTES)
  for (const e of ETATS) {
    if (seulement && !seulement.test(e[0])) continue
    const r = await capturer(nav, v, e)
    resultats.push(r)
    console.log(`${v} ${e[0]} | posée: ${r.posee} | erreurs: ${r.erreurs.length}${r.erreurs.length ? " " + r.erreurs.slice(0, 2).join(" | ") : ""} | déborde: ${r.deborde}`)
  }
await nav.close()
if (!resultats.length) throw new Error("aucun état capturé : une preuve sur zéro état ne prouve rien")
writeFileSync(`${OUT}/resultats-${TAILLE}.json`, JSON.stringify(resultats, null, 2))
const fausses = resultats.filter((r) => r.posee !== r.variante)
if (fausses.length) throw new Error(`variante demandée non posée : ${fausses.map((r) => `${r.variante}/${r.etat} -> ${r.posee}`).join(", ")}`)
