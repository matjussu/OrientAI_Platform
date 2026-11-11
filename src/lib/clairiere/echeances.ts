/**
 * Échéances de la refonte Clairière (écrans 7.1 à 7.3, lot 3).
 *
 * SOURCES : les dates Parcoursup écrites dans le calendrier officiel 2026-2027 en viennent (calendrier-parcoursup-2027-805_1.pdf,
 * parcoursup.gouv.fr, relu le 04/11/2026, ordre 2026-11-04-1605), confrontées par echeances.test.ts. Restent des dates
 * de démo, absentes de ce PDF (décision du 14/10, README de l'atelier l.147-148) : fin de l'apprentissage (10 juillet),
 * début de la barre Découverte (3 décembre), et toutes les dates de la bourse, du Crous, de la CVEC, de l'inscription
 * et de l'aide à la mobilité (BACKLOG). Les textes affichés viennent de l'atelier
 * (echeances-atelier.json, produit par scripts/refonte-clairiere/donnees-echeances.mjs) ; ce module n'apporte
 * que les dates complètes, les liens et les règles. Chaque date de ce fichier est confrontée par
 * echeances.test.ts au texte de l'atelier qui l'affiche.
 *
 * Liens : repris de src/lib/calendar/timeline.ts au commit de prod fb1ca08 (detailUrl de l'événement cité).
 */
import atelier from "./echeances-atelier.json"
import type { CompletionsMap } from "@/lib/calendar/completions"

export type Demarche = "ps" | "bl" | "re"

// MAQUETTE break-ui (ordre 2026-11-11-1835) : le jeu « contenu » remplace démarches et étapes (amorce, window.__BREAKUI__).
type SurchargeEtape = { id: string; titre: string; ouverture: string; fin: string; lien: string; demarche: Demarche; lib: string; detail: string }
const SURCHARGE = typeof window !== "undefined" ? (window as unknown as { __BREAKUI__?: { filtres?: typeof atelier.filtres; etapes?: SurchargeEtape[] } }).__BREAKUI__ : undefined
export const FILTRES = (SURCHARGE?.filtres ?? atelier.filtres) as { cle: Demarche; nom: string; couleur: string; presse: boolean }[]
export const NOM_DEMARCHE: Record<Demarche, string> = Object.fromEntries(FILTRES.map((f) => [f.cle, f.nom])) as Record<Demarche, string>

const PARCOURSUP = "https://www.parcoursup.gouv.fr/" // timeline.ts : parcoursup-voeux et suivantes
const DSE = "https://www.messervices.etudiant.gouv.fr/envole/" // timeline.ts : dse, aide-mobilite-parcoursup

/**
 * Étapes de la démo, dans l'ordre de l'atelier. Identifiants suffixés -2027 : une étape cochée sur le site de 2026
 * (orientai_calendar_completions_v1, identifiants de timeline.ts) ne coche pas celle de 2027.
 * ouverture et fin : lues dans les textes de l'atelier (« Jusqu'au 1er avril », gen_ech_suite.py de la sauvegarde du
 * 14/10 pour les vœux), vérifiées par le test.
 * ouvertureRangSeul : le PDF officiel ne donne aucune ouverture à cette étape (confirmation : dernier jour seul ;
 * apprentissage : possible pendant la phase des vœux et encore après le 1er avril). La valeur ne sert qu'à garder l'ordre
 * de la tête dessiné en 7.2 (bourse avant confirmation) et ne s'affiche jamais : un élève ne doit pas croire qu'il doit
 * attendre (ordre 2026-11-04-1605).
 */
