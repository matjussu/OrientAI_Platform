/**
 * Helpers de parsing defensif pour le rendu du mode recit OrientIA.
 *
 * Le contrat NarrativeResponse reste tel quel (le backend ne change pas) : c'est
 * le FRONT qui extrait. Trois besoins recurrents :
 *   1. Une cellule / un titre d'option PEUT contenir un lien markdown
 *      `[label](url)` -> on extrait titre + url propres.
 *   2. Les valeurs et les markdown contiennent des marqueurs source inline
 *      `[source S8]` ou `[S8]` -> on les sort du texte pour les rendre en chips.
 *   3. Les valeurs salaire / taux d'emploi (`2 370 EUR`, `74,7 %`) doivent
 *      etre reperees pour un traitement stat callout proeminent.
 *
 * Tout est pur, sans dependance React, donc testable isolement.
 */

/** Lien markdown extrait d'un texte : titre lisible + url eventuelle. */
export interface ParsedLink {
  /** Le libelle nettoye (sans la syntaxe markdown ni les marqueurs source). */
  label: string
  /** L'url si un lien markdown bien forme a ete trouve, sinon null. */
  url: string | null
}

/** Premier lien markdown `[label](url)` du texte. */
const MARKDOWN_LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/

/** Marqueurs source inline : `[source S8]`, `[Source S8]`, `[S8]`. */
const SOURCE_MARKER_RE = /\[\s*(?:sources?\s*)?(S\d+)\s*\]/gi

/**
 * Extrait titre + url depuis une chaine qui PEUT etre un lien markdown.
 * Si pas de lien markdown, retourne le texte brut nettoye comme label, url null.
 *
 * Exemples :
 *   "[BUT GEA](https://...)"        -> { label: "BUT GEA", url: "https://..." }
 *   "BTS Comptabilite-Gestion"      -> { label: "BTS Comptabilite-Gestion", url: null }
 */
export function parseMarkdownLink(raw: string): ParsedLink {
  const trimmed = raw.trim()
  const match = trimmed.match(MARKDOWN_LINK_RE)
  if (match) {
    return { label: cleanInlineMarkup(match[1]), url: match[2] }
  }
  return { label: cleanInlineMarkup(trimmed), url: null }
}

/**
 * Sort les marqueurs source `[source SX]` d'un texte.
 * Retourne le texte nettoye + la liste ordonnee, dedupliquee, des codes sources.
 */
export function extractSourceMarkers(raw: string): {
  text: string
  sources: string[]
} {
  const sources: string[] = []
  const text = raw.replace(SOURCE_MARKER_RE, (_full, code: string) => {
    const upper = code.toUpperCase()
    if (!sources.includes(upper)) sources.push(upper)
    return ""
  })
  return { text: collapseSpaces(text), sources }
}

/**
 * Fusionne des codes sources venant de plusieurs origines (champ `sources` du
 * bloc/piste + marqueurs inline), dedupliques, ordre stable.
 */
export function mergeSources(...lists: Array<string[] | undefined>): string[] {
  const out: string[] = []
  for (const list of lists) {
    if (!list) continue
    for (const code of list) {
      const upper = code.toUpperCase()
      if (!out.includes(upper)) out.push(upper)
    }
  }
  return out
}

/**
 * Detection d'une valeur "indisponible" cote pipeline. Le backend renvoie une
 * formule fixe quand il n'a pas la donnee dans ses sources : on la traite comme
 * une reserve visuelle (muted) plutot que comme une vraie valeur.
 */
export function isUnavailableValue(raw: string): boolean {
  return /information non disponible/i.test(raw)
}

/** Categorie de statistique mise en avant (callout). */
export type StatKind = "salary" | "employment" | "selectivity" | null

/**
 * Repere si une valeur (cellule de table ou fragment de markdown) porte une
 * statistique cle (salaire, taux d'emploi/insertion, selectivite) a mettre en
 * avant. Ne sert qu'au TRAITEMENT visuel, pas a alterer la donnee.
 */
export function detectStatKind(label: string, value: string): StatKind {
  const hay = `${label} ${value}`.toLowerCase()
  if (isUnavailableValue(value)) return null
  if (/(salaire|remuneration|net\/mois|eur|€)/.test(hay) && /\d/.test(value)) {
    return "salary"
  }
  if (/(insertion|emploi|taux d'emploi)/.test(hay) && /%/.test(value)) {
    return "employment"
  }
  if (/(selectiv|taux d'acces)/.test(hay) && /%/.test(value)) {
    return "selectivity"
  }
  return null
}

/** Nettoie les artefacts markdown isoles (gras/italique orphelins, puces). */
export function cleanInlineMarkup(raw: string): string {
  return collapseSpaces(
    raw
      // puce / numero de liste en tete : "- ", "1. ", "* "
      .replace(/^\s*(?:[-*]|\d+\.)\s+/, "")
      // marqueurs gras/italique residuels en bord de chaine
      .replace(/^\*{1,2}\s*/, "")
      .replace(/\s*\*{1,2}$/, "")
      // tirets longs vers tiret simple (regle de style sobre du projet)
      .replace(/[—–]/g, "-"),
  )
}

function collapseSpaces(s: string): string {
  return s.replace(/\s{2,}/g, " ").trim()
}

/**
 * Construit la "raison" lisible d'une piste. Le champ `pourquoi` brut du
 * pipeline est parfois propre, parfois pollue (residu `** -`, marqueurs source).
 * On prefere `pourquoi` quand il est exploitable, sinon on derive du markdown
 * en retirant le titre/lien initial. Renvoie aussi les sources inline trouvees.
 */
export function derivePisteReason(piste: {
  pourquoi?: string
  markdown?: string
  titre?: string
}): { reason: string; sources: string[] } {
  const fromPourquoi = (piste.pourquoi ?? "").trim()
  if (fromPourquoi && isMeaningfulReason(fromPourquoi)) {
    const { text, sources } = extractSourceMarkers(fromPourquoi)
    return { reason: cleanInlineMarkup(text), sources }
  }

  // Fallback : on derive du markdown en retirant le lien/titre de tete.
  const md = (piste.markdown ?? "").trim()
  if (md) {
    let body = md.replace(MARKDOWN_LINK_RE, "").replace(/^\s*(?:[-*]|\d+\.)\s*/, "")
    // retire le separateur " - " ou ":" qui suivait le titre
    body = body.replace(/^[\s*:.-]+/, "")
    const { text, sources } = extractSourceMarkers(body)
    const cleaned = cleanInlineMarkup(text)
    if (cleaned) return { reason: cleaned, sources }
  }

  return { reason: "", sources: [] }
}

/**
 * Un "pourquoi" est exploitable s'il contient au moins quelques mots de fond et
 * pas seulement des artefacts markdown (`** -`, ":", etc.).
 */
function isMeaningfulReason(raw: string): boolean {
  const stripped = cleanInlineMarkup(extractSourceMarkers(raw).text)
  // au moins 3 mots alphabetiques
  const words = stripped.match(/[\p{L}]{2,}/gu) ?? []
  return words.length >= 3
}
