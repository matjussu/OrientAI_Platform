/**
 * Fiche d'école, variante B « chiffres d'abord » (ordre 2026-11-21-1625, choix de Matteo 15887). Fonctions pures : le bloc
 * `ecole` de la route (contrat OrientIA docs/catalogue/v3b/fiche_ecole_b/CONTRACT.md, version 3) devient le titre, les
 * étiquettes, le bandeau de quatre chiffres et les sections. Les règles du bandeau sont celles de l'oracle du contrat
 * (`extraire_vecteurs.affichage`), vérifiées par les vecteurs partagés (ecole-b.test.ts).
 *
 * Version 2 (relecture E1 et E2 du 21/11) : un chiffre du bandeau garde la condition qui le rend vrai.
 * Version 3 (contre-relecture du même soir, constats classés par Jarvis) :
 * - le moment d'entrée suit la colonne de la porte : une porte de prépa se dit « après une prépa », jamais « après un
 *   bac+2 » (B1) ;
 * - la tuile des places ne somme JAMAIS deux portes : une seule porte à l'entrée de la fiche, son nombre et son nom ;
 *   plusieurs, « Plusieurs voies » (C1) ;
 * - étiquettes de deux lignes au plus ; la portée et l'effectif du devenir dans la section (C2, C6) ; sous 50 diplômés,
 *   « sur N diplômés » dans la tuile (les comptes par situation ne sont pas en base) ;
 * - une seule section Coût ; la gratuité pour l'apprenti en tête (C4) ; « sur titres » dans chaque ligne d'admission sur
 *   titres, et sa définition seulement là (C5) ; parcours sans places dit « Non publié » (C7).
 */
import type { Ecole, Fiche } from "@/lib/api/fiches-schemas"
import { nombre } from "@/lib/clairiere/fiche"

/** Au-delà de cette part d'« autre situation », le devenir n'est pas mis en avant (B578, B632) : 50 %, décision de
 * Matteo 15892 du 21/11 (option A, 20 fiches sur 379 ; 40 % en aurait touché 32). */
export const SEUIL_AUTRE_PCT = 50
/** À partir de cette part, la tuile du devenir dit la part non détaillée (B2) : 165 des 166 devenirs mis en avant (mesure
 * du 21/11 ; à 15 %, 129). */
export const SEUIL_AUTRE_DIT_PCT = 10
/** Sous ce nombre de diplômés, la tuile dit AUSSI l'effectif, après la part non détaillée (Jarvis, 21/11 au soir : la
 * remplacer taisait 47 % d'inconnus chez ESRA). Mesure : 18 fiches, toutes avec une part non détaillée d'au moins 10 % ;
 * étiquette la plus longue 71 caractères, deux lignes en pleine largeur à 390 px (harness). */
export const SEUIL_PETIT_EFFECTIF = 50
export const SANS_DEVENIR = "Pas de chiffres publiés sur le devenir des diplômés de cette formation."
export const DEF_VISE = "Visé par l'État : le ministère contrôle ce diplôme d'école. Ce n'est pas un diplôme d'État."
/** Oracle vision du 21/11 (GEM : 200 places sur titres, entrée après le bac) : le titre est le diplôme déjà obtenu, bac compris. */
export const DEF_SUR_TITRES =
  "Sur titres (AST) : admission sur dossier, parfois avec des épreuves, au vu des diplômes déjà obtenus (le bac pour une entrée en 1re année)."
export const DEF_AUTRE =
  "Situation non détaillée : emploi à l'étranger, travail indépendant, recherche d'emploi ou autre, que la source ne distingue pas."
export const MAL_CONNU =
  "Pour plus de la moitié de ces diplômés, la source ne dit pas ce qu'ils font : ces chiffres disent peu de leur emploi réel."

/**
 * Leviers de falsification (règle 9), posés par les tests seulement (`__sabotage`) ; jamais par la page. Chacun casse un
 * mécanisme et doit faire rougir au moins un vecteur :
 *   portes_sans_entree (B1 v2) : toutes les portes principales, quelle que soit l'entrée de la fiche ;
 *   prepa_en_bac2 (B1 v3) : une porte de prépa est dite « après un bac+2 » ;
 *   somme_des_portes (C1 v3) : plusieurs portes de l'entrée sont additionnées ;
 *   devenir_sans_condition (B2) : « en emploi 12 mois après », sans « salarié en France » ni réserve ;
 *   niveau_sortie_seule (B3) : la tuile de niveau ne dit pas l'entrée ni la durée ;
 *   parcours_efface (B4) : la précision du parcours est ignorée ;
 *   peu_suivi (B5) : l'ancien « Peu suivi » ;
 *   reserve_remplacee (B2, 21/11 au soir) : sous 50 diplômés, l'effectif remplace la part non détaillée ;
 *   partiel_par_an (C1 v2) : un prix partiel est dit « par an en moyenne » ;
 *   lieu_efface (B571, affichage v4) : la ligne « Lieu de la formation » d'un diplôme délivré par une autre école disparaît.
 */
