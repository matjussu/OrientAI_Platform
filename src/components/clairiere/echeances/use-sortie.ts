"use client"

import { useEffect, useState } from "react"

/**
 * Sortie d'une liste (ordre 2026-11-11-1300, coche « C'est fait ») : un élément qui quitte la liste y reste, à sa place
 * et marqué `sortant`, le temps de sa sortie ; la feuille de style le replie (v3-echeances.css, « Sortie d'une ligne »).
 * S'il revient avant la fin (coche décochée, « Annuler »), il redevient un élément ordinaire, sur le même nœud du DOM :
 * les transitions repartent de là où elles en sont.
 *
 * Calculé PENDANT le rendu (mise à jour d'état en cours de rendu, le motif de React pour une information tirée du rendu
 * précédent), pas dans un effet : un effet arriverait après la validation du rendu où l'élément a disparu, le nœud serait
 * démonté puis recréé, la case cochée perdrait sa transition et le focus clavier tomberait sur le corps de la page.
 *
 * `duree` à 0 (mouvement réduit) : aucun élément n'est retenu, la liste change d'un coup.
 */
export interface Present<T> {
  item: T
  sortant: boolean
}

interface Etat<T> {
  signature: string
  items: readonly T[]
  partis: ReadonlyMap<string, T>
}

export function useSortie<T>(items: readonly T[], cle: (t: T) => string, ordre: (t: T) => number, duree: number): Present<T>[] {
  const signature = items.map(cle).join("|")
  const [etat, setEtat] = useState<Etat<T>>({ signature, items, partis: new Map() })
  let partis = etat.partis
  if (etat.signature !== signature) {
    const ici = new Set(items.map(cle))
    const suivants = new Map([...etat.partis].filter(([k]) => !ici.has(k)))
    if (duree > 0) for (const t of etat.items) if (!ici.has(cle(t))) suivants.set(cle(t), t)
    partis = suivants
    setEtat({ signature, items, partis: suivants })
  }

  // Une seule minuterie pour tous les partants : un second départ pendant la sortie du premier la relance, le premier,
  // déjà replié, reste invisible un peu plus longtemps.
  useEffect(() => {
    if (!partis.size) return
    const t = setTimeout(() => setEtat((e) => ({ ...e, partis: new Map() })), duree)
    return () => clearTimeout(t)
  }, [partis, duree])

  const ici = new Set(items.map(cle))
  const presents: Present<T>[] = items.map((item) => ({ item, sortant: false }))
  for (const [k, item] of partis) if (!ici.has(k)) presents.push({ item, sortant: true })
  return presents.sort((a, b) => ordre(a.item) - ordre(b.item))
}

/** Durée d'une sortie : la case se remplit (180 ms), la ligne se replie après 160 ms, en 220 ms ; 0 en mouvement réduit. */
export const SORTIE_MS = 400
export const dureeSortie = () => (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : SORTIE_MS)
