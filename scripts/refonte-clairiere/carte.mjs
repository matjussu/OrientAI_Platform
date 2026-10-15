#!/usr/bin/env node
// Produit docs/refonte-clairiere/CARTE.md à partir de l'atelier (canvas.json) et des
// annotations (docs/refonte-clairiere/annotations.mjs).
//
// Les identifiants des écrans (fichier, page, titre, taille, ordre) sont lus dans
// canvas.json, jamais recopiés. Le script échoue (code 1, rien n'est écrit) si :
//   - un écran retenu n'a pas d'entrée dans ECRANS, ou une entrée ne correspond à aucun écran ;
//   - une page retenue n'a pas de défaut dans PAGES ;
//   - une source ou un manque cité n'est pas défini ;
//   - un fichier cité par canvas.json n'existe pas dans atelier/ ;
//   - aucun écran n'est retenu (une carte vide n'est pas un succès).
//
// Usage : node scripts/refonte-clairiere/carte.mjs [--verifier]
//   --verifier : n'écrit rien, échoue si CARTE.md diffère de ce que le script produirait.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..");
const dossier = join(racine, "docs/refonte-clairiere");
const atelier = join(dossier, "atelier");
const sortie = join(dossier, "CARTE.md");

const canvas = JSON.parse(readFileSync(join(atelier, "canvas.json"), "utf8"));
const { SOURCES, MANQUES, PAGES, ECRANS } = await import(pathToFileURL(join(dossier, "annotations.mjs")).href);

const erreurs = [];
const nomsPages = Object.fromEntries(canvas.pages.map((p) => [p.id, p.name]));
const ordre = canvas.order;
const boards = canvas.boards;

for (const f of Object.keys(boards)) if (!ordre.includes(f)) erreurs.push(`écran hors de canvas.order : ${f}`);
for (const f of ordre) if (!existsSync(join(atelier, f))) erreurs.push(`fichier absent de atelier/ : ${f}`);

const retenus = ordre.filter((f) => boards[f].page !== "explorations");
const explorations = ordre.filter((f) => boards[f].page === "explorations");
if (retenus.length === 0) erreurs.push("aucun écran retenu dans canvas.json");

for (const f of retenus) if (!(f in ECRANS)) erreurs.push(`écran retenu sans annotation : ${f}`);
for (const f of Object.keys(ECRANS)) if (!retenus.includes(f)) erreurs.push(`annotation sans écran retenu : ${f}`);
for (const id of new Set(retenus.map((f) => boards[f].page))) if (!(id in PAGES)) erreurs.push(`page sans défaut : ${id}`);

// Fusion page + écran.
const fusion = (f) => {
  const p = PAGES[boards[f].page] || {};
  const e = ECRANS[f] || {};
  const uniq = (a) => [...new Set(a)];
  return {
    route: e.route || p.route,
    lot: e.lot || p.lot,
    composants: uniq([...(p.composants || []), ...(e.composants || [])]),
    donnees: uniq([...(p.donnees || []), ...(e.donnees || [])]),
    manques: uniq([...(p.manques || []), ...(e.manques || [])]),
  };
};
for (const f of retenus) {
  const a = fusion(f);
  for (const s of a.donnees) if (!(s in SOURCES)) erreurs.push(`${f} : source inconnue « ${s} »`);
  for (const m of a.manques) if (!(m in MANQUES)) erreurs.push(`${f} : manque inconnu « ${m} »`);
  if (!a.route || !a.lot) erreurs.push(`${f} : route ou lot manquant`);
}

if (erreurs.length) {
  console.error(`carte.mjs : ${erreurs.length} erreur(s), rien n'est écrit.`);
  for (const e of erreurs) console.error("  - " + e);
  process.exit(1);
}

// Numéro d'écran : tête du titre (« 1.1 », « 8.1 bis »), lue dans canvas.json.
const numero = (titre) => (titre.match(/^(\d+\.\d+(?: bis)?)/) || [, ""])[1];
const appareil = (b) => (b.w === 390 ? "téléphone" : b.w === 1280 ? "ordinateur" : `${b.w}x${b.h}`);
const esc = (s) => String(s).replaceAll("|", "\\|");

