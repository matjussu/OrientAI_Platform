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
  // Casse 1 du rapport break-ui (11/11) : l'adresse du parent, masquée par le serveur, et la vraie fin du lien. L'atelier portait un exemple en dur.
  ["Le lien est parti à [adresse]. Il reste valable jusqu'au [date]. En attendant, votre accès gratuit continue.", "txt_attente"],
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
    // Écart nommé (ordre 2026-11-09-1225, go Jarvis) : « Continuer vers le paiement » grisé par `pa-off` ne fait rien au clic
    // (`avec_accord`, Machine.tsx) ; sans aria-disabled, axe le lit comme un bouton actif à 2,6:1 (gate a11y de la V3).
    // Aucun changement visuel : l'atelier n'a pas d'attribut pour l'état inactif.
    if (name === "class" && /\{\{\s*classe_accord\s*\}\}/.test(value)) out.push(`aria-disabled={v.classe_accord ? "true" : undefined}`)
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
    if (emplacement) {
      // Recette du 05/11 (5.png, 8.png) : les portefeuilles ont leur place d'avance, les champs ont un chargement à leur forme, et rien ne saute quand Stripe arrive.
      const reel = emplacement === "portefeuilles"
        ? `<div ref={v.stripe.portefeuilles} data-emplacement="portefeuilles" data-vide={v.wallets_vide} className="pa-place-wallets" />`
        : `<div className="pa-champs">{v.stripe_charge ? <div className="pa-charge" role="status" aria-label="Chargement du paiement"><i data-l="num"><span>{"Numéro de carte"}</span></i><div className="pa-rang"><i><span>{"Date d'expiration"}</span></i><i><span>{"Code de sécurité"}</span></i></div><i><span>{"Pays"}</span></i></div> : null}<div ref={v.stripe.champs} data-emplacement="champs" data-pret={v.stripe_charge ? "non" : "oui"} /></div>`
      return `${pad}{v.stripe ? ${reel} : null}\n${pad}{!v.stripe && v.${cond} ? (\n${pad}  <>\n${enfants.join("\n")}\n${pad}  </>\n${pad}) : null}`
    }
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
// Un remplacement qui ne trouve plus rien ne doit pas passer en silence.
function exiger(jsx, avant, apres) {
  if (!jsx.includes(avant)) throw new Error(`gabarit introuvable : ${avant}`)
  return jsx.replace(avant, apres)
}

