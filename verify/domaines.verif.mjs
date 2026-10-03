/**
 * Vérif d'interactions de la marche M2 des domaines (OrientIA docs/panneau/CONTRAT-panneau.md, section 17 ;
 * docs/domaines/m2/PLAN-M2.md). Chaîne réelle : navigateur -> relais Hono (/api/v2/fiches) -> faux back local qui
 * sert des fiches rendues par la route de la marche M2 (bloc `domaines` compris) :
 * - `fiches_domaines_cas.json` : les cas de Matteo (psup:35342, psup:11638), une double licence, une LAS Droit, un
 *   DN MADE, un BTS CIEL, tirés par requête dans la base (OrientIA docs/domaines/m2/fiches_reelles_m2.py) ;
 * - `fiches_reelles_m2.json` : les 30 fiches réelles du jeu de vérification du lot du panneau.
 * Une fiche de maths est servie SANS bloc (comme un rangement non relu) : elle doit garder l'affichage d'avant.
 *
 * Avant/après : le même scénario contre deux builds. `APP_DIR` = racine du build à servir (défaut : ce dépôt) ;
 * `VERSION=avant` (front de main, qui ignore le bloc : c'est aussi la preuve que le back se déploie seul) ou
 * `VERSION=apres` (branche, avec les contrôles de la marche M2). Aucun appel au modèle, aucun appel payant.
 *
 * Usage : VERSION=apres node verify/domaines.verif.mjs   (après `next build` du dossier servi)
 */
import http from "node:http"
import { mkdirSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"

import { startPreview, launchPage, makeCheck, gotoWithRetry, settle, freePort } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const VERSION = process.env.VERSION || "apres"
const APP_DIR = process.env.APP_DIR || process.cwd()
const CAPTURES = process.env.CAPTURES || `verify/captures/domaines/${VERSION}`
mkdirSync(CAPTURES, { recursive: true })

const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const REGLES_AXE = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]
async function axe(page, nom) {
  await page.addScriptTag({ path: AXE })
  const v = await page.evaluate(async (tags) => {
    const res = await window.axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] })
    return res.violations.map((x) => `${x.id} (${x.nodes.length}) ${x.nodes[0]?.target?.join(" ") ?? ""}`)
  }, REGLES_AXE)
  check(v.length === 0, `${nom} : axe Chromium, 0 violation${v.length ? ` -> ${v.join(" | ")}` : ""}`)
}

const lire = (f) => JSON.parse(readFileSync(`src/lib/api/__fixtures__/${f}`, "utf-8"))
const CAS = lire("fiches_domaines_cas.json").fiches
const REELLES = lire("fiches_reelles_m2.json").fiches
// La fiche servie sans bloc : la première des 30 dont le domaine d'avant est « sciences_fondamentales ».
const SANS_BLOC = REELLES.find((f) => f.domaine === "sciences_fondamentales")
const servie = (f) => {
  if (f.id !== SANS_BLOC.id) return f
  const { domaines: _retire, ...reste } = f
  return reste
}
const PAR_ID = new Map([...CAS, ...REELLES].map((f) => [f.id, servie(f)]))
const DOUBLE = CAS.find((f) => f.domaines?.double_diplome)
const SETS = { cas: [...CAS.map((f) => f.id), SANS_BLOC.id], 30: REELLES.map((f) => f.id) }

// Même projection que instantaneDeLaFiche (src/lib/storage/possibilites.ts), bloc compris quand la fiche en a un.
const vs = (c) => (c ? { valeur: c.valeur, session: c.session } : null)
function instantane(f) {
  const p = f.rubriques.places
  return {
    nom: f.nom, specialite: f.specialite, etablissement: f.etablissement, commune: f.commune, espace: f.espace,
    apprentissage: f.apprentissage, lien: f.lien, type: f.type, type_libelle: f.type_libelle, domaine: f.domaine,
    domaines: f.domaines ?? null, taux_acces: vs(f.rubriques.taux_acces), places: p ? { ...vs(p), libelle: p.libelle } : null,
  }
}
const stockage = (ids) =>
  JSON.stringify({
    version: 1,
    items: ids.map((id) => ({ id, ajoute_le: "2026-10-03T09:00:00Z", maj_le: "2026-10-03T09:00:00Z", instantane: instantane(PAR_ID.get(id)) })),
  })