const L = [];
L.push("# Carte de la refonte Clairière");
L.push("");
L.push("Fichier PRODUIT par `node scripts/refonte-clairiere/carte.mjs` : ne pas l'éditer à la main. Les identifiants");
L.push("viennent de `docs/refonte-clairiere/atelier/canvas.json` (copie de la sauvegarde du 15/10, atelier version 116),");
L.push("les annotations de `docs/refonte-clairiere/annotations.mjs`. `--verifier` échoue si ce fichier est périmé.");
L.push("");
const parPage = {};
for (const f of retenus) (parPage[boards[f].page] ||= []).push(f);
L.push(`Compte : ${retenus.length} écrans retenus sur ${Object.keys(parPage).length} pages, ${explorations.length} explorations archivées (non implémentées), ${ordre.length} fichiers au total.`);
L.push("");
L.push("| Page | Écrans | Lots |");
L.push("|---|---|---|");
for (const [id, fs] of Object.entries(parPage)) {
  const lots = [...new Set(fs.map((f) => fusion(f).lot))].join(" ; ");
  L.push(`| ${esc(nomsPages[id])} | ${fs.length} | ${esc(lots)} |`);
}
L.push("");
const parLot = {};
for (const f of retenus) {
  const m = fusion(f).lot.match(/^\d/);
  const l = m ? `lot ${m[0]}` : fusion(f).lot;
  parLot[l] = (parLot[l] || 0) + 1;
}
L.push("Écrans par lot (premier lot cité) : " + Object.entries(parLot).sort().map(([l, n]) => `${l} : ${n}`).join(", ") + ".");
L.push("");

for (const [id, fs] of Object.entries(parPage)) {
  L.push(`## ${nomsPages[id]}`);
  L.push("");
  L.push("| N° | Écran (fichier) | Artboard | Route | Lot |");
  L.push("|---|---|---|---|---|");
  for (const f of fs) {
    const b = boards[f];
    const a = fusion(f);
    L.push(`| ${numero(b.title)} | ${esc(b.title)}<br>\`${f}\` | ${b.w}x${b.h} (${appareil(b)}) | ${esc(a.route)} | ${esc(a.lot)} |`);
  }
  L.push("");
  for (const f of fs) {
    const b = boards[f];
    const a = fusion(f);
    L.push(`### ${esc(b.title)}`);
    L.push("");
    L.push(`- Composants : ${a.composants.map(esc).join(" ; ")}`);
    L.push(`- Données : ${a.donnees.map((s) => `\`${s}\``).join(", ")}`);
    L.push(`- Manques : ${a.manques.length ? a.manques.map((m) => `\`${m}\``).join(", ") : "aucun relevé"}`);
    L.push("");
  }
}

L.push("## Sources de données");
L.push("");
for (const [k, v] of Object.entries(SOURCES)) L.push(`- \`${k}\` : ${v}`);
L.push("");
L.push("## Manques relevés");
L.push("");
L.push("Préfixe M = côté moteur (OrientIA), S = côté site ou atelier.");
L.push("");
for (const [k, v] of Object.entries(MANQUES)) {
  const n = retenus.filter((f) => fusion(f).manques.includes(k)).length;
  L.push(`- \`${k}\` (${n} écran${n > 1 ? "s" : ""}) : ${v}`);
}
L.push("");
L.push("## Explorations archivées (non implémentées)");
L.push("");
L.push("| Écran (fichier) | Artboard |");
L.push("|---|---|");
for (const f of explorations) L.push(`| ${esc(boards[f].title)}<br>\`${f}\` | ${boards[f].w}x${boards[f].h} |`);
L.push("");

const texte = L.join("\n");
if (process.argv.includes("--verifier")) {
  const actuel = existsSync(sortie) ? readFileSync(sortie, "utf8") : "";
  if (actuel !== texte) {
    console.error("carte.mjs --verifier : CARTE.md est périmé, relancer le script.");
    process.exit(1);
  }
  console.log(`carte.mjs --verifier : CARTE.md à jour (${retenus.length} écrans retenus, ${explorations.length} explorations).`);
} else {
  writeFileSync(sortie, texte);
  console.log(`carte.mjs : CARTE.md écrit (${retenus.length} écrans retenus, ${explorations.length} explorations).`);
}
