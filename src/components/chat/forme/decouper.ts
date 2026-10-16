/**
 * Découpe le texte d'une réponse autour de ses tableaux markdown, pour remplacer ceux que le back désigne
 * (`formations.tableaux_remplaces`, R7 du contrat OrientIA docs/forme/CONTRAT-forme-lotB.md, section 2.3).
 *
 * Même règle que `tableaux()` de OrientIA src/v2/designation.py, pour que le rang k désigne le même tableau des deux
 * côtés : un tableau = lignes consécutives commençant par « | », dont la 2e est une ligne de séparation, hors blocs
 * de code. Le texte n'est jamais réécrit : on le coupe, on ne le modifie pas.
 */

const SEPARATEUR = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/

export type Segment = { type: "texte"; texte: string } | { type: "tableau"; rang: number; texte: string }

export function decouper(texte: string): Segment[] {
  const lignes = texte.split("\n")
  const segments: Segment[] = []
  let courant: string[] = []
  let bloc: string[] = []
  let code = false
  let rang = 0

  const fermerBloc = () => {
    if (bloc.length >= 2 && SEPARATEUR.test(bloc[1])) {
      if (courant.length) segments.push({ type: "texte", texte: courant.join("\n") })
      courant = []
      segments.push({ type: "tableau", rang: rang++, texte: bloc.join("\n") })
    } else {
      courant.push(...bloc)
    }
    bloc = []
  }

  for (const ligne of lignes) {
    if (ligne.trimStart().startsWith("```")) code = !code
    if (!code && ligne.trim().startsWith("|")) {
      bloc.push(ligne)
      continue
    }
    fermerBloc()
    courant.push(ligne)
  }
  fermerBloc()
  if (courant.length) segments.push({ type: "texte", texte: courant.join("\n") })
  return segments
}
