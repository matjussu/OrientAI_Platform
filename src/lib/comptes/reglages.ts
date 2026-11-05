/**
 * Réglages du compteur, tous par variable : les décisions du 03/11 demandent à les comparer après le lancement, sans redéployer de code (fiche d'offre, D17).
 * Une valeur illisible retombe sur le défaut documenté.
 */
const entier = (nom: string, defaut: number, min = 0) => {
  const v = Number(process.env[nom])
  return Number.isInteger(v) && v >= min && process.env[nom] !== undefined && process.env[nom] !== "" ? v : defaut
}

export const reglages = () => ({
  quotaSemaine: entier("CLAIRIERE_QUOTA_SEMAINE", 5, 1), // décision du 03/11
  questionsSansCompte: entier("CLAIRIERE_QUESTIONS_SANS_COMPTE", 1), // décision du 03/11
  seuilJour: entier("CLAIRIERE_SEUIL_JOUR", 40, 1), // décision du 03/11, « jusqu'à 40 questions par jour »
  samediHeure: entier("CLAIRIERE_SAMEDI_HEURE", 6), // D17, 6 h à Paris
  parAdresseJour: entier("CLAIRIERE_VISITEURS_PAR_ADRESSE", 20, 1), // supposé, étude du 03/11, 6.2 : un lycée sort par une seule adresse
  visiteursJour: entier("CLAIRIERE_VISITEURS_JOUR", 50, 1), // supposé, étude du 03/11, 6.5
  visiteursParMinute: entier("CLAIRIERE_VISITEURS_PAR_MINUTE", 30, 1), // supposé, revue du 05/11 : au-delà, une rafale, pas des élèves
  rappelsParJour: entier("CLAIRIERE_RAPPELS_PAR_JOUR", 150, 1), // supposé : la moitié des 300 e-mails par jour de l'offre gratuite de Brevo (page des prix, lue le 05/11), le reste pour les codes de connexion
  soldePanneMinutes: entier("CLAIRIERE_SOLDE_PANNE_MINUTES", 10, 1), // supposé, étude du 03/11, 6.2
})
