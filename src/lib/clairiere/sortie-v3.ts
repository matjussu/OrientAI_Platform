/**
 * Passage entre une page du site et le parcours, à l'ordinateur (V3, ordre 2026-11-06-1826, b, demande 4) : la page part en
 * fondu doux vers le crème, sans flou, puis l'adresse change ; au retour dans le site (navigation sans rechargement), la
 * page arrive en fondu. Mouvement réduit : le passage est immédiat, rien ne bouge.
 *
 * Deux attributs sur <html>, lus par v3-compte.css : data-sortie-v3 (la page s'efface) et data-entree-v3 (la suivante
 * apparaît). Un retour par le bouton du navigateur peut rendre la page d'avant telle qu'on l'a quittée (cache de pages) :
 * `pageshow` retire alors l'attribut de sortie, sinon la page resterait effacée.
 */
const DUREE_SORTIE_MS = 200

export function sortieDouce(aller: () => void, sansRechargement = false): void {
  const html = document.documentElement
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    aller()
    return
  }
  html.dataset.sortieV3 = ""
  window.addEventListener("pageshow", () => delete html.dataset.sortieV3, { once: true })
  window.setTimeout(() => {
    const avant = window.location.pathname
    aller()
    if (!sansRechargement) return
    const debut = performance.now()
    const guetter = () => {
      if (window.location.pathname === avant && performance.now() - debut < 3000) {
        requestAnimationFrame(guetter)
        return
      }
      requestAnimationFrame(() => {
        delete html.dataset.sortieV3
        html.dataset.entreeV3 = ""
        window.setTimeout(() => delete html.dataset.entreeV3, 500)
      })
    }
    guetter()
  }, DUREE_SORTIE_MS)
}
