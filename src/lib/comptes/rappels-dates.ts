/**
 * Les rappels de dates : la liste et à qui ils vont (décision 14292 de Matteo, étude v2 D22, « dates de la démarche selon la classe »). Sans dépendance : l'écran des offres lit `rappelsPourClasse`.
 *
 * SOURCE, seule : calendrier officiel Parcoursup 2026-2027, copie du texte dans `docs/comptes/sources/calendrier-parcoursup-2027.txt`, relu le 05/11/2026. `rappels.test.ts` confronte chaque date à ce texte et au calendrier réel.
 * **Les autres dates d'Échéances n'y sont pas** : bourse, Crous, CVEC, inscription, aide à la mobilité et fin de l'apprentissage sont des dates de démo (`echeances.ts`, BACKLOG). Elles ne partent donc jamais par e-mail.
 * **Mon Master n'a aucune date 2027** (étude v2, 8.1) : aucun rappel, aucune date inventée.
 *
 * Fenêtres : la tâche quotidienne peut perdre un appel (doc Vercel lue le 05/11, cron-jobs/manage-cron-jobs) et le plafond d'envoi peut reporter au lendemain. Un rappel part donc une fois dans sa fenêtre, et son texte donne une date absolue, juste à n'importe quel jour de la fenêtre. Durées de fenêtre : supposées.
 */
export interface RappelDate {
  id: string
  /** Premier et dernier jour d'envoi, à Paris. Les fenêtres ne se chevauchent pas : un compte reçoit au plus un rappel par passage. */
  envoi: string
  jusquau: string
  sujet: string
  lignes: string[]
  /** Chaque date citée, et sa forme exacte dans le calendrier officiel. */
  dates: { iso: string; source: string }[]
}

export const LIEN_PARCOURSUP = "https://www.parcoursup.gouv.fr/" // echeances.ts

/** Terminale seule (choix du 05/11, QUESTIONS-MATTEO 18) : le calendrier parle de vœux à formuler cette année, faux pour une Seconde ou une Première. Après le bac, le site parle de Mon Master, sans date ; une réorientation par Parcoursup n'est pas connue du profil. */
const CLASSES_AVEC_RAPPELS: readonly string[] = ["Terminale"]

export const rappelsPourClasse = (classe: string | null | undefined) => CLASSES_AVEC_RAPPELS.includes(classe ?? "")
export const classesAvecRappels = () => [...CLASSES_AVEC_RAPPELS]

