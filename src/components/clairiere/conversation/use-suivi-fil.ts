"use client"

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react"

import { mouvementReduit } from "@/lib/clairiere/mouvement"

import type { Arrivee } from "./use-tour"

/** État du tour dont le fil a besoin pour suivre Claire (use-tour.ts). */
export interface Suivi {
  enCours: boolean
  arrivee: Arrivee
}

/** Distance au bas du fil sous laquelle l'élève est « en bas » : le suivi reprend. Choisie (un peu plus qu'une ligne). */
const PROCHE_DU_BAS = 48
/** Un défilement qui suit un geste de l'élève de moins de ce délai est le sien, pas celui du suivi. Choisi. */
const GESTE_MS = 400
/** Espace laissé au-dessus de la question quand elle monte en haut du fil, à l'arrivée de la réponse. Choisi. */
const MARGE_QUESTION = 24

/**
 * Suivi du fil pendant un tour (ordre 2026-10-20-1912). Le fil défile nativement (lot1.css) et rien ne le déplaçait
 * depuis le retrait de l'ancienne conversation (9e49d48) : mesure du 20/10 sur 0835ad2 (verify/clairiere/
 * fil-suivi.verif.mjs, trois questions de G5-08), scrollTop resté à 0 sur toute la conversation ; dès le 2e tour,
 * l'étape en cours et le début de la réponse n'étaient jamais à l'écran (0 échantillon sur 45, course de 3 707 px à
 * l'ordinateur, 6 069 au téléphone).
 * - Pendant la réflexion, le fil reste en bas : l'étape en cours est vue au-dessus du champ.
 * - À l'arrivée de la réponse, la question du tour monte en haut du fil, sans dépasser le bas : la réponse se lit
 *   depuis son début, la vue ne saute pas à sa fin (plan validé par Matteo le 02/10, 11210, c708a00).
 * - Si l'élève remonte, plus rien ne bouge ; s'il revient en bas pendant la réflexion, le suivi reprend.
 * - Le suivi ne remonte jamais la vue, et se joue sans animation en mouvement réduit.
 */
export function useSuiviFil(ref: RefObject<HTMLDivElement | null>, { enCours, arrivee }: Suivi) {
  const suivre = useRef(false)
  const geste = useRef(0)
  const actif = enCours || arrivee === "pause" || arrivee === "repli"
  // Lu par l'observateur de taille, posé une fois pour toutes : la valeur du rendu courant, recopiée après lui.
  const actifRef = useRef(actif)
  useLayoutEffect(() => {
    actifRef.current = actif
  }, [actif])

  // Gestes de l'élève dans le fil : le défilement qui suit dit s'il quitte le bas ou y revient.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const marquer = () => {
      geste.current = performance.now()
    }
    const defiler = () => {
      if (performance.now() - geste.current > GESTE_MS) return
      suivre.current = el.scrollHeight - el.clientHeight - el.scrollTop <= PROCHE_DU_BAS
    }
    const gestes = ["wheel", "touchstart", "touchmove", "pointerdown", "keydown"] as const
    for (const g of gestes) el.addEventListener(g, marquer, { passive: true })
    el.addEventListener("scroll", defiler, { passive: true })
    return () => {
      for (const g of gestes) el.removeEventListener(g, marquer)
      el.removeEventListener("scroll", defiler)
    }
  }, [ref])

  // Début d'un tour (question posée, ou relancée) : le suivi reprend, le fil descend sur la question et la réflexion.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !enCours) return
    suivre.current = true
    descendre(el, el.scrollHeight)
  }, [ref, enCours])

  // Pendant la réflexion, chaque étape qui arrive allonge le fil : il la suit. Le fil a une taille fixe ; ce sont ses
  // enfants qui grandissent (la colonne à l'ordinateur, les tours eux-mêmes au téléphone), et de nouveaux arrivent.
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return
    const suivreLeBas = () => {
      if (actifRef.current && suivre.current) descendre(el, el.scrollHeight)
    }
    const taille = new ResizeObserver(suivreLeBas)
    const observer = () => {
      taille.disconnect()
      for (const enfant of el.children) taille.observe(enfant)
    }
    observer()
    const arbre = new MutationObserver(() => {
      observer()
      suivreLeBas()
    })
    arbre.observe(el, { childList: true })
    return () => {
      taille.disconnect()
      arbre.disconnect()
    }
  }, [ref])

  // Fin du tour : la réponse arrive (sa question monte en haut), ou le tour finit sans elle (panne, arrêt : on descend
  // sur la ligne qui le dit). Le suivi s'arrête là, jusqu'à la question suivante.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || actif || !suivre.current) return
    suivre.current = false
    if (arrivee !== "montre") {
      descendre(el, el.scrollHeight)
      return
    }
    const questions = el.querySelectorAll<HTMLElement>(".bulle-moi")
    const question = questions[questions.length - 1]
    if (!question) return
    descendre(el, question.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - MARGE_QUESTION)
  }, [ref, actif, arrivee])
}

/** Amène le fil à `haut` (borné à sa course), vers le bas seulement : le suivi ne remonte jamais ce que l'élève lit. */
function descendre(el: HTMLElement, haut: number) {
  const cible = Math.min(haut, el.scrollHeight - el.clientHeight)
  if (cible - el.scrollTop <= 1) return
  el.scrollTo({ top: cible, behavior: mouvementReduit() ? "auto" : "smooth" })
}