function scene(cote) {
  const s = lire(`I10-1-${cote}.dc.html`)
  const corps = s.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]
  const dom = new JSDOM(`<!doctype html><body>${corps}</body>`)
  const racineScene = dom.window.document.querySelector(".scene")
  // La case au paiement (ordre 2026-11-09-1455, pièce B ; L221-25 al. 1), texte arrêté par Matteo (14837 à 14841) : une seule case,
  // jamais cochée d'avance, dans l'encadré des cases du paiement (la ligne de dessous retirée, Matteo 14892, 14894). Chez l'élève, sous le
  // montant ; chez le parent, sous sa case d'accord. Absente de l'atelier.
  const CASE = '<label class="pa-case pa-accord pa-demarrage" data-alerte="{{ alerte_case }}" style="font-size: 13.5px"><input type="checkbox" checked="{{ case_demarrage }}" onChange="{{ bascule_demarrage }}"><span>J\'accepte les <a href="/conditions-vente" target="_blank" rel="noopener">conditions de vente</a>{{ txt_case_suite }}</span></label>'
  // Pages légales (pièce D) : les liens de l'inscription mènent aux pages, dans un nouvel onglet (l'inscription reste ouverte) ; le pied
  // du paiement perd « En payant, vous acceptez les conditions de vente » (la case le dit, Jarvis 14892), et le lien vers les conditions
  // de vente passe dans la case.
  const liens = { conditions: "/conditions-utilisation", "politique de confidentialité": "/confidentialite" }
  let branches = 0
  for (const a of [...racineScene.querySelectorAll('a[href="#"]')]) {
    const cible = liens[a.textContent.trim()]
    if (!cible || !a.parentElement?.textContent.includes("En continuant, vous acceptez les")) continue
    a.setAttribute("href", cible)
    a.setAttribute("target", "_blank")
    a.setAttribute("rel", "noopener")
    branches++
  }
  if (branches !== 2) throw new Error(`liens de l'inscription : 2 attendus, ${branches} branchés`)
  const pieds = [...racineScene.querySelectorAll("p.pa-pied")].filter((p) => p.textContent.includes("En payant, vous acceptez les"))
  if (pieds.length !== 1) throw new Error(`pied du paiement : 1 attendu, ${pieds.length} lus`)
  for (const pied of pieds) {
    const svg = pied.querySelector("svg")
    pied.innerHTML = ""
    pied.append(svg, "Paiement sécurisé.")
  }
  const montant = racineScene.querySelector('sc-if[value="{{ est_paiement }}"] .pa-panneau > div:first-child')
  const accordParent = racineScene.querySelector('sc-if[value="{{ est_parent }}"] .pa-panneau > label.pa-accord')
  if (!montant || !accordParent) throw new Error("panneau de paiement introuvable : la case n'a plus où se poser")
  montant.insertAdjacentHTML("afterend", CASE)
  accordParent.insertAdjacentHTML("afterend", CASE)
  // Annuler, chez le parent qui a payé (ordre 2026-11-09-1455, pièce A, décision de Matteo 14859 ; D221-5, D215-1) : absent de l'atelier.
  // Un seul lien sur l'écran du lien déjà utilisé, « Annuler l'abonnement » ou « Annuler l'achat », vers le même choix que Mon compte, hors
  // de la scène (ParcoursRoute, `?action=annuler`). L'écran de résiliation (`?action=resilier`, bouton de son e-mail) reste celui de l'atelier :
  // pendant le délai, ParcoursRoute y montre le choix à la place.
  const lienUtilise = racineScene.querySelector('sc-if[value="{{ est_lien_utilise }}"] > .pile')
  if (!lienUtilise) throw new Error("écran du lien utilisé introuvable : l'annulation du parent n'a plus où se poser")
  lienUtilise.insertAdjacentHTML("beforeend", '<sc-if value="{{ parent_peut_annuler }}" hint-placeholder-val="{{ false }}"><a href="{{ lien_annuler }}" class="entre" style="--i: 2; align-self: center; width: auto; font-size: 15px; font-weight: 600; color: #14352A">{{ txt_parent_annuler }}</a></sc-if>')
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
    // Plus aucun défilement sur un écran d'ordinateur (Matteo 14319, 14320) : les hauteurs viennent de variables, posées dans le style plus bas.
    jsx = exiger(jsx, 'top: "32px", height: "32px"', 'top: "var(--logo-top, 32px)", height: "32px"')
    // Le retour au bord gauche de la colonne de contenu, sur la ligne du logo (recette du 05/11, 1.png).
    jsx = exiger(jsx, 'style={{ position: "absolute", left: "28px", top: "26px" }}', 'className="cale-retour" style={{ position: "absolute", left: "var(--retour-g, 28px)", top: "calc(var(--logo-top, 32px) - 6px)" }}')
    // La barre de progression a sa place : avant, le titre remontait à 56 px et la barre restait à 84 px, au travers (2.png, 3.png).
    jsx = exiger(jsx, 'left: "50%", top: "84px", width: "200px"', 'left: "50%", top: "var(--pas-top, 84px)", width: "200px"')
    jsx = exiger(jsx, 'left: "50%", top: "116px", width: "760px"', 'left: "50%", top: "var(--main-top, 116px)", width: "760px"')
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
    <div ${attrs.join(" ")} data-bas={v.bas ? "oui" : "non"} data-ecran={v.ecran} data-offre={v.choix} style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#F4F1E8", fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif" }}>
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
/* Recette du 05/11 (Matteo 14319, 14320) : plus aucun défilement sur un écran d'ordinateur, tout tient, bouton principal compris. Mesure de départ : scène de 790 px dans une fenêtre de 695, les 54 écrans débordaient (releve, 05/11). */
:where([data-parcours="ordi"]) .bas-ombre { display: none }
/* Pas de barre de défilement à l'ordinateur : l'entrée des cartes passe 90 px sous la fenêtre et faisait apparaître une barre le temps de l'animation (667 px pour 650, mesuré le 05/11).
   Elle revient dans les deux seuls cas où le contenu peut dépasser : une erreur de saisie au paiement, et une fenêtre plus basse que 0,75 x 650 px. */
