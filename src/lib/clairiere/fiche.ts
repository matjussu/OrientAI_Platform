/**
 * Fiche formation de la refonte Clairière (atelier : 2.4 Conv-5-fiche, ordinateur et téléphone). Fonctions pures : la
 * fiche de la route (`/v2/fiches`, plus les ajouts du contrat C5 quand le moteur les rend) devient les blocs de l'écran.
 * Le composant ne fait que les dessiner.
 *
 * Règle du contrat C5 (docs/refonte-clairiere/contrats/C5-fiche.md, 1.2) : une donnée absente fait disparaître son bloc,
 * sans texte de remplacement. Les états que l'atelier ne dessine pas suivent une proposition, isolée ici sous un nom
 * `CHOIX_*` pour basculer sans refonte, et listée pour Matteo (docs/refonte-clairiere/lot2c/README.md, « À trancher »).
 * Un moteur sans C5 (prod v2l, vecteur C5-R1) donne la fiche sans aucun bloc de C5.
 */
import { z } from "zod"

import type { Fiche } from "@/lib/api/fiches-schemas"
import { placer, texteDuree } from "@/lib/panneau/durees"

/**
 * Leviers de sabotage (règle 9), posés par les tests seulement :
 *   phrase_recomposee : le site refait la phrase d'insertion à partir du taux au lieu d'afficher celle du moteur (l'écart
 *     de C9 revient : « 59 % en emploi 12 mois après » contre la phrase de Claire), pour un BTS à partir de ses tuiles
 *     (`taux_emploi_12m`, sinon `taux_poursuite_etudes`) ;
 *   series_suivantes_ignorees : seule la première série d'un BTS est affichée (`autres_phrases` perdu) ;
 *   apprentissage_ignore : la phrase de l'apprentissage n'est pas affichée.
 */
let SABOTAGE: string | null = null
export const __sabotage = (s: string | null) => {
  SABOTAGE = s
}

type Chiffre = { champ: string; valeur: number | string; session: string | null; unite: string; source?: { id: string } }

/** Champs du contrat C5, lus avec tolérance (le schéma de la route les laisse passer). */
interface FicheC5 {
  selectivite?: "selective" | "non_selective"
  prepa_integree?: boolean
  lieu?: { commune: string | null; code_departement: string | null; departement?: string; lat: number; lon: number }
  insertion?: { dispositif: string; promotion: string; etablissement: string; diplome: string; chiffres: { champ: string; valeur: number; unite: string }[] }
  rubriques: Fiche["rubriques"] & { taux_acces_serie?: Chiffre[]; boursiers?: Chiffre; academie?: Chiffre }
}
const c5 = (f: Fiche) => f as unknown as Fiche & FicheC5

/**
 * M1 (ordre 2026-12-05-1405) : les phrases que le moteur fabrique (OrientIA `src/v2/insertion_m1.py`, rendues par
 * `GET /v2/fiches` depuis #390, 7fd16ec2, en prod le 05/12), les mêmes que celles que Claire reçoit. Le site les affiche
 * telles quelles, sans en refaire aucune (décision Matteo 16427 : une seule phrase, sur la fiche et dans la conversation).
 * Lues par safeParse, à part du schéma de la route : un champ absent ou mal formé fait retomber sur l'affichage d'avant M1,
 * jamais sur une page cassée ni sur le lot de fiches entier à `null`.
 */
const PhrasesInsertionSchema = z.object({
  cas: z.string(),
  phrase: z.string().min(1),
  precision: z.string().min(1).nullable().optional(),
  perimetre: z.string().min(1).nullable().optional(),
})
const PhrasesApprentissageSchema = z.object({ phrase: z.string().min(1), note: z.string().min(1).nullable().optional() })

/** Phrase, précision et périmètre d'insertion reçus du moteur, ou null (moteur d'avant M1, champ mal formé). */
export interface PhrasesInsertion {
  phrase: string
  precision: string | null
  perimetre: string | null
}