const DEMO: { id: string; titre: string; ouverture: string; ouvertureRangSeul?: true; fin: string; lien: string; tete?: number }[] = [
  { id: "parcoursup-voeux-2027", titre: "Formuler vos vœux sur Parcoursup", ouverture: "2027-01-18", fin: "2027-03-11", lien: PARCOURSUP, tete: 0 },
  { id: "parcoursup-confirmation-2027", titre: "Compléter votre dossier et confirmer vos vœux", ouverture: "2027-03-11", ouvertureRangSeul: true, fin: "2027-04-01", lien: PARCOURSUP },
  { id: "dse-2027", titre: "Demander une bourse et un logement Crous", ouverture: "2027-03-01", fin: "2027-05-31", lien: DSE, tete: 1 },
  { id: "parcoursup-phase-principale-2027", titre: "Répondre aux propositions des formations", ouverture: "2027-06-01", fin: "2027-07-10", lien: PARCOURSUP },
  { id: "parcoursup-classement-attente-2027", titre: "Classer vos vœux en attente", ouverture: "2027-06-04", fin: "2027-06-07", lien: PARCOURSUP },
  { id: "parcoursup-apprentissage-2027", titre: "Ajouter des vœux en apprentissage", ouverture: "2027-04-02", ouvertureRangSeul: true, fin: "2027-07-10", lien: PARCOURSUP },
  { id: "crous-logement-2027", titre: "Répondre aux offres de logement Crous", ouverture: "2027-07-01", fin: "2027-08-31", lien: "https://trouverunlogement.lescrous.fr/" },
  { id: "parcoursup-phase-complementaire-2027", titre: "Formuler des vœux sur les places restantes", ouverture: "2027-06-10", fin: "2027-09-09", lien: PARCOURSUP },
  { id: "cvec-2027", titre: "Obtenir votre attestation CVEC", ouverture: "2027-07-01", fin: "2027-09-30", lien: "https://cvec.etudiant.gouv.fr/" },
  { id: "inscription-admin-2027", titre: "Vous inscrire dans votre formation", ouverture: "2027-07-01", fin: "2027-09-30", lien: "https://www.etudiant.gouv.fr/fr/s-inscrire-en-licence-1-1063" },
  { id: "aide-mobilite-parcoursup-2027", titre: "Demander l'aide à la mobilité (500 €)", ouverture: "2027-06-15", fin: "2027-09-30", lien: DSE },
]

/**
 * Bouton de la tête pour une étape sans tête dans l'atelier (il n'en dessine que deux : vœux et bourse). Libellés
 * de l'atelier pour Parcoursup et le Crous ; pour la Rentrée, « Ouvrir etudiant.gouv.fr », validé par Matteo (12731,
 * 15/10) avec le retrait du filtre Master.
 */
const BOUTON_PAR_DEMARCHE: Record<Demarche, string> = {
  ps: atelier.tetes[0].bouton,
  bl: atelier.tetes[1].bouton,
  re: "Ouvrir etudiant.gouv.fr",
}

export interface Etape {
  id: string
  demarche: Demarche
  titre: string
  /** Absent pour les vœux : l'atelier ne les montre qu'en tête ou dans « Déjà fait ». */
  detail?: string
  /** « JUSQU'AU » ou « DÈS LE » (liste de l'ordinateur ; le téléphone écrit « Jusqu'au 1er avril »). */
  lib: string
  /** Jour affiché en grand dans la liste, AAAA-MM-JJ : la fin pour « JUSQU'AU », l'ouverture pour « DÈS LE ». */
  jour: string
  ouverture: string
  /** Ouverture sans source officielle : elle range l'étape, jamais affichée (voir DEMO). */
  ouvertureRangSeul: boolean
  fin: string
  lien: string
  tete: { titre: string; texte: string; bouton: string }
  /** Date (« 11 mars ») de la tête dessinée par l'atelier pour cette étape, ou null : l'état qu'elle décrit. */
  teteDate: string | null
  /** Fermée depuis peu sans avoir été cochée (décision D3) : ligne calme « Fermé le 11 mars ». */
  fermee?: boolean
}

