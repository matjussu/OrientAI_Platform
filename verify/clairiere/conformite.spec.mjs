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
 * Leviers du gardien du défilement (CIBLE=site, écrans qui déclarent des conteneurs défilants) :
 * VK_ECART=gardien_decalage | gardien_taille (defilement.mjs) ; le gardien doit rougir.
 * Leviers de la garde du décalage sous-pixel (decalage.mjs, écran déclaré seulement) : VK_ECART=sous_pixel_1px (le
 * site décalé d'1 px au lieu de 0,5) | sous_pixel_un_element (un seul élément décalé de 0,5 px de plus) |
 * sous_pixel_intrus (un élément ajouté dans la zone, sans paire dans l'atelier) ; et
 * VK_ECART=couleur_texte (couleur de .note-e, .donnees-r ou .resume-r décalée d'un niveau, écrans Échéances, Réglages et Rendez-vous) ; VK_ECART=titres_lot1 (h1 à 99,6 %
 * d'opacité, écrans du lot 1).
 * Leviers de la garde de la mention IA (écrans de conversation, ecarts-communs.json « mention-ia ») :
 * VK_ECART=mention_absente | mention_deplacee | mention_double | mention_texte | mention_hors_fil ; la garde doit rougir.
 *
 * Fichiers par lot (lots.mjs) : manifestes references*.json, états etats*.mjs, écarts ecarts-acceptes*.json.
 * VK_ECRANS=<motif> : ne joue que les écrans dont le fichier contient le motif (un lot à la fois).
 *
 * Lancer depuis la racine du projet :
 *   VK_TEST_DIR=$PWD/verify/clairiere ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs --retries=0 [VK_ECART=couleur]
 * JAMAIS --update-snapshots ici : il écraserait l'atelier par le site. La spec le détecte au
 * run suivant par l'empreinte du manifeste references.json.
 */
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { tmpdir } from "node:os"

import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { construirePage, deriver, empreinte, nomDerivee, nomMasque } from "./references.mjs"
import { apparier, relever } from "./decalage.mjs"
import { figerDefilement } from "./defilement.mjs"
import { captureStable, compterEcarts, ecrireCaptureStable } from "./exact.mjs"
import { lireEtats, lireManifestes } from "./lots.mjs"
import { servirPoliceLocale } from "./police.mjs"
import { ECARTS_ACCEPTES, lireProprietes, poserMasques } from "./zones.mjs"

const ici = dirname(fileURLToPath(import.meta.url))
const manifeste = lireManifestes()
const ETATS = await lireEtats()
const TRAMAGE = "tramage du conteneur défilant"
const DECALAGE = "décalage sous-pixel du bas de page"
const MOUVEMENT_REDUIT = "mouvement réduit"
// Natures déclarées pour un écran (ecarts-acceptes*.json) : une chaîne ou une liste.
const natures = (ecran) => [ECARTS_ACCEPTES[ecran]?.nature ?? []].flat()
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
  // CIBLE=site seulement, écrans défilants : leviers du gardien (defilement.mjs), appliqués au passage en hidden.
  gardien_decalage: { gardien: "decalage" },
  gardien_taille: { gardien: "taille" },
  // Garde du décalage sous-pixel (decalage.mjs) : appliqués avant l'appariement.
  sous_pixel_1px: { decalage: "tout" },
  sous_pixel_un_element: { decalage: "un" },
  sous_pixel_intrus: { decalage: "intrus" },
  // Témoin couleur des écrans du lot 3 : la note du bas d'Échéances, le texte « Vos données » de Réglages ou le résumé de
  // Rendez-vous (la sonde lit le premier présent), chacun décalé d'un niveau.
  couleur_texte: { css: ".note-e{color:#4D5C52 !important}.donnees-r,.resume-r{color:#1F3D2C !important}", sonde: [".note-e, .donnees-r, .resume-r", "color"] },
  // Lot 1 : les titres (h1 de chaque écran du lot : salutation de l'accueil, « Vos questions ») à 99,6 % d'opacité,
  // environ un niveau sur 255 sur leurs seuls pixels ; vise le texte, pas toute la page comme la luminosité.
  titres_lot1: { css: "h1{opacity:.996 !important}", sonde: ["h1", "opacity"] },
  // Lot 1b : la bulle de la question à 99,6 % d'opacité (présente sur tous les écrans de conversation ; le h1 de ces
  // pages est masqué aux yeux, donc titres_lot1 n'y touche aucun pixel comparé, mesuré le 15/10 sur 2.1).
  bulle_lot1: { css: ".bulle-moi{opacity:.996 !important}", sonde: [".bulle-moi", "opacity"] },
  // Lot 1b, 2.3 téléphone : la zone acceptée (y 832 à 835, x 27 à 363, accord Jarvis 16/10 00h08) n'absorbe rien
  // d'autre. Un trait posé par-dessus la page, collé à la zone : au-dessus (y 830 à 832) ou à droite (x 363 à 366, y 832
  // à 835) ; chacun doit rougir. Mesure du 16/10 : un trait SOUS le fondu (sur la 4e carte, y 828 ou 836) ne change aucun
  // pixel, le fil n'y transparaît pas ; seul un trait par-dessus éprouve l'étendue du masque.
  zone_23tel_dessus: {
    css: 'body{--temoin-zone:1}body::after{content:"";position:fixed;left:27px;top:830px;width:336px;height:2px;background:#000;z-index:2147483646}',
    sonde: ["body", "--temoin-zone"],
  },
  // Zones d'anticrénelage du 1c (accord Jarvis 16/10 00h22) : un trait de 2 px posé par-dessus la page, collé au-dessus
  // de la zone n° VK_ZONE de l'écran (rectangle du manifeste) ; il doit rougir. Un passage par zone.
  zone_voisine: { zone_voisine: true },
  zone_23tel_droite: {
    css: 'body{--temoin-zone:1}body::after{content:"";position:fixed;left:363px;top:832px;width:3px;height:3px;background:#000;z-index:2147483646}',
    sonde: ["body", "--temoin-zone"],
  },
  // Garde de la mention IA (retrait_site, ecarts-communs.json) : sabotages posés sur la page servie, dans la spec.
  mention_absente: { mention: true },
  mention_deplacee: { mention: true },
  mention_double: { mention: true },
  mention_texte: { mention: true },
  mention_hors_fil: { mention: true },
}
const ecart = process.env.VK_ECART || "aucun"
if (!(ecart in ECARTS)) throw new Error(`VK_ECART inconnu : ${ecart}`)

const tmp = mkdtempSync(join(tmpdir(), "clairiere-cible-"))


const motif = process.env.VK_ECRANS
for (const [ref, m] of Object.entries(manifeste)) {
  if (motif && !m.ecran.includes(motif)) continue
  test(`${m.titre} (${m.ecran})`, async ({ page }) => {
    const chemin = join(ici, "__baselines__", ref)
    expect(existsSync(chemin), `référence absente : ${ref}`).toBe(true)
    expect(empreinte(chemin), `référence ${ref} modifiée depuis references.mjs (--update-snapshots ?)`).toBe(m.sha256)

    await page.setViewportSize({ width: m.w, height: m.h })
    // Mouvement réduit, seulement pour un écran qui le déclare (ecarts-acceptes*.json) ; la référence est prise de même
    // (references.mjs). Le `reducedMotion: 'reduce'` de visual.config.mjs n'est pas une option de `use` dans Playwright
    // Test et n'a jamais rien fait (16/10 : matchMedia rendait false dans ce runner) ; le poser pour tous les écrans
    // casse 1.4 et 1.5 côté site, dont le recul animé de la page est retiré en mouvement réduit (mesuré le même jour).
    if (natures(m.ecran).includes(MOUVEMENT_REDUIT)) await page.emulateMedia({ reducedMotion: "reduce" })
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
      // Téléphone bord à bord (ecarts-communs.json, ordre 2026-10-16-2115) : mesuré d'abord sur la page servie (aucun
      // cadre, surface sans coins ni bordure, de la largeur de l'écran), puis le cadre de l'atelier est rendu
      // (html[data-cadre-atelier]) et mesuré, avant le geste de l'état : le reste de l'écran est comparé à l'atelier.
      const cadre = ECARTS_ACCEPTES[m.ecran]?.cadre_atelier
      if (cadre) {
        const lireCadre = () =>
          page.evaluate((g) => {
            const visibles = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length)
            return {
              pages: visibles(g.page).map((e) => getComputedStyle(e).padding),
              surfaces: visibles(g.surface).map((e) => {
                const c = getComputedStyle(e)
                const b = e.getBoundingClientRect()
                return { rayon: c.borderTopLeftRadius, bord: c.borderTopWidth, x: b.x, largeur: b.width }
              }),
              ecran: document.documentElement.clientWidth,
            }
          }, cadre.garde)
        const servie = await lireCadre()
        expect(servie.pages, `bord à bord : la page servie est sans cadre (${cadre.cle})`).toEqual(["0px"])
        expect(servie.surfaces, `bord à bord : la surface servie occupe l'écran, sans coins ni bordure (${cadre.cle})`).toEqual([{ rayon: "0px", bord: "0px", x: 0, largeur: servie.ecran }])
        await page.evaluate(() => {
          document.documentElement.dataset.cadreAtelier = ""
        })
        const rendu = await lireCadre()
        expect(rendu.pages, "cadre de l'atelier rendu : 8 px autour de la page").toEqual(["8px"])
        expect(rendu.surfaces.length === 1 && rendu.surfaces[0].rayon !== "0px" && rendu.surfaces[0].x === 8, `cadre de l'atelier rendu : surface arrondie, à 8 px (${JSON.stringify(rendu.surfaces)})`).toBe(true)
      }
      // Élément du site que l'atelier ne dessine pas (ecarts-communs.json, `retrait_site` : mention IA, Matteo 13166) :
      // mesuré sur la page servie dès qu'il existe, fil remis en haut le temps de la mesure (une seule occurrence
      // visible, premier élément du fil, texte exact, entière dans la boîte du fil), puis retiré du document : le reste
      // est comparé à 0 pixel. Dès qu'il existe : avant le geste quand l'état ouvre une conversation, sinon après (la
      // question est posée par le geste) ; un geste qui fait défiler le fil le fait alors sans la mention, comme sur
      // l'atelier (4.5 et 4.6 téléphone, 20/10). Retiré et pas masqué : le texte d'un élément masqué reste dans le
      // textContent du fil, que decalage.mjs apparie (4.2 à 4.6 téléphone, 20/10).
      // Leviers VK_ECART=mention_absente | mention_deplacee | mention_double | mention_texte | mention_hors_fil : la garde
      // doit rougir.
      const retraits = ECARTS_ACCEPTES[m.ecran]?.retrait_site ?? []
      if (ECARTS[ecart]?.mention && !retraits.length) throw new Error(`levier ${ecart} sur un écran sans retrait_site (${m.ecran})`)
      const present = (r) => page.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => e.getClientRects().length), r.selecteur)
      const garderEtRetirer = async (r) => {
        if (ECARTS[ecart]?.mention) {
          await page.evaluate(([sel, levier]) => {
            const el = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length)
            if (!el) throw new Error(`levier ${levier} : rien à saboter pour ${sel}`)
            if (levier === "mention_absente") el.remove()
            else if (levier === "mention_deplacee") el.nextElementSibling.after(el)
            else if (levier === "mention_double") el.after(el.cloneNode(true))
            else if (levier === "mention_texte") el.textContent = el.textContent.replace("vérifiez", "vérifie")
            else if (levier === "mention_hors_fil") el.style.transform = "translateY(-200px)"
            else throw new Error(`levier inconnu : ${levier}`)
          }, [r.selecteur, ecart])
        }
        const mesure = await page.evaluate((r) => {
          const visibles = [...document.querySelectorAll(r.selecteur)].filter((e) => e.getClientRects().length)
          const fils = [...document.querySelectorAll(r.fil)].filter((e) => e.getClientRects().length)
          const e = visibles[0]
          const fil = fils.length === 1 ? fils[0] : null
          const avant = fil?.scrollTop ?? 0
          if (fil) fil.scrollTop = 0
          const b = e?.getBoundingClientRect()
          // Dans la boîte du fil, pas de la fenêtre : sous la feuille du bas (4.5, 4.6 téléphone), toute la page est
          // décalée avec son fil, et la mention reste en tête du fil.
          const f = fil?.getBoundingClientRect()
          const res = {
            visibles: visibles.length,
            fils: fils.length,
            premier: Boolean(e) && fil?.firstElementChild === e,
            texte: e?.textContent ?? null,
            entiere: Boolean(b && f) && b.height > 0 && b.top >= f.top && b.bottom <= f.bottom,
            boite: b && f ? `${Math.round(b.top)} à ${Math.round(b.bottom)}, fil ${Math.round(f.top)} à ${Math.round(f.bottom)}, défilé de ${avant}` : null,
          }
          if (fil) fil.scrollTop = avant
          return res
        }, r)
        expect(mesure.fils, `${r.cle} : un seul fil visible (${r.fil})`).toBe(1)
        expect(mesure.visibles, `${r.cle} : une seule occurrence visible de ${r.selecteur}`).toBe(1)
        expect(mesure.premier, `${r.cle} : ${r.selecteur} est le premier élément du fil`).toBe(true)
        expect(mesure.texte, `${r.cle} : texte de ${r.selecteur}`).toBe(r.texte)
        expect(mesure.entiere, `${r.cle} : ${r.selecteur} entière dans le fil remis en haut (${mesure.boite})`).toBe(true)
        const retires = await page.evaluate((sel) => {
          const l = [...document.querySelectorAll(sel)]
          l.forEach((e) => e.remove())
          return l.length
        }, r.selecteur)
        expect(retires, `${r.cle} : retrait de ${r.selecteur}`).toBeGreaterThan(0)
        // Le symbole qui voyage (SymboleVoyageur) rejoint en transition sa place remontée : attendre ses animations
        // finies (2.1, 20/10 : 0,6 px d'écart entre page figée et page qui défile sans cette attente).
        await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))))
        await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))), new Promise((ok) => setTimeout(ok, 3000))]))
      }
      const restants = []
      for (const r of retraits) {
        if (await present(r)) await garderEtRetirer(r)
        else restants.push(r)
      }
      if (etat.geste) await etat.geste(page)
      for (const r of restants) await garderEtRetirer(r)
      // Défilement natif en prod, figé en hidden pour la comparaison (accord Jarvis 15/10 18h48) : seulement si
      // l'écart est déclaré pour cet écran, et le gardien exige des boîtes identiques entre les deux modes.
      const accord = natures(m.ecran).includes(TRAMAGE)
      expect(Boolean(etat.defilants), `défilement : l'état et ecarts-acceptes doivent tous deux le déclarer (${m.ecran})`).toBe(accord)
      if (etat.defilants) {
        await page.evaluate(() => document.fonts.ready)
        const g = await figerDefilement(page, etat.defilants, ECARTS[ecart]?.gardien ?? null)
        expect(g.total, "gardien : trop peu d'éléments mesurés pour prouver quoi que ce soit").toBeGreaterThan(20)
        expect(g.differences, "gardien : la page figée n'a pas la mise en page de la page qui défile").toEqual([])
      }
    }
    await page.waitForLoadState("networkidle")
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.fonts.check('16px "Atkinson Hyperlegible Next"')), "police non chargée").toBe(true)
    const e = ECARTS[ecart]
    if (e?.gardien && (CIBLE !== "site" || !ETATS[m.ecran]?.defilants)) throw new Error(`levier ${ecart} sur un écran sans défilement (${m.ecran})`)
    if (e?.css) {
      const lire = () => page.$eval(e.sonde[0], (el, p) => getComputedStyle(el).getPropertyValue(p).trim(), e.sonde[1])
      const avant = await lire()
      await page.addStyleTag({ content: e.css })
      expect(await lire(), `levier ${ecart} sans effet sur ${e.sonde.join(" ")}`).not.toBe(avant)
    }

    // Décalage sous-pixel déclaré (accord Jarvis 15/10 19h14, 7.3 ordinateur seulement) : garde d'appariement, puis
    // translation du contenu figé ; la capture brute (avant translation) est gardée pour la planche.
    const decl = CIBLE === "site" && natures(m.ecran).includes(DECALAGE) ? ECARTS_ACCEPTES[m.ecran].decalage : null
    if (e?.decalage && !decl) throw new Error(`levier ${ecart} sur un écran sans décalage déclaré (${m.ecran})`)
    if (decl) {
      if (e?.decalage === "intrus") {
        // En position absolue : ne déplace rien, n'ajoute qu'un élément visible sans paire dans l'atelier.
        await page.$eval(decl.un_element, (el) => el.insertAdjacentHTML("beforeend", '<span data-intrus style="position:absolute">intrus</span>'))
        expect(await page.locator("[data-intrus]").isVisible(), "levier sous_pixel_intrus sans effet").toBe(true)
      } else if (e?.decalage) {
        const cible = e.decalage === "tout" ? decl.translation : decl.un_element
        const avantY = await page.$eval(cible, (el) => el.getBoundingClientRect().y)
        // -dy calculé et non « -${dy} » écrit : un dy négatif donnait « top:--0.23px », CSS invalide, levier sans effet
        // (3 écrans du 1c, 16/10 ; la sonde ci-dessous l'a signalé).
        await page.addStyleTag({ content: `${cible}{position:relative !important;top:${-decl.dy}px !important}` })
        expect(await page.$eval(cible, (el) => el.getBoundingClientRect().y), `levier ${ecart} sans effet sur ${cible}`).not.toBe(avantY)
      }
      const p = await page.context().newPage()
      await p.setViewportSize({ width: m.w, height: m.h })
      await servirPoliceLocale(p)
      await p.goto(construirePage(m.ecran, tmp).url)
      await p.evaluate(() => document.fonts.ready)
      // Écran à référence dérivée : la garde apparie le site à l'artboard dérivé, celui que compare le compte strict
      // (sinon un élément retiré ou déplacé par décision serait compté sans paire ou fautif).
      if (ECARTS_ACCEPTES[m.ecran]?.derivation) await deriver(p, ECARTS_ACCEPTES[m.ecran].derivation)
      const atelier = await relever(p, decl.portee.atelier)
      await p.close()
      const r = apparier(atelier, await relever(page, decl.portee.site, decl.translation), decl)
      expect(r.translatees, `décalage : ${r.translatees} paires dans le contenu translaté, au moins ${decl.minimum} exigées`).toBeGreaterThanOrEqual(decl.minimum)
      expect(r.ambigus, "décalage : appariement ambigu").toEqual([])
      expect(r.fautifs, `décalage : paires hors du décalage déclaré (${decl.dx} ; ${decl.dy})`).toEqual([])
      // Les éléments sans paire sont déclarés nommément (accord Jarvis 15/10 20h38) : un élément nouveau sans paire, ou
      // un élément déclaré qui a disparu, fait rougir.
      expect(decl.sans_paire, `décalage : liste des éléments sans paire non déclarée pour ${m.ecran}`).toBeTruthy()
      expect({ atelier: r.seulsAtelier, site: r.seulsSite }, "décalage : éléments sans paire différents de la liste déclarée").toEqual({ atelier: [...decl.sans_paire.atelier].sort(), site: [...decl.sans_paire.site].sort() })
      if (process.env.VK_CAPTURES) await ecrireCaptureStable(page, join(process.env.VK_CAPTURES, ref.replace(/\.png$/, "-brut.png")), { x: 0, y: 0, width: m.w, height: m.h })
      // Par position relative, pas par transform : une translation par transform trame le texte autrement qu'une
      // position de mise en page en ,5 comme celle de l'atelier (86 517 pixels restants avec transform, 15/10).
      await page.addStyleTag({ content: `${decl.translation}{position:relative !important;top:${decl.dy}px !important}` })
    }

    // VK_CAPTURES=<dossier> : enregistre la capture du site AVANT les masques (planches et oracle vision).
    if (process.env.VK_CAPTURES) await ecrireCaptureStable(page, join(process.env.VK_CAPTURES, ref), { x: 0, y: 0, width: m.w, height: m.h })

    // Zone acceptée (ecarts-acceptes.json) : assertions DOM lues sur l'artboard et sur le site, puis masques posés
    // aux rectangles mesurés sur l'artboard (manifeste), comparés à la référence masquée.
    // Référence dérivée (references.mjs, deriver) : l'écran est comparé à l'artboard moins les retraits décidés.
    let nomRef = CIBLE === "site" && ECARTS_ACCEPTES[m.ecran]?.derivation ? nomDerivee(ref) : ref
    if (nomRef !== ref) {
      expect(m.derivee, `référence dérivée absente du manifeste pour ${m.ecran} (relancer references.mjs)`).toBeTruthy()
      expect(empreinte(join(ici, "__baselines__", nomRef)), `référence dérivée ${nomRef} modifiée`).toBe(m.derivee.sha256)
    }
    const accepte = CIBLE === "site" && ECARTS_ACCEPTES[m.ecran]?.zones ? ECARTS_ACCEPTES[m.ecran] : null
    if (accepte) {
      expect(m.masque, `référence masquée absente du manifeste pour ${m.ecran} (relancer references.mjs)`).toBeTruthy()
      const p = await page.context().newPage()
      await p.setViewportSize({ width: m.w, height: m.h })
      await p.goto(construirePage(m.ecran, tmp).url)
      // Propriétés lues sur l'artboard que compare la spec : dérivé s'il l'est (les masques le sont, references.mjs).
      if (ECARTS_ACCEPTES[m.ecran]?.derivation) await deriver(p, ECARTS_ACCEPTES[m.ecran].derivation)
      const attendu = await lireProprietes(p, accepte.assertions, "atelier")
      await p.close()
      const lu = await lireProprietes(page, accepte.assertions, "site")
      expect(lu, `zone acceptée : le site ne reproduit pas ${accepte.assertions.map((a) => a.propriete).join(", ")} de l'atelier`).toEqual(attendu)
      // Garde côté site seulement (2.3 téléphone) : ce que la zone doit cacher, et rien d'autre, est bien là où la
      // mesure l'a trouvé (nombre d'éléments, haut minimal, bas maximal, px CSS).
      // Élément nommé sous un point (zones d'anticrénelage du 1c) : il doit être là où la mesure l'a trouvé.
      for (const g of accepte.sous_le_point ?? []) {
        const trouve = await page.evaluate(([x, y, sel]) => Boolean(document.elementFromPoint(x, y)?.closest(sel)), [g.point[0], g.point[1], g.element])
        expect(trouve, `zone acceptée : ${g.element} attendu sous (${g.point.join(", ")})`).toBe(true)
      }
      for (const g of accepte.garde_site ?? []) {
        const boites = await page.$$eval(g.selecteur, (l) => l.map((e) => [e.getBoundingClientRect().top, e.getBoundingClientRect().bottom]))
        if (g.compte !== undefined) expect(boites.length, `garde de la zone : nombre de ${g.selecteur}`).toBe(g.compte)
        expect(boites.length, `garde de la zone : ${g.selecteur} absent`).toBeGreaterThan(0)
        if (g.haut_min !== undefined) expect(boites[0][0], `garde de la zone : haut de ${g.selecteur}`).toBeGreaterThanOrEqual(g.haut_min)
        if (g.bas_max !== undefined) expect(boites[0][1], `garde de la zone : bas de ${g.selecteur}`).toBeLessThanOrEqual(g.bas_max)
      }
      await poserMasques(page, m.masque.zones)
      if (e?.zone_voisine) {
        const i = Number(process.env.VK_ZONE)
        const r = m.masque.zones[i]
        if (!r) throw new Error(`levier zone_voisine : zone ${process.env.VK_ZONE} absente de ${m.ecran} (${m.masque.zones.length} zones)`)
        await page.evaluate((z) => {
          const t = document.createElement("div")
          Object.assign(t.style, { position: "fixed", left: `${z.x}px`, top: `${z.y - 2}px`, width: `${z.width}px`, height: "2px", background: "#000", zIndex: "2147483647" })
          document.body.appendChild(t)
        }, r)
      }
      nomRef = nomMasque(ref)
      // VK_CAPTURES : aussi la capture masquée, celle que lit le compte strict (diagnostic d'un écart hors zones).
      if (process.env.VK_CAPTURES) await ecrireCaptureStable(page, join(process.env.VK_CAPTURES, nomRef), { x: 0, y: 0, width: m.w, height: m.h })
      expect(empreinte(join(ici, "__baselines__", nomRef)), `référence masquée ${nomRef} modifiée`).toBe(m.masque.sha256)
    }

    // Le fichier que toHaveScreenshot lira doit être celui dont l'empreinte vient d'être vérifiée : sinon Playwright
    // écrit la capture du site à sa place au premier passage et la compare à elle-même ensuite (references.mjs, nomMasque).
    expect(test.info().snapshotPath(nomRef, { kind: "screenshot" }), "toHaveScreenshot lirait un autre fichier que la référence vérifiée").toBe(join(ici, "__baselines__", nomRef))
    await expect(page).toHaveScreenshot(nomRef, {
      clip: { x: 0, y: 0, width: m.w, height: m.h },
      scale: "device",
      threshold: 0,
      maxDiffPixels: 0,
      animations: "disabled",
    })
    // Compte strict (exact.mjs) : toHaveScreenshot écarte les pixels qu'il juge d'anticrénelage, même au seuil 0.
    const capture = await captureStable(page, { x: 0, y: 0, width: m.w, height: m.h })
    // VK_CAPTURES : la capture que lit le compte strict, pour tout écran (diagnostic d'un écart que toHaveScreenshot
    // laisse passer ; 16/10, 172 pixels sur les trois écrans du téléphone de Mes possibilités).
    if (process.env.VK_CAPTURES) writeFileSync(join(process.env.VK_CAPTURES, nomRef.replace(/\.png$/, "-strict.png")), capture)
    const strict = await compterEcarts(page.context(), readFileSync(join(ici, "__baselines__", nomRef)), capture)
    expect(strict, `compte strict contre ${nomRef}`).toEqual({ pixels: 0, total: m.w * m.h * 4 })
  })
}