export function phrasesInsertion(f: Fiche): PhrasesInsertion | null {
  const ins = c5(f).insertion as { phrases?: unknown } | undefined
  const p = PhrasesInsertionSchema.safeParse(ins?.phrases)
  if (!p.success) return null
  return { phrase: p.data.phrase, precision: p.data.precision ?? null, perimetre: p.data.perimetre ?? null }
}

/**
 * M1 BTS (ordre 2026-12-10-1755) : les séries suivantes d'une fiche InserJeunes (`insertion.autres_phrases`, contrat de
 * la PR moteur #394 : même forme que `phrases`, dans l'ordre, absent quand il n'y a qu'une série). Liste mal formée,
 * même pour un seul élément : toute la liste est ignorée. Un périmètre dit « Première des deux séries » : afficher une
 * partie des séries ferait lire à l'élève un compte qui ne correspond pas à ce qu'il voit.
 */
export function autresPhrasesInsertion(f: Fiche): PhrasesInsertion[] {
  const ins = c5(f).insertion as { autres_phrases?: unknown } | undefined
  const p = z.array(PhrasesInsertionSchema).safeParse(ins?.autres_phrases)
  if (!p.success) return []
  return p.data.map((x) => ({ phrase: x.phrase, precision: x.precision ?? null, perimetre: x.perimetre ?? null }))
}

/** Phrase et note de l'apprentissage reçues du moteur (formations `psup_app` avec des candidats en recherche de contrat). */
export interface PhrasesApprentissage {
  phrase: string
  note: string | null
}

export function phrasesApprentissage(f: Fiche): PhrasesApprentissage | null {
  if (SABOTAGE === "apprentissage_ignore") return null
  const p = PhrasesApprentissageSchema.safeParse((f as { apprentissage_phrases?: unknown }).apprentissage_phrases)
  return p.success ? { phrase: p.data.phrase, note: p.data.note ?? null } : null
}

/**
 * Morceaux d'une phrase reçue, pour l'affichage seulement : un nombre et son unité, ou un rapport (« 59 % »,
 * « 1 954 », « 2 sur 32 » se coupent sinon en fin de ligne au téléphone), et un mot suivi de sa ponctuation haute (« en 2025 : »,
 * sinon « : » ouvre la ligne suivante) restent d'un tenant, dans un morceau `lie` que le composant met en
 * `white-space: nowrap`. Le moteur écrit une espace ordinaire dans « 1 954 » (son vérificateur lit l'insécable comme
 * 954 : OrientIA `docs/verite/m1-phrases/CODE.md`, section 3 bis, mesure du 03/12) : le site n'y touche pas, la phrase
 * reste la même à l'octet (morceaux recollés = phrase reçue, `fiche-m1.test.ts`).
 */
export function morceaux(texte: string): { texte: string; lie: boolean }[] {
  const out: { texte: string; lie: boolean }[] = []
  const n = "\\d{1,3}(?: \\d{3})*"
  const lie = new RegExp(`${n} sur ${n}|\\d{1,3}(?: \\d{3})+(?: %)?|\\d+(?:,\\d+)? %|\\S+ [:;!?]`, "g")
  let i = 0
  for (const m of texte.matchAll(lie)) {
    if (m.index > i) out.push({ texte: texte.slice(i, m.index), lie: false })
    out.push({ texte: m[0], lie: true })
    i = m.index + m[0].length
  }
  if (i < texte.length) out.push({ texte: texte.slice(i), lie: false })
  return out
}

/** Nombre à la française avec l'espace insécable de l'atelier (« 3 054 », U+00A0 et non l'espace fine de toLocaleString). */
export const nombre = (v: number | string) => (typeof v === "number" ? v.toLocaleString("fr-FR").replace(/\u202F/g, "\u00A0") : v)
/**
 * « 45 % » : espace insécable (U+00A0) devant « % », règle « nombre et unité » du README de l'atelier, que l'atelier
 * n'applique pas (espace ordinaire, 22 sur Conv-5-fiche-ordi, relevé du 16/10) ; décision Matteo 12865 relayée par Jarvis.
 */
