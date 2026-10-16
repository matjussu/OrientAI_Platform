/**
 * Prénom tel qu'on l'affiche (« Bonjour Matteo. », carte de compte, menu du téléphone) : initiale de chaque partie en
 * majuscule (« jean-pierre » -> « Jean-Pierre », « marie claire » -> « Marie Claire »), le reste tel que l'élève l'a
 * tapé. Retour de Matteo du 16/10 (ordi-accueil.png : « Bonjour matteo. »). Le stockage garde la saisie : Réglages
 * la remontre telle quelle.
 */
export function prenomAffiche(prenom: string): string {
  return prenom.replace(/(^|[\s\-'’])(\p{Ll})/gu, (_, avant: string, lettre: string) => avant + lettre.toLocaleUpperCase("fr"))
}
