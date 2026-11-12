/**
 * Prénom tel qu'on l'affiche (« Bonjour Matteo. », carte de compte, menu du téléphone) : initiale de chaque partie en
 * majuscule (« jean-pierre » -> « Jean-Pierre », « marie claire » -> « Marie Claire »), le reste tel que l'élève l'a
 * tapé. Retour de Matteo du 16/10 (ordi-accueil.png : « Bonjour matteo. »). Le stockage garde la saisie : Réglages
 * la remontre telle quelle.
 */
export function prenomAffiche(prenom: string): string {
  return prenom.replace(/(^|[\s\-'’])(\p{Ll})/gu, (_, avant: string, lettre: string) => avant + lettre.toLocaleUpperCase("fr"))
}

/**
 * Décision D5 (Matteo 15138, ordre 2026-11-11-2131) : un prénom long n'est jamais raccourci (c'est son prénom) ; au-delà
 * de PRENOM_LONG caractères, le salut passe à SALUT_REDUIT de sa taille. Rapport break-ui, casse 14 : un prénom composé de
 * 30 lettres mettait le salut sur trois lignes à 1024 px, collé au haut du bloc vert, et sur le vol d'oiseaux à 1536 px.
 */
export const PRENOM_LONG = 20
export const SALUT_REDUIT = 0.75
export const saluReduit = (prenom: string | null | undefined) => Boolean(prenom && prenomAffiche(prenom.trim()).length > PRENOM_LONG)
