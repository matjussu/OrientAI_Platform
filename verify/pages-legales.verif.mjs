/**
 * Pages légales (ordre 2026-11-09-1455, pièce D), jouées dans Chromium sur un build, au téléphone et à l'ordinateur : les quatre pages
 * (titre, texte, version, pas d'erreur), leurs liens depuis Réglages > À propos, les liens de l'inscription. Le pied du paiement et le
 * lien de la case sont vérifiés par verify/case-demarrage.verif.mjs (il faut une session de paiement Stripe). Aucun appel payant.
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && node verify/pages-legales.verif.mjs'
 */
import { execFileSync, spawn } from "node:child_process"
import { mkdirSync } from "node:fs"
import { join } from "node:path"

import { freePort, killPort, launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const NOM = `clairiere_legal_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const port = await freePort(4620)
const BASE = `http://localhost:${port}`
const CAPTURES = process.env.CAPTURES || `/tmp/clairiere-legal-${process.pid}`
mkdirSync(CAPTURES, { recursive: true })
const psql = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", "postgres", "-c", sql], { stdio: "pipe" })
const PAGES = [
  ["/conditions-utilisation", "Conditions d'utilisation"],
  ["/conditions-vente", "Conditions générales de vente"],
  ["/confidentialite", "Politique de confidentialité"],
  ["/mentions-legales", "Mentions légales"],
]

const pages = []
const enfants = []
let code = 1
try {
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  const site = spawn("./node_modules/.bin/next", ["start", "--port", String(port)], {
    env: { ...process.env, DATABASE_URL: DB, CLAIRIERE_COMPTES: "on", BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE, CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1", CLAIRIERE_SUJET_SECRET: "s", CLAIRIERE_BILLET_SECRET: "b", CLAIRIERE_AVIS_SECRET: "a" },
    stdio: ["ignore", "pipe", "pipe"],
  })
  enfants.push(site)
  for (let i = 0; i < 240; i++) {
    try {
      if ((await fetch(`${BASE}/api/health`)).status < 500) break
    } catch {}
    await new Promise((r) => setTimeout(r, 500))
  }

  for (const [cote, appareil, zone] of [["tel", "mobile", ".cq-tel"], ["ordi", { width: 1440, height: 900 }, ".cq-ordi"]]) {
    const s = await launchPage({ device: appareil })
    pages.push(s)
    const p = s.page
    const z = p.locator(zone)
    for (const [chemin, titre] of PAGES) {
      const r = await p.goto(`${BASE}${chemin}`)
      check(r?.status() === 200, `${cote} ${chemin} : 200`)
      await z.getByRole("heading", { level: 1, name: titre }).waitFor({ timeout: 30_000 })
      const texte = (await z.locator(".legal-texte").textContent()) ?? ""
      check(texte.length > 1000 && !/BROUILLON|NON VALIDÉ|\[À COMPLÉTER|\[Note|\[réf\./.test(texte), `${cote} ${chemin} : le texte publiable est rendu, sans marque de brouillon (${texte.length} caractères)`)
      check(!/Version\s/.test(texte) && (await p.locator(".legal-version").count()) === 0, `${cote} ${chemin} : aucune ligne « Version » à l'écran`)
      check(/^[0-9a-f]{12}$/.test((await z.locator(".legal-texte").getAttribute("data-version")) ?? ""), `${cote} ${chemin} : l'empreinte du texte reste dans data-version`)
      const robots = (await p.locator('meta[name="robots"]').getAttribute("content").catch(() => null)) ?? ""
      check(!robots.includes("noindex"), `${cote} ${chemin} : la page s'indexe (robots « ${robots} »)`)
      // Tableaux (Jarvis, 10/11) : au téléphone, des fiches dont rien ne sort de l'écran ; à l'ordinateur, le tableau.
      // Levier : SABOTAGE=tableau remet le tableau d'avant au téléphone, et ce contrôle doit rougir.
      if (process.env.SABOTAGE === "tableau") await p.addStyleTag({ content: ".cq-tel .legal-texte table { display: block !important } .cq-tel .legal-texte tr { display: table-row !important } .cq-tel .legal-texte td { display: table-cell !important; min-width: 7em !important } .cq-tel .legal-texte thead { display: table-header-group !important }" })
      const tab = await z.evaluate((zone) => {
        const W = innerWidth
        const cellules = [...zone.querySelectorAll(".legal-texte td, .legal-texte th")].filter((c) => c.getClientRects().length)
        const dehors = cellules.filter((c) => { const b = c.getBoundingClientRect(); return b.right > W + 1 || b.left < -1 }).map((c) => (c.textContent ?? "").slice(0, 24))
        const defile = [...zone.querySelectorAll(".legal-texte table")].filter((t) => t.scrollWidth > t.clientWidth + 1).length
        const tables = zone.querySelectorAll(".legal-texte table").length
        const enTableau = [...zone.querySelectorAll(".legal-texte td")].some((c) => getComputedStyle(c).display === "table-cell")
        return { W, tables, cellules: cellules.length, dehors, defile, enTableau }
      })
      if (tab.tables) {
        if (cote === "tel") check(tab.cellules > 0 && tab.dehors.length === 0 && tab.defile === 0 && !tab.enTableau, `tel ${chemin} : ${tab.tables} tableau(x) en fiches, aucune des ${tab.cellules} cellules ne sort des ${tab.W} px${tab.dehors.length ? ` (dehors : ${tab.dehors.slice(0, 3).join(" | ")})` : ""}${tab.defile ? `, ${tab.defile} défile(nt) en largeur` : ""}`)
        else check(tab.enTableau, `ordi ${chemin} : les ${tab.tables} tableau(x) restent des tableaux`)
      }
      const brut = await (await fetch(`${BASE}${chemin}`)).text()
      check(!/BROUILLON|NON VALIDÉ|À COMPLÉTER|Note pour l|noindex/.test(brut), `${cote} ${chemin} : le HTML servi ne porte ni brouillon, ni note, ni noindex`)
      await settle(p)
      await p.screenshot({ path: join(CAPTURES, `${cote}${chemin.replace("/", "-")}.png`) })
    }
    // Réglages > À propos : les quatre liens.
    await p.goto(`${BASE}/reglages`)
    for (const [chemin, titre] of [["/confidentialite", "Confidentialité"], ["/conditions-utilisation", "Conditions d'utilisation"], ["/conditions-vente", "Conditions de vente"], ["/mentions-legales", "Mentions légales"]]) {
      const lien = z.getByRole("link", { name: titre, exact: true })
      await lien.waitFor({ timeout: 30_000 })
      check((await lien.getAttribute("href")) === chemin, `${cote} Réglages : « ${titre} » mène à ${chemin}`)
    }
    await z.getByRole("link", { name: "Mentions légales", exact: true }).click()
    await p.waitForURL(/\/mentions-legales$/, { timeout: 30_000 })
    check(true, `${cote} Réglages : le clic ouvre les mentions légales`)
    // L'inscription : « conditions » et « politique de confidentialité ».
    await p.goto(`${BASE}/inscription`)
    const cond = p.getByRole("link", { name: "conditions", exact: true }).filter({ visible: true })
    await cond.first().waitFor({ timeout: 30_000 })
    check((await cond.first().getAttribute("href")) === "/conditions-utilisation" && (await cond.first().getAttribute("target")) === "_blank", `${cote} inscription : « conditions » mène aux conditions d'utilisation, dans un nouvel onglet`)
    const conf = p.getByRole("link", { name: "politique de confidentialité", exact: true }).filter({ visible: true })
    check((await conf.first().getAttribute("href")) === "/confidentialite", `${cote} inscription : « politique de confidentialité » mène à /confidentialite`)
    check(s.consoleErrors.length === 0, `${cote} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors.slice(0, 2).join(" | ")})` : ""}`)
  }
  code = 0
} catch (e) {
  console.error(e)
  check(false, `exception : ${e.message.slice(0, 200)}`)
} finally {
  for (const s of pages) await s.close().catch(() => {})
  for (const c of enfants) c.kill("SIGTERM")
  killPort(port)
  try {
    psql(`DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`)
  } catch {}
  console.log(`captures : ${CAPTURES}`)
  if (code) process.exitCode = 1
  done()
}
