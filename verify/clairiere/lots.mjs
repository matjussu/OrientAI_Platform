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
  const ecarts = fusionner(fichiersParLot("ecarts-acceptes", "json", dossier).map((n) => lireJson(dossier, n)))
  return appliquerCommuns(ecarts, lireManifestes(dossier), dossier)
}

/**
 * Écarts communs (ecarts-communs*.json) : une décision qui touche toute une famille d'écrans (le téléphone bord à bord,
 * ordre 2026-10-16-2115) est déclarée une fois, pour chaque écran des manifestes dont le fichier correspond au motif.
 * Sa dérivation est fusionnée dans celle de l'écran, avant les dérivations propres à l'écran pour une même opération ;
 * `cadre_atelier` passe à la spec la garde à mesurer sur la page servie. L'écran garde le reste de sa déclaration. Un
 * motif qui ne touche aucun écran est une erreur (déclaration fausse).
 */
function appliquerCommuns(ecarts, manifeste, dossier) {
  // ecarts-communs-decor.json est écrit par scripts/refonte-clairiere/decor-precalcule.mjs (étape 2a) ; une clé présente
  // dans deux fichiers est refusée.
  // ecarts-communs.json d'abord : pour une même opération, ses déclarations passent avant celles des fichiers écrits.
  const fichiers = readdirSync(dossier).filter((f) => /^ecarts-communs(-[a-z]+)?\.json$/.test(f)).sort((x, y) => (x === "ecarts-communs.json" ? -1 : y === "ecarts-communs.json" ? 1 : x.localeCompare(y)))
  const tous = {}
  for (const f of fichiers) {
    for (const [cle, commun] of Object.entries(JSON.parse(readFileSync(join(dossier, f), "utf8")))) {
      if (cle.startsWith("_")) continue
      if (cle in tous) throw new Error(`${f} : écart commun ${cle} déjà déclaré`)
      tous[cle] = commun
    }
  }
  const ecrans = Object.values(manifeste).map((m) => m.ecran)
  for (const [cle, commun] of Object.entries(tous)) {
    const motif = new RegExp(commun.motif)
    const touches = ecrans.filter((e) => motif.test(e))
    if (!touches.length) throw new Error(`écart commun ${cle} : ne touche aucun écran (${commun.motif})`)
    for (const e of touches) {
      const propre = ecarts[e] ?? {}
      const fusion = { ...propre, communs: [...(propre.communs ?? []), cle] }
      if (commun.derivation) {
        const derivation = { ...(propre.derivation ?? {}) }
        for (const [op, valeur] of Object.entries(commun.derivation)) {
          // temoin_trop (derivation.verif.mjs) est un sélecteur, pas une liste : celui de l'écran l'emporte.
          if (op === "temoin_trop") derivation[op] = derivation[op] ?? valeur
          else derivation[op] = [...valeur, ...(derivation[op] ?? [])]
        }
        fusion.derivation = derivation
      }
      if (commun.cadre_atelier) fusion.cadre_atelier = { cle, garde: commun.garde }
      // `retrait_site` (mention IA, 20/10) : élément du site absent de l'atelier, mesuré puis retiré par la spec.
      if (commun.retrait_site) fusion.retrait_site = [...(propre.retrait_site ?? []), { cle, ...commun.retrait_site }]
      ecarts[e] = fusion
    }
  }
  return ecarts
}

export async function lireEtats(dossier = ici) {
  const sources = []
  for (const n of fichiersParLot("etats", "mjs", dossier)) sources.push([n, (await import(pathToFileURL(join(dossier, n)).href)).ETATS])
  return fusionner(sources)
}
