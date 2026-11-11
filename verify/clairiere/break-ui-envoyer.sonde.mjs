/**
 * MAQUETTE break-ui (ordre 2026-11-11-1835) : le bouton Envoyer de l'accueil du téléphone reste-t-il dans l'écran ?
 * Bas du bouton comparé à la hauteur de la fenêtre, par jeu et par taille. Tailles : 390 x 664 (zone visible de Safari
 * sur un iPhone de 390 px avec ses barres, supposé, non mesuré sur l'appareil), 360 x 640 (Android courant), 320 x 568
 * (iPhone SE de première génération), 390 x 844 (écran entier). Témoin : « demo ».
 * Usage : node verify/clairiere/break-ui-envoyer.sonde.mjs http://localhost:4480
 */
import { launchPage, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const base = process.argv[2] ?? "http://localhost:4480"
const TAILLES = [[390, 844], [390, 664], [360, 640], [320, 568]]
for (const jeu of ["demo", "pire", "prenom-40", "prenom-arabe"]) {
  const ligne = [jeu]
  for (const [w, h] of TAILLES) {
    const s = await launchPage({ device: { width: w, height: h }, hasTouch: true })
    await s.page.goto(`${base}/?donnees=${jeu}&lecture=normale&bascule=0`, { waitUntil: "load" })
    await s.page.waitForFunction(() => document.documentElement.dataset.coquille === "prete")
    await settle(s.page, { extraMs: 1500 })
    const r = await s.page.evaluate(() => {
      const b = document.querySelector(".cq-tel form.champ button[type='submit']")?.getBoundingClientRect()
      const t = document.querySelector(".cq-tel form.champ textarea")?.getBoundingClientRect()
      return { envoyer: b ? Math.round(b.bottom) : null, champ: t ? Math.round(t.top) : null, h: innerHeight }
    })
    ligne.push(`${w}x${h}: envoyer bas ${r.envoyer} / ${r.h}${r.envoyer > r.h ? " HORS" : ""}`)
    await s.close()
  }
  console.log(ligne.join(" | "))
}
