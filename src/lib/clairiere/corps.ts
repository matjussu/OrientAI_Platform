/**
 * Corps d'une réponse de Claire découpé en blocs de l'atelier (écrans 2.2, 2.3, 3.x) : le premier paragraphe devient
 * l'essentiel (`.essentiel`), une ligne en gras seule un intertitre (`.inter`, en capitales comme dans l'atelier), les
 * puces une liste (`.liste`), le reste des paragraphes (`.texte`).
 *
 * Formes mesurées sur les 79 réponses complètes du banc v2l (13/10) : 865 puces « - », 210 lignes en gras seules, aucun
 * titre « # », aucun tableau, aucune réponse qui commence en gras (0 sur 79) : c'est la règle de
 * l'atelier (« l'essentiel en gras d'abord », README) qui le met en avant. Le moteur écrit pourtant des titres « ## » :
 * 24 dans 7 tours sur 72 de trames_v2f_72.jsonl (planches réelles du 16/10, docs/refonte-clairiere/planches-reelles,
 * défaut 2) ; ils deviennent des intertitres, comme une ligne en gras seule.
 *
 * Une ligne en gras seule suivie de deux-points (« **Licence (3 ans)** : ») devient un intertitre sans ses deux-points,
 * comme les intertitres de l'atelier ; c'est la seule chose que le découpage retire (test sur les réponses réelles),
 * avec les marques « ## » d'un titre et les identifiants internes de la base (`sansIdentifiants`).
 *
 * Typographie française à l'affichage (règle de l'ordre) : espace insécable avant « : ; ? ! » et dans « », entre un
 * nombre et son unité. Le texte stocké n'est pas modifié.
 */
export type Bloc =
  | { type: "essentiel"; texte: string }
  | { type: "inter"; texte: string }
  | { type: "texte"; texte: string }
  | { type: "liste"; items: string[] }

const GRAS_SEUL = /^\*\*(.+?)\*\*\s*:?\s*$/
/** Titre Markdown « ## Les voies en 2 ans » ; gras et dièses de fermeture retirés du texte de l'intertitre. */
const TITRE = /^#{1,6}\s+(.+?)\s*#*\s*:?\s*$/
const PUCE = /^\s*[-*•] +/

/**
 * Identifiants internes de la base écrits par le moteur dans son texte (« … de l'université de Brest [psup:36012] ») :
 * 2 dans 1 réponse live sur 10 du moteur de prod (16/10), 0 dans les 72 tours v2f (planches réelles, défaut 3).
 * Préfixes : les trois espaces de la base, psup, psup_app, mm (OrientIA src/eval/format_d.py:87-92 ; 313 fiches de
 * prod relevées le 16/10 : 268 psup, 38 psup_app, 7 mm). Retirés avec leurs crochets ou parenthèses et l'espace qui
 * les précède ; un identifiant nu (sans crochets) aussi.
 * `univ` (fiches nées du site d'une université, moteur v2t du 30/10) : même retrait, et nu sous sa seule forme mesurée,
 * « univ: » + 11 caractères hexadécimaux (130 identifiants sur 130 de la base 2e86c1b31161, relevé par script) ; il ne
 * commence pas toujours par un chiffre, d'où sa branche à part. Vu en prod le 30/10 (tour 2e125c84, clairiere.eu).
 */
const IDENTIFIANT = /\s?[[(]\s*(?:psup_app|psup|mm|univ):[\w-]+\s*[\])]|\b(?:psup_app|psup|mm):\d[\w-]*|\buniv:[0-9a-f]{11}\b/g

export function sansIdentifiants(t: string): string {
  return t.replace(IDENTIFIANT, "")
}

/**
 * Texte lisible d'une réponse, sans balisage Markdown ni identifiant interne : extraits de la recherche dans
 * l'historique (défaut 5 des planches réelles : 72 réponses réelles sur 72 contiennent du gras « ** »).
 */
