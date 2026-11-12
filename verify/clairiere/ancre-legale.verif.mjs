/**
 * L'ancre des pages légales (ordre 2026-11-12-1325, décision de Matteo 15229) : « En savoir plus » de Mon compte ouvre
 * /confidentialite#section-4. Le texte est rendu deux fois (ordinateur et téléphone) : un `id` y était en double et le navigateur visait la
 * copie cachée ; au téléphone rien ne défilait (mesuré le 12/11, titre à 0 px, caché). Ce script mesure ce que l'élève voit : la copie
 * visible du titre arrive dans l'écran, sous l'en-tête, et sans ancre la page reste en haut.
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build' && node verify/clairiere/ancre-legale.verif.mjs
 */
import { freePort, killPort, launchPage, makeCheck, settle, startPreview } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const port = await freePort(4474)
const srv = await startPreview({ command: `./node_modules/.bin/next start -p ${port}`, port })
const base = `http://localhost:${port}`
const titre = (page) =>
  page.evaluate(() => {
    const vis = [...document.querySelectorAll('[data-ancre="section-4"]')].filter((e) => e.getClientRects().length > 0)
    return { visibles: vis.length, haut: vis[0] ? vis[0].getBoundingClientRect().top : null, idsEnDouble: document.querySelectorAll('[id^="section-"]').length, hauteur: innerHeight }
  })
try {
  for (const [nom, w, h, device, enTete] of [["téléphone", 390, 844, "mobile", 60], ["ordinateur", 1536, 695, "desktop", 0]]) {
    const s = await launchPage({ device, viewport: { width: w, height: h } })
    await s.page.setViewportSize({ width: w, height: h })
    await s.page.goto(`${base}/confidentialite#section-4`)
    await settle(s.page)
    await s.page.waitForTimeout(500)
    const r = await titre(s.page)
    check(r.visibles === 1, `${nom} : une seule copie visible du titre de la section 4`)
    check(r.idsEnDouble === 0, `${nom} : aucun id de section (il serait en double)`)
    check(r.haut !== null && r.haut >= enTete && r.haut < r.hauteur / 3, `${nom} : le titre arrive en haut de l'écran, sous l'en-tête (${Math.round(r.haut)} px)`)
    await s.page.goto(`${base}/confidentialite`)
    await settle(s.page)
    const sans = await titre(s.page)
    check(sans.haut > sans.hauteur, `${nom} : sans ancre, la page s'ouvre en haut (titre à ${Math.round(sans.haut)} px)`)
    await s.close()
  }
} finally {
  srv.stop()
  await killPort(port)
}
done()