export const ETAPES: readonly Etape[] = ((SURCHARGE?.etapes ?? DEMO) as (typeof DEMO[number] & Partial<SurchargeEtape>)[]).map((d) => {
  const a = d.demarche ? { demarche: d.demarche, lib: d.lib, detail: d.detail } : atelier.etapes.find((e) => e.titre === d.titre)
  const t = d.tete !== undefined ? atelier.tetes[d.tete] : null
  const demarche = (a?.demarche ?? "ps") as Demarche
  const lib = a?.lib ?? "JUSQU'AU"
  return {
    id: d.id,
    demarche,
    titre: d.titre,
    detail: a?.detail,
    lib,
    jour: lib === "DÈS LE" ? d.ouverture : d.fin,
    ouverture: d.ouverture,
    ouvertureRangSeul: d.ouvertureRangSeul === true,
    fin: d.fin,
    lien: d.lien,
    tete: t ? { titre: t.titre, texte: t.texte, bouton: t.bouton } : { titre: d.titre, texte: a?.detail ?? "", bouton: BOUTON_PAR_DEMARCHE[demarche] },
    teteDate: t ? t.date : null,
  }
})

const MOIS_COURT = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juillet", "août", "sept.", "oct.", "nov.", "déc."]
const MOIS_LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]

const partie = (iso: string) => iso.split("-").map(Number) as [number, number, number]
const jourTexte = (j: number) => (j === 1 ? "1er" : String(j))

/** « 1er avril », « 9 sept. », « 10 févr. » : forme de l'atelier (listes, tête, « Fait le » de l'ordinateur). */
export function dateCourte(iso: string): string {
  const [, m, j] = partie(iso)
  return `${jourTexte(j)} ${MOIS_COURT[m - 1]}`
}

/** « 10 février » : « Fait le » du téléphone. */
export function dateLongue(iso: string): string {
  const [, m, j] = partie(iso)
  return `${jourTexte(j)} ${MOIS_LONG[m - 1]}`
}

/** « AVRIL », « AOÛT » : titre de mois de la liste. */
export const moisDe = (iso: string) => MOIS_LONG[partie(iso)[1] - 1].toUpperCase()

/** « Jusqu'au 1er avril » : date de la liste du téléphone (« JUSQU'AU » mis en casse de phrase, comme l'atelier). */
export const dateTelephone = (e: Etape) => `${e.lib.charAt(0)}${e.lib.slice(1).toLowerCase()} ${dateCourte(e.jour)}`

export interface Tete {
  etape: Etape
  /** Date en grand : la fin si l'étape est ouverte, sinon son ouverture. */
  date: string
  /** Étape pas encore ouverte : la date est son ouverture, annoncée par « Ouvre le ». */
  ouvre: boolean
  titre: string
  texte: string
}

/**
 * Tête d'une étape à venir. L'atelier en dessine une seule (7.2, la bourse au 1er mars, sa tête datée du 1er mars) :
 * elle est gardée telle quelle. Une tête de l'atelier écrite pour un autre état (les vœux : « Dernier jour pour
 * formuler vos vœux », datée du 11 mars, la fin) s'affichait avec la date d'ouverture : « 20 janv. : Dernier jour pour
 * formuler vos vœux » tout jour avant le 20/01/2027 (planches réelles du 16/10, défaut 8). Hors état dessiné, décision
 * Jarvis du 16/10 sur proposition : « Ouvre le » au-dessus de la date, le titre de l'étape, son détail sans phrase
 * « jusqu'à cette date ». Étape dont l'ouverture ne sert qu'au rang : son dernier jour, sans « Ouvre le ».
 */
