/**
 * Mes possibilités de la refonte Clairière (atelier : 5.1 Pos-1-parcours, 5.2 Pos-2-vide, 5.3 Pos-3-une). Fonctions
 * pures : le composant ne fait que dessiner ce qu'elles rendent.
 *
 * Couleurs : une teinte par famille de types, et non par type (proposition du 16/10, validée par Matteo, 12807).
 * Sept pastels de même clarté se confondent en daltonisme (mesure : _orientai-ref/clairiere-lot2/couleurs/). Les trois
 * familles de l'atelier gardent sa classe (.licence, .but, .ecole), la santé et « autre » ont les leurs, ajoutées à
 * clairiere.css le même jour.
 *
 * Légende : les trois teintes de l'atelier sont toujours montrées, avec leur libellé (5.3 les montre alors qu'une seule
 * formation est sauvegardée) ; s'y ajoutent, dans leur famille, les autres types présents ; santé et autre seulement
 * quand une formation de cette famille est là. Règle déduite de 5.1 et 5.3, la seule qui rende les deux.
 */
import { LIBELLE_DOMAINE, ORDRE_DOMAINES, rangement, type Domaine } from "@/lib/panneau/domaines"
import { placer, SANS_DUREE, texteDuree, type Placement } from "@/lib/panneau/durees"
import { lieuLisible, nomLisible } from "@/lib/panneau/noms"
import { suitesGenerales } from "@/lib/panneau/suites"
import type { Instantane, Item } from "@/lib/storage/possibilites"

export type Famille = "licence" | "but" | "ecole" | "sante" | "autre"

/** Type de la base vers sa famille (classe CSS). Les 13 types de la base 8f1827b322de y sont, chacun une fois. */
export const FAMILLE_DU_TYPE: Readonly<Record<string, Famille>> = {
  licence: "licence", master: "licence",
  but: "but", bts: "but", titre_pro: "but",
  ecole_ingenieur: "ecole", cpge: "ecole", cupge: "ecole",
  pass: "sante", las: "sante", ifsi: "sante", diplome_sante: "sante",
  autre: "autre",
}

export const famille = (type: string | null | undefined): Famille => (type && FAMILLE_DU_TYPE[type]) || "autre"

/** Libellé de légende d'un type. Les trois premiers sont ceux de l'atelier. */
const LIBELLE_TYPE: Readonly<Record<string, string>> = {
  licence: "Licence", but: "BUT", ecole_ingenieur: "École d'ingénieurs",
  master: "Master", bts: "BTS", titre_pro: "Titre professionnel", cpge: "Prépa (CPGE)", cupge: "CUPGE",
  pass: "PASS", las: "LAS", ifsi: "Infirmier (IFSI)", diplome_sante: "Autre diplôme de santé", autre: "Autre",
}

/** Teintes de la légende, en style en ligne comme dans l'atelier (mêmes valeurs que clairiere.css). */
export const TEINTE_LEGENDE: Readonly<Record<Famille, { background: string; boxShadow?: string }>> = {
  licence: { background: "#E3EBDB" },
  but: { background: "#F2E6C9" },
  ecole: { background: "#E6E1D3" },
  sante: { background: "#CCE3F2" },
  autre: { background: "#FFFFFF", boxShadow: "inset 0 0 0 1px #DAD5C6" },
}

const TOUJOURS: readonly { famille: Famille; type: string }[] = [
  { famille: "licence", type: "licence" },
  { famille: "but", type: "but" },
  { famille: "ecole", type: "ecole_ingenieur" },
]
const ORDRE_FAMILLES: readonly Famille[] = ["licence", "but", "ecole", "sante", "autre"]

export interface EntreeLegende {
  famille: Famille
  libelle: string
}

export function legende(types: readonly (string | null | undefined)[]): EntreeLegende[] {
  const presents = [...new Set(types.map((t) => (t && LIBELLE_TYPE[t] ? t : "autre")))]
  return ORDRE_FAMILLES.flatMap((f) => {
    const fixe = TOUJOURS.find((t) => t.famille === f)
    const autres = presents.filter((t) => famille(t) === f && t !== fixe?.type)
    if (!fixe && autres.length === 0) return []
    const libelles = [...(fixe ? [fixe.type] : []), ...autres].map((t) => LIBELLE_TYPE[t])
    return [{ famille: f, libelle: libelles.join(", ") }]
  })
}

const nombre = (v: number | string) => (typeof v === "number" ? v.toLocaleString("fr-FR") : v)

export const SANS_CHIFFRES = "Pas de chiffres Parcoursup ici"

/**
 * « 294 places · taux d'accès 45 % » ; une moitié seule si l'autre manque ; texte de l'atelier sinon. Le taux est dit
 * « taux d'accès », sans explication (option A de Matteo, 16191, ordre 2026-12-01-0951) ; l'explication est sur la fiche.
 */