const pctTexte = (v: number | string) => `${nombre(v)}\u00a0%`

// ---------------- En-tête ----------------

/**
 * Le mot « fiche » ne dit rien à un élève (Matteo, 02/12) : le surtitre du panneau dit ce qu'on regarde. Ordre de Jarvis
 * (go C, Matteo 16305 ; mots validés, 16308). Les noms de documents officiels (« Fiche Parcoursup »…) restent.
 */
export const SURTITRE_FICHE = "LA FORMATION"

export interface Etiquette {
  texte: string
}

/**
 * Plus d'étiquette « Non sélective » (ordre 2026-12-02-0910, point 5 ; Matteo 16250) : au test du 01/12, elle s'affichait au-dessus
 * d'un taux d'accès de 7 % (Emma). Le taux d'accès et sa phrase restent. Le champ `selectivite` de la fiche C5 reste lu tel quel par
 * le schéma (posé par le moteur, src/api/fiches.py:180) : seul l'affichage part. Sa définition au toucher (6.5, « à valider » depuis le
 * 16/10) part avec elle, rien d'autre ne la lisait.
 */
export function etiquettes(f: Fiche): Etiquette[] {
  const g = c5(f)
  const p = placer({ type: f.type, type_libelle: f.type_libelle, espace: f.espace, annee: f.annee, lien: f.lien })
  return [
    ...(p ? [{ texte: texteDuree(p) }] : []),
    ...(f.statut ? [{ texte: f.statut }] : []),
    ...(g.prepa_integree ? [{ texte: "Prépa intégrée" }] : []),
  ]
}

// ---------------- Vignette ----------------

/** Fonction proj() du prototype (constantes du contrat, C5-fiche.json « projection_vignette ») ; viewBox 150 x 145. */
export const PROJECTION = { latRef: 46.5, dlon: 5.2, kx: 14.2, latN: 51.3, ky: 14.2 } as const
/** Boîte de la métropole et de la Corse : hors d'elle, pas de vignette (contrat, 4 ; 6.4). */
export const METROPOLE = { latMin: 41.2, latMax: 51.2, lonMin: -5.3, lonMax: 9.7 } as const

const dixieme = (v: number) => Math.round(v * 10) / 10

export function projeter(lat: number, lon: number): [number, number] {
  const k = Math.cos((PROJECTION.latRef * Math.PI) / 180)
  return [dixieme((lon + PROJECTION.dlon) * k * PROJECTION.kx), dixieme((PROJECTION.latN - lat) * PROJECTION.ky)]
}

export interface Vignette {
  texte: string
  aria: string
  repere: [number, number]
}

/** 6.4 : outre-mer et coordonnées hors de la boîte, pas de vignette (proposition : bloc absent). */
export function vignette(f: Fiche): Vignette | null {
  const l = c5(f).lieu
  if (!l || !l.commune) return null
  if (l.lat < METROPOLE.latMin || l.lat > METROPOLE.latMax || l.lon < METROPOLE.lonMin || l.lon > METROPOLE.lonMax) return null
  return {
    texte: l.code_departement ? `${l.commune} (${l.code_departement})` : l.commune,
    aria: `Voir sur la carte : ${l.commune}${l.departement ? `, ${l.departement}` : ""}`,
    repere: projeter(l.lat, l.lon),
  }
}

/** Lieu de la vue agrandie (F3) : mêmes conditions que la vignette, qui l'ouvre ; coordonnées de C5.lieu. */
export function lieuCarte(f: Fiche): { lat: number; lon: number; commune: string } | null {
  const l = c5(f).lieu
  if (!vignette(f) || !l || !l.commune) return null
  return { lat: l.lat, lon: l.lon, commune: l.commune }
}

// ---------------- Admission ----------------

