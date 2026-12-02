/**
 * Calendrier Mon Master 2026, et ses dates REPORTÉES sur 2027 pour les classes dont la campagne est Mon Master
 * (regle-classe.ts : Licence 3 et BUT), tant que le calendrier 2027 n'est pas publié. Ordre 2026-12-02-0910 : point 2
 * (Matteo 16250), puis arbitrage C1, option B (Matteo 16267, 02/12) : la frise et la page Échéances montrent les dates de
 * 2026 reportées sur 2027, au même jour et au même mois.
 *
 * LES DATES REPORTÉES NE SONT PAS OFFICIELLES : personne ne les a publiées pour 2027. Elles ne servent qu'à l'affichage
 * de la frise et de la page Échéances, accompagnées de la mention de la règle (regle-classe.ts). Elles ne partent ni en
 * rappel par e-mail (rappels-dates.ts), ni en agenda (.ics), ni à Claire dans le bloc `memoire` (envoi-memoire.ts) :
 * fuites-monmaster.test.ts rougit si un autre module que dates.ts et la page Échéances importe ce fichier.
 *
 * SOURCE, seule : guide officiel du candidat Mon Master 2026, page « Calendrier 2026 »
 * (https://information.monmaster.gouv.fr/documents/8/MM26_guide_candidat_admission_CzGdhgX.pdf), relu le 02/12/2026 ;
 * copie du texte dans `docs/comptes/sources/calendrier-monmaster-2026.txt`, que monmaster-2026.test.ts confronte à
 * chaque ligne. Calendrier 2027 : non trouvé le 02/12 (page du ministère en 403 pour Jarvis), donc aucune date 2027 ici.
 */
/** Mention des dates reportées (C1, en attente du choix de Matteo : avec ou sans ; par défaut avec, décision de Jarvis du 02/12). */
export const MENTION_REPORT = {
  /** Près du titre de la frise, et sur la carte de date du téléphone : un mot discret. */
  court: "reprises de 2026",
  /** Sur la page Échéances : la phrase complète. */
  long: "Dates de 2026 reportées sur 2027 : le calendrier 2027 de Mon Master n'est pas encore publié.",
} as const

export interface DateMonMaster {
  /** Texte affiché, tel que le guide le donne (sans l'année, dite par le titre). */
  quand: string
  quoi: string
  /** Bornes, AAAA-MM-JJ, pour le test : fin absente quand le guide n'en donne pas. */
  debut: string
  fin?: string
}

export const DATES_MONMASTER_2026: readonly DateMonMaster[] = [
  { quand: "2 février", quoi: "Publication des formations et création du compte candidat", debut: "2026-02-02" },
  { quand: "Du 17 février au 16 mars", quoi: "Dépôt des candidatures", debut: "2026-02-17", fin: "2026-03-16" },
  { quand: "À partir du 21 mars", quoi: "Examen des candidatures par les établissements", debut: "2026-03-21" },
  { quand: "Du 3 au 16 juin", quoi: "Phase principale d'admission", debut: "2026-06-03", fin: "2026-06-16" },
  { quand: "Du 19 juin au 19 juillet", quoi: "Phase complémentaire", debut: "2026-06-19", fin: "2026-07-19" },
  { quand: "Du 20 juillet au 30 août", quoi: "Gestion des désistements", debut: "2026-07-20", fin: "2026-08-30" },
]

/** Les dates de 2026 au même jour de 2027. NON officielles : voir l'en-tête. */
const en2027 = (iso: string) => `2027${iso.slice(4)}`
export const DATES_MONMASTER_REPORTEES_2027: readonly DateMonMaster[] = DATES_MONMASTER_2026.map((d) => ({
  ...d,
  debut: en2027(d.debut),
  ...(d.fin ? { fin: en2027(d.fin) } : {}),
}))

/**
 * Jalons de la frise de l'accueil, au début de chaque étape reportée (même forme que les jalons Parcoursup de l'atelier :
 * jour court, intitulé court). demarche « monmaster » : FriseEchelle et la carte du téléphone les nomment Mon Master.
 */
export const JALONS_MONMASTER_REPORTES = [
  { date: "2027-02-02", libelle: "2 févr.", quoi: "Publication des formations", demarche: "monmaster" },
  { date: "2027-02-17", libelle: "17 févr.", quoi: "Ouverture des candidatures", demarche: "monmaster" },
  { date: "2027-03-21", libelle: "21 mars", quoi: "Examen des candidatures", demarche: "monmaster" },
  { date: "2027-06-03", libelle: "3 juin", quoi: "Phase d'admission", demarche: "monmaster" },
  { date: "2027-06-19", libelle: "19 juin", quoi: "Phase complémentaire", demarche: "monmaster" },
  { date: "2027-07-20", libelle: "20 juil.", quoi: "Gestion des désistements", demarche: "monmaster" },
] as const
