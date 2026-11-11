/**
 * Frise « Vos dates » de l'accueil, dessin Échelle (choix de Matteo 15040, ordre 2026-11-10-2210) : le trait représente
 * le temps. Géométrie pure, sans DOM, testée dans echelle.test.ts ; le composant est accueil-v3/FriseEchelle.tsx.
 */

const JOUR_MS = 86_400_000

/** Jours de `de` à `a` (dates AAAA-MM-JJ, lues à minuit UTC : aucun changement d'heure ne décale le compte). */
export function joursEntre(de: string, a: string): number {
  return Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / JOUR_MS)
}

/**
 * Soleil levé (disque entier) pour la prochaine date quand elle est dans 14 jours ou moins. Main n'avait aucune règle de
 * proximité (la première date était toujours « proche ») : ce seuil est un choix de dessin, pas une mesure.
 */
export const SOLEIL_LEVE_JOURS = 14
export const soleilLeve = (jour: string, date: string) => joursEntre(jour, date) <= SOLEIL_LEVE_JOURS

/**
 * Le trait va d'aujourd'hui (bord gauche) à un peu après la dernière date : un quart de la durée affichée, trois
 * semaines au moins. La dernière date n'est donc jamais au bord droit (défaut du prototype avec 1 ou 2 dates, planche
 * 1-date du 10/11), et le trait dit que l'année continue après elle.
 */
export const FIN_PART = 0.25
export const FIN_MIN_JOURS = 21

export interface Echelle {
  /** Place de chaque date sur le trait, de 0 (aujourd'hui) à 1 (fin du trait). */
  x: number[]
  /** Place du premier jour de chaque mois entre aujourd'hui (exclu) et la fin du trait. */
  crans: number[]
}

export function echelle(jour: string, dates: readonly string[]): Echelle {
  if (!dates.length) return { x: [], crans: [] }
  const derniere = Math.max(0, joursEntre(jour, dates[dates.length - 1]))
  const total = derniere + Math.max(FIN_MIN_JOURS, Math.round(derniere * FIN_PART))
  const x = dates.map((d) => Math.min(1, Math.max(0, joursEntre(jour, d) / total)))
  const crans: number[] = []
  const [a, m] = jour.split("-").map(Number)
  for (let k = 1; ; k++) {
    const mois = new Date(Date.UTC(a, m - 1 + k, 1)).toISOString().slice(0, 10)
    const j = joursEntre(jour, mois)
    if (j >= total) break
    crans.push(j / total)
  }
  return { x, crans }
}

/**
 * Écart minimal, en px, entre un cran de mois et le point d'une date pour que le cran soit dessiné : le rayon du plus
 * grand soleil (22 px, la prochaine date) plus 1 px. Mesuré le 11/11 (frise-hampe.capture.mjs, build de main 1cc3504) :
 * le 1er avril et le 1er juin tombent sur leur cran, qui coupe le trait sous le soleil et dépasse de 3 px dessous ;
 * Matteo l'a lu comme une hampe qui traverse (ordre 2026-11-11-1246).
 */
export const CRAN_DEGAGE = 12

/** Les crans (0 à 1) à CRAN_DEGAGE px ou plus de toutes les dates, sur un trait de `largeur` px. */
export function cransDegages(crans: readonly number[], x: readonly number[], largeur: number): number[] {
  return crans.filter((c) => x.every((d) => Math.abs(c - d) * largeur >= CRAN_DEGAGE))
}

/** Une place sur le trait : un jour, et tout ce qui tombe ce jour-là. */
export interface Jalon {
  date: string
  libelle: string
  /** Ce qui se passe ce jour-là, sur une ligne. */
  quoi: string
  /** Un rendez-vous tombe ce jour-là : son heure suit le libellé. */
  rdv: boolean
}

/** Séparateur de deux choses du même jour sur la ligne du drapeau. */
export const SEPARATEUR_JOUR = " · "

/**
 * Les dates d'un même jour forment un seul drapeau (casse 7 du rapport break-ui, ordre 2026-11-11-2131) : un soleil, le
 * libellé du jour, puis ce qui s'y passe sur une seule ligne, dans l'ordre reçu (le rendez-vous d'abord, décision D1).
 * Deux drapeaux au même point se recouvraient (texte sur « aujourd'hui », soleils l'un sur l'autre), et la zone n'a la
 * hauteur que de deux lignes de texte par côté (accueil-v3.css, « Frise Échelle ») : une troisième ligne sortirait du bloc.
 */
