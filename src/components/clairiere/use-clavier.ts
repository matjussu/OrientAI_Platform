"use client"

import { useEffect, type RefObject } from "react"

/** Écart gardé entre le bas du champ et le haut du clavier, en px. */
const MARGE = 12

/**
 * Remonte la page quand le clavier couvre le champ actif (retour de Matteo du 21/10, capture Chrome iOS 8 : sur l'accueil
 * du téléphone, le clavier couvre le champ et l'écran ne suit pas ; Safari, lui, le suit). La page fait la hauteur de
 * l'écran (100dvh) et ne défile pas : le navigateur n'a rien à faire défiler pour montrer le champ.
 *
 * Mesure, pas supposition sur le navigateur : à chaque changement de la zone visible (visualViewport : resize, scroll),
 * le bas du champ est comparé au bas de la zone visible. S'il est dessous, la page monte de l'écart, sinon rien. Un
 * navigateur qui montre déjà le champ (Safari, qui décale la zone visible) laisse la page en place. Sans visualViewport,
 * rien ne change. Ce que fait Chrome iOS ne se vérifie que sur l'iPhone : Chromium sans écran n'a pas de clavier.
 */
export function useClavierCouvrant(champ: RefObject<HTMLElement | null>, page: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const vv = window.visualViewport
    const el = champ.current
    const pg = page.current
    if (!vv || !el || !pg) return
    let decalage = 0
    const lire = () => {
      let cible = 0
      if (el.contains(document.activeElement)) {
        // Bas du champ sans le décalage, dans le repère de la page ; bas de la zone visible dans le même repère. Le
        // décalage retiré est celui que la page porte À CET INSTANT (transformation calculée), pas la cible posée : pendant
        // la transition, la page n'est pas encore à sa cible. Retirer la cible faisait monter la page trop haut à chaque
        // événement reçu en cours de route (vidéo Chrome iOS de Matteo du 21/10 : le champ sort de l'écran, vide crème
        // dessous, jusqu'au défilement suivant ; sonde Chromium : 8 événements en 240 ms, 362 px pour 320 justes, 16
        // événements, 398 px). La position calculée suit l'animation, la mesure ne dépend plus du moment où elle tombe.
        const enCours = new DOMMatrixReadOnly(getComputedStyle(pg).transform).m42
        const bas = el.getBoundingClientRect().bottom - enCours
        cible = Math.max(0, Math.ceil(bas + MARGE - (vv.offsetTop + vv.height)))
      }
      if (cible === decalage) return
      decalage = cible
      // Décalage porté par data-clavier et --clavier (coquille.css, « Clavier ») ; data-clavier sert aussi de témoin au
      // harnais (verify/clairiere/telephone-lot-a.verif.mjs).
      if (cible) {
        pg.style.setProperty("--clavier", `${cible}px`)
        pg.setAttribute("data-clavier", String(cible))
      } else pg.removeAttribute("data-clavier")
    }
    // Le clavier s'ouvre après le focus : relire à l'arrivée du focus, puis à chaque mouvement de la zone visible.
    const auFocus = () => requestAnimationFrame(lire)
    vv.addEventListener("resize", lire)
    vv.addEventListener("scroll", lire)
    el.addEventListener("focusin", auFocus)
    el.addEventListener("focusout", auFocus)
    return () => {
      vv.removeEventListener("resize", lire)
      vv.removeEventListener("scroll", lire)
      el.removeEventListener("focusin", auFocus)
      el.removeEventListener("focusout", auFocus)
      pg.removeAttribute("data-clavier")
    }
  }, [champ, page])
}
