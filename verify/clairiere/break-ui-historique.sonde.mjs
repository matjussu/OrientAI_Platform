/**
 * MAQUETTE break-ui (ordre 2026-11-11-1835) : sonde du cas « 60 questions » (deux appareils), par le harness du kit.
 *
 * Trois relevés par jeu : à la première arrivée (après la synchro), puis au rechargement (même navigateur, même
 * stockage) juste après l'hydratation et après la synchro. Témoin : le jeu « demo » (6 questions) doit rester à 6.
 * Usage : node verify/clairiere/break-ui-historique.sonde.mjs http://localhost:4480
 */
import { launchPage, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const base = process.argv[2] ?? "http://localhost:4480"
const sortie = process.argv[3] ?? null

const relever = (page) =>
  page.evaluate(() => {
    let stocke = null
    try {
      stocke = JSON.parse(localStorage.getItem("orientai_history_v2") ?? "null")?.conversations?.length ?? null
    } catch {
      stocke = "illisible"
    }
    return { barre: document.querySelectorAll(".cq-ordi .hist a").length, vide: Boolean(document.querySelector(".cq-ordi .side-vide")), stocke }
  })

for (const jeu of ["demo", "historique-deux-appareils"]) {
  const s = await launchPage({ device: { width: 1536, height: 695 } })
  await s.page.goto(`${base}/?donnees=${jeu}&lecture=normale&bascule=0`, { waitUntil: "load" })
  await s.page.waitForFunction(() => document.documentElement.dataset.coquille === "prete")
  await settle(s.page, { extraMs: 3000 })
  const arrivee = await relever(s.page)
  if (sortie) await s.page.screenshot({ path: `${sortie}/${jeu}-1-arrivee.png` })
  await s.page.reload({ waitUntil: "domcontentloaded" })
  await s.page.waitForFunction(() => document.documentElement.dataset.coquille === "prete")
  const hydrate = await relever(s.page)
  if (sortie) await s.page.screenshot({ path: `${sortie}/${jeu}-2-rechargement.png` })
  await settle(s.page, { extraMs: 3000 })
  const apres = await relever(s.page)
  console.log(JSON.stringify({ jeu, arrivee, rechargement_hydrate: hydrate, rechargement_apres_synchro: apres, console: s.consoleErrors.slice(0, 3) }))
  await s.close()
}
