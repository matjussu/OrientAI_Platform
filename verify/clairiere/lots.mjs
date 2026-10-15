/**
 * Fichiers du harnais par lot (convention du 15/10, accord Jarvis) : les lots 1 et 3 avancent en parallèle
 * et ajoutaient leurs écrans aux mêmes fichiers, d'où un conflit garanti au second merge. Chaque lot a
 * donc ses propres fichiers, fusionnés ici :
 *   references.json        + references-lot<N>.json        manifestes des références de l'atelier
 *   etats.mjs              + etats-lot<N>.mjs              états du site, écran par écran
 *   ecarts-acceptes.json   + ecarts-acceptes-lot<N>.json   écarts acceptés, avec leur accord daté
 * Les fichiers sans suffixe sont ceux du lot 0. Un écran déclaré dans deux fichiers est une erreur : la
 * fusion refuse plutôt que de laisser le dernier lu gagner sans rien dire.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

export const ici = dirname(fileURLToPath(import.meta.url))

/** Fichiers `<base>.<ext>` puis `<base>-lot<N>.<ext>` du dossier, dans l'ordre des lots. */
export function fichiersParLot(base, ext, dossier = ici) {
  const motif = new RegExp(`^${base}-lot(\\d+)\\.${ext}$`)
  const lots = readdirSync(dossier)
    .map((n) => [n, n.match(motif)])
    .filter(([, m]) => m)
    .sort((a, b) => Number(a[1][1]) - Number(b[1][1]))
    .map(([n]) => n)
  return [...(existsSync(join(dossier, `${base}.${ext}`)) ? [`${base}.${ext}`] : []), ...lots]
}

function fusionner(sources) {
  const tout = {}
  const origine = {}
  for (const [fichier, objet] of sources) {
    for (const [cle, valeur] of Object.entries(objet)) {
      if (cle.startsWith("_")) continue // commentaires (« _lire »)
      if (cle in tout) throw new Error(`${cle} est déclaré dans ${origine[cle]} et dans ${fichier}`)
      tout[cle] = valeur
      origine[cle] = fichier
    }
  }
  return tout
}

const lireJson = (dossier, n) => [n, JSON.parse(readFileSync(join(dossier, n), "utf8"))]

export function lireManifestes(dossier = ici) {
  return fusionner(fichiersParLot("references", "json", dossier).map((n) => lireJson(dossier, n)))
}

export function lireEcartsAcceptes(dossier = ici) {
  return fusionner(fichiersParLot("ecarts-acceptes", "json", dossier).map((n) => lireJson(dossier, n)))
}

export async function lireEtats(dossier = ici) {
  const sources = []
  for (const n of fichiersParLot("etats", "mjs", dossier)) sources.push([n, (await import(pathToFileURL(join(dossier, n)).href)).ETATS])
  return fusionner(sources)
}
