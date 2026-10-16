#!/usr/bin/env node
// Produit docs/refonte-clairiere/lot2/CARTE-lot2.md : chaque texte des écrans du lot 2 (2.4 fiche, 5.1 à 5.3 Mes
// possibilités), sa source, son composant, et la couverture mesurée de cette source sur la base de prod.
//
// Entrées : les artboards de docs/refonte-clairiere/atelier (lus par jsdom), les déclarations de
// docs/refonte-clairiere/lot2/blocs.mjs, la mesure docs/refonte-clairiere/lot2/mesures/couverture_fiche.json.
// Le script échoue (code 1, rien n'est écrit) si :
//   - un écran déclaré manque dans canvas.json ou dans atelier/, ou un écran du lot 2 de canvas.json n'est pas déclaré ;
//   - une zone (racine) est introuvable ou ne contient aucun texte ;
//   - un texte ou un aria-label de la zone ne correspond à aucune déclaration, ou à plusieurs ;
//   - une déclaration ne correspond à aucun texte ;
//   - une classe de la zone n'est pas dans CLASSES, ou une entrée de CLASSES n'apparaît nulle part ;
//   - une source, un composant ou un manque cité n'est pas défini ;
//   - la mesure de couverture ne porte pas sur la base de prod, ou une clé de couverture citée n'y est pas.
//
// Usage : node scripts/refonte-clairiere/carte-lot2.mjs [--verifier]
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..")
const { JSDOM } = createRequire(join(racine, "package.json"))("jsdom")
const dossier = join(racine, "docs/refonte-clairiere")
const atelier = join(dossier, "atelier")
const sortie = join(dossier, "lot2/CARTE-lot2.md")
const { ECRANS, BASE_PROD, SOURCES, MANQUES, COMPOSANTS, CLASSES, TEXTES } = await import(
  pathToFileURL(join(dossier, "lot2/blocs.mjs")).href
)
const canvas = JSON.parse(readFileSync(join(atelier, "canvas.json"), "utf8"))
const couverture = JSON.parse(readFileSync(join(dossier, "lot2/mesures/couverture_fiche.json"), "utf8"))

const erreurs = []
const norm = (t) => t.replace(/\s+/g, " ").trim()

// --- écrans : déclarés contre canvas.json (le lot 2 = pages « 5. Mes possibilités » et fichiers Conv-5) ---
const nomsPages = Object.fromEntries(canvas.pages.map((p) => [p.id, p.name]))
const retenus = canvas.order.filter((f) => canvas.boards[f])
const lot2Canvas = retenus.filter((f) => /^Conv-5-|^Pos-/.test(f))
for (const f of lot2Canvas) if (!ECRANS.some((e) => e.fichier === f)) erreurs.push(`écran du lot 2 non déclaré : ${f}`)
for (const e of ECRANS) {
  if (!canvas.boards[e.fichier]) erreurs.push(`écran déclaré absent de canvas.json : ${e.fichier}`)
  if (!existsSync(join(atelier, e.fichier))) erreurs.push(`fichier absent de atelier/ : ${e.fichier}`)
}
for (const [k, v] of Object.entries(SOURCES)) if (v.manque && !MANQUES[v.manque]) erreurs.push(`manque non défini : ${v.manque} (${k})`)
for (const t of TEXTES) if (!SOURCES[t.source]) erreurs.push(`source non définie : ${t.source} (${t.id})`)
for (const [c, comp] of Object.entries(CLASSES)) if (!COMPOSANTS[comp]) erreurs.push(`composant non défini : ${comp} (.${c})`)

// --- couverture : base de prod, clés citées ---
if (couverture.base?.sha256 !== BASE_PROD) erreurs.push(`couverture mesurée sur ${couverture.base?.sha256}, pas sur la base de prod ${BASE_PROD}`)
const faitsBase = couverture.base_entiere?.faits ?? {}
const faitsTrames = couverture.trames_reelles?.faits ?? {}
for (const [k, v] of Object.entries(SOURCES))
  for (const c of v.couverture ?? []) if (!(c in faitsBase) || !(c in faitsTrames)) erreurs.push(`clé de couverture absente de la mesure : ${c} (${k})`)

