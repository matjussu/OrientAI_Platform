import type { NarrativeResponse } from "@/lib/api/narrative-schemas"
import { parseMarkdownLink } from "@/lib/api/narrative-parse"

/**
 * Construit un resolveur code source -> url a partir d'une reponse narrative.
 *
 * SOURCE DE VERITE : le champ top-level `sources` de la reponse (map autoritaire
 * ref -> {label, url}). Le backend a deja resolu chaque ref `S1`..`SN` vers SA
 * fiche reelle. Le resolveur ne fait que lire ce map :
 *   - url presente  -> chip cliquable vers la vraie fiche
 *   - url == null   -> chip NON cliquable (pas de vraie fiche : RNCP / MonMaster
 *     n'en ont souvent pas). Jamais de href creux ni de lien de recherche.
 *
 * Fallback best-effort (reponses anciennes SANS le champ `sources`, ou ref
 * absente du map) : on derive depuis les urls des pistes / options du bloc qui
 * cite le code. C'est un filet defensif, pas le chemin nominal. Si rien n'est
 * associable, le resolveur renvoie null (chip non cliquable).
 */
export function buildSourceResolver(
  narrative: NarrativeResponse,
): (code: string) => string | null {
  // 1. Map autoritaire : ref normalisee -> url|null. Une entree presente dans
  //    le map (meme avec url null) est faisant autorite : on NE retombe PAS sur
  //    le best-effort pour elle (un null voulu reste un null).
  const authoritative = new Map<string, string | null>()
  for (const src of narrative.sources ?? []) {
    if (!src?.ref) continue
    authoritative.set(src.ref.toUpperCase(), src.url ?? null)
  }

  // 2. Filet best-effort pour les codes ABSENTS du map autoritaire.
  const fallback = new Map<string, string>()
  const register = (codes: string[] | undefined, url: string | null) => {
    if (!url || !codes) return
    for (const raw of codes) {
      const code = raw.toUpperCase()
      if (!fallback.has(code)) fallback.set(code, url)
    }
  }

  for (const block of narrative.blocks ?? []) {
    for (const piste of block.items ?? []) {
      const url = piste.url ?? parseMarkdownLink(piste.titre).url
      register(piste.sources, url)
    }
    if (block.table) {
      const firstUrl =
        block.table.options
          .map((opt) => parseMarkdownLink(opt).url)
          .find((u): u is string => u !== null) ?? null
      for (const crit of block.table.criteria) {
        register(crit.sources, firstUrl)
      }
    }
    const firstPisteUrl =
      block.items?.map((p) => p.url ?? parseMarkdownLink(p.titre).url).find(Boolean) ??
      null
    register(block.sources, firstPisteUrl)
  }

  return (code: string) => {
    const key = code.toUpperCase()
    // Le map autoritaire tranche, y compris pour un null voulu.
    if (authoritative.has(key)) return authoritative.get(key) ?? null
    // Code hors map (reponse ancienne) : filet best-effort.
    return fallback.get(key) ?? null
  }
}