const portBack = await freePort(8796)
const back = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x")
  if (url.pathname !== "/v2/fiches") return res.writeHead(404).end()
  const ids = (url.searchParams.get("ids") || "").split(",").filter(Boolean)
  res.writeHead(200, { "content-type": "application/json" })
  res.end(JSON.stringify({ fiches: ids.map((i) => PAR_ID.get(i)).filter(Boolean), inconnus: ids.filter((i) => !PAR_ID.has(i)) }))
})
await new Promise((r) => back.listen(portBack, "127.0.0.1", r))
const srv = await startPreview({
  command: `ORIENTIA_API_URL=http://127.0.0.1:${portBack} ORIENTIA_API_KEY= ./node_modules/.bin/next start -p {port}`,
  cwd: APP_DIR, readyPath: "/api/health", timeoutMs: 60000,
})

const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Frise", audience: "lyceen" } })
async function ouvrirPage(appareil, set, hauteur) {
  const s = await launchPage({
    device: { width: appareil === "mobile" ? 390 : 1280, height: hauteur },
    hasTouch: appareil === "mobile",
    initStorage: { orientai_profile_v1: PROFIL, orientai_possibilites_v1: stockage(SETS[set]) },
  })
  await gotoWithRetry(s.page, `${srv.baseUrl}/mes-possibilites`, () => !!document.querySelector("h1"))
  await s.page.waitForFunction(() => document.querySelectorAll('button[aria-label$="Ouvrir la fiche"]').length > 0, null, { timeout: 20000 })
  await settle(s.page, { extraMs: 600 })
  return s
}
// Sur téléphone, le titre du couloir porte aussi son compte (« Informatique13 ») : on le retire pour comparer.
const sansCompte = (t) => (t ?? "").replace(/\d+$/, "")
const titres = async (page) => (await page.locator("section h2").allTextContents()).map(sansCompte)
const pasDeDefilementLateral = (page) =>
  page.evaluate(() => {
    const main = document.querySelector("main")
    return document.documentElement.scrollWidth <= window.innerWidth && (!main || main.scrollWidth <= main.clientWidth)
  })

async function panneau(s, nom, fiche, capture) {
  const bouton = s.page.locator(`button[aria-label$="Ouvrir la fiche"]`).filter({ hasText: "" })
  const cible = await s.page.evaluate((etab) => {
    const b = [...document.querySelectorAll('button[aria-label$="Ouvrir la fiche"]')].find((x) => x.getAttribute("aria-label").includes(etab))
    return b ? b.getAttribute("aria-label") : null
  }, fiche.etablissement)
  check(!!cible, `${nom} : barre de ${fiche.id} trouvée`)
  if (!cible) return null
  await s.page.getByRole("button", { name: cible, exact: true }).first().click()
  const dialogue = s.page.getByRole("dialog")
  await dialogue.waitFor()
  await settle(s.page, { extraMs: 400 })
  await s.page.screenshot({ path: `${CAPTURES}/${capture}.png` })
  void bouton
  return dialogue
}

