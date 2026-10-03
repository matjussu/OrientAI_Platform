/**
 * Modèle de la frise « Mes possibilités » (OrientIA docs/panneau/CONTRAT-panneau.md, sections 5.2 et 5.3 ; maquette
 * retenue `renderFrise` et `renderFrisePhone`). Fonctions pures : le composant ne fait que dessiner ce qu'elles rendent.
 *
 * Une ligne par domaine principal (marche M2 des domaines, contrat du panneau section 17), dans l'ordre des libellés
 * relus ; une double licence est dans ses deux couloirs, et ne compte qu'une fois dans « Tous ». Une formation sans
 * bloc `domaines` garde l'affichage d'avant (K2) ; celles d'un message d'avant la v1.2 dont la route n'a pas encore donné
 * le domaine vont dans un dernier couloir « Domaine non précisé ». Une formation sans durée sourcée (G-P10, K3 = a)
 * n'a pas de barre : elle est listée sous son domaine.
 */
import { ORDRE_DOMAINES, rangement, type Domaine } from "@/lib/panneau/domaines"
import { placer, type Placement } from "@/lib/panneau/durees"
import type { Item } from "@/lib/storage/possibilites"

export interface EntreeFrise {
  item: Item
  /** Domaines principaux (deux pour un double diplôme) ; vide si rien n'est connu. */
  principaux: Domaine[]
  placement: Placement | null
}

/** La formation est-elle dans ce couloir ? `null` : le couloir « Domaine non précisé ». */
export const dans = (e: EntreeFrise, domaine: Domaine | null) =>
  domaine === null ? e.principaux.length === 0 : e.principaux.includes(domaine)

export interface BarrePlacee {
  entree: EntreeFrise
  /** Rangée dans le couloir, à partir de 0 (ordinateur). */
  rang: number
}

export interface Couloir {
  domaine: Domaine | null
  total: number
  /** Ordinateur : barres placées par rangées ; une barre partage une rangée quand ses années ne chevauchent pas. */
  barres: BarrePlacee[]
  nbRangs: number
  /** Téléphone : une formation par ligne, dans l'ordre de lecture. */
  lignes: EntreeFrise[]
  sansDuree: EntreeFrise[]
}

export const REPLI_AU_DELA = 6
export const RANGS_REPLIES = 4
export const LIGNES_REPLIEES = 5

export function entrees(items: readonly Item[]): EntreeFrise[] {
  return items.map((item) => ({
    item,
    principaux: rangement(item.instantane).principaux,
    placement: placer(item.instantane),
  }))
}

/** Domaines présents, dans l'ordre d'affichage. */
export function domainesPresents(liste: readonly EntreeFrise[]): (Domaine | null)[] {
  const presents: (Domaine | null)[] = ORDRE_DOMAINES.filter((d) => liste.some((e) => dans(e, d)))
  if (liste.some((e) => dans(e, null))) presents.push(null)
  return presents
}

const debut = (e: EntreeFrise) => e.placement!.annees[0]
const fin = (e: EntreeFrise) => e.placement!.annees[1]

export function couloir(liste: readonly EntreeFrise[], domaine: Domaine | null): Couloir {
  const du = liste.filter((e) => dans(e, domaine))
  const placees = du.filter((e) => e.placement)
  // Ordinateur : par année de début, la plus longue d'abord (maquette) ; le tri est stable, l'ordre d'enregistrement
  // départage le reste.
  const ordi = [...placees].sort((a, b) => debut(a) - debut(b) || fin(b) - debut(b) - (fin(a) - debut(a)))
  const finsDeRang: number[] = []
  const barres = ordi.map((entree) => {
    let rang = finsDeRang.findIndex((f) => f < debut(entree))
    if (rang < 0) {
      finsDeRang.push(fin(entree))
      rang = finsDeRang.length - 1
    } else finsDeRang[rang] = fin(entree)
    return { entree, rang }
  })
  // Téléphone : par année de début, puis de fin.
  const lignes = [...placees].sort((a, b) => debut(a) - debut(b) || fin(a) - fin(b))
  return {
    domaine, total: du.length, barres, nbRangs: finsDeRang.length, lignes,
    sansDuree: du.filter((e) => !e.placement),
  }
}

/** Ordinateur : un couloir de plus de 6 formations se replie à 4 rangées, s'il en a davantage. */
export function repliOrdi(c: Couloir, deplie: boolean) {
  const replie = !deplie && c.total > REPLI_AU_DELA && c.nbRangs > RANGS_REPLIES
  const visibles = replie ? c.barres.filter((b) => b.rang < RANGS_REPLIES) : c.barres
  return { replie, repliable: c.total > REPLI_AU_DELA && c.nbRangs > RANGS_REPLIES, visibles, caches: c.barres.length - visibles.length }
}

/** Téléphone : au-delà de 6 formations, 5 lignes visibles et « Voir les N autres ». Les formations sans durée
 * comptent, et viennent après les barres. */
export function repliTelephone(c: Couloir, deplie: boolean) {
  const toutes = [...c.lignes, ...c.sansDuree]
  const repliable = toutes.length > REPLI_AU_DELA
  const visibles = repliable && !deplie ? toutes.slice(0, LIGNES_REPLIEES) : toutes
  return { repliable, replie: repliable && !deplie, visibles, caches: toutes.length - visibles.length }
}
