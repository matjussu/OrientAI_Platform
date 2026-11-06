/**
 * Essais de la base commune lus dans l'adresse (ordre 2026-11-06-1603) : ?survol=, ?repos= valent 1, 2 ou 3. Module
 * neutre (ni client ni serveur) : la page /maquette-base les lit côté serveur, l'accueil côté client.
 */
export type Niveau = "1" | "2" | "3"
export type Survol = Niveau
export type Repos = Niveau

export const lireNiveau = (v: string | null | undefined): Niveau | null => (v === "1" || v === "2" || v === "3" ? v : null)
