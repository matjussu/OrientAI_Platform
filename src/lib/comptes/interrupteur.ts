/**
 * Comptes ouverts ou fermés (décision 14333 de Matteo). Fermé par défaut, y compris si la variable est absente : le code part sur `main` sans rien ouvrir, et la base peut être posée et vérifiée en prod sans que le site la lise.
 *
 * Le nom public vient de `CLAIRIERE_COMPTES` par `next.config.ts`, seul endroit qui le pose, et se fige au build : basculer demande un redéploiement. Sans dépendance : le navigateur et le serveur lisent cette même fonction.
 */
export const comptesOuverts = () => process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES === "on"

/** Le compteur et l'identité passent par la base : fermé, une base posée n'est jamais lue, et c'est L1 seul. */
export const compteurActif = () => comptesOuverts() && Boolean(process.env.DATABASE_URL)
