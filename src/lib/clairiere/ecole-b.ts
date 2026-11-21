/**
 * Fiche d'école, variante B « chiffres d'abord » (ordre 2026-11-21-1625, choix de Matteo 15887). Fonctions pures : le bloc
 * `ecole` de la route (contrat OrientIA docs/catalogue/v3b/fiche_ecole_b/CONTRACT.md, version 2) devient le titre, les
 * étiquettes, le bandeau de quatre chiffres et les sections. Les règles du bandeau sont celles de l'oracle du contrat
 * (`extraire_vecteurs.affichage`), vérifiées par les vecteurs partagés (ecole-b.test.ts).
 *
 * Version 2 (relecture indépendante E1 et E2 du 21/11, constats classés par Jarvis) : un chiffre du bandeau garde la
 * condition qui le rend vrai. Places : seulement les portes de l'entrée de CETTE fiche (B1, C2, C3) ; niveau : durée et
 * entrée (B3) ; devenir : libellé exact de la source et part non détaillée (B2, C8) ; « Devenir mal connu » (B5) ; prix
 * selon sa structure (C1, C5, C6, C11) ; parcours gardé (B4) ; « visé » et « sur titres » expliqués (C10).
 */
import type { Ecole, Fiche } from "@/lib/api/fiches-schemas"
import { nombre } from "@/lib/clairiere/fiche"

/** Au-delà de cette part d'« autre situation », le devenir n'est pas mis en avant (B578, B632) : 50 %, décision de
 * Matteo 15892 du 21/11 (option A, 20 fiches sur 379 ; 40 % en aurait touché 32). */
export const SEUIL_AUTRE_PCT = 50
/** À partir de cette part, la tuile du devenir dit la part non détaillée (B2) : 165 des 166 devenirs mis en avant (mesure
 * du 21/11 ; à 15 %, 129). */
export const SEUIL_AUTRE_DIT_PCT = 10
/** Sous ce nombre de diplômés, l'effectif s'écrit dans la tuile (B577, validé par Jarvis le 21/11). */
export const SEUIL_PETIT_EFFECTIF = 50
export const SANS_DEVENIR = "Pas de chiffres publiés sur le devenir des diplômés de cette formation."
export const DEF_VISE = "Visé par l'État : le ministère contrôle ce diplôme d'école. Ce n'est pas un diplôme d'État."
/** Oracle vision du 21/11 (GEM, univ:eb39fbd029e) : 200 places « sur titres » en 1re année, entrée après le bac ; la
 * définition d'avant (« avec un premier diplôme ») la contredisait. Le titre est le diplôme déjà obtenu, bac compris. */
export const DEF_SUR_TITRES = "Sur titres : admission sur dossier, parfois avec des épreuves, au vu des diplômes déjà obtenus (le bac pour une entrée en 1re année)."
export const DEF_AUTRE =
  "Situation non détaillée : emploi à l'étranger, travail indépendant, recherche d'emploi ou autre, que la source ne distingue pas."
export const MAL_CONNU =
  "Pour plus de la moitié de ces diplômés, la source ne dit pas ce qu'ils font : ces chiffres disent peu de leur emploi réel."

/**
 * Leviers de falsification (règle 9), posés par les tests seulement (`__sabotage`) ; jamais par la page. Chacun casse un
 * mécanisme de la version 2 et doit faire rougir au moins un vecteur :
 *   portes_sans_entree (B1) : toutes les portes principales, quelle que soit l'entrée de la fiche ;
 *   devenir_sans_condition (B2) : « en emploi 12 mois après », sans « salarié en France » ni part non détaillée ;
 *   niveau_sortie_seule (B3) : la tuile de niveau ne dit pas l'entrée ni la durée ;
 *   parcours_efface (B4) : la précision du parcours est ignorée ;
 *   peu_suivi (B5) : l'ancien « Peu suivi » ;
 *   partiel_par_an (C1) : un prix partiel est dit « par an en moyenne ».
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
}

export function titreEcole(e: Ecole): { titre: string; sous: string | null } {
  const sous = [SABOTAGE === "parcours_efface" ? null : e.titre.precision, e.titre.intitule].filter(Boolean).join(", ")
  return { titre: e.titre.libelle, sous: sous || null }
}

/** Étiquette de reconnaissance (C7) : ce que le grade change, pas le mot seul. */
export function etiquetteReconnaissance(e: Ecole): string | null {
  const r = e.reconnaissance
  if (r.grade) return `Grade de ${r.grade}`
  if (!r.vise) return null
  return (e.niveau?.sortie_bac_plus ?? 0) >= 5 ? "Visé, sans valeur de master" : "Visé, sans valeur de licence"
}

type Voie = NonNullable<Ecole["places"]>["voies"][number]
const sorte = (x: Voie) =>
  /dossier/i.test(x.voie ?? "") ? "dossier" : x.colonne === "principale" || x.colonne === "prepa" || /concours/i.test(x.voie ?? "") ? "concours" : "titres"