function teteAVenir(e: Etape): Omit<Tete, "etape"> {
  if (e.teteDate === dateCourte(e.ouverture)) return { date: e.ouverture, ouvre: false, titre: e.tete.titre, texte: e.tete.texte }
  const texte = (e.detail ?? e.tete.texte)
    .split(/(?<=[.!?])\s+/)
    .filter((phrase) => !/jusqu'à cette date/i.test(phrase))
    .join(" ")
  if (e.ouvertureRangSeul) return { date: e.fin, ouvre: false, titre: e.titre, texte }
  return { date: e.ouverture, ouvre: true, titre: e.titre, texte }
}

/**
 * Prochaine étape, parmi les étapes visibles non faites. Règle déduite des deux seuls écrans qui la montrent
 * (7.1 et 7.2, 10/02/2027) : une étape ouverte passe avant une étape à venir (7.1 : les vœux, ouverts jusqu'au
 * 11 mars, avant la bourse qui ouvre le 1er mars) ; entre étapes ouvertes, la fin la plus proche ; entre étapes à
 * venir, l'ouverture la plus proche (7.2 : la bourse le 1er mars avant la confirmation, rangée au 11 mars). Une étape dont la
 * fin est passée n'est plus proposée.
 */
export function prochaineEtape(etapes: readonly Etape[], jour: string): Tete | null {
  const vivantes = etapes.filter((e) => e.fin >= jour)
  const ouvertes = vivantes.filter((e) => e.ouverture <= jour).sort((a, b) => a.fin.localeCompare(b.fin))
  if (ouvertes.length) return { etape: ouvertes[0], date: ouvertes[0].fin, ouvre: false, titre: ouvertes[0].tete.titre, texte: ouvertes[0].tete.texte }
  const avenir = [...vivantes].sort((a, b) => a.ouverture.localeCompare(b.ouverture))
  return avenir.length ? { etape: avenir[0], ...teteAVenir(avenir[0]) } : null
}

/** Décision D3 (Matteo 15138) : une étape fermée sans avoir été cochée reste ce nombre de jours dans la liste. */
export const JOURS_FERMEE = 7
/** Étiquette d'une étape fermée (liste de l'ordinateur ; le téléphone écrit « Fermé le 11 mars »). */
export const LIB_FERMEE = "FERMÉ LE"

const JOUR_MS = 86_400_000
const joursDepuis = (de: string, a: string) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / JOUR_MS)

/**
 * Étapes de la liste mois par mois, parmi les étapes à faire, hors `sauf` (la prochaine étape, déjà en tête) : celles
 * encore ouvertes ou à venir, et celles fermées depuis 1 à JOURS_FERMEE jours sans avoir été cochées. Ces dernières
 * gardent leur place au jour de leur fermeture, en ligne calme « Fermé le 11 mars », sans alerte (décision D3 : le
 * 12 mars, les vœux du 11 disparaissaient sans laisser de trace). Ordre rendu : celui reçu.
 */
export function etapesDeLaListe(aFaire: readonly Etape[], jour: string, sauf?: string): Etape[] {
  return aFaire.flatMap((e): Etape[] => {
    if (e.id === sauf) return []
    if (e.fin >= jour) return [e]
    return joursDepuis(e.fin, jour) <= JOURS_FERMEE ? [{ ...e, lib: LIB_FERMEE, jour: e.fin, fermee: true }] : []
  })
}

/**
 * Décision D6 (Matteo 15138) : toutes les étapes de l'année sont cochées. Toutes, filtres ignorés : un filtre qui cache
 * une étape à faire ne la rend pas faite.
 */
export const toutEstFait = (etapes: readonly Etape[], completions: CompletionsMap) => etapes.length > 0 && etapes.every((e) => completions[e.id])

/** Phrase de tête quand tout est fait (D6), mot pour mot (Matteo 15138) ; espace insécable avant « ! » (typographie). */
export const PHRASE_TOUT_FAIT = "Bravo\u00a0! Tout est fait pour cette année."

export interface Mois {
  titre: string
  etapes: Etape[]
}

/** Liste mois par mois : chaque étape sous le mois du jour affiché en grand (Matteo 12587), ordre stable. */
export function parMois(etapes: readonly Etape[]): Mois[] {
  const tri = etapes.map((e, i) => [e, i] as const).sort(([a, i], [b, j]) => a.jour.localeCompare(b.jour) || i - j)
  const mois: Mois[] = []
  for (const [e] of tri) {
    const t = moisDe(e.jour)
    if (mois.at(-1)?.titre !== t) mois.push({ titre: t, etapes: [] })
    mois.at(-1)!.etapes.push(e)
  }
  return mois
}

