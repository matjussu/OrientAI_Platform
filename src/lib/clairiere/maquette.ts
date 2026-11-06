/**
 * Maquette au style de la V3 (ordre 2026-11-06-1603, base commune) : une page porte l'écran au style de l'accueil
 * retenu quand son adresse dit ?style=recent3, comme l'accueil (src/app/page.tsx). Sans ce paramètre, l'écran de main,
 * inchangé. À lire dans la page (composant serveur), puis passer `version` et `ecran` à <Coquille>.
 */
export function versionMaquette(q: Record<string, string | string[] | undefined>): 3 | undefined {
  return q.style === "recent3" ? 3 : undefined
}

/**
 * Adresse interne gardant la maquette V3 (vague 1 de l'ordre 2026-11-06-1603) : sans elle, chaque écran porté se perdait
 * au premier clic (rapport du sous-agent conversation). L'accueil reprend le fond retenu (11 vert). Une adresse qui
 * porte déjà `style`, ou qui sort du site, est rendue telle quelle.
 */
export function avecStyleV3(href: string): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href
  const u = new URL(href, "http://x")
  if (u.searchParams.has("style")) return href
  u.searchParams.set("style", "recent3")
  if (u.pathname === "/" && !u.searchParams.has("fond")) u.searchParams.set("fond", "11v")
  return u.pathname + u.search + u.hash
}
