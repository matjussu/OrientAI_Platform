#!/usr/bin/env node
// Transpose la scène du parcours (écrans verrouillés de l'atelier, version 284) en composants React, par programme :
// classes, styles en ligne, attributs et textes restent ceux de l'atelier. Écrit :
//   src/components/parcours/gen/SceneOrdi.gen.tsx, SceneTel.gen.tsx   le gabarit, sans la forêt
//   src/components/parcours/gen/etats-ecrans.gen.json                 l'état de départ de chaque écran
//   src/styles/clairiere/parcours.css                                  le style, enfermé sous [data-parcours]
//   public/clairiere/parcours/foret-{ordi,tel}.svg                     la forêt, servie à part (étude v2, section 6.1)
//
// Les écarts voulus avec l'atelier sont ici, nommés, et aucun autre : voir ECARTS plus bas.
// Usage : node scripts/refonte-clairiere/parcours-vers-jsx.mjs
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { JSDOM } from "jsdom"
import { styleVersObjet } from "./vers-jsx.mjs"

const ici = dirname(fileURLToPath(import.meta.url))
const racine = join(ici, "../..")
const atelier = join(racine, "docs/refonte-clairiere/atelier-comptes")
const sortie = join(racine, "src/components/parcours/gen")
mkdirSync(sortie, { recursive: true })
mkdirSync(join(racine, "public/clairiere/parcours"), { recursive: true })

const BLOBS = {
  "2304b1eef6a00866159ab01a512cf036": "/clairiere/symbole-clair.svg",
  f1680cd359f21400d359e3ad28185be5: "/clairiere/lockup-sombre.svg",
  "6e925716a704b787457986259ead549e": "/clairiere/symbole-sombre.svg",
  "8e84b098ff58af243d9b79abaad8b508": "/clairiere/lockup-clair.svg",
  "9bbf3673db43e84a0f5c182311e7c255": "/clairiere/parcours/bande-ordi.svg",
  "90f0f72d96faab8d2736f1164a298386": "/clairiere/parcours/bande-tel.svg",
}

const EVENEMENTS = { onclick: "onClick", onchange: "onChange", oninput: "onInput", onblur: "onBlur", onkeydown: "onKeyDown", onmousemove: "onMouseMove", onmouseleave: "onMouseLeave", onfocus: "onFocus" }
const ATTR = { class: "className", for: "htmlFor", tabindex: "tabIndex", readonly: "readOnly", autocomplete: "autoComplete", autocapitalize: "autoCapitalize", maxlength: "maxLength", spellcheck: "spellCheck", inputmode: "inputMode", colspan: "colSpan", rowspan: "rowSpan", "xlink:href": "xlinkHref", viewbox: "viewBox" }
// Les marques de l'atelier que le réel remplit (recette du 05/11 : « Jusqu'au [date] » à l'écran après une résiliation). Sans le champ, le texte de l'atelier : la page d'essai ne bouge pas.
// Une marque absente de toute la mise en page fait échouer la génération : un remplacement qui ne trouve plus rien ne doit pas passer en silence.
function brancher(jsx, table, cote, facultatives = []) {
  for (const [texte, champ] of table) {
    const litteral = `{${JSON.stringify(texte)}}`
    if (!jsx.includes(litteral)) {
      if (facultatives.includes(texte)) continue
      throw new Error(`marque introuvable (${cote}) : ${texte}`)
    }
    jsx = jsx.replaceAll(litteral, `{v.${champ} ?? ${JSON.stringify(texte)}}`)
  }
  return jsx
}
const MARQUES_COMPTE = [
  ["Jusqu'au [date]", "txt_jusquau"],
  ["La banque a refusé le paiement du [date]. Premium reste actif pendant que nous réessayons. Sans nouvelle carte, il s'arrête le [date].", "txt_refus"],
  ["Premium est offert jusqu'au [date]. Rien ne sera débité.", "txt_offert"],
  ["Prochain paiement le [date]. Votre parent a sa carte et ses reçus.", "txt_parent_paie"],
  ["Visa se terminant par 4242", "txt_carte"],
  ["Votre accès Premium s'est terminé le [date]", "txt_termine"],
  ["Vous gardez Premium jusqu'au [date]. Rien ne sera plus débité. Ensuite vous repassez en gratuit, sans rien perdre.", "txt_garde"],
  ["[Prix]", "txt_recu_prix"],
  ["[date]", "txt_recu_date"],
]
const MARQUES_SCENE = [
  [" garde Premium jusqu'au [date]. Rien ne sera plus débité. Ensuite, retour au gratuit sans rien perdre.", "txt_parent_garde"],
  [" garde l'accès jusqu'au [date]. Vous allez recevoir une confirmation par e-mail.", "txt_parent_fait"],
  ["[Prix]", "prix_parcoursup"],
  ["[date]", "date_monmaster"],
]

