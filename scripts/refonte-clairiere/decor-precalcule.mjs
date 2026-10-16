#!/usr/bin/env node
// Décor pré-calculé de Clairière (fluidité étape 2a, décision Matteo 12954 ; ordre Jarvis 2026-10-16-2355).
//
// 1. Rend chaque halo de src/lib/clairiere/decor.json (le style de l'atelier, tel quel) seul sur fond transparent, par
//    Chromium, à l'échelle déclarée, dans une boîte élargie de 3 fois le flou de chaque côté : public/clairiere/decor/
//    halo-<nom>.png. Les pixels d'opacité nulle sont remis à zéro (leur couleur ne se voit pas, elle pèse au fichier).
// 2. Rend une tuile du grain (filtre feTurbulence de l'atelier, stitchTiles sur la région exacte de la tuile, d'où une
//    tuile qui se raccorde) : public/clairiere/decor/grain.png, en gris + opacité.
// 3. Écrit verify/clairiere/ecarts-communs-decor.json (écarts communs, lus par lots.mjs avec ecarts-communs.json) : pour chaque élément de décor, les écrans
//    des manifestes de conformité qui le portent (relevés ici dans l'atelier, pas tapés) et la dérivation qui pose la
//    même image dans l'atelier. La spec compare alors le site à l'atelier dérivé au pixel près ; l'écart entre l'atelier
//    et sa dérivée, c'est-à-dire entre le flou en direct et l'image, est mesuré par verify/clairiere/decor.verif.mjs.
//
// Usage : node scripts/refonte-clairiere/decor-precalcule.mjs
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..")
// sharp vient avec next (optimisation d'images), pas de dépendance ajoutée.
const sharp = createRequire(createRequire(join(racine, "package.json")).resolve("next/package.json"))("sharp")
const decor = JSON.parse(readFileSync(join(racine, "src/lib/clairiere/decor.json"), "utf8"))
const sortie = join(racine, "public/clairiere/decor")
mkdirSync(sortie, { recursive: true })

// Même calcul que boiteHalo (src/lib/clairiere/decor.ts).
export function boiteHalo(h) {
  const m = 3 * h.flou
  const boite = { width: `${h.w + 2 * m}px`, height: `${h.h + 2 * m}px` }
  for (const [k, v] of Object.entries(h.position)) boite[k] = v.endsWith("px") ? `${parseFloat(v) - m}px` : v
  return boite
}

const b = await chromium.launch()
for (const [nom, h] of Object.entries(decor.halos)) {
  const m = 3 * h.flou
  const p = await b.newPage({ viewport: { width: h.w + 2 * m, height: h.h + 2 * m }, deviceScaleFactor: h.echelle })
  await p.setContent(`<body style="margin:0;background:transparent"><div style="position:absolute;left:${m}px;top:${m}px;width:${h.w}px;height:${h.h}px;border-radius:50%;background:${h.fond};filter:blur(${h.flou}px)"></div></body>`)
  const brut = await p.screenshot({ omitBackground: true })
  await p.close()
  const { data, info } = await sharp(brut).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] === 0) data[i] = data[i + 1] = data[i + 2] = 0
  const f = join(sortie, `halo-${nom}.png`)
  await sharp(data, { raw: info }).png({ compressionLevel: 9, adaptiveFiltering: true }).toFile(f)
  console.log(`halo-${nom}.png ${info.width} x ${info.height}`)
}
{
  const t = decor.grain.taille
  const p = await b.newPage({ viewport: { width: t, height: t }, deviceScaleFactor: decor.grain.echelle })
  await p.setContent(`<body style="margin:0;background:transparent"><svg width="${t}" height="${t}" style="display:block"><filter id="n" x="0" y="0" width="1" height="1">${decor.grain.filtre}</filter><rect width="100%" height="100%" filter="url(#n)"/></svg></body>`)
  const brut = await p.screenshot({ omitBackground: true })
  await p.close()
  // saturate 0 : les trois canaux sont égaux, le gris + opacité ne perd rien (vérifié ci-dessous).
  const { data } = await sharp(brut).raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) if (data[i] !== data[i + 1] || data[i] !== data[i + 2]) throw new Error("grain : pixel non gris")
  await sharp(brut).toColourspace("b-w").png({ compressionLevel: 9 }).toFile(join(sortie, "grain.png"))
  console.log(`grain.png ${t * decor.grain.echelle} x ${t * decor.grain.echelle}`)
}
await b.close()

// Écrans des manifestes de conformité, et ce que chacun porte dans l'atelier.
const verif = join(racine, "verify/clairiere")
const atelier = join(racine, "docs/refonte-clairiere/atelier")
const ecrans = readdirSync(verif)
  .filter((f) => /^references(-lot\d+)?\.json$/.test(f))
  .flatMap((f) => Object.values(JSON.parse(readFileSync(join(verif, f), "utf8"))).map((e) => e.ecran))
