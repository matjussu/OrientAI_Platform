/**
 * Années d'études d'une formation sur la frise de « Mes possibilités » (bac+1 à bac+5). La base ne porte aucune durée :
 * cette table est éditoriale, validée par Matteo (OrientIA docs/panneau/CONTRAT-panneau.md, K4, 11143 ; voie b pour le
 * BUT et la podologie, 11155).
 *
 * Garantie G-P10 : aucune formation n'est placée sans une durée sourcée. Une ligne porte une source de genre `texte`
 * (citation officielle de la durée, relevée au palier 1, contrat section 14) ou `deduction` (déduction déclarée, avec
 * son texte d'appui et la mention affichée « déduit de 180 crédits »). Une ligne sans source n'est pas utilisée : la
 * formation passe en « durée non précisée dans nos données » (K3 = a). `placer` vérifie la source à chaque appel, la
 * table est injectable pour que le test puisse lui en retirer une.
 */

export type SourceDuree =
  | { genre: "texte"; reference: string; citation: string; url: string | null }
  | { genre: "deduction"; reference: string; appui: string; url: string | null; mention: string }

export interface LigneDuree {
  annees: readonly [number, number]
  source: SourceDuree | null
}

export interface TableDurees {
  /** Par type de la base, quand le type est un diplôme de durée unique. */
  parType: Readonly<Record<string, LigneDuree>>
  /** `diplome_sante` : par libellé de type, exact. */
  parLibelleSante: Readonly<Record<string, LigneDuree>>
}

const LEGI = "https://www.legifrance.gouv.fr"

const DEDUCTION_180 = (reference: string, appui: string, url: string | null): SourceDuree => ({
  genre: "deduction", reference, appui, url, mention: "déduit de 180 crédits",
})

const TROIS_ANS = (reference: string, citation: string, url: string): LigneDuree => ({
  annees: [1, 3], source: { genre: "texte", reference, citation, url },
})

export const TABLE_DUREES: TableDurees = {
  parType: {
    bts: {
      annees: [1, 2],
      source: {
        genre: "texte", reference: "Code de l'éducation, art. D643-6",
        citation: "organisée en un cycle d'études [...] d'une durée de deux ans",
        url: `${LEGI}/codes/section_lc/LEGITEXT000006071191/LEGISCTA000027865564/`,
      },
    },
    but: {
      annees: [1, 3],
      source: DEDUCTION_180(
        "Arrêté du 6 décembre 2019, art. 17",
        "« parcours de licence professionnelle organisés en 180 crédits européens »",
        null, // texte lu par Jarvis dans Chrome le 02/10, adresse non relevée : pas de lien plutôt qu'un lien deviné
      ),
    },
    licence: TROIS_ANS(
      "Arrêté du 30 juillet 2018, art. 2 ; etudiant.gouv.fr",
      "structurées en six semestres (3 années universitaires) après le baccalauréat",
      "https://www.etudiant.gouv.fr/fr/formation-generale-544",
    ),
    las: TROIS_ANS(
      "Code de l'éducation, art. R631-1 ; arrêté du 4 novembre 2019, art. 2",
      "une formation du premier cycle conduisant à un diplôme national de licence",
      `${LEGI}/codes/article_lc/LEGIARTI000049907046`,
    ),
    pass: {
      annees: [1, 1],
      source: {
        genre: "texte", reference: "Code de l'éducation, art. R631-1", citation: "une année de formation",
        url: `${LEGI}/codes/article_lc/LEGIARTI000049907046`,
      },
    },
    cpge: {
      annees: [1, 2],
      source: {
        genre: "texte", reference: "Code de l'éducation, art. D612-23",
        citation: "Les classes préparatoires aux grandes écoles sont organisées en deux ans.",
        url: `${LEGI}/codes/id/LEGIARTI000027864450/2013-08-21/`,
      },
    },
    // CUPGE : aucun texte national de durée (2 ou 3 ans selon l'établissement). Décision 11155 : durée non précisée.
    cupge: { annees: [1, 2], source: null },
    ifsi: TROIS_ANS(
      "Arrêté du 31 juillet 2009, art. 12",
      "La durée de la formation est de trois années, soit six semestres",
      `${LEGI}/loda/id/JORFTEXT000020961044`,
    ),
    master: {
      annees: [4, 5],
      source: {
        genre: "texte", reference: "Code de l'éducation, art. D612-36-1",
        citation: "120 crédits européens au-delà du grade de licence [...] organisés sur deux années",
        url: `${LEGI}/jorf/article_jo/JORFARTI000032587051`,
      },
    },
  },
  // Clés : les 9 libellés de `diplome_sante` de la base, extraits par script de OrientIA
  // docs/panneau/mesures/durees.json (clé `diplome_sante_libelles`, 185 formations), le 02/10/2026.
  parLibelleSante: {
    "DTS Imagerie médicale et radiologie thérapeutique": TROIS_ANS(
      "Code de l'éducation, art. D636-52", "La durée de la formation est de trois années, soit six semestres.",
      `${LEGI}/codes/article_lc/LEGIARTI000042359231`,
    ),
    "D.E Ergothérapeute": TROIS_ANS(
      "Arrêté du 5 juillet 2010, art. 3", "trois années, soit six semestres", `${LEGI}/loda/id/JORFTEXT000022447668`,
    ),
    "D.E manipulateur/trice en électroradiologie médicale": TROIS_ANS(
      "Arrêté du 14 juin 2012, art. 4", "trois années, soit six semestres", `${LEGI}/loda/id/JORFTEXT000026162488`,
    ),
    "Certificat de capacité d'Orthophoniste": {
      annees: [1, 5],
      source: {
        genre: "texte", reference: "Code de l'éducation, art. D636-18",
        citation: "comportent dix semestres de formation et se composent de deux cycles",
        url: `${LEGI}/codes/section_lc/LEGITEXT000006071191/LEGISCTA000027865389/`,
      },
    },
    "D.E Psychomotricien": TROIS_ANS(
      "Arrêté du 7 avril 1998, annexe I", "se déroule sur trois ans", `${LEGI}/loda/article_lc/LEGIARTI000027993563`,
    ),
    "Certificat de capacité d'Orthoptiste": TROIS_ANS(
      "Arrêté du 20 octobre 2014, art. 1", "sanctionne trois années d'études après le baccalauréat",
      `${LEGI}/loda/id/JORFTEXT000029913536`,
    ),
    "D.E Pédicure-Podologue": {
      annees: [1, 3],
      source: DEDUCTION_180("Arrêté du 5 juillet 2012, art. 21", "« 180 crédits »", `${LEGI}/jorf/id/JORFTEXT000026170393`),
    },
    "D.E Audioprothésiste": TROIS_ANS(
      "Code de l'éducation, art. D636-4", "ont une durée de trois ans",
      `${LEGI}/codes/section_lc/LEGITEXT000006071191/LEGISCTA000027865353/`,
    ),
    "D.E Technicien de Laboratoire Médical": TROIS_ANS(
      "Arrêté du 31 juillet 2024, art. 12", "organisée en six semestres", `${LEGI}/jorf/id/JORFTEXT000050066848`,
    ),
  },
}