/** Portes du ministère qui font entrer là où entre CETTE fiche (B1) : ni internationales, ni parts ou totaux d'une autre. */
export function portesDeLaFiche(e: Ecole): Voie[] {
  const n = e.niveau
  if (!n || !e.places) return []
  return e.places.voies.filter(
    (x) =>
      (SABOTAGE === "portes_sans_entree" ? x.colonne === "principale" || x.colonne === "prepa" : x.entree_bac_plus === n.entree_bac_plus) && typeof x.nombre === "number" && x.nombre > 0 && !x.internationale && !["partie", "egalite_partie", "total"].includes(x.role ?? ""),
  )
}

/** Quatre chiffres : niveau, prix, places, devenir. */
export function bandeau(e: Ecole, f: Fiche): Tuile[] {
  const out: Tuile[] = []
  const n = e.niveau
  if (n) out.push({ valeur: `Bac+${n.sortie_bac_plus}`, libelle: SABOTAGE === "niveau_sortie_seule" ? "visé" : `en ${n.duree_ans} ans, après ${moment(n.entree_bac_plus)}` })
  out.push(tuilePrix(e))
  const ps = f.rubriques.places
  if (ps && typeof ps.valeur === "number") out.push({ valeur: String(nombre(ps.valeur)), libelle: `places sur Parcoursup en ${ps.session ?? ""}`.trim() })
  else if ((SABOTAGE === "parcours_efface" || !e.titre.precision) && n && e.places) {
    const portes = portesDeLaFiche(e)
    if (portes.length) {
      const sortes = new Set(portes.map(sorte))
      const mot = sortes.size > 1 ? "" : sortes.has("dossier") ? " sur dossier" : sortes.has("titres") ? " sur titres" : " au concours"
      const campus = new Set(portes.map((x) => x.campus ?? null))
      const ou = campus.size === 1 && !campus.has(null) ? `, campus de ${[...campus][0]}` : e.places.toute_ecole ? ", tous campus" : ""
      out.push({
        valeur: String(nombre(portes.reduce((s, x) => s + (x.nombre ?? 0), 0))),
        libelle: `places${mot} en ${e.places.session}, entrée après ${moment(n.entree_bac_plus)}${ou}`,
      })
    }
  }
  out.push(tuileDevenir(e))
  return out
}

function tuilePrix(e: Ecole): Tuile {
  const p = e.prix
  if (!p) return { valeur: "Non publié", libelle: "prix", vide: true }
  if (p.gratuit_apprentissage === "pour_l_apprenti") return { valeur: "Gratuit", libelle: "pour l'apprenti, selon la fiche" }
  const app = p.gratuit_apprentissage === "en_apprentissage" ? ", gratuit en apprentissage" : ""
  if (p.statut === "total" && p.par_an_eur) return { valeur: euros(p.par_an_eur), libelle: `par an en moyenne${p.annees ? `, ${p.annees} ans` : ""}${app}` }
  if (p.statut === "partiel" && p.par_an_eur && SABOTAGE === "partiel_par_an") return { valeur: euros(p.par_an_eur), libelle: `par an en moyenne, ${p.annees} ans${app}` }
  if (p.statut === "partiel" && p.par_an_eur) return { valeur: euros(p.par_an_eur), libelle: `par an, ${p.annees} années sur ${e.niveau?.duree_ans ?? "?"} publiées${app}` }
  if (p.statut === "fourchette" && p.min_eur && p.max_eur)
    return { valeur: `${nombre(p.min_eur)} à ${euros(p.max_eur)}`, libelle: `le cursus${e.niveau ? ` de ${e.niveau.duree_ans} ans` : ""}, selon le parcours${app}` }
  if (p.statut === "premiere_annee" && p.premiere_annee_eur) return { valeur: euros(p.premiere_annee_eur), libelle: `la 1re année${app}` }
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
  return {
    valeur: pct(Math.max(em, et)),
    libelle:
      (et > em ? "poursuivent leurs études en France" : "en emploi salarié en France") +
      (autre >= SEUIL_AUTRE_DIT_PCT ? `, ${pct(autre)} non détaillés` : "") +
      (d.suivis < SEUIL_PETIT_EFFECTIF ? `, sur ${nombre(d.suivis)} diplômés` : "") +
      (d.portee === "ecole_tous_campus" ? ", toute l'école" : ""),
  }
}

/** Titre de la section du devenir : « APRÈS LE BACHELOR », « APRÈS LE DIPLÔME » au repli. */
export const titreApres = (e: Ecole) =>
  !e.titre.type ? "APRÈS LE DIPLÔME" : e.titre.type === "Programme grande école" ? "APRÈS LE PROGRAMME GRANDE ÉCOLE" : `APRÈS LE ${e.titre.type.toUpperCase()}`

export const valeurEcole = (e: Ecole): string[] => [e.valeur ?? "", e.reconnaissance.vise ? DEF_VISE : ""].filter(Boolean)

