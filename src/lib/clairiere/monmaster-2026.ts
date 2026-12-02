/**
 * Calendrier Mon Master 2026, montré aux classes dont la campagne est Mon Master (regle-classe.ts : Licence 3 et BUT) tant
 * que celui de 2027 n'est pas publié (décision de Matteo 16250, 02/12, ordre 2026-12-02-0910, point 2).
 *
 * SOURCE, seule : guide officiel du candidat Mon Master 2026, page « Calendrier 2026 »
 * (https://information.monmaster.gouv.fr/documents/8/MM26_guide_candidat_admission_CzGdhgX.pdf), relu le 02/12/2026 ;
 * copie du texte dans `docs/comptes/sources/calendrier-monmaster-2026.txt`, que monmaster-2026.test.ts confronte à
 * chaque ligne. Calendrier 2027 : non trouvé le 02/12 (page du ministère en 403 pour Jarvis), donc aucune date 2027 ici.
 */
export const TITRE_MONMASTER_2026 = "Dates de 2026. Celles de 2027 ne sont pas encore publiées."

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