let SABOTAGE: string | null = null
export const __sabotage = (s: string | null) => {
  SABOTAGE = s
}

const pct = (v: number) => `${v} %`
const euros = (v: number) => `${nombre(v)} €`
const moment = (n: number) => (n === 0 ? "le bac" : `un bac+${n}`)

export const ecoleDe = (f: Fiche | null): Ecole | null => (f?.ecole ? f.ecole : null)

export interface Tuile {
  valeur: string
  libelle: string
  vide?: boolean
  /** Places et devenir : sur toute la largeur du bandeau, pour tenir en deux lignes à 390 px (mesure du 21/11 au soir :
   * 8 fiches à trois lignes en demi-largeur). */
  large?: boolean
}

/**
 * Affichage version 4 (B571, contrat OrientIA version 3 du bloc, 24/11) : quand le diplôme est délivré par une autre école
 * que celle de la fiche, le titre (`titre.libelle`, du moteur) le dit, et une ligne dit où la formation a lieu. Défaut
 * relu le 19/11 (S-32) : « HEC : Master of Science and Technology », diplôme de l'École polytechnique ; 8 fiches.
 */
export function titreEcole(e: Ecole): { titre: string; sous: string | null; lieu: string | null } {
  const sous = [SABOTAGE === "parcours_efface" ? null : e.titre.precision, e.titre.intitule].filter(Boolean).join(", ")
  const lieu = e.delivre_par && SABOTAGE !== "lieu_efface" ? `Lieu de la formation : ${e.delivre_par.lieu}` : null
  return { titre: e.titre.libelle, sous: sous || null, lieu }
}

/** Étiquette de reconnaissance (C7 v1) : ce que le grade change, pas le mot seul. */
export function etiquetteReconnaissance(e: Ecole): string | null {
  const r = e.reconnaissance
  if (r.grade) return `Grade de ${r.grade}`
  if (!r.vise) return null
  return (e.niveau?.sortie_bac_plus ?? 0) >= 5 ? "Visé, sans valeur de master" : "Visé, sans valeur de licence"
}

type Voie = NonNullable<Ecole["places"]>["voies"][number]
const estPrincipale = (x: Voie) => x.colonne === "principale" || x.colonne === "prepa"
const estPrepa = (x: Voie) => x.colonne === "prepa" && SABOTAGE !== "prepa_en_bac2"

/** Portes du ministère qui font entrer là où entre CETTE fiche : ni internationales, ni parts ou totaux d'une autre. */
export function portesDeLaFiche(e: Ecole): Voie[] {
  const n = e.niveau
  if (!n || !e.places) return []
  return e.places.voies.filter(
    (x) =>
      (SABOTAGE === "portes_sans_entree" ? estPrincipale(x) : x.entree_bac_plus === n.entree_bac_plus) &&
      typeof x.nombre === "number" && x.nombre > 0 && !x.internationale && !["partie", "egalite_partie", "total"].includes(x.role ?? ""),
  )
}

/** « après une prépa », « après une prépa ou un bac+2 », « après un bac+3 » : selon les portes de cette entrée (B1). */
export function momentFiche(e: Ecole): string {
  const n = e.niveau!
  const portes = (e.places?.voies ?? []).filter((x) => x.entree_bac_plus === n.entree_bac_plus && !x.internationale)
  const prepa = portes.some(estPrepa)
  const autre = portes.some((x) => !estPrepa(x))
  return prepa && !autre ? "une prépa" : prepa ? `une prépa ou ${moment(n.entree_bac_plus)}` : moment(n.entree_bac_plus)
}

/** Nom court d'une porte pour la tuile : « au concours BCE, après une prépa », « sur dossier, après un bac+3 ». */
function nomPorte(x: Voie): string {
  const quand = estPrepa(x) ? "une prépa" : moment(x.entree_bac_plus ?? 0)
  if (!estPrincipale(x)) return `après ${quand}, sur titres`
  if (/dossier/i.test(x.voie ?? "")) return `sur dossier, après ${quand}`
  if (/admission/i.test(x.voie ?? "")) return `en ${x.voie!.toLowerCase()}, après ${quand}`
  const v = x.voie ?? ""
  return `${!v ? "au concours" : /^concours/i.test(v) ? `au ${v[0].toLowerCase()}${v.slice(1)}` : `au concours ${v}`}, après ${quand}`
}