export function coutEcole(e: Ecole): { fort: string | null; texte: string; apprentissage: string | null } | null {
  const p = e.prix
  if (!p) return null
  const tarif = p.annee_tarif ? ` (tarif ${p.annee_tarif})` : ""
  const apprentissage =
    p.gratuit_apprentissage === "pour_l_apprenti"
      ? "Gratuit pour l'apprenti (selon la fiche) : le prix ci-dessus vaut hors apprentissage."
      : p.gratuit_apprentissage === "en_apprentissage"
        ? "Gratuit en apprentissage (selon l'école)."
        : null
  if (p.statut === "total" && p.total_eur && p.par_an_eur)
    return { fort: euros(p.total_eur), texte: ` pour les ${p.annees} ans, soit ${euros(p.par_an_eur)} par an en moyenne${tarif}.`, apprentissage }
  if (p.statut === "partiel" && p.par_an_eur)
    return { fort: `${euros(p.par_an_eur)} par an`, texte: ` pour les ${p.annees} premières années${tarif} ; le prix des années suivantes n'est pas publié.`, apprentissage }
  if (p.statut === "fourchette" && p.min_eur && p.max_eur)
    return { fort: `${nombre(p.min_eur)} à ${euros(p.max_eur)}`, texte: ` pour le cursus${e.niveau ? ` de ${e.niveau.duree_ans} ans` : ""}, selon le parcours${tarif}.`, apprentissage }
  if (p.statut === "non_publie") return { fort: null, texte: "Prix non publié par l'Onisep.", apprentissage }
  return p.texte ? { fort: null, texte: `${p.texte[0].toUpperCase()}${p.texte.slice(1)}.`, apprentissage } : null
}

export interface LignePlaces {
  quand: string
  voies: string[]
}

function voieTexte(x: Voie): string {
  const nb = typeof x.nombre === "number" ? String(nombre(x.nombre)) : "non communiqué"
  if (x.colonne === "principale" || x.colonne === "prepa") {
    if (!x.voie) return `${nb} au concours`
    if (/dossier|admission/i.test(x.voie)) return `${nb} en ${x.voie.toLowerCase()}`
    return /^concours/i.test(x.voie) ? `${nb} au ${x.voie[0].toLowerCase()}${x.voie.slice(1)}` : `${nb} au concours ${x.voie}`
  }
  if (!x.voie || /^non communiqu/i.test(x.voie)) return `${nb} sur titres`
  if (x.voie === "AST") return `${nb} sur titres (AST)`
  if (/admission/i.test(x.voie)) return `${nb} en ${x.voie.toLowerCase().replace(/^admissions internationales$/, "admission internationale")}`
  if (/^concours/i.test(x.voie)) return `${nb} au ${x.voie[0].toLowerCase()}${x.voie.slice(1)}`
  return `${nb} par ${x.voie}`
}

/** Places du ministère, rangées par moment d'entrée (C4, C9, C10). Une part d'une porte (`egalite_partie`) qui nomme un
 * campus s'écrit « dont N à X » sous sa porte ; sans campus, elle garde sa ligne et une note dit que le ministère ne dit
 * pas si elle s'ajoute. Une porte sans nombre est dite « non communiqué », jamais 0. */
export function placesEcole(e: Ecole, f: Fiche): { avant: string[]; lignes: LignePlaces[]; notes: string[] } | null {
  const p = e.places
  if (!p || !p.voies.length) return null
  const lignes = new Map<string, string[]>()
  let ambigu = false
  let titres = false
  let derniere: { quand: string; i: number } | null = null
  for (const x of p.voies) {
    const quand = x.colonne === "prepa" ? "Après une prépa" : `Après ${moment(x.entree_bac_plus ?? x.debut_programme ?? 0)}`
    if (x.role === "egalite_partie" && x.campus && derniere) {
      const l = lignes.get(derniere.quand)!
      l[derniere.i] += ` (dont ${typeof x.nombre === "number" ? nombre(x.nombre) : "non communiqué"} à ${x.campus})`
      continue
    }
    if (x.role === "egalite_partie") ambigu = true
    if (sorte(x) === "titres") titres = true
    const l = lignes.get(quand) ?? []
    l.push(voieTexte(x))
    lignes.set(quand, l)
    if (x.role === "egalite") derniere = { quand, i: l.length - 1 }
  }
  const ps = f.rubriques.places
  const avant: string[] = []
  if (ps && typeof ps.valeur === "number") avant.push(`Sur Parcoursup, cette formation offrait ${nombre(ps.valeur)} places${ps.session ? ` en ${ps.session}` : ""}.`)
  avant.push(`Aux concours de ${p.session}, pour tout le programme${p.toute_ecole ? ", tous campus" : ""} (ministère) :`)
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
    note:
      `Promotion ${d.promotion || "non dite"}, ${nombre(d.suivis)} diplômés : leur situation 12 mois après (ministère, InserSup), ${d.portee === "ecole_tous_campus" ? "pour toute l'école, tous campus" : "pour ce diplôme"}.` +
      (d.salaire_median_net_eur ? ` Salaire net médian des salariés en France : ${euros(d.salaire_median_net_eur)} par mois (promotion ${d.salaire_promotion}).` : ""),
    definitions: autre >= SEUIL_AUTRE_DIT_PCT ? [DEF_AUTRE] : [],
    avertissement: autre > SEUIL_AUTRE_PCT ? MAL_CONNU : null,
  }
}
