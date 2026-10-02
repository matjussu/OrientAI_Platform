/**
 * Vérif d'interactions de « Mes possibilités » (P3 du lot du panneau, OrientIA docs/panneau/CONTRAT-panneau.md,
 * sections 5.2 à 5.5). Chaîne réelle : navigateur -> relais Hono (/api/v2/fiches) -> faux back local qui sert les 30
 * fiches réelles du jeu de vérification (src/lib/api/__fixtures__/fiches_reelles.json, tirées de la base). Aucun appel
 * au modèle, aucun appel payant.
 *
 * Pour chaque état 0, 1, 6, 30 (ensembles `SETS` de la maquette retenue), en ordinateur (1280 px) et en téléphone
 * (390 px) : rendu, aucun défilement horizontal, 0 erreur console, capture pour l'oracle. Puis : poursuites au survol
 * (ordinateur), règle collante et noms entiers (téléphone), panneau ouvert depuis la frise et focus rendu à la fermeture.
 *
 * Usage : node verify/possibilites.verif.mjs   (racine du projet, après `next build`). CAPTURES=<dossier> pour changer
 * le dossier des captures (défaut verify/captures/possibilites).
 */
import http from "node:http"
import { mkdirSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"

import { startPreview, launchPage, makeCheck, gotoWithRetry, settle, freePort } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
// axe dans un vrai Chromium (palier 4) : le moteur installé avec vitest-axe, injecté dans la page. Pas de retouche des
// gardes de focus de Base UI ici : Chromium n'est pas Safari, elles y sont aria-hidden.
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const REGLES_AXE = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]
async function axe(page, nom) {
  await page.addScriptTag({ path: AXE })
  const r = await page.evaluate(async (tags) => {
    const res = await window.axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] })
    return { violations: res.violations.map((v) => `${v.id} (${v.nodes.length}) ${v.nodes[0]?.target?.join(" ") ?? ""}`) }
  }, REGLES_AXE)
  check(r.violations.length === 0, `${nom} : axe Chromium, 0 violation${r.violations.length ? ` -> ${r.violations.join(" | ")}` : ""}`)
}
const CAPTURES = process.env.CAPTURES || "verify/captures/possibilites"
mkdirSync(CAPTURES, { recursive: true })

const BRUT = JSON.parse(readFileSync("src/lib/api/__fixtures__/fiches_reelles.json", "utf-8"))
const PAR_ID = new Map(BRUT.fiches.map((f) => [f.id, f]))
const SETS = {
  0: [],
  1: ["psup:5482"],
  6: ["psup:5482", "psup:32042", "psup:5469", "psup:27984", "psup:23199", "mm:1603218DIU47"],
  30: BRUT.fiches.map((f) => f.id),
}

// Même projection que instantaneDeLaFiche (src/lib/storage/possibilites.ts) : l'instantané qu'aurait posé « Enregistrer ».
const vs = (c) => (c ? { valeur: c.valeur, session: c.session } : null)
function instantane(f) {
  const p = f.rubriques.places
  return {
    nom: f.nom, specialite: f.specialite, etablissement: f.etablissement, commune: f.commune, espace: f.espace,
    apprentissage: f.apprentissage, lien: f.lien, type: f.type, type_libelle: f.type_libelle, domaine: f.domaine,
    taux_acces: vs(f.rubriques.taux_acces), places: p ? { ...vs(p), libelle: p.libelle } : null,
  }
}
const stockage = (ids) =>
  JSON.stringify({
    version: 1,
    items: ids.map((id) => ({ id, ajoute_le: "2026-10-02T09:00:00Z", maj_le: "2026-10-02T09:00:00Z", instantane: instantane(PAR_ID.get(id)) })),
  })

let appelsFiches = 0
const portBack = await freePort(8794)
const back = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x")
  if (url.pathname !== "/v2/fiches") {
    res.writeHead(404).end()
    return
  }
  appelsFiches++
  const ids = (url.searchParams.get("ids") || "").split(",").filter(Boolean)
  const fiches = ids.map((i) => PAR_ID.get(i)).filter(Boolean)
  const inconnus = ids.filter((i) => !PAR_ID.has(i))
  res.writeHead(200, { "content-type": "application/json" })
  res.end(JSON.stringify({ fiches, inconnus, base_sha_fichier: BRUT.base_sha_fichier }))
})
await new Promise((r) => back.listen(portBack, "127.0.0.1", r))