const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
const nom = (n) => EVENEMENTS[n] ?? ATTR[n] ?? (n.startsWith("aria-") || n.startsWith("data-") ? n : camel(n))
const chaine = (s) => JSON.stringify(s)
const PUR = /^\{\{\s*(\w+)\s*\}\}$/
const gabarit = (s) => "`" + s.replace(/[`\\$]/g, "\\$&").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, x) => "${v." + x + "}") + "`"

function valeurAttr(n, value) {
  const pur = value.match(PUR)
  if (pur) {
    // aria-invalid="oui" n'existe pas en ARIA : l'atelier ne le voyait pas, un lecteur d'écran si.
    if (n === "aria-invalid") return `{v.${pur[1]} === "oui"}`
    return `{v.${pur[1]}}`
  }
  if (value.includes("{{")) return `{${gabarit(value)}}`
  return chaine(value)
}

function attributs(el) {
  const out = []
  for (const a of el.attributes) {
    let { name, value } = a
    if (name === "hint-placeholder-val") continue
    if (name === "style") {
      const p = styleVersObjet(value)
      out.push(`style={{ ${p.map(([k, val]) => `${/^[a-zA-Z]+$/.test(k) ? k : chaine(k)}: ${chaine(val)}`).join(", ")} }}`)
      continue
    }
    if (name === "src" && value.startsWith("/_blob/")) {
      const id = value.slice(7)
      if (!(id in BLOBS)) throw new Error(`image /_blob/ inconnue : ${id}`)
      value = BLOBS[id]
    }
    // Les liens de sortie de l'atelier mènent à un autre écran : l'adresse réelle vient de la machine.
    if (name === "href" && value.endsWith(".dc.html")) { out.push("href={v.lien_conversation}"); continue }
    out.push(`${nom(name)}=${valeurAttr(name, value)}`)
  }
  return out
}

const sansGabarit = (el) => !el.outerHTML.includes("{{")

function noeud(n, ind) {
  const pad = "  ".repeat(ind)
  if (n.nodeType === 3) {
    const t = n.textContent
    if (!/[^ \t\n\r\f]/.test(t)) return t ? `${pad}{" "}` : ""
    const morceaux = t.replace(/[ \t\n\r\f]+/g, " ").split(/(\{\{\s*\w+\s*\}\})/)
    return morceaux.filter(Boolean).map((m) => (PUR.test(m) ? `${pad}{v.${m.match(PUR)[1]}}` : `${pad}{${chaine(m)}}`)).join("\n")
  }
  if (n.nodeType !== 1) return ""
  const tag = n.localName
  if (tag === "sc-if") {
    const cond = n.getAttribute("value").match(PUR)[1]
    const enfants = [...n.childNodes].map((c) => noeud(c, ind + 2)).filter(Boolean)
    const bloc = `${pad}{v.${cond} ? (\n${pad}  <>\n${enfants.join("\n")}\n${pad}  </>\n${pad}) : null}`
    // Le paiement réel : les champs et les portefeuilles de la maquette cèdent la place à ceux de Stripe, posés par un portail.
    const emplacement = { pa_wallets: "portefeuilles", pa_champs: "champs" }[cond]
    if (emplacement) return `${pad}{v.stripe ? <div ref={v.stripe.${emplacement}} data-emplacement="${emplacement}" style={{ display: "contents" }} /> : null}\n${pad}{!v.stripe && v.${cond} ? (\n${pad}  <>\n${enfants.join("\n")}\n${pad}  </>\n${pad}) : null}`
    return bloc
  }
  if (tag.startsWith("sc-")) throw new Error(`élément inconnu : ${tag}`)
  const at = attributs(n)
  // Un dessin sans valeur dynamique : son contenu part tel quel, sans un nœud React par tracé (1 854 sur l'ordinateur, étude v2, 6.1).
  if (tag === "svg" && sansGabarit(n) && n.children.length) {
    return `${pad}<svg ${at.join(" ")} dangerouslySetInnerHTML={{ __html: ${chaine(n.innerHTML)} }} />`
  }
  if (tag === "textarea") return `${pad}<textarea ${at.join(" ")} />`
  const ouverture = `<${tag}${at.length ? " " + at.join(" ") : ""}`
  const enfants = [...n.childNodes].map((c) => noeud(c, ind + 1)).filter(Boolean)
  if (!enfants.length) return `${pad}${ouverture} />`
  return `${pad}${ouverture}>\n${enfants.join("\n")}\n${pad}</${tag}>`
}

const lire = (f) => readFileSync(join(atelier, f), "utf8")

function scene(cote) {
  const s = lire(`I10-1-${cote}.dc.html`)
  const corps = s.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]
  const dom = new JSDOM(`<!doctype html><body>${corps}</body>`)
  const racineScene = dom.window.document.querySelector(".scene")
  // Montants lus au serveur (LC, L5) : l'atelier écrit « [Prix] », la machine le rend tant qu'elle n'en sait pas plus. Rappels : « bientôt » (Matteo 14292).
  for (const t of [...racineScene.querySelectorAll("span, b, p")]) {
    if (t.children.length) continue
    const x = t.textContent.trim()
    const carte = t.closest("article[data-o]")
    if (x === "[Prix] par mois" && carte) t.textContent = "{{ prix_mois }}"
    else if (x === "[Prix]" && carte?.querySelector('span')?.textContent.includes("Parcoursup")) t.textContent = "{{ prix_parcoursup }}"
    else if (x === "[Prix]" && carte?.textContent.includes("Mon Master")) t.textContent = "{{ prix_monmaster }}"
    else if (x === "[Prix]" && t.closest(".pa-panneau")) t.textContent = "{{ prix_du }}"
    else if (x === "Les rappels de vos dates importantes par e-mail") t.textContent = "{{ rappels_txt }}"
  }
  // La forêt : première image de la scène, servie à part, insérée une fois par <Foret>.
  const foret = racineScene.querySelector(":scope > svg")
  writeFileSync(join(racine, `public/clairiere/parcours/foret-${cote}.svg`), foret.outerHTML.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/ xmlns="[^"]*"(?= [^>]* xmlns=)/, ""))
  foret.remove()
  const enfants = [...racineScene.childNodes]
  const feuilles = enfants.find((c) => c.nodeType === 1 && c.getAttribute("aria-hidden") === "true")
  // ECART 1, D14 A : le contenu vit dans une colonne qui défile, la forêt reste en fond (écrans 16.x, gen_inscription9.py:811).
  const dedans = enfants.filter((c) => c !== feuilles)
  const interieur = dedans.map((c) => noeud(c, 5)).filter(Boolean).join("\n")
  // Les feuilles passent derrière le contenu sur écran bas, comme dans l'atelier (z-index 0 au lieu de 4).
  let jsx = `${noeud(feuilles, 2).replace('zIndex: "4"', 'zIndex: v.bas ? "0" : "4"')}\n    <div className="bas-defile">\n      <div className="bas-scene" style={{ position: "relative", ...v.scene }}>\n${interieur}\n      </div>\n    </div>\n    {v.bas ? <div className="bas-ombre" aria-hidden="true" /> : null}`
  // La mention « Maquette » n'existe qu'en maquette : avec Stripe, elle disparaît.
  jsx = jsx.replace(/<div className="pa-note"[\s\S]*?<\/div>/g, (bloc) => `{v.stripe ? null : (${bloc})}`)
  // Le compte à rebours du renvoi : une image dans l'atelier (« 24 s »), réel ici, et un lien une fois à zéro.
  const avant = jsx
  jsx = jsx.replace(/\{"Rien reçu \? Regardez vos indésirables\. Renvoyer dans "\}\s*<b>\s*\{"24 s"\}\s*<\/b>/, `{"Rien reçu ? Regardez vos indésirables. "}{v.renvoi_attente ? <>{"Renvoyer dans "}<b>{v.renvoi_s}{" s"}</b></> : <button type="button" className="pa-lien" onClick={v.renvoyer} style={{ display: "inline", height: "auto", minHeight: "0", padding: "0", color: "#14352A", fontSize: "inherit" }}>{"Renvoyer"}</button>}`)
  if (jsx === avant) throw new Error("compte à rebours du renvoi introuvable dans le gabarit")
  if (cote === "ordi") {
    // ECART 2, D14 A : sur portable bas, logo, retour et titre remontent (16.x, top_main, top_logo, top_ret).
    jsx = jsx.replace('top: "32px", height: "32px"', 'top: v.bas ? "14px" : "32px", height: "32px"')
    jsx = jsx.replace('left: "28px", top: "26px"', 'left: "28px", top: v.bas ? "10px" : "26px"')
    jsx = jsx.replace('left: "50%", top: "116px", width: "760px"', 'left: "50%", top: v.bas ? "56px" : "116px", width: "760px"')
  }
  jsx = brancher(jsx, MARQUES_SCENE, cote, ["[Prix]"])
  const attrs = attributs(racineScene).filter((a) => !a.startsWith("style="))
  const Nom = cote === "ordi" ? "SceneOrdi" : "SceneTel"
  writeFileSync(join(sortie, `${Nom}.gen.tsx`), `/* eslint-disable */
// @ts-nocheck
// Généré par scripts/refonte-clairiere/parcours-vers-jsx.mjs depuis l'atelier (I10-1-${cote}). Ne pas modifier à la main.
import type { ReactNode } from "react"

export default function ${Nom}({ v, foret }: { v: any; foret: ReactNode }) {
  return (
    <div ${attrs.join(" ")} data-bas={v.bas ? "oui" : "non"} style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#F4F1E8", fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif" }}>
    {foret}
${jsx}
    </div>
  )
}
`)
  return { styleForet: foret.getAttribute("style") }
}

// ---- Le style. Tout passe sous :where([data-parcours]) : spécificité inchangée, donc cascade identique à l'atelier. ----
function regles(texte) {
  // Découpe de premier niveau : { sélecteur ou at-règle, corps }.
  const out = []
  let i = 0
  while (i < texte.length) {
    const a = texte.indexOf("{", i)
    if (a < 0) break
    let prof = 1, j = a + 1
    while (j < texte.length && prof) { if (texte[j] === "{") prof++; if (texte[j] === "}") prof--; j++ }
    out.push({ tete: texte.slice(i, a).trim(), corps: texte.slice(a + 1, j - 1) })
    i = j
  }
  return out
}
const dansCommentaire = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "")
const prefixer = (tete, cote, attr) =>
  tete.split(/,(?![^(]*\))/).map((sel) => {
    const t = sel.trim()
    const p = cote ? `:where([${attr}="${cote}"])` : `:where([${attr}])`
    if (t === "body") return p
    return `${p} ${t}`
  }).join(", ")

