import type { NarrativeResponse } from "@/lib/api/narrative-schemas"
import { parseMarkdownLink } from "@/lib/api/narrative-parse"

/**
 * Construit un resolveur code source -> url a partir d'une reponse narrative.
 *
 * En PROD, le mapping viendra du champ `sources` de la reponse (urls reelles des
 * fiches). Tant qu'il n'est pas branche, on derive un best-effort depuis les
 * urls des pistes et des options de table : on associe chaque code source aux
 * urls presentes dans le meme bloc. C'est un placeholder honnete pour la preview
 * (les chips deviennent cliquables vers une fiche pertinente du bloc), pas une
 * resolution exacte code->fiche.
 *
 * Strategie : on prend la PREMIERE url rencontree dans un bloc qui cite ce code.
 * Si aucune url n'est associable, le resolveur renvoie null (chip non cliquable).
 */
export function buildSourceResolver(
  narrative: NarrativeResponse,
): (code: string) => string | null {
  const map = new Map<string, string>()

  const register = (codes: string[] | undefined, url: string | null) => {
    if (!url || !codes) return
    for (const raw of codes) {
      const code = raw.toUpperCase()
      if (!map.has(code)) map.set(code, url)
    }
  }

  for (const block of narrative.blocks ?? []) {
    // Pistes : url directe ou encodee dans le titre markdown.
    for (const piste of block.items ?? []) {
      const url = piste.url ?? parseMarkdownLink(piste.titre).url
      register(piste.sources, url)
    }
    // Table : urls des options reliees aux sources des criteres.
    if (block.table) {
      const optionUrls = block.table.options
        .map((opt) => parseMarkdownLink(opt).url)
        .filter((u): u is string => u !== null)
      const firstUrl = optionUrls[0] ?? null
      for (const crit of block.table.criteria) {
        register(crit.sources, firstUrl)
      }
    }
    // Sources de bloc : on les relie a la premiere url de piste du bloc.
    const firstPisteUrl =
      block.items?.map((p) => p.url ?? parseMarkdownLink(p.titre).url).find(Boolean) ??
      null
    register(block.sources, firstPisteUrl)
  }

  return (code: string) => map.get(code.toUpperCase()) ?? null
}
