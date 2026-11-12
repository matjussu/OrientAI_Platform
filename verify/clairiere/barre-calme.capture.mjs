/**
 * Barre latérale « Calme » en vert et avatar Paysage (ordre Jarvis 2026-11-10-2320) : captures avant / après pour les
 * planches de Matteo. Même forme que les autres .capture.mjs : doublure de /api/v1/**, horloge fixe, mouvement réduit,
 * chromium du verify-kit.
 *   node verify/clairiere/barre-calme.capture.mjs <BASE> <sortie> <avant|apres>
 * Écrit, préfixé par la phase : la page et la barre seule dans les quatre états de l'ordre à 1536x695 et 1920x840, le
 * menu du téléphone à 390x844 (prénom et visiteur), une page du parcours (/offres, connecté) et la page Accessibilité
 * (coquille ancienne) à l'ordinateur et au téléphone. Par capture : erreurs
 * de la console sans filtre et débordement de côté, dans resultats-<phase>.json.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const [BASE, OUT, PHASE] = process.argv.slice(2)
if (!["avant", "apres"].includes(PHASE)) throw new Error("phase : avant ou apres")
mkdirSync(OUT, { recursive: true })

const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "eleve@exemple.fr", prenom: "léa", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const VISITEUR = { ...MOI, connecte: false, prenom: null, email: null }
const conv = (id, titre, quand) => ({ id, title: titre, createdAt: quand, updatedAt: quand, messages: [{ id: `${id}u`, role: "user", content: titre, createdAt: quand }, { id: `${id}a`, role: "assistant", content: "Réponse.", createdAt: quand }] })
const HISTORIQUE = JSON.stringify({ version: 2, conversations: [
  conv("c1", "Licence ou BUT en informatique ?", "2026-11-10T08:40:00+01:00"),
  conv("c2", "Quelles prépas scientifiques à Rennes ?", "2026-11-10T07:15:00+01:00"),
  conv("c3", "Comment marchent les vœux Parcoursup ?", "2026-11-08T18:00:00+01:00"),
  conv("c4", "BTS SIO ou BUT informatique, lequel choisir ?", "2026-11-06T17:30:00+01:00"),
  conv("c5", "Les écoles d'ingénieurs post-bac en Bretagne", "2026-11-05T12:00:00+01:00"),
  conv("c6", "Bourse sur critères sociaux : qui y a droit ?", "2026-10-21T09:00:00+02:00"),
  conv("c7", "Licence de psychologie à Nantes", "2026-10-12T16:00:00+02:00"),
] })

// [nom, chemin, moi, stockage, taille, geste, élément à capturer seul]
const ETATS = [
  ...[[1536, 695], [1920, 840]].flatMap(([w, h]) => [
    [`ordi-${w}-visiteur`, "/", VISITEUR, {}, [w, h], null, ".cq-ordi .side"],
    [`ordi-${w}-connecte-vide`, "/", MOI, {}, [w, h], null, ".cq-ordi .side"],
    [`ordi-${w}-connecte-historique`, "/", MOI, { orientai_history_v2: HISTORIQUE }, [w, h], null, ".cq-ordi .side"],
    [`ordi-${w}-reglages`, "/reglages", MOI, { orientai_history_v2: HISTORIQUE }, [w, h], null, ".cq-ordi .side"],
  ]),
  ["tel-menu-connecte", "/", MOI, {}, [390, 844], "menu", ".mt-feuille"],
  ["tel-menu-visiteur", "/", VISITEUR, {}, [390, 844], "menu", ".mt-feuille"],
  ["parcours-offres-1536", "/offres", MOI, {}, [1536, 695], null, null],
  // La page Accessibilité a sa propre coquille (CoquilleAncienne, .cq-u) : elle montrait la barre d'avant la V3.
  ["access-ordi-1536", "/accessibilite", MOI, {}, [1536, 695], null, ".cq-u .side"],
  ["access-tel-menu", "/accessibilite", MOI, {}, [390, 844], "menu-u", ".mt-feuille"],
]

async function capturer(nav, [nom, chemin, moi, stockage, [w, h], geste, element]) {
  const tel = w < 768
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", deviceScaleFactor: tel ? 2 : 1, hasTouch: tel })
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date("2026-11-10T10:00:00+01:00"))
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(u === "/api/v1/moi" ? moi : { ok: true }) })
  })
  await page.addInitScript((s) => { try { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v) } catch {} }, stockage)
  await page.goto(BASE + chemin, { waitUntil: "networkidle" }).catch((e) => erreurs.push("goto: " + e.message.split("\n")[0]))
  await page.waitForTimeout(1500)
  if (geste === "menu" || geste === "menu-u") {
    await page.locator(geste === "menu" ? ".cq-tel" : ".cq-u-tete-tel").getByRole("button", { name: /menu/i }).first().click()
    await page.locator(".mt-feuille").waitFor()
    await page.waitForTimeout(600)
  }
  // L'indicateur de Next (mode dev) n'est pas dans le dessin jugé.
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" })
  const deborde = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth))
  await page.screenshot({ path: `${OUT}/${PHASE}-${nom}.png` })
  if (element) await page.locator(element).first().screenshot({ path: `${OUT}/${PHASE}-${nom}-element.png` }).catch((e) => erreurs.push("element: " + e.message.split("\n")[0]))
  const adresse = new URL(page.url()).pathname
  await ctx.close()
  return { etat: nom, adresse, erreurs, deborde }
}

const nav = await chromium.launch()
const resultats = []
for (const e of ETATS) {
  const r = await capturer(nav, e)
  resultats.push(r)
  console.log(`${PHASE} ${r.etat} | ${r.adresse} | erreurs: ${r.erreurs.length}${r.erreurs.length ? " " + r.erreurs.slice(0, 2).join(" | ") : ""} | déborde: ${r.deborde}`)
}
await nav.close()
if (!resultats.length) throw new Error("aucun état capturé")
writeFileSync(`${OUT}/resultats-${PHASE}.json`, JSON.stringify(resultats, null, 2))