const srv = await startPreview({
  command: `ORIENTIA_API_URL=http://127.0.0.1:${portBack} ORIENTIA_API_KEY= ./node_modules/.bin/next start -p {port}`,
  readyPath: "/api/health",
  timeoutMs: 60000,
})

const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Frise", audience: "lyceen" } })

async function ouvrirPage(appareil, etat, hauteur) {
  const largeur = appareil === "mobile" ? 390 : 1280
  const s = await launchPage({
    device: { width: largeur, height: hauteur ?? (appareil === "mobile" ? 844 : 800) },
    hasTouch: appareil === "mobile",
    initStorage: { orientai_profile_v1: PROFIL, orientai_possibilites_v1: stockage(SETS[etat]) },
  })
  await gotoWithRetry(s.page, `${srv.baseUrl}/mes-possibilites`, () => !!document.querySelector("h1"))
  const pret = etat === 0 ? "Aucune formation enregistrée" : "Ouvrir la fiche"
  await s.page.waitForFunction(
    (t) => [...document.querySelectorAll("h2,button")].some((b) => (b.getAttribute("aria-label") || b.textContent || "").includes(t)),
    pret,
    { timeout: 20000 },
  )
  await settle(s.page, { extraMs: 600 })
  return s
}

const pasDeDefilementLateral = (page) =>
  page.evaluate(() => {
    const main = document.querySelector("main")
    return document.documentElement.scrollWidth <= window.innerWidth && (!main || main.scrollWidth <= main.clientWidth)
  })