export function texteLisible(t: string): string {
  return sansIdentifiants(t)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•] +/gm, "")
    .replace(/\*\*|__|`/g, "")
}

/**
 * `accueil` : la réponse ouvre sur une phrase qui reconnaît le moment, consigne du moteur pour un mal-être fort ou léger
 * à encart complet (OrientIA src/v2/routeur.py:179-183, NOTE_MODELE « Commence par une phrase qui reconnaît le
 * moment », 094f628). L'atelier la rend en texte et met l'essentiel au paragraphe suivant (3.2 Cas-2-aide-fort, 3.3
 * Cas-3-aide-leger) ; la phrase douce (3.4) ne l'impose pas (« si le message le montre ») et garde la règle commune.
 * Sans paragraphe de texte juste après, rien ne change.
 */
export type Ouverture = "essentiel" | "accueil" | "texte"

/**
 * `texte` : aucun essentiel, tout paragraphe en texte. Texte fixe du moteur après un court-circuit (hors sujet,
 * salutation) : l'atelier le rend sans gras (3.5 Cas-5-hors-sujet, deux paragraphes `.texte`) ; l'essentiel en gras est
 * celui d'une réponse d'orientation.
 */
export function blocs(corps: string, ouverture: Ouverture = "essentiel"): Bloc[] {
  const out = blocsSimples(corps)
  if (ouverture === "texte") return out.map((b) => (b.type === "essentiel" ? { type: "texte", texte: b.texte } : b))
  if (ouverture !== "accueil") return out
  const i = out.findIndex((b) => b.type === "essentiel")
  if (i >= 0 && out[i + 1]?.type === "texte") {
    out[i] = { type: "texte", texte: (out[i] as { texte: string }).texte }
    out[i + 1] = { type: "essentiel", texte: (out[i + 1] as { texte: string }).texte }
  }
  return out
}

function blocsSimples(corps: string): Bloc[] {
  const out: Bloc[] = []
  for (const paragraphe of corps.split(/\n{2,}/)) {
    let texte: string[] = []
    let liste: string[] = []
    const viderTexte = () => {
      if (texte.length) out.push({ type: out.some((b) => b.type !== "inter") ? "texte" : "essentiel", texte: texte.join(" ").trim() })
      texte = []
    }
    const viderListe = () => {
      if (liste.length) out.push({ type: "liste", items: liste })
      liste = []
    }
    for (const brut of paragraphe.split("\n")) {
      const ligne = brut.trim()
      if (!ligne) continue
      const gras = ligne.match(GRAS_SEUL) ?? ligne.match(TITRE)
      if (gras) {
        viderTexte()
        viderListe()
        out.push({ type: "inter", texte: gras[1].replace(/\*\*/g, "").trim().toLocaleUpperCase("fr-FR") })
      } else if (PUCE.test(brut)) {
        viderTexte()
        liste.push(ligne.replace(PUCE, ""))
      } else {
        viderListe()
        texte.push(ligne)
      }
    }
    viderTexte()
    viderListe()
  }
  return out
}

const NBSP = "\u00a0"

export function typographie(t: string): string {
  return t
    .replace(/ ([:;?!»])/g, `${NBSP}$1`)
    .replace(/« /g, `«${NBSP}`)
    .replace(/(\d) (€|%|km|ans?|mois|places?|h)(?=[\s,.;:)]|$)/g, `$1${NBSP}$2`)
}

/**
 * Question de l'élève, à l'affichage seulement (retour de Matteo du 21/10 : « quoi ? » saisi avec une espace simple, le
 * « ? » part seul à la ligne dans la bulle). Les espaces avant ? ! : ; deviennent une espace fine insécable (U+202F),
 * couverte par la police (police.css, plage U+2000-206F). Le texte enregistré et envoyé au moteur ne change pas. Une
 * ponctuation collée au mot (« quoi? », « 10:30 », une adresse) est laissée telle quelle.
 */
export function espacesFines(t: string): string {
  return t.replace(/[ \t\u00a0\u202f]+([?!:;])/g, "\u202f$1")
}

export type Segment = { texte: string; gras?: boolean; lien?: string }

/** Gras **x** et liens [texte](url) en segments ; tout autre balisage reste du texte. */
export function segments(t: string): Segment[] {
  const out: Segment[] = []
  const motif = /\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g
  let dernier = 0
  for (const m of t.matchAll(motif)) {
    if (m.index! > dernier) out.push({ texte: typographie(t.slice(dernier, m.index)) })
    out.push(m[1] !== undefined ? { texte: typographie(m[1]), gras: true } : { texte: typographie(m[2]), lien: m[3] })
    dernier = m.index! + m[0].length
  }
  if (dernier < t.length) out.push({ texte: typographie(t.slice(dernier)) })
  return out
}

/** Ligne du bloc « Sources : » du moteur : « Organisme : « titre », https://… (relevé le …) ». */
export function source(ligne: string): { nom: string; lien: string | null } {
  const url = ligne.match(/https?:\/\/[^\s,)]+/)?.[0] ?? null
  const nom = ligne.split(/\s:\s|\s*«/)[0].replace(/[,.]\s*$/, "").trim()
  return { nom: nom || ligne, lien: url }
}