export interface Tendance {
  valeurs: string[]
  annees: string[]
  hauteurs: number[]
  aria: string
}

/** Hauteur des barres (déduite de l'atelier, aucune règle écrite) : la plus haute barre fait 25 px, les autres au prorata ;
 * redonne 23, 25, 20 px pour 53, 57, 45 %. À valider avec les cas 6.x. */
export const CHOIX_HAUTEUR_TENDANCE_MAX = 25

/** Trois sessions consécutives se terminant à la session du taux (contrat, 4) ; sinon pas de tendance. */
export function tendance(f: Fiche): Tendance | null {
  const serie = (c5(f).rubriques.taux_acces_serie ?? []).filter((c) => typeof c.valeur === "number" && c.session)
  const taux = f.rubriques.taux_acces
  if (serie.length < 3 || !taux) return null
  const trois = serie.slice(-3)
  const annees = trois.map((c) => c.session as string)
  const suite = annees.every((a, i) => Number(a) === Number(annees[0]) + i)
  if (!suite || annees[2] !== taux.session) return null
  const valeurs = trois.map((c) => c.valeur as number)
  const max = Math.max(...valeurs)
  return {
    valeurs: valeurs.map(pctTexte),
    annees,
    hauteurs: valeurs.map((v) => (max > 0 ? Math.round((v / max) * CHOIX_HAUTEUR_TENDANCE_MAX) : 0)),
    aria: `Taux de proposition : ${trois.map((c) => `${pctTexte(c.valeur)} en ${c.session}`).join(", ")}`,
  }
}

export interface Admission {
  titre: string
  taux: number | null
  /** Sous l'anneau : la phrase du taux d'accès, N remplacé par le taux de la fiche ; null sans taux. */
  phrase: string | null
  /** Nom de l'anneau pour les lecteurs d'écran (la phrase, lue juste après, porte l'explication) ; null sans taux. */
  aria: string | null
  detail: string | null
  tendance: Tendance | null
  /** M1, C1 : phrase et note de l'apprentissage du moteur, sous le détail ; null hors apprentissage ou moteur d'avant M1. */
  apprentissage: PhrasesApprentissage | null
}

/**
 * Phrases du taux d'accès, mot pour mot, les mêmes que le moteur (OrientIA src/v2/outils.py, TAUX_ACCES_PSUP et
 * TAUX_ACCES_MASTER, prod c9ede76b du 01/12). Parcoursup : validée par Matteo (Telegram 16149) ; master (MonMaster, le
 * taux y est rapporté aux candidatures) : validée par Matteo (16172). Seul « N % » change. Elles remplacent « des
 * candidats ont reçu une proposition », raccourci faux (ordre 2026-12-01-0951, option A de Matteo, 16191).
 */
export const TAUX_ACCES_PSUP =
  "Sur tous les candidats qui ont postulé à cette formation, N % ont reçu une proposition d'admission, ou en auraient reçu une s'ils n'étaient pas déjà partis ailleurs. Certains l'ont acceptée, d'autres l'ont refusée."
export const TAUX_ACCES_MASTER =
  "Sur toutes les candidatures reçues par cette formation, N % ont reçu une proposition d'admission, ou en auraient reçu une si le candidat n'était pas déjà parti ailleurs. Certains l'ont acceptée, d'autres l'ont refusée."
/**
 * Plateforme dont on ne connaît pas la définition du taux (université, école, ou plateforme à venir) : pas de phrase
 * d'une autre plateforme, le seul nom du chiffre, comme sur les cartes. Aucune fiche de ce genre ne porte de taux dans
 * les fixtures de la route au 01/12 (espace univ : 0 sur 12) ; le cas est gardé pour qu'un taux nouveau ne soit jamais
 * expliqué à tort.
 */
export const TAUX_ACCES_SANS_DEFINITION = "Taux d'accès"