function style({ base = "I10-1", attr = "data-parcours", fichier = "parcours.css", suffixe = "" } = {}) {
  const helmet = (f) => lire(f).match(/<helmet>([\s\S]*?)<\/helmet>/)[1]
  const css = (f) => dansCommentaire([...helmet(f).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n"))
  const ordi = regles(css(`${base}-ordi.dc.html`))
  const tel = regles(css(`${base}-tel.dc.html`))
  const clef = (r) => r.tete + "{" + r.corps.replace(/\s+/g, " ").trim() + "}"
  const clesO = new Set(ordi.map(clef)), clesT = new Set(tel.map(clef))
  const sortir = (r, cote) => {
    if (r.tete.startsWith("@keyframes")) {
      // Une même animation, deux dessins : le nom porte le côté, et les règles qui s'en servent sont réécrites plus bas.
      return `${r.tete}${cote ? "-" + cote : ""}{${r.corps}}`
    }
    if (r.tete.startsWith("@media") || r.tete.startsWith("@supports")) return `${r.tete}{${regles(r.corps).map((x) => sortir(x, cote)).join("\n")}}`
    if (r.tete.startsWith("@")) return `${r.tete}{${r.corps}}`
    return `${prefixer(r.tete, cote, attr)}{${r.corps}}`
  }
  const lignes = []
  const anim = new Set()
  for (const r of ordi) if (r.tete.startsWith("@keyframes") && !clesT.has(clef(r))) anim.add(r.tete.slice(11).trim())
  for (const r of tel) if (r.tete.startsWith("@keyframes") && !clesO.has(clef(r))) anim.add(r.tete.slice(11).trim())
  const renommer = (t, cote) => { let s = t; for (const a of anim) s = s.replace(new RegExp(`(animation(?:-name)?:[^;}]*?)\\b${a}\\b`, "g"), `$1${a}-${cote}`); return s }
  // Ordre de l'atelier (celui de l'ordinateur) : une règle propre à un côté reste à sa place, pour que la cascade ne change pas.
  const fusion = []
  let t = 0
  for (const r of ordi) {
    if (clesT.has(clef(r))) {
      while (t < tel.length && clef(tel[t]) !== clef(r)) { if (!clesO.has(clef(tel[t]))) fusion.push([tel[t], "tel"]); t++ }
      t++
      fusion.push([r, null])
    } else fusion.push([r, "ordi"])
  }
  while (t < tel.length) { if (!clesO.has(clef(tel[t]))) fusion.push([tel[t], "tel"]); t++ }
  for (const [r, cote] of fusion) lignes.push(cote ? renommer(sortir(r, cote), cote) : sortir(r, null))
  // Base de l'atelier : body{margin:0}, a{color:inherit} sont déjà dedans. Colonne qui défile et règles des écrans bas (D14 A).
  const bas = suffixe || `
:where([data-parcours]) .bas-defile { position: absolute; inset: 0; display: flex; overflow: hidden auto; scrollbar-width: thin; -webkit-overflow-scrolling: touch }
:where([data-parcours]) .bas-scene { flex: none; margin: auto }
/* Sans carte de pack (Mon Master sans date, ECARTS.md) : les deux cartes restent au centre, pas dans les deux premières colonnes (199 px : 1280 moins leur largeur de 777 px, en deux, mesuré le 05/11). */
:where([data-parcours="ordi"]) .of-cartes[data-vue]:not(:has(article[data-o="pack"])) { left: 0; right: 0; transition: left 520ms cubic-bezier(.22,1,.36,1), right 520ms cubic-bezier(.22,1,.36,1) }
:where([data-parcours="ordi"]) .of-cartes[data-vue="choix"]:not(:has(article[data-o="pack"])) { left: 199px; right: -199px }
:where([data-parcours]) .bas-ombre { position: absolute; left: 0; right: 0; bottom: 0; height: 34px; z-index: 7; pointer-events: none; background: linear-gradient(rgba(20,53,42,0), rgba(20,53,42,.22)) }
:where([data-bas="oui"]) .bas-scene .retour { background: rgba(244,241,232,.88) }
:where([data-parcours="ordi"]) :where([data-bas="oui"]) .bas-scene > main h1 { font-size: 42px !important }
:where([data-parcours="ordi"]) :where([data-bas="oui"]) .bas-scene .sc { top: 40px !important }
`
  writeFileSync(join(racine, "src/styles/clairiere", fichier), `/* Généré par scripts/refonte-clairiere/parcours-vers-jsx.mjs depuis l'atelier (${base}). Ne pas modifier à la main. */\n${lignes.join("\n")}\n${bas}`)
}

// ---- L'état de départ de chaque écran : lu dans l'atelier, jamais retapé. ----
function etats() {
  const tout = {}
  for (const f of readdirSync(atelier).filter((n) => /^I(9|10|11|12|13|15)-.*\.dc\.html$/.test(n))) {
    const s = lire(f)
    const m = s.match(/this\.state = (\{[\s\S]*?\});\n/)
    const a = s.match(/Object\.assign\(this\.state, (\{[\s\S]*?\}), (\{[\s\S]*?\})\);/)
    if (!m || !a) continue
    const ev = (t) => new Function(`return (${t})`)()
    const etat = { ...ev(m[1]), ...ev(a[1]), ...ev(a[2]) }
    // Vides dans l'atelier parce que son constructeur les calcule ensuite : les garder écraserait ce calcul.
    for (const k of ["q", "q5", "q6"]) if (etat[k] === "") delete etat[k]
    tout[f.replace(".dc.html", "")] = etat
  }
  writeFileSync(join(sortie, "etats-ecrans.gen.json"), JSON.stringify(tout, null, 0))
  return Object.keys(tout).length
}

// ---- Mon compte (LD) : la page vit dans la coquille du site, la barre latérale de l'atelier n'est donc pas reprise. ----
function compte(cote) {
  const s = lire(`Compte-2-${cote}.dc.html`)
  const corps = s.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]
  const dom = new JSDOM(`<!doctype html><body>${corps}</body>`)
  const rac = dom.window.document.body.firstElementChild
  const lecture = rac.querySelector("section.lecture")
  const feuilles = [...rac.children].filter((c) => c.localName === "sc-if")
  const Nom = cote === "ordi" ? "CompteOrdi" : "CompteTel"
  const menu = lecture.querySelector('button[aria-label="Menu"]')
  if (menu) menu.setAttribute("onclick", "{{ ouvrir_menu }}")
  // Changement d'adresse : le contrat passe par un code, l'atelier dessine un lien. Même encart, un champ en plus, noté dans ECARTS.md.
  const avis = lecture.querySelector(".co-avis-l")
  const consigne = avis?.querySelector("small")
  if (!consigne) throw new Error("encart du changement d'adresse introuvable")
  consigne.textContent = "Un code vient de partir à {{ mail_lien }}. Votre adresse change quand vous le saisissez ici. Sans code, rien ne change."
  avis.querySelector("span").insertAdjacentHTML("afterend", '<div style="display: flex; align-items: center; gap: 10px"><input class="co-f" style="width: 150px" type="text" inputmode="numeric" autocomplete="one-time-code" aria-label="Code à 6 chiffres" value="{{ mail_code }}" onchange="{{ s_mail_code }}"><button type="button" class="co-l" onclick="{{ confirme_mail }}" style="font-size: 15px">Confirmer</button></div><small role="status">{{ mail_err }}</small>')
  // Boutons sans effet dans l'atelier : carte et reçus passent par le portail de Stripe (repli du plan), les données par l'export.
  for (const b of [...rac.querySelectorAll("button")]) {
    const t = b.textContent.trim()
    if (b.hasAttribute("onclick") || b.getAttribute("onClick")) continue
    if (t === "Modifier" || t === "Télécharger") b.setAttribute("onclick", "{{ portail }}")
    if (t === "Télécharger mes données") b.setAttribute("onclick", "{{ telecharger }}")
  }
  const dedans = brancher([lecture, ...feuilles].map((c) => noeud(c, 3)).join("\n"), MARQUES_COMPTE, cote)
  writeFileSync(join(sortie, `${Nom}.gen.tsx`), `/* eslint-disable */
// @ts-nocheck
// Généré par scripts/refonte-clairiere/parcours-vers-jsx.mjs depuis l'atelier (Compte-2-${cote}). Ne pas modifier à la main.
export default function ${Nom}({ v }: { v: any }) {
  return (
    <>
${dedans}
    </>
  )
}
`)
}

// ---- Les morceaux du mur, posés dans la vraie conversation et le vrai accueil (LC). ----
function morceaux(cote) {
  const s = lire(`I10-1-${cote}.dc.html`)
  const corps = s.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]
  const doc = new JSDOM(`<!doctype html><body>${corps}</body>`).window.document
  const barres = [...doc.querySelectorAll(".mu-barre")]
  if (barres.length !== 2) throw new Error(`deux barres attendues, ${barres.length} lues`)
  const carte = (b) => b.querySelector("article.mu-carte")
  const invitation = doc.querySelector(".vi-fond")
  const pastilles = [...doc.querySelectorAll("sc-if")].filter((c) => c.querySelector(":scope > button.mu-etat")).filter((c, i, t) => t.findIndex((x) => x.getAttribute("value") === c.getAttribute("value")) === i)
  if (!pastilles.length) throw new Error("aucune pastille lue")
  const Nom = cote === "ordi" ? "MurOrdi" : "MurTel"
  const fn = (nom, jsx) => `export function ${nom}({ v }: { v: any }) {\n  return (\n    <>\n${jsx}\n    </>\n  )\n}\n`
  writeFileSync(join(sortie, `${Nom}.gen.tsx`), `/* eslint-disable */
// @ts-nocheck
// Généré par scripts/refonte-clairiere/parcours-vers-jsx.mjs depuis l'atelier (I10-1-${cote}). Ne pas modifier à la main.
${fn("CarteAccueil", noeud(carte(barres[0]), 3))}
${fn("CarteConversation", noeud(carte(barres[1]), 3))}
${fn("Invitation", noeud(invitation, 3))}
${fn("Pastilles", pastilles.map((c) => noeud(c, 3)).join("\n"))}`)
}

