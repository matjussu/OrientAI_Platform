"use client"

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react"

import { CASCADE, COURBES, DUREES, FACTEUR_SORTIE, mouvementReduit } from "@/lib/clairiere/mouvement"

/**
 * Mouvement du menu du téléphone (charte du prototype, ligne « Menu ouvert (téléphone) ») : la feuille monte de toute
 * sa hauteur, le fond s'assombrit, le contenu arrive en cascade ; 320 ms en courbe « tiroir », sortie en 240 ms.
 * Mouvement réduit : fondu de la feuille.
 *
 * Retours de Matteo du 16/10 (ordre 2026-10-16-2115) : la page ne recule plus derrière la feuille (Coquille.tsx), le
 * voile seul l'assombrit ; et la feuille se range en glissant vers le bas (useGlisserFeuille, ligne « Feuille glissée
 * vers le bas » de la charte).
 *
 * Animations Web, sans état persistant (pas de `fill` à l'entrée) : à la fin de l'entrée, les styles statiques de la
 * feuille reprennent la main, et les écrans figés restent ceux de l'atelier au pixel près.
 */
const FEUILLE_BAS = "translateY(calc(100% + 16px))"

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
    n.animate([{ transform: FEUILLE_BAS }, { transform: "translateY(0px)" }], { duration: DUREES.ample, easing: COURBES.tiroir })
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

  // Sortie : plus rapide que l'entrée (x 0,75), puis démontage. Elle part de là où sont la feuille et le voile : après un
  // glissé, la feuille est déjà descendue (style posé par useGlisserFeuille) et ne doit pas remonter d'abord.
  useEffect(() => {
    if (!sortie) return
    const n = nav.current
    const v = voile.current
    if (!n || !v) return fin()
    const reduit = mouvementReduit()
    const departFeuille = getComputedStyle(n).transform
    const departVoile = Number(getComputedStyle(v).opacity)
    n.getAnimations().forEach((a) => a.cancel())
    v.getAnimations().forEach((a) => a.cancel())
    // Part de la course qui reste : un glissé lâché aux deux tiers finit en un tiers du temps.
    const h = n.getBoundingClientRect().height + 16
    const dy = departFeuille === "none" ? 0 : new DOMMatrixReadOnly(departFeuille).f
    const reste = Math.max(0.35, 1 - dy / h)
    const duree = reduit ? DUREES.moyen : DUREES.ample * FACTEUR_SORTIE * reste
    const options: KeyframeAnimationOptions = { duration: duree, easing: reduit ? COURBES.doux : COURBES.tiroir, fill: "forwards" }
    v.animate([{ opacity: departVoile }, { opacity: 0 }], { ...options, easing: COURBES.doux })
    const a = reduit
      ? n.animate([{ opacity: 1 }, { opacity: 0 }], options)
      : n.animate([{ transform: departFeuille === "none" ? "translateY(0px)" : departFeuille }, { transform: FEUILLE_BAS }], options)
    let fait = false
    const finir = () => {
      if (fait) return
      fait = true
      fin()
    }
    a.finished.then(finir, finir)
    return () => {
      fait = true
    }
  }, [sortie, nav, voile, fin])
}

/**
 * Seuils de la charte (ligne « Feuille glissée vers le bas ») et du code du prototype (prototype-clairiere.html,
 * l. 1193-1207) : fermer au-delà de 30 % de la hauteur, ou d'une vitesse moyenne sur tout le geste de plus de 0,11 px/ms ;
 * vers le haut, la feuille ne suit qu'à 20 %.
 */
const SEUIL_PART = 0.3
const SEUIL_VITESSE = 0.11 // px/ms, déplacement total / durée du geste
const RESISTANCE = 0.2
const AXE = 8 // px avant de décider qu'un geste est vertical (choisi : la rangée horizontale garde ses gestes)

