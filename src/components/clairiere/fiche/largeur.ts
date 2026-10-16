import { useSyncExternalStore } from "react"

/** Seuil de la coquille (coquille.css : 768 px, repris de fb1ca08). */
export const REQUETE_TELEPHONE = "(max-width: 767.98px)"

const abonner = (rappel: () => void) => {
  const m = window.matchMedia(REQUETE_TELEPHONE)
  m.addEventListener("change", rappel)
  return () => m.removeEventListener("change", rappel)
}

/** Vrai au téléphone (même seuil que la coquille) ; faux au rendu serveur. */
export function useEstTelephone(): boolean {
  return useSyncExternalStore(abonner, () => window.matchMedia(REQUETE_TELEPHONE).matches, () => false)
}