/** La phrase du taux d'accès de la fiche, par sa plateforme (le moteur choisit par l'espace : psup ou mm). */
export function phraseTauxAcces(f: Fiche, taux: number): string {
  const modele = f.plateforme === "parcoursup" ? TAUX_ACCES_PSUP : f.plateforme === "monmaster" ? TAUX_ACCES_MASTER : null
  return modele ? modele.replace("N %", pctTexte(taux)) : TAUX_ACCES_SANS_DEFINITION
}

/**
 * Bloc Admission. Sans taux (apprentissage, 6.3) : proposition, garder « N places » seul. Rien du tout : bloc absent.
 */
export function admission(f: Fiche): Admission | null {
  const r = f.rubriques
  const taux = typeof r.taux_acces?.valeur === "number" ? r.taux_acces.valeur : null
  const places = r.places?.valeur
  const candidats = r.candidats?.valeur
  const detail =
    places !== undefined && candidats !== undefined && taux !== null
      ? `${nombre(places)} places pour ${nombre(candidats)} candidats`
      : places !== undefined
        ? `${nombre(places)} places`
        : null
  const app = phrasesApprentissage(f)
  if (taux === null && !detail && !app) return null
  const session = r.taux_acces?.session ?? r.places?.session ?? null
  return {
    titre: session ? `ADMISSION ${session}` : "ADMISSION",
    taux,
    phrase: taux !== null ? phraseTauxAcces(f, taux) : null,
    aria: taux !== null ? `Taux d'accès : ${pctTexte(taux)}` : null,
    detail,
    tendance: taux !== null ? tendance(f) : null,
    apprentissage: app,
  }
}

// ---------------- Qui est admis ----------------

export const COULEURS_MENTIONS = ["#CFDCC6", "#7FA176", "#5E8A5A", "#1F3D2B"] as const

export interface Segment {
  libelle: string
  legende: string
  valeur: number
  couleur: string
}

/** 6.6 (proposé) : quatre segments comme l'atelier, TB = très bien + très bien avec félicitations (la base les donne à part). */
export const CHOIX_TB_AVEC_TBF = true

export function mentions(f: Fiche): Segment[] | null {
  const m = new Map((f.rubriques.mentions_admis ?? []).map((c) => [c.champ, c.valeur]))
  const v = (k: string) => (typeof m.get(k) === "number" ? (m.get(k) as number) : null)
  const tb = v("part_mention_tb")
  const tbf = v("part_mention_tbf")
  const parts: [string, string, number | null][] = [
    ["sans mention", "Sans mention", v("part_mention_sans_mention")],
    ["assez bien", "AB", v("part_mention_ab")],
    ["bien", "B", v("part_mention_b")],
    ["très bien", "TB", tb === null ? null : tb + (CHOIX_TB_AVEC_TBF ? (tbf ?? 0) : 0)],
  ]
  if (parts.some(([, , x]) => x === null)) return null
  return parts.map(([libelle, legende, valeur], i) => ({ libelle, legende, valeur: valeur as number, couleur: COULEURS_MENTIONS[i] }))
}

export const ariaMentions = (s: Segment[]) => `Mention au bac des admis : ${s.map((x) => `${x.libelle} ${pctTexte(x.valeur)}`).join(", ")}`

export interface Fait {
  valeur: string
  libelle: string
}

/** Rangée sous les mentions : bac général (route), boursiers et académie (C5) ; chacun disparaît seul. */
export function promo(f: Fiche): Fait[] {
  const g = c5(f).rubriques
  const bac = f.rubriques.bac_admis?.find((c) => c.champ === "repartition_admis_bac_general")
  return [
    ...(bac ? [{ valeur: pctTexte(bac.valeur), libelle: "bac général" }] : []),
    ...(g.boursiers ? [{ valeur: pctTexte(g.boursiers.valeur), libelle: "boursiers" }] : []),
    ...(g.academie ? [{ valeur: pctTexte(g.academie.valeur), libelle: "de l'académie" }] : []),
  ]
}

// ---------------- Coût ----------------