// --- textes et classes ---
const usages = new Map(TEXTES.map((t) => [t.id, []]))
const classesVues = new Set()
const lignes = [] // { ecran, texte, aria, decl }
for (const e of ECRANS) {
  if (!existsSync(join(atelier, e.fichier))) continue
  const doc = new JSDOM(readFileSync(join(atelier, e.fichier), "utf8")).window.document
  const zone = doc.querySelector(e.racine)
  if (!zone) {
    erreurs.push(`${e.fichier} : zone ${e.racine} introuvable`)
    continue
  }
  for (const el of [zone, ...zone.querySelectorAll("[class]")])
    for (const c of el.classList) {
      classesVues.add(c)
      if (!(c in CLASSES)) erreurs.push(`${e.fichier} : classe .${c} non déclarée`)
    }
  const items = []
  const w = doc.createTreeWalker(zone, 4)
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = norm(n.textContent)
    if (t) items.push({ el: n.parentElement, texte: t, aria: false })
  }
  for (const el of [zone, ...zone.querySelectorAll("[aria-label]")])
    if (el.hasAttribute("aria-label")) items.push({ el, texte: norm(el.getAttribute("aria-label")), aria: true })
  if (!items.length) erreurs.push(`${e.fichier} : aucun texte dans ${e.racine}`)
  for (const it of items) {
    const ok = TEXTES.filter(
      (d) => d.ecran.test(e.fichier) && !!d.aria === it.aria && d.motif.test(it.texte) && it.el.closest(d.dans),
    )
    if (ok.length !== 1) {
      erreurs.push(`${e.fichier} : ${it.aria ? "aria-label" : "texte"} « ${it.texte} » : ${ok.length ? `plusieurs déclarations (${ok.map((d) => d.id).join(", ")})` : "aucune déclaration"}`)
      continue
    }
    usages.get(ok[0].id).push(e.fichier)
    lignes.push({ ecran: e.fichier, texte: it.texte, aria: it.aria, decl: ok[0] })
  }
}
for (const [id, u] of usages) if (!u.length) erreurs.push(`déclaration sans texte : ${id}`)
for (const c of Object.keys(CLASSES)) if (!classesVues.has(c)) erreurs.push(`classe déclarée absente des zones : .${c}`)

if (erreurs.length) {
  console.error(`carte-lot2 : ${erreurs.length} erreur(s), rien n'est écrit`)
  for (const e of erreurs) console.error("  - " + e)
  process.exit(1)
}

// --- rendu ---
const pct = (n, d) => (d ? `${Math.round((100 * n) / d)} %` : "-")
const ESPACES = { psup: "Parcoursup", psup_app: "apprentissage", mm: "MonMaster" }
function chiffre(bloc, cle) {
  const t = bloc.formations
  return Object.entries(ESPACES)
    .filter(([e]) => t[e])
    .map(([e, nom]) => `${nom} ${bloc.faits[cle][e] ?? 0}/${t[e]} (${pct(bloc.faits[cle][e] ?? 0, t[e])})`)
    .join(", ")
}
const esc = (t) => t.replace(/\|/g, "\\|")
const out = []
out.push("# Carte du lot 2 : fiche formation et Mes possibilités", "")
out.push("Fichier PRODUIT par `node scripts/refonte-clairiere/carte-lot2.mjs` : ne pas l'éditer à la main. Textes lus dans les")
out.push("artboards de `docs/refonte-clairiere/atelier` (zone propre au lot 2 de chaque écran ; le reste est dans CARTE.md),")
out.push("déclarations dans `docs/refonte-clairiere/lot2/blocs.mjs`, couverture dans `lot2/mesures/couverture_fiche.json`.")
out.push("`--verifier` échoue si ce fichier est périmé.", "")
out.push(`Mesure : base ${couverture.base.sha256.slice(0, 12)} (prod), moteur ${couverture.moteur.ref.slice(0, 8)} ; ${Object.values(couverture.base_entiere.formations).reduce((a, b) => a + b, 0)} formations dans la base, ${couverture.trames_reelles.occurrences} cartes des trames réelles (${couverture.trames_reelles.distinctes} formations distinctes).`, "")
out.push(`Compte : ${ECRANS.length} écrans, ${lignes.length} textes et aria-labels, ${TEXTES.length} déclarations, ${Object.keys(CLASSES).length} classes.`, "")

