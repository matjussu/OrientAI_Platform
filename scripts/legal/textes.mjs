#!/usr/bin/env node
// Les textes légaux (Markdown, src/lib/legal/textes/) en module TypeScript : Next ne lit pas un .md sans chargeur, et en ajouter un
// toucherait la configuration du build. Source : les textes de Jarvis (_orientai-ref/pages-legales-2026-11-09/), recopiés à l'octet.
// Version : la date du texte et son empreinte (12 premiers caractères du sha256) : un texte changé change de version, sans rien à tenir à jour.
// Usage : node scripts/legal/textes.mjs ; légal.test.ts rougit si le module n'est plus à jour.
import { createHash } from "node:crypto"
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
/** La date du texte : « BROUILLON v2 du 09/11/2026 » (brouillons) ou « Version du 9 novembre 2026. » (texte publiable du 09/11). */
function dateDuTexte(md) {
  const b = md.match(/BROUILLON v\d+ du (\d{2})\/(\d{2})\/(\d{4})/)
  if (b) return `${b[3]}-${b[2]}-${b[1]}`
  const v = md.match(/^Version du (\d{1,2}) ([a-zéû]+) (\d{4})\./m)
  const m = v ? MOIS.indexOf(v[2]) + 1 : 0
  return m ? `${v[3]}-${String(m).padStart(2, "0")}-${v[1].padStart(2, "0")}` : null
}

const dossier = join(process.cwd(), "src/lib/legal/textes")
const textes = {}
for (const f of readdirSync(dossier).filter((n) => n.endsWith(".md")).sort()) {
  const md = readFileSync(join(dossier, f), "utf8")
  const empreinte = createHash("sha256").update(md).digest("hex").slice(0, 12)
  textes[f.replace(/\.md$/, "")] = { version: `${dateDuTexte(md) ?? "sans-date"}-${empreinte}`, md }
}
writeFileSync(
  join(process.cwd(), "src/lib/legal/textes.gen.ts"),
  `// Généré par scripts/legal/textes.mjs depuis src/lib/legal/textes/*.md. Ne pas modifier à la main.\nexport const TEXTES = ${JSON.stringify(textes, null, 2)} as const\n`,
)
console.log(Object.entries(textes).map(([k, v]) => `${k} ${v.version}`).join("\n"))