for (const appareil of ["desktop", "mobile"]) {
  for (const set of ["cas", 30]) {
    const nom = `${VERSION} ${appareil} ${set}`
    const s = await ouvrirPage(appareil, set, appareil === "mobile" ? 2400 : 1300)
    check(await pasDeDefilementLateral(s.page), `${nom} : aucun défilement horizontal`)
    const t = await titres(s.page)
    await s.page.screenshot({ path: `${CAPTURES}/${appareil}-frise-${set}.png` })
    if (VERSION === "apres" && set === "cas") {
      check(JSON.stringify(t) === JSON.stringify(["Informatique", "Maths", "Maths et sciences", "Sciences de l'ingénieur", "Santé",
        "Économie et gestion", "Arts, design et image"]), `${nom} : couloirs par domaine principal, fiche sans bloc dans « Maths et sciences » (${t.join(", ")})`)
      const dans = await s.page.evaluate((etab) => [...document.querySelectorAll("section")].filter((sec) =>
        [...sec.querySelectorAll('button[aria-label$="Ouvrir la fiche"]')].some((b) => b.getAttribute("aria-label").includes(etab)))
        .map((sec) => (sec.querySelector("h2")?.textContent ?? "").replace(/\d+$/, "")), DOUBLE.etablissement)
      check(JSON.stringify(dans) === JSON.stringify(["Informatique", "Maths"]), `${nom} : double licence dans ses deux couloirs (${dans.join(", ")})`)
      const tous = await s.page.getByRole("button", { name: /^Tous/ }).textContent()
      check(tous === `Tous${SETS.cas.length}`, `${nom} : « Tous » compte la double licence une fois (${tous})`)
    }
    if (VERSION === "apres" && set === 30) {
      check(JSON.stringify(t) === JSON.stringify(["Informatique", "Maths", "Maths et sciences", "Physique-chimie", "Santé"]),
        `${nom} : couloirs des 30 fiches réelles (${t.join(", ")})`)
    }
    await axe(s.page, nom)
    check(s.consoleErrors.length === 0, `${nom} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors[0]})` : ""}`)
    await s.close()
  }
}

// Panneaux : l'exemple de Matteo, la double licence, la LAS Droit, le BTS CIEL, la fiche sans bloc.
for (const appareil of ["desktop", "mobile"]) {
  const exemples = appareil === "desktop"
    ? [["psup:35342", "eco"], [DOUBLE.id, "double"], [CAS.find((f) => f.type === "las").id, "las"], [CAS.find((f) => f.type === "bts").id, "bts"], [SANS_BLOC.id, "sans-bloc"]]
    : [["psup:35342", "eco"], [DOUBLE.id, "double"]]
  for (const [id, cle] of exemples) {
    const s = await ouvrirPage(appareil, "cas", appareil === "mobile" ? 844 : 900)
    const nom = `${VERSION} ${appareil} panneau ${cle}`
    const dialogue = await panneau(s, nom, PAR_ID.get(id), `${appareil}-panneau-${cle}`)
    if (dialogue && VERSION === "apres") {
      const texte = await dialogue.textContent()
      if (cle === "eco") check(texte.includes("Économie et gestion") && texte.includes("Avec aussi : Informatique"), `${nom} : Économie et gestion, avec aussi Informatique`)
      if (cle === "double") check(texte.includes("Double licence : Maths et Informatique"), `${nom} : « Double licence : Maths et Informatique », ordre de l'intitulé (11313)`)
      if (cle === "las") check(texte.includes("Santé") && texte.includes("Avec aussi : Droit"), `${nom} : LAS en Santé, avec aussi Droit`)
      if (cle === "bts") check(texte.includes("Sciences de l'ingénieur") && texte.includes("Avec aussi : Informatique"), `${nom} : CIEL en Sciences de l'ingénieur, avec aussi Informatique`)
      if (cle === "sans-bloc") check(texte.includes("Maths et sciences") && !texte.includes("Avec aussi"), `${nom} : sans bloc, l'affichage d'avant`)
      const compteur = await dialogue.getByText(/^\d+ \/ \d+$/).textContent()
      check(compteur.endsWith(`/ ${SETS.cas.length}`), `${nom} : précédent/suivant sur ${SETS.cas.length} formations, double licence comptée une fois (${compteur})`)
      if (appareil === "desktop" && cle === "double") await axe(s.page, `${nom} : panneau ouvert`)
    }
    check(s.consoleErrors.length === 0, `${nom} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors[0]})` : ""}`)
    await s.close()
  }
}

// Témoin de l'instrument : axe doit voir une image sans alternative posée dans la page.
{
  const s = await ouvrirPage("desktop", "cas", 900)
  await s.page.evaluate(() => document.querySelector("main").insertAdjacentHTML("beforeend", '<img src="/icon.png">'))
  await s.page.addScriptTag({ path: AXE })
  const ids = await s.page.evaluate(async () => (await window.axe.run(document)).violations.map((v) => v.id))
  check(ids.includes("image-alt"), `témoin axe : image sans alt détectée (${ids.join(", ") || "rien"})`)
  await s.close()
}

srv.stop()
back.close()
done()