export interface Cout {
  /** Morceaux du texte ; `fort` en gras, comme l'atelier (« 178 € par an, plus 105 € de CVEC »). */
  morceaux: { texte: string; fort?: boolean }[]
}

/**
 * 6.2 (proposé) : droits + CVEC, la phrase de l'atelier ; droits seuls ou scolarité annuelle : « X € par an » ; droits à
 * 0 € (398 formations, des CPGE publiques entre autres) : « Pas de droits d'inscription » ; scolarité du cycle seule,
 * fourchette, « gratuit pour l'apprenti » : bloc absent tant qu'une phrase n'est pas validée.
 */
export const CHOIX_COUT_ZERO = "Pas de droits d'inscription"

export function cout(f: Fiche): Cout | null {
  const m = new Map((f.rubriques.cout ?? []).map((c) => [c.champ, c.valeur]))
  const euros = (v: number | string | undefined) => `${nombre(v as number)} €`
  const droits = m.get("cout.droits_inscription_eur")
  const cvec = m.get("cout.cvec_eur")
  const annuel = m.get("cout.scolarite_annuel_eur")
  if (droits === 0) return { morceaux: [{ texte: CHOIX_COUT_ZERO }] }
  if (droits !== undefined && cvec !== undefined)
    return { morceaux: [{ texte: euros(droits), fort: true }, { texte: " par an, plus " }, { texte: euros(cvec), fort: true }, { texte: " de CVEC" }] }
  const seul = droits ?? annuel
  if (seul !== undefined) return { morceaux: [{ texte: euros(seul), fort: true }, { texte: " par an" }] }
  return null
}

// ---------------- Après ----------------

/** 6.7 (proposé) : titre « APRÈS LA LICENCE » de l'atelier, « APRÈS LE BUT » du prototype, même règle par type. */
export const CHOIX_TITRES_APRES: Readonly<Record<string, { titre: string; cette: string }>> = {
  licence: { titre: "APRÈS LA LICENCE", cette: "cette licence" },
  but: { titre: "APRÈS LE BUT", cette: "ce BUT" },
  bts: { titre: "APRÈS LE BTS", cette: "ce BTS" },
  master: { titre: "APRÈS LE MASTER", cette: "ce master" },
  cpge: { titre: "APRÈS LA PRÉPA", cette: "cette prépa" },
  cupge: { titre: "APRÈS LA PRÉPA", cette: "cette prépa" },
  pass: { titre: "APRÈS LE PASS", cette: "ce PASS" },
  las: { titre: "APRÈS LA LAS", cette: "cette LAS" },
  ecole_ingenieur: { titre: "APRÈS L'ÉCOLE", cette: "cette école" },
}
const APRES_DEFAUT = { titre: "APRÈS LA FORMATION", cette: "cette formation" }

/**
 * Taux d'insertion en pourcentage arrondi à l'unité, comme les autres chiffres de la fiche (« 33 % en emploi 12 mois
 * après ») : décision Matteo 12865 (16/10), à la place de la forme « 1 sur 3 » du prototype, qui mêlait deux échelles.
 */
export const tauxInsertion = (taux: number) => pctTexte(Math.round(taux))

export interface Apres {
  titre: string
  /** M1 : les phrases du moteur ; quand elles sont là, plus aucune tuile (`faits` vide), plus aucun taux seul. */
  phrases: PhrasesInsertion | null
  /** M1 BTS : les séries suivantes, chacune rendue comme `phrases`, à la suite ; vide sans `phrases`. */
  autres: PhrasesInsertion[]
  faits: Fait[]
  /** Ligne d'absence de l'atelier quand l'établissement n'a aucun chiffre (Q7 B : jamais le national). */
  vide: string | null
}