export const RAPPELS: readonly RappelDate[] = [
  {
    id: "parcoursup-voeux-ouverture-2027",
    envoi: "2027-01-18",
    jusquau: "2027-01-24",
    sujet: "Parcoursup : les vœux sont ouverts",
    lignes: ["Du lundi 18 janvier au jeudi 11 mars 2027, vous pouvez vous inscrire sur Parcoursup et formuler vos vœux."],
    dates: [
      { iso: "2027-01-18", source: "LUNDI 18 JANVIER" },
      { iso: "2027-03-11", source: "JEUDI 11 MARS 2027" },
    ],
  },
  {
    id: "parcoursup-voeux-fin-2027",
    envoi: "2027-03-04",
    jusquau: "2027-03-11",
    sujet: "Parcoursup : dernier jour pour vos vœux le 11 mars",
    lignes: ["Dernier jour pour formuler vos vœux sur Parcoursup : jeudi 11 mars 2027."],
    dates: [{ iso: "2027-03-11", source: "JEUDI 11 MARS 2027 - Dernier jour pour formuler vos vœux" }],
  },
  {
    id: "parcoursup-confirmation-fin-2027",
    envoi: "2027-03-25",
    jusquau: "2027-04-01",
    sujet: "Parcoursup : dernier jour pour confirmer vos vœux le 1er avril",
    lignes: ["Dernier jour pour compléter votre dossier et confirmer vos vœux sur Parcoursup : jeudi 1er avril 2027."],
    dates: [{ iso: "2027-04-01", source: "JEUDI 1er AVRIL 2027 - Dernier jour pour compléter votre dossier et confirmer vos vœux" }],
  },
  {
    id: "parcoursup-admission-debut-2027",
    envoi: "2027-05-31",
    jusquau: "2027-06-03",
    sujet: "Parcoursup : les réponses arrivent à partir du 1er juin",
    lignes: ["Mardi 1er juin 2027 : début de la phase d'admission principale. Les propositions arrivent dans votre dossier au fur et à mesure, et vous devez répondre dans les délais à chaque proposition reçue."],
    dates: [{ iso: "2027-06-01", source: "MARDI 1er JUIN 2027 - Début de la phase d’admission principale" }],
  },
  {
    id: "parcoursup-classement-2027",
    envoi: "2027-06-04",
    jusquau: "2027-06-07",
    sujet: "Parcoursup : classez vos vœux en attente avant le 7 juin",
    lignes: ["Entre le vendredi 4 juin et le lundi 7 juin 2027 inclus : classez vos vœux en attente."],
    dates: [
      { iso: "2027-06-04", source: "Entre le vendredi 4 juin" },
      { iso: "2027-06-07", source: "le lundi 7 juin 2027 inclus : classez vos vœux en attente" },
    ],
  },
  {
    id: "parcoursup-complementaire-debut-2027",
    envoi: "2027-06-10",
    jusquau: "2027-06-14",
    sujet: "Parcoursup : la phase complémentaire ouvre le 10 juin",
    lignes: ["Jeudi 10 juin 2027 : début de la phase complémentaire. Vous pouvez formuler jusqu'à 10 nouveaux vœux pour des formations ayant encore des places à proposer."],
    dates: [{ iso: "2027-06-10", source: "JEUDI 10 JUIN 2027 - Début de la phase complémentaire" }],
  },
  {
    id: "parcoursup-principale-fin-2027",
    envoi: "2027-07-05",
    jusquau: "2027-07-10",
    sujet: "Parcoursup : la phase principale se termine le 10 juillet",
    lignes: ["Samedi 10 juillet 2027 : fin de la phase principale de Parcoursup."],
    dates: [{ iso: "2027-07-10", source: "SAMEDI 10 JUILLET 2027 - Fin de la phase principale" }],
  },
  {
    id: "parcoursup-complementaire-fin-2027",
    envoi: "2027-09-02",
    jusquau: "2027-09-09",
    sujet: "Parcoursup : la phase complémentaire se termine le 9 septembre",
    lignes: ["Jeudi 9 septembre 2027 : fin de la phase complémentaire de Parcoursup."],
    dates: [{ iso: "2027-09-09", source: "JEUDI 9 SEPTEMBRE 2027 - Fin de la phase complémentaire" }],
  },
]

export const rappelDuJour = (jour: string, liste: readonly RappelDate[] = RAPPELS) => liste.find((r) => r.envoi <= jour && jour <= r.jusquau) ?? null

/** Plus aucune date à venir, la carte ne promet plus rien : la liste de 2028 reste à écrire depuis son propre calendrier (BACKLOG). */
export const resteUnRappel = (jour: string, liste: readonly RappelDate[] = RAPPELS) => liste.some((r) => r.jusquau >= jour)

/**
 * La question écrite d'avance quand l'élève arrive par le lien d'un rappel (`/?rappel=<id>`, lot 7 de la mémoire ; Matteo 15376 ;
 * RELANCES.md). Une par rappel, liste fermée : le lien ne porte que l'identifiant, jamais un texte, et rien de la mémoire ne part chez
 * Brevo. Textes extraits par script de TEXTES-ELEVE-SITE.md, section 7 (15/11) ; `rappels.test.ts` confronte chaque date écrite à `RAPPELS`.
 */
export const QUESTIONS_DES_RAPPELS: Readonly<Record<string, string>> = {
  "parcoursup-voeux-ouverture-2027": "Les vœux Parcoursup sont ouverts : par où je commence ?",
  "parcoursup-voeux-fin-2027": "Où en sont mes vœux avant le 11 mars ?",
  "parcoursup-confirmation-fin-2027": "Que dois-je vérifier avant de confirmer mes vœux le 1er avril ?",
  "parcoursup-admission-debut-2027": "Les réponses Parcoursup arrivent le 1er juin : comment ça se passe ?",
  "parcoursup-classement-2027": "Comment classer mes vœux en attente avant le 7 juin ?",
  "parcoursup-complementaire-debut-2027": "La phase complémentaire ouvre le 10 juin : est-ce que ça me concerne ?",
  "parcoursup-principale-fin-2027": "La phase principale se termine le 10 juillet : que dois-je faire avant ?",
  "parcoursup-complementaire-fin-2027": "La phase complémentaire se termine le 9 septembre : que puis-je encore faire ?"
}

export const questionDuRappel = (id: string | null | undefined): string | null => (id && Object.hasOwn(QUESTIONS_DES_RAPPELS, id) ? QUESTIONS_DES_RAPPELS[id] : null)