for (const appareil of ["desktop", "mobile"]) {
  for (const etat of [0, 1, 6, 30]) {
    const nom = `${appareil}-${etat}`
    const s = await ouvrirPage(appareil, etat, appareil === "mobile" ? 2600 : 1500)
    const titre = await s.page.locator("h1").textContent()
    check(titre === "Mes possibilités", `${nom} : titre de la page`)
    check(await pasDeDefilementLateral(s.page), `${nom} : aucun défilement horizontal de la page`)
    const nb = await s.page.getByRole("button", { name: /Ouvrir la fiche$/ }).count()
    if (etat === 0) {
      check(await s.page.getByRole("button", { name: "Revenir à la conversation" }).isVisible(), `${nom} : état vide d'origine`)
    } else {
      const cachees = (await s.page.getByRole("button", { name: /^Voir les \d+ autres$/ }).allTextContents())
        .reduce((t, x) => t + Number(x.match(/\d+/)[0]), 0)
      check(nb + cachees === etat, `${nom} : ${nb} formations ouvrables + ${cachees} repliées = ${etat}`)
    }
    check(!(await s.page.getByText(/formations? sur Parcoursup|10 vœux/).count()), `${nom} : pas d'encadré récapitulatif`)
    await s.page.screenshot({ path: `${CAPTURES}/${nom}.png` })
    await axe(s.page, nom)
    check(s.consoleErrors.length === 0, `${nom} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors[0]})` : ""}`)
    await s.close()
  }
}

// Témoin de l'instrument : axe doit voir une image sans alternative posée dans la page. Sans ce rouge attendu, les
// « 0 violation » ci-dessus ne prouveraient rien.
{
  const s = await ouvrirPage("desktop", 6)
  await s.page.evaluate(() => document.querySelector("main").insertAdjacentHTML("beforeend", '<img src="/icon.png">'))
  await s.page.addScriptTag({ path: AXE })
  const ids = await s.page.evaluate(async () => (await window.axe.run(document)).violations.map((v) => v.id))
  check(ids.includes("image-alt"), `témoin axe : image sans alt détectée (${ids.join(", ") || "rien"})`)
  await s.close()
}

// Ordinateur, 30 : poursuites au survol d'un BUT (traits tracés, master éclairé), puis panneau depuis la barre.
{
  const s = await ouvrirPage("desktop", 30)
  const but = s.page.getByRole("button", { name: /^BUT Informatique, I\.U\.T\. Nantes/ })
  await but.hover()
  await s.page.waitForTimeout(300)
  const traits = await s.page.locator("svg path.stroke-primary").count()
  check(traits > 0, `ordinateur : survol d'un BUT, ${traits} trait(s) vers les masters`)
  await s.page.screenshot({ path: `${CAPTURES}/desktop-30-survol.png` })
  await but.click()
  const dialogue = s.page.getByRole("dialog")
  await dialogue.waitFor()
  await dialogue.getByText("30 %").waitFor({ timeout: 10000 })
  await settle(s.page)
  await s.page.screenshot({ path: `${CAPTURES}/desktop-30-panneau.png` })
  await axe(s.page, "ordinateur, panneau ouvert")
  check(await dialogue.getByText(/^\d+ \/ \d+$/).isVisible(), "ordinateur : compteur précédent/suivant")
  await s.page.keyboard.press("Escape")
  await dialogue.waitFor({ state: "detached" })
  const focus = await s.page.evaluate(() => document.activeElement?.getAttribute("aria-label") || "")
  check(focus.startsWith("BUT Informatique, I.U.T. Nantes"), "ordinateur : Échap ferme, focus rendu à la barre")
  check(s.consoleErrors.length === 0, "ordinateur, panneau : 0 erreur console")
  await s.close()
}

// Téléphone, 30 : règle collante en haut pendant le défilement, noms jamais tronqués, panneau en feuille.
{
  const s = await ouvrirPage("mobile", 30)
  await s.page.evaluate(() => document.querySelector("main").scrollBy(0, 900))
  await s.page.waitForTimeout(250)
  const ecart = await s.page.evaluate(() => {
    const regle = document.querySelector('[data-testid="regle-annees"]').getBoundingClientRect()
    const main = document.querySelector("main").getBoundingClientRect()
    return Math.abs(regle.top - main.top)
  })
  check(ecart <= 1, `téléphone : règle des années collée en haut après défilement (écart ${ecart} px)`)
  // Alignement : chaque colonne de la règle a les mêmes bords que les colonnes des pistes des lignes.
  const desalignement = await s.page.evaluate(() => {
    const cols = (el) => [...el.children].filter((c) => getComputedStyle(c).position !== "absolute").length
    const regle = document.querySelector('[data-testid="regle-annees"]')
    const r = regle.getBoundingClientRect()
    const cs = getComputedStyle(regle)
    const gaucheR = r.left + parseFloat(cs.paddingLeft), droiteR = r.right - parseFloat(cs.paddingRight)
    // Pistes : la grille directe de chaque ligne ouvrable. Une mesure sur zéro piste ne prouve rien : elle échoue.
    const pistes = [...document.querySelectorAll('button[aria-label$="Ouvrir la fiche"] > span.grid')]
    if (!pistes.length || cols(regle) !== 6) return { n: pistes.length, ecart: Infinity }
    const ecart = Math.max(...pistes.map((p) => {
      const b = p.getBoundingClientRect()
      return Math.max(Math.abs(b.left - gaucheR), Math.abs(b.right - droiteR))
    }))
    return { n: pistes.length, ecart }
  })
  check(desalignement.ecart <= 1, `téléphone : règle et pistes alignées (${desalignement.n} pistes, écart max ${desalignement.ecart.toFixed(1)} px)`)
  await s.page.screenshot({ path: `${CAPTURES}/mobile-30-defile.png` })
  const tronques = await s.page.evaluate(() =>
    [...document.querySelectorAll('button[aria-label$="Ouvrir la fiche"] span.block')].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
  )
  check(tronques === 0, `téléphone : aucun nom ni lieu tronqué (${tronques})`)
  check(await pasDeDefilementLateral(s.page), "téléphone : aucun défilement horizontal après défilement")
  await s.page.getByRole("button", { name: /Ouvrir la fiche$/ }).first().click()
  const dialogue = s.page.getByRole("dialog")
  await dialogue.waitFor()
  await settle(s.page)
  await s.page.screenshot({ path: `${CAPTURES}/mobile-30-panneau.png` })
  await axe(s.page, "téléphone, feuille du panneau ouverte")
  await s.page.keyboard.press("Escape")
  await dialogue.waitFor({ state: "detached" })
  // Menu téléphone (feuille de la barre latérale), avec l'entrée « Mes possibilités » et son compteur.
  await s.page.getByRole("button", { name: "Ouvrir la navigation" }).click()
  const menu = s.page.getByRole("dialog", { name: "Navigation OrientAI" })
  await menu.waitFor()
  await settle(s.page)
  check(await menu.getByRole("link", { name: /Mes possibilités\s*30/ }).isVisible(), "téléphone : menu, « Mes possibilités » avec son compteur (30)")
  await s.page.screenshot({ path: `${CAPTURES}/mobile-30-menu.png` })
  await axe(s.page, "téléphone, feuille du menu ouverte")
  check(s.consoleErrors.length === 0, "téléphone, panneau : 0 erreur console")
  await s.close()
}

check(appelsFiches > 0, `la page a rafraîchi les enregistrements par la route (${appelsFiches} appels au faux back)`)

srv.stop()
back.close()
done()
