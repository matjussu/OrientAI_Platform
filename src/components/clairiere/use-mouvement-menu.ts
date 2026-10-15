"use client"

import { useEffect, useLayoutEffect, type RefObject } from "react"

import { CASCADE, COURBES, DUREES, FACTEUR_SORTIE, mouvementReduit } from "@/lib/clairiere/mouvement"

/**
 * Mouvement du menu du téléphone (charte du prototype, ligne « Menu ouvert (téléphone) ») : la feuille monte de toute
 * sa hauteur, la page recule (échelle 0,93, 22 px), le fond s'assombrit, le contenu arrive en cascade ; 320 ms en
 * courbe « tiroir », sortie en 240 ms. Mouvement réduit : fondu de la feuille, page immobile (lot1.css).
 *
 * Animations Web, sans état persistant (pas de `fill` à l'entrée) : à la fin de l'entrée, les styles statiques de la
 * feuille et de la page reprennent la main, et les écrans figés restent ceux de l'atelier au pixel près.
 */
const PAGE_FERMEE = { transform: "translateY(0px) scale(1)", borderRadius: "0px" }
const PAGE_OUVERTE = { transform: "translateY(22px) scale(.93)", borderRadius: "34px" }
const FEUILLE_BAS = { transform: "translateY(calc(100% + 16px))" }
const FEUILLE_HAUT = { transform: "translateY(0px)" }

function page(nav: HTMLElement): HTMLElement | null {
  return nav.parentElement?.querySelector<HTMLElement>("[data-page-recul]") ?? null
}

export function useMouvementMenu(nav: RefObject<HTMLElement | null>, voile: RefObject<HTMLElement | null>, sortie: boolean, fin: () => void) {
  // Entrée, avant la première peinture.
  useLayoutEffect(() => {
    const n = nav.current
    const v = voile.current
    if (!n || !v) return
    const reduit = mouvementReduit()
    v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduit ? DUREES.moyen : DUREES.ample, easing: COURBES.doux })
    if (reduit) {
      n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUREES.moyen, easing: COURBES.doux })
      return
    }
    n.animate([FEUILLE_BAS, FEUILLE_HAUT], { duration: DUREES.ample, easing: COURBES.tiroir })
    page(n)?.animate([PAGE_FERMEE, PAGE_OUVERTE], { duration: DUREES.ample, easing: COURBES.tiroir })
    // Cascade : les blocs de la feuille, après le grain et la poignée (prototype : .feuille .cascade > *).
    ;[...n.children].slice(2).forEach((el, i) =>
      el.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], {
        duration: DUREES.moyen,
        easing: COURBES.sortie,
        delay: Math.min(i, 4) * CASCADE,
        fill: "backwards",
      }),
    )
  }, [nav, voile])

  // Sortie : plus rapide que l'entrée (x 0,75), puis démontage.
  useEffect(() => {
    if (!sortie) return
    const n = nav.current
    const v = voile.current
    if (!n || !v) return fin()
    const reduit = mouvementReduit()
    const duree = reduit ? DUREES.moyen : DUREES.ample * FACTEUR_SORTIE
    const options: KeyframeAnimationOptions = { duration: duree, easing: reduit ? COURBES.doux : COURBES.tiroir, fill: "forwards" }
    v.animate([{ opacity: 1 }, { opacity: 0 }], { ...options, easing: COURBES.doux })
    const a = reduit ? n.animate([{ opacity: 1 }, { opacity: 0 }], options) : n.animate([FEUILLE_HAUT, FEUILLE_BAS], options)
    if (!reduit) page(n)?.animate([PAGE_OUVERTE, PAGE_FERMEE], options)
    let fait = false
    const finir = () => {
      if (fait) return
      fait = true
      // Les animations « forwards » de la page meurent avec le démontage de son état ouvert ; on les retire.
      page(n)?.getAnimations().forEach((x) => x.cancel())
      fin()
    }
    a.finished.then(finir, finir)
    return () => {
      fait = true
    }
  }, [sortie, nav, voile, fin])
}
