/**
 * Conformité maquette / site, écran par écran (refonte Clairière, ordre 2026-10-15-1634).
 *
 * Chaque écran est capturé à la taille de son artboard, facteur 2, et comparé à la
 * référence de l'atelier (verify/clairiere/__baselines__, produite par references.mjs) avec
 * un seuil par pixel de 0 : toute différence de couleur est comptée. Mesure du 15/10 sur
 * l'écran 1.1 : au seuil 0,05 du kit, un fond de bouton passé de #F4F1E8 à #EDE6D3 n'est pas
 * vu ; au seuil 0 il l'est (36 655 pixels). Docs : docs/refonte-clairiere/PROPOSITION.md §3.
 *
 * CIBLE=atelier (défaut tant que le lot 0 n'est pas codé) : la cible est l'atelier lui-même,
 * c'est le contrôle d'identité (doit passer à 0 pixel).
 * CIBLE=site : la cible est la route du site (VK_BASE_URL) mise dans l'état de l'artboard (etats.mjs).
 *
 * Levier de falsification VK_ECART (aucun | luminosite | couleur_fine | couleur | espacement | un_px) :
 * injecte un écart volontaire dans la cible ; la comparaison doit rougir.
 *
 * Lancer depuis la racine du projet :
 *   VK_TEST_DIR=$PWD/verify/clairiere ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs --retries=0 [VK_ECART=couleur]
 * JAMAIS --update-snapshots ici : il écraserait l'atelier par le site. La spec le détecte au
 * run suivant par l'empreinte du manifeste references.json.
 */
import { readFileSync, existsSync, mkdtempSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { tmpdir } from "node:os"

import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { construirePage, empreinte } from "./references.mjs"
import { ETATS } from "./etats.mjs"
import { servirPoliceLocale } from "./police.mjs"
import { ECARTS_ACCEPTES, lireProprietes, poserMasques } from "./zones.mjs"

const ici = dirname(fileURLToPath(import.meta.url))
const manifeste = JSON.parse(readFileSync(join(ici, "references.json"), "utf8"))
const CIBLE = process.env.CIBLE || "atelier"

// Chaque écart porte sa sonde : [sélecteur, propriété] dont la valeur calculée doit changer,
// sinon le levier n'a rien touché et le test échoue (un levier sans effet ne prouve rien).
const ECARTS = {
  aucun: null,
  // global : luminosité +0,4 % sur toute la page, environ un niveau sur 255.
  luminosite: { css: "body{filter:brightness(1.004)}", sonde: ["body", "filter"] },
  // CIBLE=site seulement : le recul de la page sous le menu (zone acceptée de 1.4 et 1.5), garde de la zone masquée.
  recul: { css: ".cq-tel > div:first-child{transform:translateY(22px) scale(.95) !important}", sonde: [".cq-tel > div:first-child", "transform"] },
  couleur_fine: { css: ":root{--creme:#F3F0E7}", sonde: ["html", "--creme"] },
  couleur: { css: ":root{--ocre:#E2AA45}", sonde: ["html", "--ocre"] },
  espacement: { css: "body{padding-top:2px !important}", sonde: ["body", "padding-top"] },
  un_px: { css: "body{padding-top:1px !important}", sonde: ["body", "padding-top"] },
}
const ecart = process.env.VK_ECART || "aucun"
if (!(ecart in ECARTS)) throw new Error(`VK_ECART inconnu : ${ecart}`)

const tmp = mkdtempSync(join(tmpdir(), "clairiere-cible-"))

for (const [ref, m] of Object.entries(manifeste)) {
  test(`${m.titre} (${m.ecran})`, async ({ page }) => {
    const chemin = join(ici, "__baselines__", ref)
    expect(existsSync(chemin), `référence absente : ${ref}`).toBe(true)
    expect(empreinte(chemin), `référence ${ref} modifiée depuis references.mjs (--update-snapshots ?)`).toBe(m.sha256)

    await page.setViewportSize({ width: m.w, height: m.h })
    if (CIBLE === "atelier") {
      await servirPoliceLocale(page)
      await page.goto(construirePage(m.ecran, tmp).url)
    } else {
      const etat = ETATS[m.ecran]
      expect(etat, `écran sans état dans etats.mjs : ${m.ecran}`).toBeTruthy()
      if (etat.jour) await page.clock.setFixedTime(new Date(etat.jour))
      const stockage = etat.stockage ? await etat.stockage(page) : {}
      await page.addInitScript((s) => {
        for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v))
      }, stockage)
      await page.goto(etat.route)
      await page.waitForSelector('html[data-coquille="prete"]')
      await page.waitForLoadState("networkidle")
      await page.evaluate(() => document.fonts.ready)
      if (etat.geste) await etat.geste(page)
    }
    await page.waitForLoadState("networkidle")
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.fonts.check('16px "Atkinson Hyperlegible Next"')), "police non chargée").toBe(true)
    const e = ECARTS[ecart]
    if (e) {
      const lire = () => page.$eval(e.sonde[0], (el, p) => getComputedStyle(el).getPropertyValue(p).trim(), e.sonde[1])
      const avant = await lire()
      await page.addStyleTag({ content: e.css })
      expect(await lire(), `levier ${ecart} sans effet sur ${e.sonde.join(" ")}`).not.toBe(avant)
    }

    // VK_CAPTURES=<dossier> : enregistre la capture du site AVANT les masques (planches et oracle vision).
    if (process.env.VK_CAPTURES) await page.screenshot({ path: join(process.env.VK_CAPTURES, ref), clip: { x: 0, y: 0, width: m.w, height: m.h } })

    // Zone acceptée (ecarts-acceptes.json) : assertions DOM lues sur l'artboard et sur le site, puis masques posés
    // aux rectangles mesurés sur l'artboard (manifeste), comparés à la référence masquée.
    let nomRef = ref
    const accepte = CIBLE === "site" ? ECARTS_ACCEPTES[m.ecran] : null
    if (accepte) {
      expect(m.masque, `référence masquée absente du manifeste pour ${m.ecran} (relancer references.mjs)`).toBeTruthy()
      const p = await page.context().newPage()
      await p.setViewportSize({ width: m.w, height: m.h })
      await p.goto(construirePage(m.ecran, tmp).url)
      const attendu = await lireProprietes(p, accepte.assertions, "atelier")
      await p.close()
      const lu = await lireProprietes(page, accepte.assertions, "site")
      expect(lu, `zone acceptée : le site ne reproduit pas ${accepte.assertions.map((a) => a.propriete).join(", ")} de l'atelier`).toEqual(attendu)
      await poserMasques(page, m.masque.zones)
      nomRef = ref.replace(".png", ".masque.png")
      expect(empreinte(join(ici, "__baselines__", nomRef)), `référence masquée ${nomRef} modifiée`).toBe(m.masque.sha256)
    }

    await expect(page).toHaveScreenshot(nomRef, {
      clip: { x: 0, y: 0, width: m.w, height: m.h },
      scale: "device",
      threshold: 0,
      maxDiffPixels: 0,
      animations: "disabled",
    })
  })
}