/** Étapes faites, la plus récente d'abord (« Déjà fait »). */
export function faites(etapes: readonly Etape[], completions: CompletionsMap): { etape: Etape; le: string }[] {
  return etapes
    .filter((e) => completions[e.id])
    .map((e) => ({ etape: e, le: completions[e.id].completedAt }))
    .sort((a, b) => b.le.localeCompare(a.le))
}

// ---------- Frise de l'année (ordinateur) : décembre à septembre, une piste par démarche ----------

/** Mois de la frise : décembre 2026 à septembre 2027 (année de la démo). */
const MOIS_FRISE: [number, number][] = [[2026, 12], ...Array.from({ length: 9 }, (_, i) => [2027, i + 1] as [number, number])]
const joursDuMois = (a: number, m: number) => new Date(a, m, 0).getDate()
const arrondi = (x: number) => Math.round(x * 1000) / 1000

function indiceMois(iso: string): number {
  const [a, m] = partie(iso)
  return MOIS_FRISE.findIndex(([x, y]) => x === a && y === m)
}

/** Position en % de la frise : début du jour (fin=false) ou fin du jour (fin=true). Formule de gen_ech_suite.py. */
export function positionFrise(iso: string, fin = false): number {
  const mi = indiceMois(iso)
  if (mi < 0) throw new Error(`hors de la frise : ${iso}`)
  const [a, m, j] = partie(iso)
  return arrondi((mi + (fin ? j : j - 1) / joursDuMois(a, m)) * 10)
}

/**
 * Trait d'aujourd'hui : début du jour + 0,18 % (le milieu de journée de l'atelier, gen_ech_suite.py AUJ), ou null
 * hors de la frise.
 */
export function positionAujourdhui(jour: string): number | null {
  return indiceMois(jour) < 0 ? null : positionFrise(jour) + 0.18
}

export interface Barre {
  texte: string
  demarche: Demarche
  debut: string
  fin: string
  /** Étapes que la barre représente : cochée quand toutes sont faites. Vide pour « Découverte ». */
  etapes: string[]
}

const DATES_BARRES: { debut: string; fin: string; etapes: string[] }[][] = [
  [
    { debut: "2026-12-03", fin: "2027-01-17", etapes: [] },
    { debut: "2027-01-18", fin: "2027-03-11", etapes: ["parcoursup-voeux-2027"] },
    { debut: "2027-03-12", fin: "2027-04-01", etapes: ["parcoursup-confirmation-2027"] },
    { debut: "2027-06-01", fin: "2027-07-10", etapes: ["parcoursup-phase-principale-2027"] },
  ],
  [
    { debut: "2027-03-01", fin: "2027-05-31", etapes: ["dse-2027"] },
    { debut: "2027-07-01", fin: "2027-08-31", etapes: ["crous-logement-2027"] },
  ],
  [{ debut: "2027-07-01", fin: "2027-09-30", etapes: ["cvec-2027", "inscription-admin-2027"] }],
]

export const FRISE = {
  libelle: atelier.frise.libelle,
  mois: atelier.frise.mois,
  pistes: atelier.frise.pistes.map((p, i) => ({
    lib: p.lib,
    demarche: p.barres[0].demarche as Demarche,
    barres: p.barres.map((b, j): Barre => ({ texte: b.texte, demarche: b.demarche as Demarche, ...DATES_BARRES[i][j] })),
  })),
}

/** Mois de la frise : passé, actuel ou à venir par rapport au jour. */
export function etatMois(i: number, jour: string): "passe" | "actuel" | "" {
  const [a, m] = partie(jour)
  const [x, y] = MOIS_FRISE[i]
  const k = x * 12 + y
  const n = a * 12 + m
  return k < n ? "passe" : k === n ? "actuel" : ""
}

export const TEXTES = {
  toast: atelier.toast,
  note: atelier.note,
  faites: atelier.faites[0],
  titreFaites: atelier.titreFaites,
  prochaine: atelier.tetes[0].lib,
  fait: atelier.tetes[0].fait,
}
