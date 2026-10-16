"use client"

import { useEffect, useState, type RefObject } from "react"

/**
 * Vrai quand le contenu de l'élément dépasse sa hauteur : la barre latérale ne rend « Vos questions » et ses résultats
 * défilants (classe `defile`, lot1.css) que dans ce cas. Mesure du 16/10 : `overflow-y: auto` posé sur une liste qui
 * ne déborde pas (Home-2, 435 px pour 435) change le tramage du halo de l'accueil, 528 129 pixels d'écart d'un niveau
 * en moyenne contre l'atelier ; sans débordement, l'atelier n'est donc rendu à l'identique qu'en overflow hidden.
 * `cle` : à changer quand le contenu change (nombre d'entrées), la taille de l'élément seule ne le dit pas.
 */
export function useDebordement(ref: RefObject<HTMLElement | null>, cle: unknown): boolean {
  const [deborde, setDeborde] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const mesurer = () => setDeborde(el.scrollHeight > el.clientHeight + 1)
    mesurer()
    const ro = new ResizeObserver(mesurer)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, cle])
  return deborde
}
