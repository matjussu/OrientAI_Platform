/**
 * Textes de la page Rendez-vous, version équipe (écrans 8.4 et 8.5). Les textes fixes viennent de l'atelier
 * (rendez-vous-atelier.json, produit par scripts/refonte-clairiere/donnees-rendez-vous.mjs) ; les phrases qui dépendent
 * du jour, de l'heure ou de la personne sont composées ici, et rendez-vous.test.ts vérifie qu'elles redonnent
 * exactement celles de l'atelier pour Ella, le jeudi 18 février 2027 à 18 h 00.
 */
import atelier from "./rendez-vous-atelier.json"
import { DUREE_MINUTES, PERSONNES, type IdPersonne, type Personne } from "./creneaux"
import { dateCourte } from "./echeances"
import type { RendezVous } from "./rendez-vous"

export const TEXTES_RDV = atelier

const NBSP = " "
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"]
const JOURS_ABREGES = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."]
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]

const date = (iso: string) => {
  const [a, m, j] = iso.split("-").map(Number)
  return new Date(a, m - 1, j)
}
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

export const personne = (id: IdPersonne): Personne => PERSONNES.find((p) => p.id === id)!

/** « jeu. » et « 11 » (cases des jours). */
export const jourAbrege = (iso: string) => JOURS_ABREGES[date(iso).getDay()]
export const numeroJour = (iso: string) => String(date(iso).getDate())
/** « jeu. 11 février », « ven. 12 février, complet » (nom accessible des cases). */
export const libelleJour = (iso: string, complet: boolean) => `${jourAbrege(iso)} ${numeroJour(iso)} ${MOIS[date(iso).getMonth()]}${complet ? ", complet" : ""}`
/** « Jour, février 2027 » : mois et année du premier jour proposé. */
export const libelleJours = (premier: string) => `Jour, ${MOIS[date(premier).getMonth()]} ${date(premier).getFullYear()}`
/** « Heure, jeudi 18 février ». */
export const libelleHeures = (iso: string) => `Heure, ${JOURS[date(iso).getDay()]} ${numeroJour(iso)} ${MOIS[date(iso).getMonth()]}`

/** « 18 h 00 » (espaces ordinaires, comme l'atelier). */
export const heureTexte = (hhmm: string) => {
  const [h, m] = hhmm.split(":")
  return `${Number(h)} h ${m}`
}
/** « 18 février » */
export const dateLongueRdv = (iso: string) => `${numeroJour(iso)} ${MOIS[date(iso).getMonth()]}`
/** « Jeudi, 18 h 00 » (récapitulatif de l'ordinateur). */
export const jourHeure = (iso: string, hhmm: string) => `${majuscule(JOURS[date(iso).getDay()])}, ${heureTexte(hhmm)}`
/** « Jeudi 18 février, 18 h 00 » (barre du téléphone). */
export const barreDate = (iso: string, hhmm: string) => `${majuscule(JOURS[date(iso).getDay()])} ${dateLongueRdv(iso)}, ${heureTexte(hhmm)}`
/** « En visio avec Ella » */
export const barreQui = (p: Personne) => `En visio avec ${p.prenom}`
/** « Ella, cofondatrice de Clairière » */
export const quiRole = (p: Personne) => `${p.prenom}, ${p.role.charAt(0).toLowerCase()}${p.role.slice(1)}`
/** « En visio, 20 minutes » */
export const enVisio = () => `En visio, ${DUREE_MINUTES}${NBSP}minutes`
/** « Résumé de « Informatique après le bac à Toulouse » transmis » */
export const resumeTransmis = (titre: string) => `Résumé de «${NBSP}${titre}${NBSP}» transmis`
/** « Ella lit ce résumé avant l'échange. Rien d'autre de vos conversations. » */
export const noteLecture = (p: Personne) => `${p.prenom} lit ce résumé avant l'échange. Rien d'autre de vos conversations.`
/** « Jeudi à 18 h 00, en visio avec Ella » (écran 8.5) */
export const titreConfirme = (iso: string, hhmm: string, p: Personne) => `${majuscule(JOURS[date(iso).getDay()])} à ${heureTexte(hhmm)}, en visio avec ${p.prenom}`
/** « Ella, cofondatrice de Clairière, 20 minutes. Le lien de la visio est parti par e-mail. » */
export const texteConfirme = (p: Personne) => `${quiRole(p)}, ${DUREE_MINUTES}${NBSP}minutes. Le lien de la visio est parti par e-mail.`
/** « TRANSMIS À ELLA » */
export const transmisA = (p: Personne) => `TRANSMIS À ${p.prenom.toUpperCase()}`

/** Le rendez-vous tel que l'accueil le lit (écran 1.6 : « 18 févr. », « Visio avec Ella », « 18 h 00 »). */
export function rendezVousEnregistre(o: { id: IdPersonne; jour: string; heure: string; resume: string | null; conversation: string | null; reservation: string }): RendezVous {
  const p = personne(o.id)
  return {
    date: o.jour,
    libelle: dateCourte(o.jour),
    quoi: `Visio avec ${p.prenom}`,
    heure: heureTexte(o.heure),
    avec: p.prenom,
    debut: `${o.jour}T${o.heure}`,
    duree: DUREE_MINUTES,
    resume: o.resume,
    conversation: o.conversation,
    reservation: o.reservation,
  }
}