// L'état de départ de Mon compte, par son vrai constructeur : il pose encore des champs après le littéral.
function etatsCompte() {
  const tout = {}
  for (const f of readdirSync(atelier).filter((n) => n.endsWith(".dc.html"))) {
    const s = lire(f)
    const j = s.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)?.[1] ?? ""
    if (!j.includes("this.state = { plan")) continue
    const C = new Function("DCLogic", `${j}\nreturn Component`)(class {})
    tout[f.replace(".dc.html", "")] = new C({}).state
  }
  writeFileSync(join(sortie, "etats-compte.gen.json"), JSON.stringify(tout))
  return Object.keys(tout).length
}

// Rendez-vous, bientôt (19.23) : décidé le 03/11, la page réelle reste dans le dépôt, hors du parcours.
function rendezVous(cote) {
  const s = lire(`I15-23-${cote}.dc.html`)
  const corps = s.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]
  const rac = new JSDOM(`<!doctype html><body>${corps}</body>`).window.document.body.firstElementChild
  const lecture = rac.querySelector("section.lecture")
  const menu = lecture.querySelector('button[aria-label="Menu"]')
  if (menu) menu.setAttribute("onclick", "{{ ouvrir_menu }}")
  const Nom = cote === "ordi" ? "RdvOrdi" : "RdvTel"
  writeFileSync(join(sortie, `${Nom}.gen.tsx`), `/* eslint-disable */
// @ts-nocheck
// Généré par scripts/refonte-clairiere/parcours-vers-jsx.mjs depuis l'atelier (I15-23-${cote}). Ne pas modifier à la main.
export default function ${Nom}({ v }: { v: any }) {
  return (
${noeud(lecture, 2)}
  )
}
`)
}

scene("ordi")
scene("tel")
rendezVous("ordi")
rendezVous("tel")
style({ base: "I15-23", attr: "data-rdv", fichier: "rdv.css", suffixe: "\n" })
style()
compte("ordi")
compte("tel")
morceaux("ordi")
morceaux("tel")
style({ base: "Compte-2", attr: "data-compte", fichier: "compte.css", suffixe: "\n" })
console.log(`écrans du parcours : ${etats()}, de Mon compte : ${etatsCompte()}`)
