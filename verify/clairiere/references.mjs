#!/usr/bin/env node
// Rendu des artboards de l'atelier Clairière en PNG de référence (portage de rendu.py de la
// sauvegarde du 15/10, sur le Playwright du verify-kit).
//
// Chaque écran est rendu à la taille exacte de son artboard (canvas.json), facteur 2, police
// attendue, et écrit dans verify/clairiere/__baselines__/<nom>.png. Ces fichiers sont les
// RÉFÉRENCES DE L'ATELIER, pas des captures du site : la spec de conformité compare le site à
// eux. Un manifeste (references.json) garde l'empreinte de chacun ; la spec refuse de comparer
// à une référence dont l'empreinte a changé (un --update-snapshots aurait écrasé l'atelier
// par le site sans rien dire).
//
// Échoue (code 1) si un écran demandé n'existe pas, si la police n'est pas chargée, ou si une
// image /_blob/ n'a pas de fichier connu (le rendu serait faux sans erreur visible).
//
// Les PNG ne sont pas commités (environ 1,5 Mo chacun à facteur 2) : seul le manifeste l'est.
// Un rendu dont l'empreinte diffère du manifeste échoue, sauf --accepter-nouvelle-empreinte.
//
// Manifeste par lot (lots.mjs) : --manifeste references-lot<N>.json écrit dans le manifeste du lot ;
// sans l'option, references.json (lot 0). Un écran déjà présent dans le manifeste d'un autre lot est refusé.
//
// Usage : node verify/clairiere/references.mjs [--manifeste <fichier>] [--accepter-nouvelle-empreinte] <fichier.dc.html...>
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs"
import { createHash } from "node:crypto"
import { basename, dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { tmpdir } from "node:os"
import { mkdtempSync } from "node:fs"
import { servirPoliceLocale } from "./police.mjs"
import { ECARTS_ACCEPTES, mesurerZones, poserMasques } from "./zones.mjs"
import { fichiersParLot } from "./lots.mjs"

const ici = dirname(fileURLToPath(import.meta.url))
const atelier = join(ici, "../../docs/refonte-clairiere/atelier")
const sortie = join(ici, "__baselines__")
const optManifeste = process.argv.includes("--manifeste") ? process.argv[process.argv.indexOf("--manifeste") + 1] : null
const nomManifeste = optManifeste ?? "references.json"
if (!/^references(-lot\d+)?\.json$/.test(nomManifeste)) throw new Error(`--manifeste : references.json ou references-lot<N>.json attendu, reçu ${nomManifeste}`)
const manifeste = join(ici, nomManifeste)

// Images de l'atelier, chemin relatif à atelier/ (2 premières : rendu.py, 15/10 ; la 3e : pièce
// de l'atelier en ligne déposée par Jarvis le 15/10 pour l'écran 1.2). Toute autre /_blob/ est une erreur.
const BLOBS = {
  "2304b1eef6a00866159ab01a512cf036": "logos/symbole-clair.svg",
  f1680cd359f21400d359e3ad28185be5: "logos/lockup-sombre.svg",
  "6e925716a704b787457986259ead549e": "_blob/6e925716a704b787457986259ead549e.svg",
}

export function construirePage(nom, dossierTmp) {
  const s = readFileSync(join(atelier, nom), "utf8")
  const helmet = s.match(/<helmet>([\s\S]*?)<\/helmet>/)[1]
  let corps = s.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]
  const inconnus = [...new Set([...corps.matchAll(/\/_blob\/([0-9a-f]+)/g)].map((m) => m[1]))].filter((b) => !(b in BLOBS))
  for (const [b, f] of Object.entries(BLOBS)) corps = corps.replaceAll(`/_blob/${b}`, basename(f))
  for (const f of Object.values(BLOBS)) copyFileSync(join(atelier, f), join(dossierTmp, basename(f)))
  copyFileSync(join(atelier, "clairiere.css"), join(dossierTmp, "clairiere.css"))
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><link rel="stylesheet" href="clairiere.css">${helmet}</head><body>${corps}</body></html>`
  const cible = join(dossierTmp, nom.replace(".dc.html", ".html"))
  writeFileSync(cible, html)
  return { url: pathToFileURL(cible).href, inconnus }
}

export const nomReference = (nom) => nom.replace(".dc.html", ".png")
// Référence masquée : « -masque » et pas « .masque », parce que toHaveScreenshot réécrit le nom qu'on lui donne
// (« X.masque.png » y devient « X-masque.png »). Mesure du 15/10 : avec le point, la spec lisait l'empreinte de
// X.masque.png mais comparait à X-masque.png, absent au premier passage, que Playwright écrivait alors avec la
// capture du site ; les passages suivants comparaient le site à lui-même. Les deux fichiers étaient identiques à
// l'octet dans les deux worktrees (le site du lot 0 rendait bien l'atelier), mais le contrôle était aveugle.
export const nomMasque = (ref) => ref.replace(/\.png$/, "-masque.png")

/**
 * Référence dérivée (accord Jarvis du 15/10 21h12, décisions Q15 et Q16 de Matteo) : l'artboard auquel on retire
 * EXACTEMENT ce que la décision retire, déclaré dans ecarts-acceptes*.json (`derivation`). L'originale reste intacte
 * et garde son empreinte ; la dérivée a la sienne (`derivee` du manifeste). Tout l'écran reste comparé au seuil 0
 * contre elle. Chaque retrait doit trouver au moins une cible, sinon la dérivation échoue (déclaration fausse).
 *   derivation : { retirer: [sélecteur...], retirer_si_texte: [{ selecteur, texte }...] (élément de ce texte exact),
 *                  retirer_texte: [{ selecteur, texte }...] (fragment de texte retiré d'un nœud),
 *                  styler: [{ selecteur, proprietes: { propriété CSS: valeur } }...] (style posé sur les éléments, quand
 *                  le retrait décidé change une mise en page que le site calcule : 2.3 téléphone, grille des chiffres à
 *                  2 colonnes une fois le 3e retiré, accord Jarvis 15/10 23h36),
 *                  remplacer_texte: [{ selecteur, texte, par }...] (fragment de texte remplacé dans un nœud : 3.4,
 *                  « 17 places » en insécable, règle « espace insécable entre un nombre et son unité » du README de
 *                  l'atelier, que l'atelier n'applique pas partout ; accord Jarvis 16/10 00h22),
 *                  deplacer: [{ selecteur, apres }...] (éléments posés juste après le premier `apres`, dans leur ordre ;
 *                  accord Jarvis 15/10 23h33 pour 3.4 : cartes et note sous l'essentiel, le moteur ne donnant pas leur
 *                  place dans le texte) }
 * Ordre : retraits, remplacements, styles, puis déplacements. `temoin_trop` (sélecteur) ne dérive rien : c'est l'élément
 * que derivation.verif.mjs retire en trop pour son témoin, quand l'essentiel n'est pas dans la fenêtre.
 */
export const nomDerivee = (ref) => ref.replace(/\.png$/, "-derivee.png")

// Images du décor pré-calculé (ecarts-communs-decor.json, étape 2a) : `@decor/` désigne public/clairiere/decor/.
const DECOR = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "../../public/clairiere/decor/")).href

export async function deriver(page, derivation) {
  const d = JSON.parse(JSON.stringify(derivation).replaceAll("@decor/", DECOR))
  // Chaque image posée par la dérivation est chargée et décodée avant le style : une capture prise avant la fin du
  // chargement photographierait l'atelier sans son décor, sans erreur.
  const images = [...new Set([...JSON.stringify(d).matchAll(/url\((file:[^)]+)\)/g)].map((m) => m[1]))]
  await page.evaluate(async (l) => {
    for (const src of l) {
      const im = new Image()
      im.src = src
      await im.decode()
    }
  }, images)
  const compte = await page.evaluate((d) => {
    const compte = {}
    for (const sel of d.retirer ?? []) {
      const els = [...document.querySelectorAll(sel)]
      if (!els.length) throw new Error(`dérivation : rien à retirer pour ${sel}`)
      els.forEach((e) => e.remove())
      compte[sel] = els.length
    }
    for (const { selecteur, texte } of d.retirer_si_texte ?? []) {
      const els = [...document.querySelectorAll(selecteur)].filter((e) => e.textContent.trim() === texte)
      if (!els.length) throw new Error(`dérivation : aucun ${selecteur} de texte « ${texte} »`)
      els.forEach((e) => e.remove())
      compte[`${selecteur} = « ${texte} »`] = els.length
    }
    for (const { selecteur, texte } of d.retirer_texte ?? []) {
      let n = 0
      for (const el of document.querySelectorAll(selecteur)) {
        const marcheur = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        const noeuds = []
        while (marcheur.nextNode()) noeuds.push(marcheur.currentNode)
        for (const t of noeuds) {
          if (t.textContent.includes(texte)) {
            t.textContent = t.textContent.replace(texte, "")
            n++
          }
        }
      }
      if (!n) throw new Error(`dérivation : texte introuvable dans ${selecteur} : « ${texte} »`)
      compte[`${selecteur} « ${texte} »`] = n
    }
    for (const { selecteur, texte, par } of d.remplacer_texte ?? []) {
      let n = 0
      for (const el of document.querySelectorAll(selecteur)) {
        const marcheur = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        const noeuds = []
        while (marcheur.nextNode()) noeuds.push(marcheur.currentNode)
        for (const t of noeuds) {
          if (t.textContent.includes(texte)) {
            t.textContent = t.textContent.replace(texte, par)
            n++
          }
        }
      }
      if (!n) throw new Error(`dérivation : texte à remplacer introuvable dans ${selecteur} : « ${texte} »`)
      compte[`${selecteur} « ${texte} » -> « ${par} »`] = n
    }
    for (const { selecteur, proprietes } of d.styler ?? []) {
      const els = [...document.querySelectorAll(selecteur)]
      if (!els.length) throw new Error(`dérivation : rien à styler pour ${selecteur}`)
      for (const e of els) for (const [k, v] of Object.entries(proprietes)) e.style.setProperty(k, v)
      compte[`${selecteur} { ${Object.entries(proprietes).map(([k, v]) => `${k}: ${v}`).join("; ")} }`] = els.length
    }
    // Insertion (lot 1, défaut 10 des planches réelles, 16/10) : `html` posé après `apres` ; les éléments de `dedans`,
    // relevés AVANT l'insertion, passent dans le dernier élément inséré (une ligne qui change de section).
    for (const { apres, html, dedans } of d.inserer ?? []) {
      const ancre = document.querySelector(apres)
      if (!ancre) throw new Error(`dérivation : aucun ${apres} après quoi insérer`)
      const els = dedans ? [...document.querySelectorAll(dedans)] : []
      if (dedans && !els.length) throw new Error(`dérivation : rien à mettre dans l'insertion pour ${dedans}`)
      const t = document.createElement("template")
      t.innerHTML = html
      const neufs = [...t.content.children]
      ancre.after(...t.content.childNodes)
      if (els.length) neufs.at(-1).append(...els)
      compte[`insérer après ${apres}${dedans ? `, avec ${dedans}` : ""}`] = els.length || 1
    }
    for (const { selecteur, apres } of d.deplacer ?? []) {
      const ancre = document.querySelector(apres)
      const els = [...document.querySelectorAll(selecteur)]
      if (!ancre) throw new Error(`dérivation : aucun ${apres} où déplacer ${selecteur}`)
      if (!els.length) throw new Error(`dérivation : rien à déplacer pour ${selecteur}`)
      if (els.some((e) => e === ancre || e.contains(ancre))) throw new Error(`dérivation : ${selecteur} contient ${apres}`)
      ancre.after(...els)
      compte[`${selecteur} -> après ${apres}`] = els.length
    }
    return compte
  }, d)
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  return compte
}
export const empreinte = (chemin) => createHash("sha256").update(readFileSync(chemin)).digest("hex")