/** Écoles d'ingénieurs : bachelors (bac+3) et cycles d'ingénieur (bac+5) mêlés ; le libellé de type de la base,
 * repris de Parcoursup, donne la durée (« recrutement post-bac (bac + 5) », 30 et 10 formations, relevé du 02/10). */
const BAC_PLUS = /recrutement post-bac \(bac \+ (\d)\)/i

export interface Placement {
  annees: readonly [number, number]
  source: SourceDuree
}

/** F1 (lot Dauphine) : une fiche lue sur le site d'une université est UNE année, lue sur sa page (L2 = bac+2...). */
const ANNEE_SITE: Record<string, readonly [number, number]> = { L2: [2, 2], L3: [3, 3], M1: [4, 4], M2: [5, 5] }

/** `null` = durée non précisée dans nos données : pas de barre (K3 = a). Jamais une durée sans source. */
export function placer(
  i: { type?: string | null; type_libelle?: string | null; espace?: string | null; annee?: string | null; lien?: string | null },
  table: TableDurees = TABLE_DUREES,
): Placement | null {
  let ligne: LigneDuree | undefined
  if (i.espace === "univ") {
    // Source : la page de la fiche sur le site de l'université (`lien`) ; sans année lue, pas de barre (K3).
    const a = i.annee ? ANNEE_SITE[i.annee] : undefined
    ligne = a ? { annees: a, source: { genre: "texte", reference: "Site de l'université, page de la formation",
                                       citation: `${i.annee} : ${i.type_libelle ?? ""}`.trim(), url: i.lien ?? null } } : undefined
  } else if (i.type === "diplome_sante") ligne = table.parLibelleSante[i.type_libelle ?? ""]
  else if (i.type === "ecole_ingenieur") {
    const m = BAC_PLUS.exec(i.type_libelle ?? "")
    const fin = m ? Number(m[1]) : 0
    if (fin >= 1 && fin <= 5) {
      ligne = {
        annees: [1, fin],
        source: { genre: "texte", reference: "Libellé du type de formation, Parcoursup (base)", citation: i.type_libelle!, url: null },
      }
    }
  } else if (i.type) ligne = table.parType[i.type]
  if (!ligne?.source) return null
  return { annees: ligne.annees, source: ligne.source }
}

/** « 3 ans », « 1 an », ou « bac+4 à bac+5 » quand la formation ne commence pas après le bac. */
export function texteDuree(p: Placement): string {
  const [a, b] = p.annees
  if (a > 1 && a === b) return `bac+${a}`              // F1 : une année seule d'une fiche d'université (L2 = bac+2)
  if (a > 1) return `bac+${a} à bac+${b}`
  const n = b - a + 1
  return `${n} ${n > 1 ? "ans" : "an"}`
}

export const SANS_DUREE = "Durée non précisée dans nos données"
