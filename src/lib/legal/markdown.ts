/**
 * Markdown des textes légaux vers HTML (ordre 2026-11-09-1455, pièces C et D). Juste ce que les textes de Jarvis emploient : titres #
 * à ###, paragraphes, listes à tirets, citations (« > »), tableaux, gras et italique. Tout le texte est échappé avant les marques : un
 * texte ne peut pas injecter de HTML. Pas de bibliothèque : une dépendance pour quatre pages serait une décision de stack (CLAUDE.md).
 */
const echapper = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/** Gras puis italique, sur du texte déjà échappé. */
function enLigne(s: string): string {
  return echapper(s)
    // Code en ligne (`SOURCES.md` dans les textes de Jarvis) : sans les accents graves, en police à chasse fixe.
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    // L'italique commence par une lettre ou un chiffre et finit sur un non-blanc : les « (*) » du formulaire type restent du texte.
    .replace(/(^|[^*\p{L}\p{N}])\*([\p{L}\p{N}](?:[^*]*[^*\s])?)\*(?=[^*\p{L}\p{N}]|$)/gu, "$1<em>$2</em>")
}

const cellules = (ligne: string) => ligne.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim())

export function markdownVersHtml(md: string): string {
  const lignes = md.replace(/\r\n/g, "\n").split("\n")
  const sortie: string[] = []
  let i = 0
  while (i < lignes.length) {
    const l = lignes[i]
    if (!l.trim()) {
      i++
      continue
    }
    const titre = l.match(/^(#{1,3})\s+(.*)$/)
    if (titre) {
      sortie.push(`<h${titre[1].length}>${enLigne(titre[2])}</h${titre[1].length}>`)
      i++
      continue
    }
    if (l.startsWith(">")) {
      const bloc: string[] = []
      while (i < lignes.length && lignes[i].startsWith(">")) bloc.push(lignes[i++].replace(/^>\s?/, ""))
      sortie.push(`<blockquote>${markdownVersHtml(bloc.join("\n"))}</blockquote>`)
      continue
    }
    if (/^\s*\|/.test(l) && i + 1 < lignes.length && /^\s*\|?\s*:?-{3,}/.test(lignes[i + 1])) {
      const tete = cellules(l)
      i += 2
      const corps: string[][] = []
      while (i < lignes.length && /^\s*\|/.test(lignes[i])) corps.push(cellules(lignes[i++]))
      // data-label : l'en-tête de la colonne, en texte brut, sur chaque cellule. Au téléphone, legal.css en fait des fiches empilées
      // dont chaque ligne porte son étiquette (Jarvis, 10/11 : la colonne « Combien de temps » sortait de l'écran à 390 px).
      const etiquette = (j: number) => echapper((tete[j] ?? "").replace(/\*\*|`/g, ""))
      sortie.push(`<table><thead><tr>${tete.map((c) => `<th>${enLigne(c)}</th>`).join("")}</tr></thead><tbody>${corps.map((r) => `<tr>${r.map((c, j) => `<td data-label="${etiquette(j)}">${enLigne(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`)
      continue
    }
    if (/^\s*[-*]\s+/.test(l)) {
      const items: string[] = []
      while (i < lignes.length && /^\s*[-*]\s+/.test(lignes[i])) items.push(lignes[i++].replace(/^\s*[-*]\s+/, ""))
      sortie.push(`<ul>${items.map((x) => `<li>${enLigne(x)}</li>`).join("")}</ul>`)
      continue
    }
    if (/^\d+°\s/.test(l)) {
      // Les énumérations du code (« 1° Le professionnel... ») : une ligne par point, gardées comme lignes.
      const items: string[] = []
      while (i < lignes.length && /^\d+°\s/.test(lignes[i])) items.push(lignes[i++])
      sortie.push(`<p>${items.map(enLigne).join("<br>")}</p>`)
      continue
    }
    const para: string[] = []
    while (i < lignes.length && lignes[i].trim() && !/^(#{1,3}\s|>|\s*\||\s*[-*]\s+)/.test(lignes[i])) para.push(lignes[i++])
    sortie.push(`<p>${para.map(enLigne).join("<br>")}</p>`)
  }
  return sortie.join("\n")
}