export function apres(f: Fiche): Apres {
  const t = (f.type && CHOIX_TITRES_APRES[f.type]) || APRES_DEFAUT
  const ins = c5(f).insertion
  const v = new Map((ins?.chiffres ?? []).map((c) => [c.champ, c.valeur]))
  const faits: Fait[] = []
  // InserSup depuis #202, InserJeunes (BTS) depuis l'ordre 2026-12-10-1755 : même forme, même rendu.
  const ph = ins?.dispositif === "InserSup" || ins?.dispositif === "InserJeunes" ? phrasesInsertion(f) : null
  const autres = ph && ins?.dispositif === "InserJeunes" && SABOTAGE !== "series_suivantes_ignorees" ? autresPhrasesInsertion(f) : []
  if (ph && SABOTAGE === "phrase_recomposee") {
    const emploi = v.get("taux_emploi_salarie_fr_12m") ?? v.get("taux_emploi_12m")
    const poursuite = v.get("taux_poursuite_etudes")
    const recomposee =
      emploi !== undefined ? `${tauxInsertion(emploi)} en emploi 12 mois après.` : poursuite !== undefined ? `${tauxInsertion(poursuite)} poursuivent leurs études.` : null
    if (recomposee) return { titre: t.titre, phrases: { ...ph, phrase: recomposee }, autres, faits, vide: null }
  }
  if (ph) return { titre: t.titre, phrases: ph, autres, faits, vide: null }
  // Repli : moteur d'avant M1 (champ `phrases` absent ou mal formé) : les tuiles d'avant, inchangées.
  if (ins?.dispositif === "InserSup") {
    if (v.has("taux_emploi_salarie_fr_12m")) faits.push({ valeur: tauxInsertion(v.get("taux_emploi_salarie_fr_12m")!), libelle: "en emploi 12 mois après" })
    if (v.has("effectif_poursuivants")) faits.push({ valeur: String(nombre(v.get("effectif_poursuivants")!)), libelle: "ont poursuivi leurs études" })
    if (v.has("effectif_sortants")) faits.push({ valeur: String(nombre(v.get("effectif_sortants")!)), libelle: "entrés dans la vie active" })
  } else if (ins?.dispositif === "InserJeunes") {
    if (v.has("taux_emploi_12m")) faits.push({ valeur: tauxInsertion(v.get("taux_emploi_12m")!), libelle: "en emploi 12 mois après" })
    if (v.has("taux_poursuite_etudes")) faits.push({ valeur: tauxInsertion(v.get("taux_poursuite_etudes")!), libelle: "poursuivent leurs études" })
  }
  // B592 : une fiche d'école donne son devenir dans sa propre section (`selon_ecole`, en texte), jamais dans `insertion`
  // (0 sur 379 dans la base 6c6761484548, relevé du 21/11). La ligne d'absence y contredisait ce devenir sur 186 fiches :
  // sur une fiche qui porte cette section, l'absence ne se dit plus, et le bloc disparaît (règle 1.2 du contrat C5).
  const silence = faits.length > 0 || selonEcole(f) !== null
  return { titre: t.titre, phrases: null, autres: [], faits, vide: silence ? null : `Pas encore de chiffres d'insertion pour ${t.cette}.` }
}

// ---------------- Note des sources et pied ----------------

/** 6.8 (proposé) : noms courts des sources, dans l'ordre de la fiche ; la session pour Parcoursup. */
export const CHOIX_NOMS_SOURCES: Readonly<Record<string, string>> = {
  parcoursup_2025: "Parcoursup 2025",
  page_publique_parcoursup: "Parcoursup 2025",
  parcoursup_apprentissage_2025: "Parcoursup 2025",
  page_publique_monmaster: "MonMaster",
  service_public_f36520: "Service-public.fr",
  tableau_droits_2026_2027: "Ministère de l'Enseignement supérieur",
  code_travail_l6211_1: "Code du travail",
  onisep_ideo_actions_es: "Onisep",
}
/** Dispositifs d'insertion : nommés par préfixe d'identifiant (base 8f1827b322de : insersup, insersup_salaires_2022,
 * inserjeunes_bts, inserjeunes_cfa_bts ; relevé du 16/10 sur insertion_lue). */
