import { useEffect, useRef } from "react"

import { COURBES, DUREES, mouvementReduit } from "@/lib/clairiere/mouvement"

/**
 * Marque-page qui se remplit avec un petit rebond quand on garde (ou retire) une formation (charte du mouvement,
 * ligne « Formation gardée dans Mes possibilités » : 240 ms, courbe de sortie ; prototype l. 1346, échelle 0,85 puis
 * 1,08 puis 1). Joué au changement d'état seulement, jamais au montage : une carte déjà gardée qui arrive ne rebondit
 * pas. Le remplissage lui-même est un fondu (appui.css). Souris et pavé seulement, comme l'appui (décision Matteo
 * 12995) ; mouvement réduit : le changement se fait sans mouvement.
 */
export function useRebond<T extends HTMLElement>(gardee: boolean) {
  const ref = useRef<T>(null)
  const avant = useRef(gardee)
  useEffect(() => {
    if (avant.current === gardee) return
    avant.current = gardee
    const signet = ref.current?.querySelector("svg")
    if (!signet || mouvementReduit() || !window.matchMedia("(pointer: fine)").matches) return
    // --lent (mouvement.css) ralentit aussi ce mouvement, pour le filmer.
    const lent = Number(getComputedStyle(document.documentElement).getPropertyValue("--lent")) || 1
    signet.animate([{ transform: "scale(.85)" }, { transform: "scale(1.08)" }, { transform: "none" }], { duration: DUREES.moyen * lent, easing: COURBES.sortie })
  }, [gardee])
  return ref
}