export function chiffres(i: Instantane): string {
  const parties = [
    i.places ? `${nombre(i.places.valeur)} places` : null,
    i.taux_acces ? `taux d'accès ${nombre(i.taux_acces.valeur)} %` : null,
  ].filter(Boolean)
  return parties.length ? parties.join(" · ") : SANS_CHIFFRES
}

const minuscule = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/** Suites jointes par « , ou » : « Master, ou école d'ingénieurs en admission parallèle » (atelier, 5.1). */
export function suites(i: Instantane): string | null {
  const s = suitesGenerales(i.type, i.type_libelle)
  return s.length ? s.map((x, k) => (k ? minuscule(x) : x)).join(", ou ") : null
}

/** Nom par la règle unique de tous les affichages (lib/panneau/noms.ts, voie b de Matteo 11169, étendue le 16/10). */
export const nom = (i: Instantane) => nomLisible(i)

export const lieu = (i: Instantane) => lieuLisible(i.etablissement, i.commune)

export const libelleRetirer = (i: Instantane) => `Retirer ${[nom(i), lieu(i)].filter(Boolean).join(", ")}`

/** Libellé de la piste du téléphone : « 3 ans, puis Master ». */
export function libellePiste(p: Placement, i: Instantane): string {
  const s = suites(i)
  return s ? `${texteDuree(p)}, puis ${s}` : texteDuree(p)
}

export type Case = "plein" | "pointille" | "vide"

/** Les six cases de la piste du téléphone (5 années, puis « Après »). */
export function cases(p: Placement, avecSuites: boolean): Case[] {
  const [debut, fin] = p.annees
  return Array.from({ length: 6 }, (_, k) => {
    const annee = k + 1
    if (annee >= debut && annee <= fin) return "plein"
    if (avecSuites && annee > fin && (annee <= 5 || fin === 5)) return "pointille"
    return "vide"
  })
}

/** Colonnes de la grille de l'ordinateur : 1 = domaine, 2 à 6 = années, 7 = « Ensuite ». */
export function colonnes(p: Placement) {
  const [debut, fin] = p.annees
  return {
    barre: `${debut + 1} / ${fin + 2}`,
    croix: `${fin + 1}`,
    suite: fin < 5 ? `${fin + 2} / 7` : "7 / 8",
  }
}

export interface Formation {
  item: Item
  i: Instantane
  famille: Famille
  placement: Placement | null
}

export interface Couloir {
  domaine: Domaine | null
  libelle: string
  formations: Formation[]
}

const libelleCouloir = (d: Domaine | null) => (d ? LIBELLE_DOMAINE[d] : "Domaine non précisé").toUpperCase()

/**
 * Couloirs par domaine principal, dans l'ordre des domaines ; une double licence est dans ses deux couloirs. Dans un
 * couloir : par année de début, puis dans l'ordre de sauvegarde (5.1 : quatre formations qui commencent en 1re année,
 * dans cet ordre) ; les formations sans durée sourcée (G-P10) viennent après, sans barre d'années.
 */
export function couloirs(items: readonly Item[]): Couloir[] {
  const formations = items.map((item) => ({
    item, i: item.instantane, famille: famille(item.instantane.type), placement: placer(item.instantane),
    principaux: rangement(item.instantane).principaux,
  }))
  const domaines: (Domaine | null)[] = [...ORDRE_DOMAINES.filter((d) => formations.some((f) => f.principaux.includes(d)))]
  if (formations.some((f) => f.principaux.length === 0)) domaines.push(null)
  return domaines.map((d) => {
    const du = formations.filter((f) => (d === null ? f.principaux.length === 0 : f.principaux.includes(d)))
    const debut = (f: Formation) => f.placement?.annees[0] ?? Number.POSITIVE_INFINITY
    const ranges = du.map((f, rang) => ({ f, rang })).sort((a, b) => debut(a.f) - debut(b.f) || a.rang - b.rang)
    return {
      domaine: d,
      libelle: libelleCouloir(d),
      formations: ranges.map(({ f }) => ({ item: f.item, i: f.i, famille: f.famille, placement: f.placement })),
    }
  })
}

export { SANS_DUREE }

/** Invitation de 5.3 : « Quelles autres formations en informatique près de Toulouse ? » */
export function questionAstuce(i: Instantane): string {
  const d = rangement(i).principaux[0]
  const parties = [d ? `en ${minuscule(LIBELLE_DOMAINE[d])}` : null, i.commune ? `près de ${i.commune}` : null].filter(Boolean)
  return `Quelles autres formations ${parties.length ? parties.join(" ") : "me conviendraient"} ?`
}
