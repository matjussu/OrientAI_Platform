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
 * CIBLE=site : la cible est la route du site mise dans l'état de l'artboard (lot 0 et suivants).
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

const ici = dirname(fileURLToPath(import.meta.url))
const manifeste = JSON.parse(readFileSync(join(ici, "references.json"), "utf8"))
const CIBLE = process.env.CIBLE || "atelier"

// Chaque écart porte sa sonde : [sélecteur, propriété] dont la valeur calculée doit changer,
// sinon le levier n'a rien touché et le test échoue (un levier sans effet ne prouve rien).
const ECARTS = {
  aucun: null,
  // global : luminosité +0,4 % sur toute la page, environ un niveau sur 255.
  luminosite: { css: "body{filter:brightness(1.004)}", sonde: ["body", "filter"] },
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
      await page.goto(construirePage(m.ecran, tmp).url)
    } else {
      throw new Error("CIBLE=site : la mise en état des écrans arrive avec le lot 0")
    }
    await page.waitForLoadState("networkidle")
    await page.evaluate(() => document.fonts.ready)
    const e = ECARTS[ecart]
    if (e) {
      const lire = () => page.$eval(e.sonde[0], (el, p) => getComputedStyle(el).getPropertyValue(p).trim(), e.sonde[1])
      const avant = await lire()
      await page.addStyleTag({ content: e.css })
      expect(await lire(), `levier ${ecart} sans effet sur ${e.sonde.join(" ")}`).not.toBe(avant)
    }

    await expect(page).toHaveScreenshot(ref, {
      clip: { x: 0, y: 0, width: m.w, height: m.h },
      scale: "device",
      threshold: 0,
      maxDiffPixels: 0,
      animations: "disabled",
    })
  })
}