/** Quatre chiffres : niveau, prix, places, devenir ; étiquettes de deux lignes au plus (C6). */
export function bandeau(e: Ecole, f: Fiche): Tuile[] {
  const out: Tuile[] = []
  const n = e.niveau
  if (n) out.push({ valeur: `Bac+${n.sortie_bac_plus}`, libelle: SABOTAGE === "niveau_sortie_seule" ? "visé" : `en ${n.duree_ans} ans, après ${momentFiche(e)}` })
  out.push(tuilePrix(e))
  const ps = f.rubriques.places
  if (ps && typeof ps.valeur === "number") out.push({ valeur: String(nombre(ps.valeur)), libelle: `places sur Parcoursup en ${ps.session ?? ""}`.trim() })
  else if (e.titre.precision && SABOTAGE !== "parcours_efface") out.push({ valeur: "Non publié", libelle: "places de ce parcours", vide: true })
  else if (n) {
    const portes = portesDeLaFiche(e)
    // Une porte `egalite` dont des parts entrent à une autre année est un total de programme (E1 R1, Rennes) : pas la porte.
    const total = portes.some((x) => x.role === "egalite") && (e.places?.voies ?? []).some((x) => x.role === "egalite_partie" && x.entree_bac_plus !== n.entree_bac_plus)
    if (portes.length === 1 && !total) out.push({ valeur: String(nombre(portes[0].nombre!)), libelle: `places ${nomPorte(portes[0])}` })
    else if (portes.length > 1 && SABOTAGE === "somme_des_portes") out.push({ valeur: String(nombre(portes.reduce((s, x) => s + (x.nombre ?? 0), 0))), libelle: `places, après ${momentFiche(e)}` })
    else if (portes.length) out.push({ valeur: "Plusieurs voies", libelle: "d'entrée, voir Places" })
    else out.push({ valeur: "Non publié", libelle: "places", vide: true })
  }
  out.push({ ...tuileDevenir(e), large: true })
  for (const t of out) if (/^(places|d'entrée)/.test(t.libelle)) t.large = true
  return out
}

function tuilePrix(e: Ecole): Tuile {
  const p = e.prix
  if (!p || p.statut === "non_publie") return { valeur: "Non publié", libelle: "prix", vide: true }
  if (p.gratuit_apprentissage === "pour_l_apprenti") return { valeur: "Gratuit", libelle: "pour l'apprenti" }
  const app = p.gratuit_apprentissage === "en_apprentissage" ? ", gratuit en apprentissage" : ""
  if (p.statut === "total" && p.par_an_eur) return { valeur: euros(p.par_an_eur), libelle: app ? `par an${app}` : "par an en moyenne" }
  if (p.statut === "partiel" && p.par_an_eur && SABOTAGE === "partiel_par_an") return { valeur: euros(p.par_an_eur), libelle: `par an en moyenne${app}` }
  if (p.statut === "partiel" && p.par_an_eur) return { valeur: euros(p.par_an_eur), libelle: `par an, ${p.annees} années sur ${e.niveau?.duree_ans ?? "?"} publiées` }
  if (p.statut === "fourchette" && p.min_eur && p.max_eur) return { valeur: `${nombre(p.min_eur)} à ${euros(p.max_eur)}`, libelle: `le cursus, selon le parcours` }
  if (p.statut === "premiere_annee" && p.premiere_annee_eur) return { valeur: euros(p.premiere_annee_eur), libelle: "la 1re année" }
  if (p.statut === "texte" && p.par_an_eur) return { valeur: euros(p.par_an_eur), libelle: `par an environ${app}` }
  return { valeur: "Non publié", libelle: "prix", vide: true }
}

function tuileDevenir(e: Ecole): Tuile {
  const d = e.devenir
  if (!d) return { valeur: "Non publié", libelle: "devenir des diplômés", vide: true }
  const { emploi_salarie_fr: em, poursuite_etudes: et, autre } = d.parts_pct
  if (SABOTAGE === "devenir_sans_condition") return { valeur: pct(Math.max(em, et)), libelle: et > em ? "poursuivent leurs études" : "en emploi 12 mois après" }
  if (autre > SEUIL_AUTRE_PCT && SABOTAGE === "peu_suivi") return { valeur: "Peu suivi", libelle: `${pct(autre)} en situation non détaillée`, vide: true }
  if (autre > SEUIL_AUTRE_PCT) return { valeur: "Devenir mal connu", libelle: `${pct(autre)} dans une situation non détaillée`, vide: true }
  // « étudient » se lisait « font leurs études en France » (E2 A1) : le libellé de la source, la tuile étant pleine largeur.
  const tete = et > em ? "poursuivent leurs études en France" : "en emploi salarié en France"
  const part = autre >= SEUIL_AUTRE_DIT_PCT && SABOTAGE !== "reserve_remplacee" ? `, ${pct(autre)} non détaillés` : ""
  const effectif = d.suivis < SEUIL_PETIT_EFFECTIF ? `, sur ${nombre(d.suivis)} diplômés` : ""
  return { valeur: pct(Math.max(em, et)), libelle: tete + part + effectif }
}

/** Titre de la section du devenir : « APRÈS LE BACHELOR », « APRÈS LE DIPLÔME » au repli. */
export const titreApres = (e: Ecole) =>
  !e.titre.type ? "APRÈS LE DIPLÔME" : e.titre.type === "Programme grande école" ? "APRÈS LE PROGRAMME GRANDE ÉCOLE" : `APRÈS LE ${e.titre.type.toUpperCase()}`

export const valeurEcole = (e: Ecole): string[] => [e.valeur ?? "", e.reconnaissance.vise ? DEF_VISE : ""].filter(Boolean)

export interface LigneCout {
  fort: string | null
  texte: string
}

/** Une seule section Coût (C4) ; sur une fiche d'apprentissage gratuite pour l'apprenti, la gratuité vient en tête. */
export function coutEcole(e: Ecole): LigneCout[] | null {
  const p = e.prix
  if (!p) return null
  const tarif = p.annee_tarif ? ` (tarif ${p.annee_tarif})` : ""
  let prix: LigneCout | null = null
  if (p.statut === "total" && p.total_eur && p.par_an_eur) prix = { fort: euros(p.total_eur), texte: ` pour les ${p.annees} ans, soit ${euros(p.par_an_eur)} par an en moyenne${tarif}.` }
  else if (p.statut === "partiel" && p.par_an_eur) prix = { fort: `${euros(p.par_an_eur)} par an`, texte: ` pour les ${p.annees} premières années${tarif} ; le prix des années suivantes n'est pas publié.` }
  else if (p.statut === "fourchette" && p.min_eur && p.max_eur)
    prix = { fort: `${nombre(p.min_eur)} à ${euros(p.max_eur)}`, texte: ` pour le cursus${e.niveau ? ` de ${e.niveau.duree_ans} ans` : ""}, selon le parcours${tarif}.` }
  else if (p.statut === "premiere_annee" && p.premiere_annee_eur) prix = { fort: euros(p.premiere_annee_eur), texte: ` la 1re année${tarif}.` }
  else if (p.statut === "non_publie") prix = { fort: null, texte: "Prix non publié par l'Onisep." }
  else if (p.texte) prix = { fort: null, texte: `${p.texte[0].toUpperCase()}${p.texte.slice(1)}.` }
  const lignes: LigneCout[] = []
  if (p.gratuit_apprentissage === "pour_l_apprenti") {
    lignes.push({ fort: "Gratuit pour l'apprenti", texte: " (selon la fiche Parcoursup)." })
    if (prix) lignes.push({ fort: null, texte: "Hors apprentissage :" }, prix)
  } else if (prix) lignes.push(prix)
  const suite = p.suite
  if (suite) lignes.push({ fort: null, texte: `Suite du cursus : ${suite.replace(/années gratuits/, "années gratuites")} (selon l'Onisep).` })
  if (p.gratuit_apprentissage === "en_apprentissage") lignes.push({ fort: null, texte: "Gratuit en apprentissage (selon l'école)." })
  return lignes.length ? lignes : null
}

export interface LignePlaces {
  quand: string
  voies: string[]
}

function voieTexte(x: Voie): string {
  const nb = typeof x.nombre === "number" ? String(nombre(x.nombre)) : "non communiqué"
  if (estPrincipale(x)) {
    if (!x.voie) return `${nb} au concours`
    if (/dossier|admission/i.test(x.voie)) return `${nb} en ${x.voie.toLowerCase()}`
    return /^concours/i.test(x.voie) ? `${nb} au ${x.voie[0].toLowerCase()}${x.voie.slice(1)}` : `${nb} au concours ${x.voie}`
  }
  // Admission sur titres (C5) : le mot est toujours écrit, le libellé du document entre parenthèses.
  if (!x.voie || /^non communiqu/i.test(x.voie)) return `${nb} sur titres`
  return `${nb} sur titres (${x.voie})`
}

/** Places du ministère, rangées par moment d'entrée. Une part d'une porte (`egalite_partie`) qui nomme un campus s'écrit
 * « dont N à X » sous sa porte ; sans campus, elle garde sa ligne et une note dit que le ministère ne dit pas si elle
 * s'ajoute. Une porte sans nombre est dite « non communiqué », jamais 0. */
export function placesEcole(e: Ecole, f: Fiche): { avant: string[]; lignes: LignePlaces[]; notes: string[] } | null {
  const p = e.places
  if (!p || !p.voies.length) return null
  const lignes = new Map<string, string[]>()
  let ambigu = false
  let titres = false
  let derniere: { quand: string; i: number } | null = null
  for (const x of p.voies) {
    const quand = estPrepa(x) ? "Après une prépa" : `Après ${moment(x.entree_bac_plus ?? x.debut_programme ?? 0)}`
    if (x.role === "egalite_partie" && x.campus && derniere) {
      const l = lignes.get(derniere.quand)!
      l[derniere.i] += ` (dont ${typeof x.nombre === "number" ? nombre(x.nombre) : "non communiqué"} à ${x.campus})`
      continue
    }
    if (x.role === "egalite_partie") ambigu = true
    if (!estPrincipale(x)) titres = true
    const l = lignes.get(quand) ?? []
    l.push(voieTexte(x))
    lignes.set(quand, l)
    if (x.role === "egalite") derniere = { quand, i: l.length - 1 }
  }
  const ps = f.rubriques.places
  const avant: string[] = []
  if (ps && typeof ps.valeur === "number") avant.push(`Sur Parcoursup, cette formation offrait ${nombre(ps.valeur)} places${ps.session ? ` en ${ps.session}` : ""}.`)
  // E2 N1 (TBS) : quand le programme a plusieurs entrées, la section dit laquelle cette fiche décrit.
  if (e.niveau && new Set(p.voies.map((x) => x.entree_bac_plus)).size > 1) avant.push(`Cette fiche décrit l'entrée après ${momentFiche(e)}.`)
  avant.push(`Places offertes en ${p.session} pour tout le programme${p.toute_ecole ? ", tous campus" : ""} (ministère) :`)
  const notes: string[] = []
  if (e.titre.precision) notes.push("Ces places sont celles de tout le programme, pas de ce parcours.")
  const entree = portesDeLaFiche(e).reduce((s, x) => s + (x.nombre ?? 0), 0)
  if (ps && typeof ps.valeur === "number" && entree && ps.valeur > entree) notes.push("Parcoursup en compte plus que le ministère : les deux sources ne comptent pas la même chose.")
  if (ambigu) notes.push("Le ministère ne dit pas si les admissions sur titres s'ajoutent aux places du concours.")
  if (titres) notes.push(DEF_SUR_TITRES)
  return { avant, lignes: [...lignes].map(([quand, voies]) => ({ quand, voies })), notes }
}

export function devenirEcole(e: Ecole) {
  const d = e.devenir
  if (!d) return null
  const { emploi_salarie_fr: em, poursuite_etudes: et, autre } = d.parts_pct
  return {
    faits: [
      { valeur: pct(em), libelle: "en emploi salarié en France" },
      { valeur: pct(et), libelle: "poursuivent leurs études en France" },
      { valeur: pct(autre), libelle: "situation non détaillée" },
    ],
    // C2 et C6 : l'effectif et la portée en tête de la note, sous le bandeau.
    note:
      `${nombre(d.suivis)} diplômés${d.suivis < SEUIL_PETIT_EFFECTIF ? " seulement" : ""}, promotion ${d.promotion || "non dite"} : leur situation 12 mois après (ministère, InserSup), ${d.portee === "ecole_tous_campus" ? "pour ce diplôme, tous campus" : "pour ce diplôme"}.` +
      (d.salaire_median_net_eur ? ` Salaire net médian des salariés en France : ${euros(d.salaire_median_net_eur)} par mois (promotion ${d.salaire_promotion}).` : ""),
    definitions: autre >= SEUIL_AUTRE_DIT_PCT ? [DEF_AUTRE] : [],
    avertissement: autre > SEUIL_AUTRE_PCT ? MAL_CONNU : null,
  }
}
