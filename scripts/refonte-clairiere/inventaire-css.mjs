#!/usr/bin/env node
// Produit docs/refonte-clairiere/CSS-INVENTAIRE.md : ce que l'atelier définit (clairiere.css)
// et ce que ses écrans retenus portent en ligne (attributs style), mesuré sur les fichiers.
// Sert de table de correspondance pour la traduction (TRADUCTION-CSS.md) : aucune valeur
// n'y est retapée, tout est extrait des fichiers de docs/refonte-clairiere/atelier/.
//
// Échoue si aucune classe ou aucun écran retenu n'est trouvé (un inventaire vide n'est pas un succès).
// Usage : node scripts/refonte-clairiere/inventaire-css.mjs [--verifier]
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..");
const atelier = join(racine, "docs/refonte-clairiere/atelier");
const sortie = join(racine, "docs/refonte-clairiere/CSS-INVENTAIRE.md");

const canvas = JSON.parse(readFileSync(join(atelier, "canvas.json"), "utf8"));
const css = readFileSync(join(atelier, "clairiere.css"), "utf8");
const retenus = canvas.order.filter((f) => canvas.boards[f].page !== "explorations");
const explorations = canvas.order.filter((f) => canvas.boards[f].page === "explorations");

const corps = (f) => {
  const s = readFileSync(join(atelier, f), "utf8");
  const m = s.match(/<\/helmet>([\s\S]*?)<\/x-dc>/);
  if (!m) throw new Error(`corps introuvable : ${f}`);
  return m[1];
};
const classesDe = (html) => new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).filter(Boolean)));

// Jetons :root (premier bloc).
const root = css.match(/:root\{([\s\S]*?)\}/)[1];
const jetons = [...root.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]);

// Sections : commentaires de tête, et classes définies dans chaque section.
const lignes = css.split("\n");
const sections = [];
let cur = { titre: "(avant la première section)", ligne: 1, texte: "" };
lignes.forEach((l, i) => {
  const t = l.match(/^\/\*\s*(?:-+\s*)?(.*?)\s*(?:-+\s*)?\*\/\s*$/);
  if (t) {
    sections.push(cur);
    cur = { titre: t[1], ligne: i + 1, texte: "" };
  } else cur.texte += l + "\n";
});
sections.push(cur);
const classesDefinies = (txt) => new Set([...txt.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]));

// Usage par écran.
const usage = new Map(); // classe -> nombre d'écrans retenus
const usageExplo = new Set();
const signatures = new Map(); // style -> Set(écrans)
for (const f of retenus) {
  const c = corps(f);
  for (const k of classesDe(c)) usage.set(k, (usage.get(k) || 0) + 1);
  for (const m of c.matchAll(/style="([^"]*)"/g)) {
    if (!signatures.has(m[1])) signatures.set(m[1], new Set());
    signatures.get(m[1]).add(f);
  }
}
for (const f of explorations) for (const k of classesDe(corps(f))) usageExplo.add(k);

const toutes = classesDefinies(css);
if (!toutes.size || !retenus.length) {
  console.error("inventaire-css.mjs : inventaire vide, rien n'est écrit.");
  process.exit(1);
}
const hexRoot = new Set([...css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toUpperCase()));
const hexEnLigne = new Map(); // couleur absente de clairiere.css -> Set(écrans)
for (const [st, fs] of signatures) {
  for (const h of st.match(/#[0-9a-fA-F]{3,8}\b/g) || []) {
    const H = h.toUpperCase();
    if (hexRoot.has(H)) continue;
    if (!hexEnLigne.has(H)) hexEnLigne.set(H, new Set());
    for (const f of fs) hexEnLigne.get(H).add(f);
  }
}
let nbAttributs = 0;
for (const f of retenus) nbAttributs += [...corps(f).matchAll(/style="/g)].length;

const L = [];
L.push("# Inventaire CSS de l'atelier Clairière");
L.push("");
L.push("Fichier PRODUIT par `node scripts/refonte-clairiere/inventaire-css.mjs` à partir de");
L.push("`docs/refonte-clairiere/atelier/` : ne pas l'éditer à la main.");
L.push("");
L.push(`- clairiere.css : ${lignes.length} lignes, ${Buffer.byteLength(css)} octets, ${toutes.size} classes définies, ${jetons.length} jetons dans :root.`);
L.push(`- ${retenus.length} écrans retenus : ${nbAttributs} attributs style en ligne, ${signatures.size} combinaisons distinctes.`);
const parAucun = [...toutes].filter((k) => !usage.has(k) && !usageExplo.has(k)).sort();
const parExplo = [...toutes].filter((k) => !usage.has(k) && usageExplo.has(k)).sort();
L.push(`- Classes utilisées par au moins un écran retenu : ${[...toutes].filter((k) => usage.has(k)).length}.`);
L.push(`- Classes utilisées seulement par les explorations : ${parExplo.map((k) => "`" + k + "`").join(", ") || "aucune"}.`);
L.push(`- Classes utilisées par aucun écran : ${parAucun.map((k) => "`" + k + "`").join(", ") || "aucune"}.`);
const nonDef = [...usage.keys()].filter((k) => !toutes.has(k)).sort();
L.push(`- Classes portées par un écran retenu mais définies nulle part : ${nonDef.map((k) => "`" + k + "`").join(", ") || "aucune"}.`);
L.push("");
L.push("## Jetons :root");
L.push("");
L.push("| Jeton | Valeur |");
L.push("|---|---|");
for (const [k, v] of jetons) L.push(`| \`${k}\` | \`${v.replaceAll("|", "\\|")}\` |`);
L.push("");
L.push("## Couleurs en ligne absentes de clairiere.css");
L.push("");
L.push("| Couleur | Écrans retenus |");
L.push("|---|---|");
for (const [h, fs] of [...hexEnLigne].sort((a, b) => b[1].size - a[1].size)) L.push(`| \`${h}\` | ${fs.size} |`);
L.push("");
L.push("## Sections de clairiere.css et classes");
L.push("");
L.push("Nombre d'écrans retenus qui portent chaque classe entre parenthèses ; 0 = non utilisée par les retenus.");
L.push("");
for (const s of sections) {
  const ks = [...classesDefinies(s.texte)].sort();
  if (!ks.length) continue;
  L.push(`- l.${s.ligne} ${s.titre} : ${ks.map((k) => `\`${k}\` (${usage.get(k) || 0})`).join(", ")}`);
}
L.push("");
L.push("## Styles en ligne portés par au moins 3 écrans retenus");
L.push("");
L.push("| Écrans | Déclarations |");
L.push("|---|---|");
for (const [st, fs] of [...signatures].filter(([, fs]) => fs.size >= 3).sort((a, b) => b[1].size - a[1].size))
  L.push(`| ${fs.size} | \`${st.replaceAll("|", "\\|")}\` |`);
L.push("");

const texte = L.join("\n");
if (process.argv.includes("--verifier")) {
  if (!existsSync(sortie) || readFileSync(sortie, "utf8") !== texte) {
    console.error("inventaire-css.mjs --verifier : CSS-INVENTAIRE.md est périmé.");
    process.exit(1);
  }
  console.log("inventaire-css.mjs --verifier : à jour.");
} else {
  writeFileSync(sortie, texte);
  console.log(`inventaire-css.mjs : CSS-INVENTAIRE.md écrit (${toutes.size} classes, ${signatures.size} combinaisons en ligne).`);
}