export function grouperParJour(dates: readonly { date: string; libelle: string; quoi: string; demarche: string }[]): Jalon[] {
  const jalons: Jalon[] = []
  for (const d of dates) {
    const dernier = jalons.at(-1)
    if (dernier && dernier.date === d.date) {
      dernier.quoi += `${SEPARATEUR_JOUR}${d.quoi}`
      dernier.rdv ||= d.demarche === "rendez-vous"
    } else jalons.push({ date: d.date, libelle: d.libelle, quoi: d.quoi, rdv: d.demarche === "rendez-vous" })
  }
  return jalons
}

export type Cote = "haut" | "bas"
export type Ancre = "debut" | "fin"
export interface Drapeau {
  cote: Cote
  ancre: Ancre
}

/** Ce qui occupe déjà un côté du trait (le repère « aujourd'hui »), en px depuis le bord gauche du trait. */
export interface Obstacle {
  cote: Cote
  g: number
  d: number
}

/** Écart minimal entre deux textes d'un même côté. */
export const ECART = 16

/**
 * Place les textes des dates. Chaque date est un drapeau : sa hampe part du soleil (à `px` du bord gauche) et son texte
 * (`largeur` px, hampe comprise) part vers la droite (ancre « debut ») ou vers la gauche (« fin »), au-dessus ou en
 * dessous du trait. On cherche, parmi toutes les combinaisons (4 par date, 5 dates au plus : 1 024), celle où aucun
 * texte n'en touche un autre du même côté ni ne sort du trait, en préférant d'abord l'alternance haut, bas, haut...,
 * puis le texte qui part vers la droite. Sans combinaison possible (trait trop court), la moins chevauchante, et
 * `serre` à vrai : la frise passe alors en petit corps.
 */
export function placerDrapeaux(
  jalons: readonly { px: number; largeur: number }[],
  largeurTrait: number,
  obstacles: readonly Obstacle[] = [],
): { drapeaux: Drapeau[]; serre: boolean } {
  const n = jalons.length
  if (!n) return { drapeaux: [], serre: false }
  const etendue = (j: { px: number; largeur: number }, ancre: Ancre) => (ancre === "debut" ? [j.px - 1, j.px - 1 + j.largeur] : [j.px + 1 - j.largeur, j.px + 1])
  let meilleur: { drapeaux: Drapeau[]; chevauche: number; cout: number } | null = null
  for (let code = 0; code < 4 ** n; code++) {
    const drapeaux: Drapeau[] = []
    let c = code
    let cout = 0
    for (let i = 0; i < n; i++) {
      const cote: Cote = c % 2 ? "bas" : "haut"
      const ancre: Ancre = (c >> 1) % 2 ? "fin" : "debut"
      c = Math.floor(c / 4)
      drapeaux.push({ cote, ancre })
      if (cote !== (i % 2 ? "bas" : "haut")) cout += 10
      if (ancre === "fin") cout += 1
    }
    let chevauche = 0
    const boites = drapeaux.map((d, i) => ({ cote: d.cote, e: etendue(jalons[i], d.ancre) }))
    for (const b of boites) chevauche += Math.max(0, -b.e[0]) + Math.max(0, b.e[1] - largeurTrait)
    for (let i = 0; i < n; i++) {
      for (let k = i + 1; k < n; k++) {
        if (boites[i].cote !== boites[k].cote) continue
        chevauche += Math.max(0, Math.min(boites[i].e[1], boites[k].e[1]) + ECART - Math.max(boites[i].e[0], boites[k].e[0]))
      }
      for (const o of obstacles) {
        if (o.cote !== boites[i].cote) continue
        chevauche += Math.max(0, Math.min(boites[i].e[1], o.d) + ECART - Math.max(boites[i].e[0], o.g))
      }
    }
    if (!meilleur || chevauche < meilleur.chevauche || (chevauche === meilleur.chevauche && cout < meilleur.cout)) meilleur = { drapeaux, chevauche, cout }
  }
  return { drapeaux: meilleur!.drapeaux, serre: meilleur!.chevauche > 0 }
}
