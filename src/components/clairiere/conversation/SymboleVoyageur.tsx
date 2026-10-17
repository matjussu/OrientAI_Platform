"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"

import { SYMBOLE_ANIME } from "../symbole-anime"
import type { Arrivee } from "./use-tour"
import { COURBES, DUREES } from "@/lib/clairiere/mouvement"

/**
 * Symbole de Claire pendant un tour (décision de design de l'atelier, README, section Décisions : « il se pose ensuite
 * sur Vérifié sur N fiches » ; arbitrage Jarvis du 15/10 22h14). Un seul symbole, dans le conteneur défilant du fil :
 * il descend d'étape en étape (translation 240 ms, courbe « déplacement » de la charte), éclot tant que Claire
 * réfléchit, puis se pose sur l'image du badge Vérifié de la réponse (24 px, échelle 24/26) et lui laisse la place.
 * Placement repris de placerSymbole du prototype (l. 1385-1391) : position de mise en page, sans les transformations
 * des étapes qui apparaissent. Mouvement réduit : posé sans trajet (lot1.css), sans éclosion.
 *
 * Un composant par tour (clé posée par la page) : un tour neuf repart de zéro, premier placement sans trajet.
 * `arrivee` : null pendant le tour (cible : la marque de l'étape en cours), « pause » et « repli » (cible : la place du
 * badge, en haut du bloc des étapes : le symbole y monte pendant la respiration, la dernière coche apparaît sous lui, puis
 * les étapes se replient sous lui), « montre » (cible : l'image du badge, puis le symbole disparaît).
 */
const TAILLE = 26
const ECHELLE_BADGE = 24 / 26
const PLACE_MS = 260
// Le badge Vérifié a 36 px de haut (min-height de .verifie) et son image 24 px, centrée : 6 px sous le haut du bloc.
const BADGE_HAUT = (36 - 24) / 2
const reduit = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/**
 * Position de `el` dans le contenu du conteneur défilant `fil`, sans les translations de ses ancêtres qui apparaissent
 * (étape, badge : 6 px pendant 240 ms) : c'est la position de mise en page, où ils arrivent.
 */
function position(fil: HTMLElement, el: Element) {
  const f = fil.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  let tx = 0
  let ty = 0
  for (let n: Element | null = el; n && n !== fil; n = n.parentElement) {
    const t = getComputedStyle(n).transform
    if (t && t !== "none") {
      const m = new DOMMatrixReadOnly(t)
      tx += m.e
      ty += m.f
    }
  }
  return { x: r.left - tx - f.left - fil.clientLeft + fil.scrollLeft, y: r.top - ty - f.top - fil.clientTop + fil.scrollTop }
}

export function SymboleVoyageur({ enCours, arrivee }: { enCours: boolean; arrivee: Arrivee }) {
  const ref = useRef<HTMLSpanElement>(null)
  const dernier = useRef<{ x: number; y: number; echelle: number } | null>(null)
  const [fini, setFini] = useState(false)
  const actif = (enCours || arrivee !== null) && !fini

  // En « montre », le symbole reste le temps du fondu du badge (240 ms), puis lui laisse la place.
  useEffect(() => {
    if (arrivee !== "montre") return
    const t = setTimeout(() => setFini(true), PLACE_MS + 40)
    return () => clearTimeout(t)
  }, [arrivee])

  useLayoutEffect(() => {
    const el = ref.current
    const fil = el?.parentElement
    if (!el || !fil || !actif) return
    const placer = () => {
      let cible: { x: number; y: number } | null = null
      let echelle = 1
      if (arrivee === null) {
        const m = fil.querySelector(".etape.cours .place-symbole")
        if (m) cible = position(fil, m)
      } else if (arrivee === "pause" || arrivee === "repli") {
        const bloc = fil.querySelector(".etapes")?.parentElement
        if (bloc) {
          const p = position(fil, bloc)
          cible = { x: p.x, y: p.y + BADGE_HAUT }
          echelle = ECHELLE_BADGE
        }
      } else {
        const img = [...fil.querySelectorAll(".claire.montre .verifie img")].at(-1)
        if (img) {
          cible = position(fil, img)
          echelle = ECHELLE_BADGE
        }
      }
      // Sans cible (réponse sans badge : crise, court-circuit), le symbole s'efface.
      el.style.opacity = cible ? "1" : "0"
      if (!cible) return
      // Position de repos par left et top, pas par transform : arrondie comme une boîte du flux, elle rend les mêmes
      // pixels que la place qu'elle recouvre (mesure du 15/10 : 13 pixels d'anticrénelage sur 2.1 avec translate).
      // Le trajet est joué par FLIP : décalage depuis l'ancienne position, ramené à zéro en 240 ms.
      const avant = dernier.current
      el.style.left = `${cible.x}px`
      el.style.top = `${cible.y}px`
      el.style.transform = echelle === 1 ? "" : `scale(${echelle})`
      dernier.current = { ...cible, echelle }
      if (!avant || (avant.x === cible.x && avant.y === cible.y && avant.echelle === echelle) || reduit()) return
      el.animate(
        [
          { transform: `translate(${avant.x - cible.x}px, ${avant.y - cible.y}px) scale(${avant.echelle})` },
          { transform: echelle === 1 ? "none" : `scale(${echelle})` },
        ],
        { duration: DUREES.moyen, easing: COURBES.deplacement },
      )
    }
    placer()
    // Une boîte du fil qui change de taille (police chargée, panneau Vérifié ouvert) déplace la cible.
    const ro = new ResizeObserver(placer)
    for (const enfant of fil.children) if (enfant !== el) ro.observe(enfant)
    return () => ro.disconnect()
  })

  if (!actif) return null
  return (
    <span
      ref={ref}
      // Éclot jusqu'à se poser (prototype : classe retirée à la pose, l. 1408) ; muet une fois la réponse arrivée.
      className={arrivee === "montre" ? "symbole-voyageur" : "symbole-voyageur anim-eclosion"}
      {...(arrivee === null ? { role: "img", "aria-label": "Claire réfléchit" } : { "aria-hidden": true })}
      style={{ width: `${TAILLE}px`, height: `${TAILLE}px` }}
      dangerouslySetInnerHTML={{ __html: SYMBOLE_ANIME }}
    />
  )
}