async function main() {
  const noms = process.argv.slice(2).filter((a, i, t) => !a.startsWith("--") && t[i - 1] !== "--manifeste")
  if (!noms.length) {
    console.error("references.mjs : aucun écran demandé")
    process.exit(1)
  }
  const canvas = JSON.parse(readFileSync(join(atelier, "canvas.json"), "utf8"))
  mkdirSync(sortie, { recursive: true })
  const tmp = mkdtempSync(join(tmpdir(), "clairiere-ref-"))
  const man = existsSync(manifeste) ? JSON.parse(readFileSync(manifeste, "utf8")) : {}
  // Écrans déjà tenus par le manifeste d'un autre lot : un même écran dans deux manifestes ferait échouer la fusion.
  const ailleurs = {}
  for (const f of fichiersParLot("references", "json").filter((f) => f !== nomManifeste)) {
    for (const cle of Object.keys(JSON.parse(readFileSync(join(ici, f), "utf8")))) ailleurs[cle] = f
  }
  const b = await chromium.launch()
  let echecs = 0
  for (const nom of noms) {
    const bd = canvas.boards[nom]
    if (ailleurs[nomReference(nom)]) {
      console.error(`ÉCHEC ${nom} : déjà dans ${ailleurs[nomReference(nom)]}, pas dans ${nomManifeste}`)
      echecs++
      continue
    }
    if (!bd) {
      console.error(`ÉCHEC ${nom} : absent de canvas.json`)
      echecs++
      continue
    }
    const { url, inconnus } = construirePage(nom, tmp)
    if (inconnus.length) {
      console.error(`ÉCHEC ${nom} : image(s) /_blob/ sans fichier sauvegardé : ${inconnus.join(", ")}`)
      echecs++
      continue
    }
    // Mouvement réduit pour un écran qui le déclare, comme la spec : sans lui, le carrousel de 5.2 est photographié à
    // un instant quelconque de son animation et l'identité de l'atelier échoue (136 589 pixels, deux passages, 16/10).
    const reduit = [ECARTS_ACCEPTES[nom]?.nature ?? []].flat().includes("mouvement réduit")
    const p = await b.newPage({ viewport: { width: bd.w, height: bd.h }, deviceScaleFactor: 2, reducedMotion: reduit ? "reduce" : "no-preference" })
    const manquantes = await servirPoliceLocale(p)
    await p.goto(url)
    await p.waitForLoadState("networkidle")
    await p.evaluate(() => document.fonts.ready)
    const police = await p.evaluate(() => document.fonts.check('16px "Atkinson Hyperlegible Next"'))
    if (manquantes.length) {
      console.error(`ÉCHEC ${nom} : fichier de police non servi en local : ${manquantes.join(", ")}`)
      echecs++
      await p.close()
      continue
    }
    if (!police) {
      console.error(`ÉCHEC ${nom} : police Atkinson Hyperlegible Next non chargée`)
      echecs++
      await p.close()
      continue
    }
    const png = join(sortie, nomReference(nom))
    await p.screenshot({ path: png, clip: { x: 0, y: 0, width: bd.w, height: bd.h } })
    // Référence dérivée : retraits déclarés appliqués à l'artboard, capture à part ; les masques se posent ensuite
    // sur la page dérivée (la référence masquée d'un écran dérivé est donc dérivée ET masquée).
    let derivee = null
    if (ECARTS_ACCEPTES[nom]?.derivation) {
      let retires
      try {
        retires = await deriver(p, ECARTS_ACCEPTES[nom].derivation)
      } catch (e) {
        console.error(`ÉCHEC ${nom} : ${e.message}`)
        echecs++
        await p.close()
        continue
      }
      const pd = join(sortie, nomDerivee(nomReference(nom)))
      await p.screenshot({ path: pd, clip: { x: 0, y: 0, width: bd.w, height: bd.h } })
      derivee = { retires, sha256: empreinte(pd) }
    }
    // Zone acceptée : rectangles mesurés ici, sur l'artboard, puis masqués ; la référence masquée sert à la spec.
    let masque = null
    if (ECARTS_ACCEPTES[nom]?.zones) {
      const zones = await mesurerZones(p, ECARTS_ACCEPTES[nom].zones)
      await poserMasques(p, zones)
      const pm = join(sortie, nomMasque(nomReference(nom)))
      await p.screenshot({ path: pm, clip: { x: 0, y: 0, width: bd.w, height: bd.h } })
      masque = { zones, sha256: empreinte(pm) }
    }
    await p.close()
    const sha = empreinte(png)
    const avant = man[nomReference(nom)]
    if (avant && avant.sha256 !== sha && !process.argv.includes("--accepter-nouvelle-empreinte")) {
      // Le rendu de l'atelier a changé (police servie autrement, Chromium mis à jour) : les
      // comparaisons faites contre l'ancienne référence ne valent plus pour la nouvelle.
      console.error(`ÉCHEC ${nom} : empreinte différente du manifeste (${avant.sha256.slice(0, 12)} -> ${sha.slice(0, 12)})`)
      echecs++
      continue
    }
    if (avant?.derivee && derivee && avant.derivee.sha256 !== derivee.sha256 && !process.argv.includes("--accepter-nouvelle-empreinte")) {
      console.error(`ÉCHEC ${nom} : empreinte de la référence dérivée différente du manifeste`)
      echecs++
      continue
    }
    if (avant?.masque && masque && avant.masque.sha256 !== masque.sha256 && !process.argv.includes("--accepter-nouvelle-empreinte")) {
      console.error(`ÉCHEC ${nom} : empreinte de la référence masquée différente du manifeste`)
      echecs++
      continue
    }
    man[nomReference(nom)] = { ecran: nom, titre: bd.title, w: bd.w, h: bd.h, sha256: sha, ...(derivee ? { derivee } : {}), ...(masque ? { masque } : {}) }
    console.log(`${nomReference(nom)} ${bd.w}x${bd.h} : ${bd.title}`)
  }
  await b.close()
  writeFileSync(manifeste, JSON.stringify(man, null, 2) + "\n")
  if (echecs) {
    console.error(`references.mjs : ${echecs} échec(s)`)
    process.exit(1)
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