const source = Object.fromEntries(ecrans.map((e) => [e, readFileSync(join(atelier, e), "utf8")]))
const compter = (s, motif) => s.split(motif).length - 1
const motifDe = (liste) => `^(?:${liste.map((e) => e.replace(/[.]/g, "\\.")).join("|")})$`
const ACCORD = "Matteo, 12954 (16/10/2026) : flous et grain remplacés par des images pré-calculées de même rendu ; ordre Jarvis 2026-10-16-2355, étape 2a"

// Écrans où un halo est entièrement sous une feuille (fiche, Signaler) : la dérivation n'y changerait aucun pixel comparé,
// derivation.verif.mjs la refuse (17/10, « sans le retrait styler[0], 0 pixel » sur ces deux écrans). Le site y garde le
// halo en image, sous la feuille.
const SOUS_UNE_FEUILLE = { "conversation-tel": ["Conv-5-fiche-tel.dc.html", "Pan-5-signaler-tel.dc.html"] }

const entrees = {}
for (const [nom, h] of Object.entries(decor.halos)) {
  const signe = [`width: ${h.w}px`, `filter: blur(${h.flou}px)`]
  // Un seul halo de cette taille et de ce flou par écran : sinon le sélecteur en poserait deux.
  const porteurs = ecrans.filter((e) => {
    const n = [...source[e].matchAll(/<div [^>]*style="[^"]*"/g)].filter((m) => signe.every((s) => m[0].includes(s))).length
    if (n > 1) throw new Error(`${e} : ${n} halos ${nom}`)
    return n === 1 && !(SOUS_UNE_FEUILLE[nom] ?? []).includes(e)
  })
  for (const e of SOUS_UNE_FEUILLE[nom] ?? []) if (!ecrans.includes(e)) throw new Error(`SOUS_UNE_FEUILLE : ${e} absent des manifestes`)
  entrees[`decor-halo-${nom}`] = {
    motif: motifDe(porteurs),
    accord: ACCORD,
    raison: `Halo ${nom} (filter: blur(${h.flou}px)) remplacé par son image pré-calculée (public/clairiere/decor/halo-${nom}.png, échelle ${h.echelle}). La référence dérivée pose la même image dans l'atelier ; l'écart de l'image au flou en direct est mesuré par decor.verif.mjs. Écrans : ceux des manifestes dont l'atelier porte ce halo (relevé par scripts/refonte-clairiere/decor-precalcule.mjs)${SOUS_UNE_FEUILLE[nom] ? `, sauf ${SOUS_UNE_FEUILLE[nom].join(" et ")}, où il est entièrement sous la feuille (0 pixel comparé, derivation.verif.mjs du 17/10)` : ""}.`,
    derivation: {
      styler: [
        {
          selecteur: signe.map((s) => `div[style*="${s}"]`).join("").replace(/"\]div\[/g, '"]['),
          proprietes: { filter: "none", "border-radius": "0px", background: `url(@decor/halo-${nom}.png) 0 0 / 100% 100% no-repeat`, ...boiteHalo(h) },
        },
      ],
    },
  }
}
const avecGrain = ecrans.filter((e) => compter(source[e], 'class="grain"') > 0)
entrees["decor-grain"] = {
  motif: motifDe(avecGrain),
  accord: ACCORD,
  raison: "Grain des surfaces vertes (filtre SVG feTurbulence recalculé à chaque peinture) remplacé par une tuile pré-calculée du même filtre (public/clairiere/decor/grain.png, 128 px CSS, échelle 2). Le bruit n'est plus le même tirage que l'atelier (même filtre, région différente) : comparaison statistique dans decor.verif.mjs. La référence dérivée pose la même tuile dans l'atelier.",
  derivation: {
    styler: [
      { selecteur: "svg.grain", proprietes: { background: `url(@decor/grain.png) 0 0 / ${decor.grain.taille}px ${decor.grain.taille}px repeat` } },
      { selecteur: "svg.grain > rect", proprietes: { display: "none" } },
    ],
  },
}
const avecPuces = ecrans.filter((e) => compter(source[e], "backdrop-filter: blur(6px)") > 0)
entrees["decor-puces"] = {
  motif: motifDe(avecPuces),
  accord: ACCORD,
  raison: "Suggestions de l'accueil (ordinateur) sans backdrop-filter: blur(6px) : le seul effet de ce flou d'arrière-plan était d'adoucir le grain sous chaque suggestion (halos déjà flous). Écart mesuré dans decor.verif.mjs.",
  derivation: { styler: [{ selecteur: "a.puce", proprietes: { "backdrop-filter": "none" } }] },
}

const lire = "Écrit par scripts/refonte-clairiere/decor-precalcule.mjs, ne pas éditer à la main : relancer le script. Même format que ecarts-communs.json ; `@decor/` est remplacé par le dossier public/clairiere/decor/ au moment de dériver (references.mjs)."
writeFileSync(join(verif, "ecarts-communs-decor.json"), JSON.stringify({ _lire: lire, ...entrees }, null, 2) + "\n")
for (const [cle, e] of Object.entries(entrees)) console.log(`${cle} : ${e.motif.split("|").length} écrans`)