:where([data-parcours="ordi"]) .bas-defile { overflow: hidden }
:where([data-parcours="ordi"]) .bas-defile:has(.pa-msg:not(:empty)) { overflow: hidden auto }
@media (max-height: 487px) { :where([data-parcours="ordi"]) .bas-defile { overflow: hidden auto } }
/* La forêt dépasse par le bas (--foret-dy) : avec overflow hidden, un focus ou un clic pouvait faire remonter toute la scène sans barre pour revenir, retour à -49 px mesuré le 05/11. clip l'interdit. */
:where([data-parcours="ordi"]) .scene { overflow: clip !important }
:where([data-parcours]) .scene[data-defile] .of-esc { pointer-events: none; transform: rotate(var(--rot)) !important; box-shadow: none }
/* La phrase sous le bouton : le message d'erreur vide ne garde plus sa place (1.png). */
:where([data-parcours]) .pile > div > p[role="status"]:empty { min-height: 0 !important; margin-top: -12px }
/* Le retour au bord gauche de la colonne de contenu, écran par écran : 440, 482, 600, 760 px de large au centre de 1280, et 163 px pour la carte du paiement (.of-esc, 846 - 683). */
:where([data-parcours="ordi"]) .scene { --pa-top: 194px; --pa-h: 540px; --h-scene: 860px }
:where([data-parcours="ordi"]) .scene[data-ecran="courriel"] { --retour-g: 420px }
:where([data-parcours="ordi"]) .scene[data-ecran="code"] { --retour-g: 399px }
:where([data-parcours="ordi"]) .scene[data-ecran="prenom"] { --retour-g: 340px }
:where([data-parcours="ordi"]) .scene[data-ecran="classe"], :where([data-parcours="ordi"]) .scene[data-ecran="filiere"] { --retour-g: 260px }
:where([data-parcours="ordi"]) .scene[data-ecran="mineur"], :where([data-parcours="ordi"]) .scene[data-ecran="paiement"], :where([data-parcours="ordi"]) .scene[data-ecran="parent"] { --retour-g: 163px }
:where([data-parcours="ordi"]) .scene[data-ecran="bienvenue"] { --retour-g: 56px }
/* Les hauteurs suivent la fenêtre : --t vaut 0 à 650 px et 1 à 860 px (Parcours.tsx), et à 1 on retrouve les valeurs de l'atelier. */
:where([data-parcours="ordi"]) .scene[data-bas="oui"] { --h-scene: var(--h); --logo-top: calc(14px + 18px * var(--t)); --pas-top: calc(var(--logo-top) + 42px + 10px * var(--t)); --main-top: calc(var(--logo-top) + 58px + 26px * var(--t)); --pa-top: calc(100px + 94px * var(--t)); --pa-h: 540px; --sc-taille: calc(150px + 30px * var(--t)); --sc-top: calc(var(--logo-top) + 44px + 24px * var(--t)) }
:where([data-parcours="ordi"]) .scene[data-bas="oui"] > [data-foret] > svg { height: calc(100% + var(--foret-dy, 0px)) !important }
:where([data-parcours="ordi"]) .scene[data-bas="oui"][data-ecran="bienvenue"], :where([data-parcours="ordi"]) .scene[data-bas="oui"][data-ecran="paiement"], :where([data-parcours="ordi"]) .scene[data-bas="oui"][data-ecran="mineur"], :where([data-parcours="ordi"]) .scene[data-bas="oui"][data-ecran="parent"] { --main-top: calc(var(--logo-top) + 38px + 46px * var(--t)) }
:where([data-parcours="ordi"]) [data-bas="oui"] .bas-scene > main h1 { font-size: calc(42px + 12px * var(--t)) !important }
:where([data-parcours="ordi"]) [data-bas="oui"][data-ecran="classe"] .ca { height: calc(112px + 10px * var(--t)) !important }
/* Les offres : l'escalier reste, moins haut, et les boutons des cartes sont dans la fenêtre (4.png). */
:where([data-parcours="ordi"]) [data-bas="oui"] .of-cartes[data-vue="choix"] .of-esc { bottom: calc(14px + 12px * var(--t)) !important }
:where([data-parcours="ordi"]) [data-bas="oui"] .of-cartes[data-vue="choix"] .of-esc[data-o="gratuit"] { height: calc(420px + 42px * var(--t)) !important }
:where([data-parcours="ordi"]) [data-bas="oui"] .of-cartes[data-vue="choix"] .of-esc[data-o="mois"] { height: calc(480px + 50px * var(--t)) !important }
:where([data-parcours="ordi"]) [data-bas="oui"] .of-cartes[data-vue="choix"] .of-esc[data-o="pack"] { height: calc(536px + 104px * var(--t)) !important }
/* Paiement et accord d'un parent : la carte, le panneau et les tuiles ont le même haut et le même bas, à toutes les hauteurs (5.png, 7.png, 8.png). */
:where([data-parcours="ordi"]) .of-cartes[data-vue="seul"][data-choix="mois"] .of-esc[data-o="mois"], :where([data-parcours="ordi"]) .of-cartes[data-vue="seul"][data-choix="pack"] .of-esc[data-o="pack"] { height: var(--pa-h) !important; bottom: calc(var(--h-scene) - var(--pa-top) - var(--pa-h)) !important }
:where([data-parcours="ordi"]) .pa-panneau { top: var(--pa-top) !important; bottom: auto !important; height: auto !important; min-height: var(--pa-h); justify-content: flex-start !important }
/* Le panneau à la mesure de son contenu : 133 px de vide restaient entre Pays et Payer au pack avec une hauteur commune (mesuré le 05/11, parcours-fenetre.verif). La phrase de Stripe sur l'abonnement prend 45 px de plus. */
:where([data-parcours="ordi"]) .scene[data-ecran="paiement"][data-offre="pack"] { --pa-h: 454px }
:where([data-parcours="ordi"]) .scene[data-ecran="paiement"][data-offre="mois"] { --pa-h: 499px }
/* Une erreur prend de la place : la place vide des portefeuilles la rend, seulement à ce moment-là, et à l'écran du parent le texte d'accueil aussi quand la fenêtre est basse. */
:where([data-parcours="ordi"]) .pa-panneau:has(.pa-msg:not(:empty)) .pa-place-wallets[data-vide="oui"] { display: none }
:where([data-parcours="ordi"]) [data-bas="oui"][data-ecran="parent"] .pa-panneau:has(.pa-msg:not(:empty)) > p:first-child { display: none }
:where([data-parcours="ordi"]) .of-cartes[data-vue="seul"] .of-esc[data-o="mois"] .of-bois { transform: scale(1.2) !important }
/* Carte du pack moins haute : le dessin descend, le texte ne passe plus sur le soleil et les arbres (vu sur la capture du 05/11). */
:where([data-parcours="ordi"]) .scene[data-ecran="paiement"] .of-cartes[data-vue="seul"] .of-esc[data-o="pack"] > div:first-child { transform: translateY(90px) }
:where([data-parcours="ordi"]) .pa-panneau { padding-top: 18px !important; padding-bottom: 18px !important }
:where([data-parcours]) .pa-msg:empty { min-height: 0 }
:where([data-parcours="ordi"]) [data-bas="oui"] .pa-pay { height: 52px }
:where([data-parcours="ordi"]) .pa-tuile { padding: 22px 28px !important }
:where([data-parcours="ordi"]) .scene[data-ecran="mineur"] .pa-tuile:nth-of-type(1) { top: var(--pa-top) !important; height: 240px !important }
:where([data-parcours="ordi"]) .scene[data-ecran="mineur"] .pa-tuile:nth-of-type(2) { top: calc(var(--pa-top) + 250px) !important; height: 236px !important }
:where([data-parcours="ordi"]) .scene[data-ecran="mineur"] .pa-plan > .pa-lien { top: calc(var(--pa-top) + 490px) !important }
/* L'écran du parent porte plus de texte : panneau plus large et « Non merci » sur la ligne de Payer, pour tenir à 650 px. */
:where([data-parcours="ordi"]) .scene[data-ecran="parent"] { --pa-h: 600px; --retour-g: 123px }
:where([data-parcours="ordi"]) .scene[data-bas="oui"][data-ecran="parent"] { --main-top: calc(var(--logo-top) + 32px + 52px * var(--t)); --pa-top: calc(88px + 106px * var(--t)); --pa-h: calc(552px + 48px * var(--t)) }
:where([data-parcours="ordi"]) [data-bas="oui"][data-ecran="parent"] .bas-scene > main h1 { font-size: calc(38px + 16px * var(--t)) !important }
:where([data-parcours="ordi"]) .scene[data-ecran="parent"] .of-cartes[data-vue="seul"][data-choix="mois"] .of-esc[data-o="mois"] { translate: -328px 0 }
:where([data-parcours="ordi"]) .scene[data-ecran="parent"] .of-cartes[data-vue="seul"][data-choix="pack"] .of-esc[data-o="pack"] { translate: -723px 0 }
:where([data-parcours="ordi"]) .scene[data-ecran="parent"] .pa-panneau { left: 517px !important; width: 640px !important; padding: 16px 28px !important }
:where([data-parcours="ordi"]) .scene[data-ecran="parent"] .pa-note { left: 1164px !important }
:where([data-parcours="ordi"]) .scene[data-ecran="parent"] .pa-accord { padding: 5px 12px }
:where([data-parcours="ordi"]) .scene[data-ecran="parent"] .pa-panneau { gap: 4px !important }
:where([data-parcours="ordi"]) .scene[data-ecran="parent"] .pa-bas { flex-direction: row; align-items: center; justify-content: space-between; gap: 14px }
:where([data-parcours="ordi"]) .scene[data-ecran="parent"] .pa-bas .pa-lien { flex: none; width: auto !important }
:where([data-parcours="ordi"]) .scene[data-ecran="parent"] .pa-pay[data-pay="idle"] { width: 56% }
:where([data-parcours]) .pa-bas { margin-top: auto }
:where([data-parcours]) .pa-panneau > * { flex-shrink: 0 }
:where([data-parcours]) .pa-place-wallets { min-height: 50px }
:where([data-parcours]) .pa-place-wallets[data-vide="oui"] { display: none }
:where([data-parcours]) .pa-champs { position: relative; flex: none; min-height: 170.4px }
:where([data-parcours]) [data-offre="mois"] .pa-champs { min-height: 215.4px }
:where([data-parcours]) .pa-charge { display: flex; flex-direction: column; gap: 6px }
:where([data-parcours]) .pa-charge i { display: flex; align-items: center; box-sizing: border-box; height: 52.8px; padding: 0 14px; border-radius: 14px; font-style: normal; font-size: 15.5px; color: #4A5C50; background: linear-gradient(100deg, #E6E0D0 30%, #F6F2E6 50%, #E6E0D0 70%); background-size: 240% 100%; animation: pa-luit 1.3s linear infinite }
:where([data-parcours="tel"]) .pa-champs { min-height: 229px }
:where([data-parcours="tel"]) [data-offre="mois"] .pa-champs { min-height: 274px }
:where([data-parcours="tel"]) .pa-charge .pa-rang { grid-template-columns: 1fr }
:where([data-parcours]) [data-emplacement="champs"][data-pret="non"] { position: absolute; inset: 0; opacity: 0; pointer-events: none }
/* Le sceau a de l'air sous le logo, le texte reste dans le ciel (6.png). */
:where([data-parcours="ordi"]) [data-bas="oui"] .bas-scene .sc { top: var(--sc-top) !important; width: var(--sc-taille) !important; height: var(--sc-taille) !important; margin-left: calc(var(--sc-taille) / -2) !important }
:where([data-parcours="ordi"]) .scene[data-bas="oui"][data-fin="oui"] { --main-top: var(--sc-top) }
:where([data-parcours="ordi"]) [data-bas="oui"] .pile.fin > div[aria-hidden="true"]:first-child { height: calc(var(--sc-taille) + 1px) !important }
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
  // Annuler (ordre 2026-11-09-1455, pièce A, décision de Matteo 14859 et 14861) : un seul bouton, « Annuler mon abonnement » ou « Annuler
  // mon achat », à la place des deux lignes « Résilier Premium » de l'atelier (majeur, mineur). Il ouvre un choix (feuille écrite à la main,
  // Retractation.tsx, posée par PageCompte) : « Arrêter tout de suite et être remboursé » pendant le délai de L221-19 (la rétractation,
  // L221-21 al. 3, D221-5), « Garder mon abonnement jusqu'au [date] » (la résiliation). Hors délai, il mène droit à la résiliation.
  const resMajeur = lecture.querySelector('sc-if[value="{{ majeur_resilie }}"]')
  const resParent = lecture.querySelector('sc-if[value="{{ parent_resilie }}"]')
  if (!resMajeur || !resParent) throw new Error("lignes de résiliation introuvables : le bouton d'annulation n'a plus où se poser")
  resMajeur.insertAdjacentHTML("beforebegin", '<sc-if value="{{ peut_annuler }}" hint-placeholder-val="{{ false }}"><div class="regl-ligne"><span><b>{{ titre_annuler }}</b><small>{{ txt_annuler }}</small></span><button type="button" class="co-l" onClick="{{ ouvre_annuler }}" style="font-size: 15px">{{ bouton_annuler }}</button></div></sc-if>')
  resMajeur.remove()
  resParent.remove()
  // Boutons sans effet dans l'atelier : carte et reçus passent par le portail de Stripe (repli du plan), les données par l'export.
  for (const b of [...rac.querySelectorAll("button")]) {
    const t = b.textContent.trim()
    if (b.hasAttribute("onclick") || b.getAttribute("onClick")) continue
    // Le bouton porte « Télécharger », son libellé de ligne « Télécharger mes données » : la règle d'avant comparait le texte du bouton au
    // libellé, ne prenait jamais, et le bouton partait au portail de Stripe (CompteOrdi.gen.tsx:533, CompteTel.gen.tsx:514 sur main 3e24542).
    const ligne = b.closest(".regl-ligne")?.querySelector("b")?.textContent.trim()
    if (t === "Télécharger" && ligne === "Télécharger mes données") b.setAttribute("onclick", "{{ telecharger }}")
    else if (t === "Modifier" || t === "Télécharger") b.setAttribute("onclick", "{{ portail }}")
  }
  let dedans = brancher([lecture, ...feuilles].map((c) => noeud(c, 3)).join("\n"), MARQUES_COMPTE, cote)
  if (cote === "ordi") {
    // Plus aucun défilement (Matteo 14319, 14320) : trois colonnes, voir le style de Mon compte plus bas.
    dedans = exiger(dedans, '<div style={{ display: "grid", gridTemplateColumns: "420px 1fr"', '<div className="co-grille" style={{ display: "grid", gridTemplateColumns: "420px 1fr"')
    dedans = exiger(dedans, '<div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>', '<div className="co-gauche" style={{ display: "flex", flexDirection: "column", gap: "22px" }}>')
    dedans = exiger(dedans, '<div style={{ display: "flex", flexDirection: "column", gap: "22px", paddingTop: "12px" }}>', '<div className="co-droite" style={{ display: "flex", flexDirection: "column", gap: "22px", paddingTop: "12px" }}>')
  }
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
// Rendez-vous à l'ordinateur : la carte de 680 px remplit la place au lieu de déborder (736 px pour 669, mesuré le 05/11 à 1536 x 695).
const RDV_ORDI = `
:where([data-rdv="ordi"]) .lecture > div { display: flex; padding: 12px !important; overflow: hidden !important }
:where([data-rdv="ordi"]) .lecture > div > .of-esc { flex: 1; height: auto !important }
`
style({ base: "I15-23", attr: "data-rdv", fichier: "rdv.css", suffixe: RDV_ORDI })
style()
compte("ordi")
compte("tel")
morceaux("ordi")
morceaux("tel")
// Mon compte à l'ordinateur : la colonne de droite passait à 1 275 px au pire (I15-18, mesuré le 05/11 à 1536 x 695). Elle se partage en deux colonnes équilibrées et les lignes se resserrent.
const COMPTE_ORDI = `
:where([data-compte="ordi"]) .co-grille { grid-template-columns: 300px minmax(0, 1fr) !important; gap: 20px !important; padding: 14px 22px !important }
:where([data-compte="ordi"]) .co-gauche { gap: 12px !important }
:where([data-compte="ordi"]) .co-gauche .co-carte { height: 400px !important }
:where([data-compte="ordi"]) .co-droite { display: block !important; columns: 2; column-gap: 16px; padding-top: 0 !important }
:where([data-compte="ordi"]) .co-droite > * { break-inside: avoid; margin-bottom: 10px }
:where([data-compte="ordi"]) .co-droite .co-avis { padding: 10px 14px; font-size: 14px; line-height: 1.3 }
:where([data-compte="ordi"]) .regl-bloc { gap: 5px }
:where([data-compte="ordi"]) .regl-ligne { min-height: 44px; padding: 5px 12px; gap: 10px; font-size: 14.5px }
:where([data-compte="ordi"]) .regl-ligne > span { min-width: 0; overflow-wrap: anywhere }
:where([data-compte="ordi"]) .co-f { height: 34px; max-width: 150px }
:where([data-compte="ordi"]) .co-recu + .co-recu { margin-top: 2px }
`
style({ base: "Compte-2", attr: "data-compte", fichier: "compte.css", suffixe: COMPTE_ORDI })
console.log(`écrans du parcours : ${etats()}, de Mon compte : ${etatsCompte()}`)
