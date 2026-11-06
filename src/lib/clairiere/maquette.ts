/**
 * Maquette au style de la V3 (ordre 2026-11-06-1603, base commune) : une page porte l'écran au style de l'accueil
 * retenu quand son adresse dit ?style=recent3, comme l'accueil (src/app/page.tsx). Sans ce paramètre, l'écran de main,
 * inchangé. À lire dans la page (composant serveur), puis passer `version` et `ecran` à <Coquille>.
 */
export function versionMaquette(q: Record<string, string | string[] | undefined>): 3 | undefined {
  return q.style === "recent3" ? 3 : undefined
}