out.push("## Écrans", "", "| Écran (fichier) | Route | Zone | Textes |", "|---|---|---|---|")
for (const e of ECRANS) {
  const b = canvas.boards[e.fichier]
  out.push(`| ${esc(b.title ?? e.fichier)}<br>\`${e.fichier}\` (${nomsPages[b.page] ?? b.page}) | ${e.route} | \`${e.racine}\` | ${lignes.filter((l) => l.ecran === e.fichier).length} |`)
}
out.push("")

out.push("## Sources", "", "| Source | État | Origine | Couverture, base entière | Couverture, cartes des trames réelles | Manque |", "|---|---|---|---|---|---|")
for (const [k, v] of Object.entries(SOURCES)) {
  const cb = (v.couverture ?? []).map((c) => `${c} : ${chiffre(couverture.base_entiere, c)}`).join("<br>")
  const ct = (v.couverture ?? []).map((c) => `${c} : ${chiffre(couverture.trames_reelles, c)}`).join("<br>")
  out.push(`| \`${k}\` | ${v.etat} | ${esc(v.origine)} | ${cb || "-"} | ${ct || "-"} | ${v.manque ? `\`${v.manque}\`` : "-"} |`)
}
out.push("")

out.push("## Textes par écran", "")
for (const e of ECRANS) {
  out.push(`### ${e.fichier}`, "", "| Texte de l'atelier | Déclaration | Source | Composant | Règle |", "|---|---|---|---|---|")
  for (const l of lignes.filter((x) => x.ecran === e.fichier)) {
    const comp = CLASSES[[...l.decl.dans.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]).find((c) => c in CLASSES)] ?? "-"
    out.push(`| ${l.aria ? "(aria) " : ""}${esc(l.texte)} | ${l.decl.id} | \`${l.decl.source}\` | ${comp} | ${esc(l.decl.regle ?? "")} |`)
  }
  out.push("")
}

out.push("## Composants", "", "| Composant | Description | Classes |", "|---|---|---|")
for (const [k, v] of Object.entries(COMPOSANTS))
  out.push(`| ${k} | ${esc(v)} | ${Object.entries(CLASSES).filter(([, c]) => c === k).map(([c]) => `.${c}`).join(" ")} |`)
out.push("")

out.push("## Manques", "", "| Manque | Description | Sources | Textes touchés |", "|---|---|---|---|")
for (const [k, v] of Object.entries(MANQUES)) {
  const srcs = Object.entries(SOURCES).filter(([, s]) => s.manque === k).map(([s]) => s)
  const n = lignes.filter((l) => srcs.includes(l.decl.source)).length
  out.push(`| \`${k}\` | ${esc(v)} | ${srcs.map((s) => `\`${s}\``).join(", ")} | ${n} |`)
}
out.push("")

const texte = out.join("\n")
if (process.argv.includes("--verifier")) {
  const actuel = existsSync(sortie) ? readFileSync(sortie, "utf8") : ""
  if (actuel !== texte) {
    console.error("carte-lot2 : CARTE-lot2.md périmé (relancer sans --verifier)")
    process.exit(1)
  }
  console.log("carte-lot2 : à jour")
} else {
  writeFileSync(sortie, texte)
  console.log(`carte-lot2 : ${lignes.length} textes, ${ECRANS.length} écrans -> ${sortie}`)
}
