#!/usr/bin/env node
// Les textes légaux (Markdown, src/lib/legal/textes/) en module TypeScript : Next ne lit pas un .md sans chargeur, et en ajouter un
// toucherait la configuration du build. Source : les textes publiables validés par Matteo le 10/11 (14937 à 14945),
// _orientai-ref/pages-legales-2026-11-09/publiable/, recopiés à l'octet.
// Version : l'empreinte du texte (12 premiers caractères du sha256). Les textes publiables n'ont plus de ligne « Version » (demande de
// Matteo, 10/11) : un texte changé change de version, sans rien à tenir à jour. Un texte qui garde une marque de brouillon est refusé.
// Usage : node scripts/legal/textes.mjs ; confirmation.test.ts rougit si le module n'est plus à jour.
import { createHash } from "node:crypto"
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

/** Ce qu'un texte publié ne contient jamais : l'en-tête des brouillons, les crochets à compléter, les notes pour l'avis. */
const BROUILLON = /BROUILLON|NON VALIDÉ|\[À COMPLÉTER|\[Note|\[réf\./

const dossier = join(process.cwd(), "src/lib/legal/textes")
const textes = {}
for (const f of readdirSync(dossier).filter((n) => n.endsWith(".md")).sort()) {
  const md = readFileSync(join(dossier, f), "utf8")
  const reste = BROUILLON.exec(md)
  if (reste) throw new Error(`${f} : marque de brouillon « ${reste[0]} » (ligne ${md.slice(0, reste.index).split("\n").length}), texte refusé`)
  textes[f.replace(/\.md$/, "")] = { version: createHash("sha256").update(md).digest("hex").slice(0, 12), md }
}
writeFileSync(
  join(process.cwd(), "src/lib/legal/textes.gen.ts"),
  `// Généré par scripts/legal/textes.mjs depuis src/lib/legal/textes/*.md. Ne pas modifier à la main.\nexport const TEXTES = ${JSON.stringify(textes, null, 2)} as const\n`,
)
console.log(Object.entries(textes).map(([k, v]) => `${k} ${v.version}`).join("\n"))
