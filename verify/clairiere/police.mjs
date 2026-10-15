/**
 * Police servie en local aux deux bouts de la comparaison (PROPOSITION.md §2, risque mesuré du 15/10 :
 * 1 passage sur 5 avec des écarts de glyphes, supposé dû à la police chargée par le réseau). Les
 * références de l'atelier demandent Google Fonts : la feuille et les fichiers sont rendus depuis
 * verify/clairiere/police/google-fonts.css et public/fonts/atkinson-hyperlegible-next/, les mêmes que
 * sert le site. Une requête de police non servie fait échouer le rendu.
 */
import { readFileSync, existsSync } from "node:fs"
import { basename, dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..")

export async function servirPoliceLocale(page) {
  const manquantes = []
  await page.route("https://fonts.googleapis.com/**", (r) =>
    r.fulfill({ contentType: "text/css", body: readFileSync(join(racine, "verify/clairiere/police/google-fonts.css"), "utf8") }),
  )
  await page.route("https://fonts.gstatic.com/**", (r) => {
    const f = join(racine, "public/fonts/atkinson-hyperlegible-next", basename(new URL(r.request().url()).pathname))
    if (!existsSync(f)) {
      manquantes.push(r.request().url())
      return r.abort()
    }
    return r.fulfill({ contentType: "font/woff2", body: readFileSync(f) })
  })
  return manquantes
}
