#!/usr/bin/env node
// Convertit un fragment d'un écran de l'atelier en JSX, sans toucher à une seule valeur :
// classes, styles en ligne (même texte de valeur, propriété en camelCase) et attributs SVG
// sont recopiés par programme. Sert à écrire les composants de la refonte Clairière
// (PROPOSITION.md §3.6) : on part de cette sortie, on remplace les données par des props,
// et la spec de conformité dit si quelque chose a bougé.
//
// Espaces : HTML réduit toute suite d'espaces à une seule, que JSX supprime quand elle contient
// un saut de ligne. Chaque nœud texte fait d'espaces devient donc {" "} et chaque texte garde
// ses espaces de bord, pour que le rendu reste celui du HTML.
//
// Usage : node scripts/refonte-clairiere/vers-jsx.mjs <écran.dc.html> [sélecteur CSS] [--grain]
//   --grain : remplace chaque <svg class="grain"> par <Grain opacity=... id=... />
import { readFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { JSDOM } from "jsdom"

const ici = dirname(fileURLToPath(import.meta.url))
const atelier = join(ici, "../../docs/refonte-clairiere/atelier")

export const BLOBS_SITE = {
  "2304b1eef6a00866159ab01a512cf036": "/clairiere/symbole-clair.svg",
  f1680cd359f21400d359e3ad28185be5: "/clairiere/lockup-sombre.svg",
  "6e925716a704b787457986259ead549e": "/clairiere/symbole-sombre.svg",
}

const ATTR = {
  class: "className",
  for: "htmlFor",
  tabindex: "tabIndex",
  readonly: "readOnly",
  autocomplete: "autoComplete",
  maxlength: "maxLength",
  colspan: "colSpan",
  rowspan: "rowSpan",
  "xlink:href": "xlinkHref",
  viewbox: "viewBox",
  checked: "defaultChecked",
  value: "defaultValue",
}

const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase())

function nomAttribut(nom) {
  if (nom in ATTR) return ATTR[nom]
  if (nom.startsWith("aria-") || nom.startsWith("data-")) return nom
  return camel(nom)
}

export function styleVersObjet(texte) {
  // Découpe sur les « ; » hors parenthèses (url(), rgba(), gradients).
  const decl = []
  let prof = 0
  let cur = ""
  for (const ch of texte) {
    if (ch === "(") prof++
    if (ch === ")") prof--
    if (ch === ";" && prof === 0) {
      decl.push(cur)
      cur = ""
    } else cur += ch
  }
  decl.push(cur)
  const paires = []
  for (const d of decl) {
    const i = d.indexOf(":")
    if (i < 0) {
      if (d.trim()) throw new Error(`déclaration illisible : « ${d} »`)
      continue
    }
    const prop = d.slice(0, i).trim()
    const val = d.slice(i + 1).trim()
    const cle = prop.startsWith("--") ? prop : prop.startsWith("-") ? camel(prop.slice(1)).replace(/^./, (c) => c.toUpperCase()) : camel(prop)
    paires.push([cle, val])
  }
  return paires
}

const chaine = (s) => JSON.stringify(s)

function attributs(el, opts) {
  const out = []
  for (const a of el.attributes) {
    let { name, value } = a
    if (name === "style") {
      const p = styleVersObjet(value)
      out.push(`style={{ ${p.map(([k, v]) => `${/^[a-zA-Z]+$/.test(k) ? k : chaine(k)}: ${chaine(v)}`).join(", ")} }}`)
      continue
    }
    if (name === "src" && value.startsWith("/_blob/")) {
      const id = value.slice(7)
      if (!(id in BLOBS_SITE)) throw new Error(`image /_blob/ inconnue : ${id}`)
      value = BLOBS_SITE[id]
    }
    const n = nomAttribut(name)
    if (value === "" && ["defaultChecked", "disabled", "hidden", "readOnly", "required"].includes(n)) out.push(n)
    else out.push(`${n}=${chaine(value)}`)
  }
  return out
}

function noeud(n, opts, ind) {
  const pad = "  ".repeat(ind)
  if (n.nodeType === 3) {
    const t = n.textContent
    // Espaces HTML seulement (pas \s, qui inclut l'espace insécable U+00A0 : il doit survivre).
    if (!/[^ \t\n\r\f]/.test(t)) return t ? `${pad}{" "}` : ""
    return `${pad}{${chaine(t.replace(/[ \t\n\r\f]+/g, " "))}}`
  }
  if (n.nodeType !== 1) return ""
  const tag = n.localName
  // Grain standard (filtre identique sur 56 des 58 occurrences, 15/10) : composant Grain,
  // seuls l'identifiant du filtre et le style changent. Les autres grains restent en SVG.
  if (opts.grain && tag === "svg" && n.getAttribute("class") === "grain") {
    const filtre = n.querySelector("filter")
    const turb = n.querySelector("feTurbulence")
    const mat = n.querySelector("feColorMatrix")
    const standard =
      turb && mat && turb.getAttribute("baseFrequency") === ".85" && turb.getAttribute("numOctaves") === "2" &&
      mat.getAttribute("type") === "saturate" && mat.getAttribute("values") === "0"
    if (standard) {
      const st = attributs(n, opts).find((a) => a.startsWith("style="))
      return `${pad}<Grain id=${chaine(filtre.id)}${st ? " " + st : ""} />`
    }
  }
  const at = attributs(n, opts)
  const ouverture = `<${tag}${at.length ? " " + at.join(" ") : ""}`
  if (tag === "textarea") {
    const v = n.textContent
    return `${pad}${ouverture}${v ? ` defaultValue=${chaine(v)}` : ""} />`
  }
  const enfants = [...n.childNodes].map((c) => noeud(c, opts, ind + 1)).filter(Boolean)
  if (!enfants.length) return `${pad}${ouverture} />`
  return `${pad}${ouverture}>\n${enfants.join("\n")}\n${pad}</${tag}>`
}

export function versJsx(fichier, selecteur, opts = {}) {
  const s = readFileSync(join(atelier, fichier), "utf8")
  const corps = s.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]
  const dom = new JSDOM(`<!doctype html><body>${corps}</body>`)
  const doc = dom.window.document
  const racines = selecteur ? [...doc.querySelectorAll(selecteur)] : [doc.body.firstElementChild]
  if (!racines.length) throw new Error(`aucun élément pour « ${selecteur} » dans ${fichier}`)
  return racines.map((r) => noeud(r, opts, 0)).join("\n")
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const opts = { grain: args.includes("--grain") }
  const [fichier, selecteur] = args.filter((a) => !a.startsWith("--"))
  console.log(versJsx(fichier, selecteur, opts))
}