const PREFIXES_SOURCES: readonly [string, string][] = [["insersup", "InserSup"], ["inserjeunes", "InserJeunes"]]
export const nomSource = (id: string) =>
  CHOIX_NOMS_SOURCES[id] ?? (/^parcoursup/.test(id) ? "Parcoursup" : PREFIXES_SOURCES.find(([p]) => id.startsWith(p))?.[1])

/** Parcoursup se regroupe sur ses années (« Parcoursup 2023 à 2025 » quand la tendance en montre trois). */
const ANNEE_PARCOURSUP = /^parcoursup(?:_apprentissage)?_(\d{4})$/

export function noteSources(f: Fiche): string | null {
  const vus: { id: string; session: string | null }[] = []
  const relever = (x: unknown): void => {
    if (Array.isArray(x)) return x.forEach(relever)
    if (x && typeof x === "object") {
      // Chiffres de la route : `source.id` ; chiffres ajoutés par C5 (série, promo) : `source_id` à plat (C5-fiche.md, 2).
      const o = x as { source?: { id?: string }; source_id?: string; session?: string | null }
      const id = o.source?.id ?? o.source_id
      if (id) vus.push({ id, session: o.session ?? null })
    }
  }
  Object.values(c5(f).rubriques).forEach(relever)
  const ins = c5(f).insertion as { source_id?: string } | undefined
  if (ins?.source_id) vus.push({ id: ins.source_id, session: null })
  const annees = new Set<number>()
  const noms: string[] = []
  for (const { id, session } of vus) {
    const a = ANNEE_PARCOURSUP.exec(id)?.[1] ?? (id === "page_publique_parcoursup" ? session : null)
    if (a) {
      if (!noms.includes("Parcoursup")) noms.push("Parcoursup")
      annees.add(Number(a))
      continue
    }
    const n = nomSource(id)
    if (n && !noms.includes(n)) noms.push(n)
  }
  const tri = [...annees].sort()
  const parcoursup = tri.length > 1 ? `Parcoursup ${tri[0]} à ${tri.at(-1)}` : tri.length ? `Parcoursup ${tri[0]}` : "Parcoursup"
  const sortie = noms.map((n) => (n === "Parcoursup" ? parcoursup : n))
  return sortie.length ? sortie.join(", ") : null
}

/** Libellé du bouton du pied de la fiche. F1 (lot Dauphine) : une fiche lue sur le site d'une université renvoie vers
 * la page de cette université (avant, tout ce qui n'était pas MonMaster était dit « Parcoursup »). */
export const libellePlateforme = (f: Fiche, tel = false) =>
  f.plateforme === "monmaster"
    ? "MonMaster"
    : f.plateforme === "universite"
      // Nom d'usage donné par le back (Matteo 13863). Téléphone : forme courte, comme « Sauvegarder » ; la forme longue
      // débordait de la feuille à 390 px (oracle vision du 30/10).
      ? tel ? `Site de ${f.site_nom ?? "l'université"}` : `Voir sur le site de ${f.site_nom ?? "l'université"}`
      // V3b (B536) : une école hors Parcoursup renvoie vers sa page de l'Onisep (le lien que donne le back).
      : f.plateforme === "ecole"
        ? tel ? "Onisep" : "Voir sur l'Onisep"
        : "Parcoursup"

/** F1 : valeurs lues sur le site de l'université, chacune avec sa page ; vide quand la route n'en porte pas. */
export const selonUniversite = (f: Fiche) => f.selon_universite ?? []

/** V3b (B536) : lignes de la fiche d'une école (entrée et durée, valeur du diplôme, prix, places, devenir), telles que le
 * back les donne, avec leurs sources ; null quand la route n'en porte pas (toute fiche avant le déploiement du back). */
export const selonEcole = (f: Fiche) => (f.selon_ecole && f.selon_ecole.lignes.length ? f.selon_ecole : null)