/**
 * Feuille rangée en glissant vers le bas (retour de Matteo du 16/10, mobile n° 3 ; BACKLOG « Feuille Signaler : fermer
 * en glissant vers le bas » pour la même ligne de la charte). La feuille suit le doigt, le voile s'éclaircit d'autant ;
 * au lâcher, au-delà du seuil (distance ou vitesse) elle se range (sortie de useMouvementMenu, depuis sa position),
 * sinon elle revient en place (240 ms, tiroir). Écart au prototype, déclaré : le geste part de toute la feuille, pas de la
 * seule zone de la poignée et du compte (l. 200, 750) ; les tuiles couvrent la feuille et l'usage du téléphone est de la
 * saisir n'importe où. Un glissé n'ouvre donc pas le lien sous le doigt, et un geste d'abord horizontal reste à la rangée
 * « Vos questions » (useGlisser).
 */
export function useGlisserFeuille(nav: RefObject<HTMLElement | null>, voile: RefObject<HTMLElement | null>, fermer: () => void) {
  const fermerRef = useRef(fermer)
  useEffect(() => {
    fermerRef.current = fermer
  })
  useEffect(() => {
    const n = nav.current
    const v = voile.current
    if (!n || !v) return
    let geste: { id: number; x: number; y: number; t: number; axe: "?" | "v" | "h"; dy: number } | null = null
    let glisse = false
    const poser = (dy: number) => {
      const h = n.getBoundingClientRect().height
      n.style.transform = `translateY(${dy}px)`
      v.style.opacity = String(Math.max(0, 1 - Math.max(0, dy) / h))
    }
    const bas = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return
      geste = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, axe: "?", dy: 0 }
      glisse = false
    }
    const bouge = (e: PointerEvent) => {
      if (!geste || e.pointerId !== geste.id) return
      const dx = e.clientX - geste.x
      const dy = e.clientY - geste.y
      if (geste.axe === "?") {
        if (Math.abs(dx) < AXE && Math.abs(dy) < AXE) return
        geste.axe = Math.abs(dy) > Math.abs(dx) ? "v" : "h"
        if (geste.axe === "v") {
          // Le doigt prend la feuille : l'entrée en cours s'arrête là où elle est.
          n.getAnimations().forEach((a) => a.cancel())
          v.getAnimations().forEach((a) => a.cancel())
          n.setPointerCapture?.(e.pointerId)
        }
      }
      if (geste.axe !== "v") return
      glisse = true
      const suivi = dy >= 0 ? dy : dy * RESISTANCE
      geste.dy = suivi
      poser(suivi)
    }
    const haut = (e: PointerEvent) => {
      if (!geste || e.pointerId !== geste.id) return
      const g = geste
      geste = null
      if (g.axe !== "v") return
      const h = n.getBoundingClientRect().height
      const vitesse = g.dy / Math.max(1, e.timeStamp - g.t)
      if (g.dy > h * SEUIL_PART || vitesse > SEUIL_VITESSE) {
        fermerRef.current()
        return
      }
      // Retour en place depuis la position lâchée ; puis plus aucun style posé (écrans figés de l'atelier).
      const depuis = n.style.transform
      const voileDepuis = v.style.opacity
      n.style.transform = ""
      v.style.opacity = ""
      if (mouvementReduit()) return
      n.animate([{ transform: depuis }, { transform: "translateY(0px)" }], { duration: DUREES.moyen, easing: COURBES.tiroir })
      v.animate([{ opacity: voileDepuis }, { opacity: 1 }], { duration: DUREES.moyen, easing: COURBES.tiroir })
    }
    const clic = (e: MouseEvent) => {
      if (!glisse) return
      e.preventDefault()
      e.stopPropagation()
      glisse = false
    }
    n.addEventListener("pointerdown", bas)
    n.addEventListener("pointermove", bouge)
    n.addEventListener("pointerup", haut)
    n.addEventListener("pointercancel", haut)
    n.addEventListener("click", clic, true)
    return () => {
      n.removeEventListener("pointerdown", bas)
      n.removeEventListener("pointermove", bouge)
      n.removeEventListener("pointerup", haut)
      n.removeEventListener("pointercancel", haut)
      n.removeEventListener("click", clic, true)
    }
  }, [nav, voile])
}
