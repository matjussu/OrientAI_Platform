"use client"

import "@/styles/clairiere/accueil-versions.css"

import { useEffect, useRef } from "react"

import { FONDS_V3 } from "./fonds-v3.gen"
import { LISIERE_V2_RANGEE as V2_RANGEE, LISIERE_V3_CRETE as V3_CRETE } from "./scene.gen"

/**
 * Versions 2 et 3 de l'accueil au style récent (avenant de l'ordre 2026-11-05-1950, Matteo 14461). Même structure que
 * main et que la version 1 (Accueil.tsx) ; seuls changent la palette, les motifs, l'arrivée et le survol.
 */

/** Version 2 : une rangée de forêt sur toute la largeur du bloc jaune. Les arbres poussent l'un après l'autre à l'arrivée. */
export function RangeeV2() {
  return (
    <div className="v2-scene" aria-hidden="true">
      <div className="v2-rangee" dangerouslySetInnerHTML={{ __html: V2_RANGEE }} />
    </div>
  )
}

/**
 * Version 3 : un vallon en trois plans, le soleil bas derrière l'horizon. Les plans se décalent un peu sous la souris
 * (le plus lointain le moins), jamais sous un mouvement réduit.
 */
export function ValleeV3() {
  const scene = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = scene.current
    const bloc = el?.closest<HTMLElement>(".heros")
    if (!el || !bloc || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return
    let image = 0
    const bouge = (e: PointerEvent) => {
      const r = bloc.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2
      cancelAnimationFrame(image)
      image = requestAnimationFrame(() => el.style.setProperty("--px", x.toFixed(3)))
    }
    const repos = () => el.style.setProperty("--px", "0")
    bloc.addEventListener("pointermove", bouge)
    bloc.addEventListener("pointerleave", repos)
    return () => {
      cancelAnimationFrame(image)
      bloc.removeEventListener("pointermove", bouge)
      bloc.removeEventListener("pointerleave", repos)
    }
  }, [])
  return (
    <div ref={scene} className="v3-scene" aria-hidden="true">
      <svg className="v3-plan v3-loin" viewBox="0 0 1280 260" preserveAspectRatio="none">
        <path d="M0 260V120C140 96 260 70 380 86C520 104 560 150 700 140C860 128 940 64 1080 60C1170 58 1230 82 1280 96V260Z" fill="#2E8C5B" />
      </svg>
      <svg className="v3-soleil" viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="100" fill="#F6C445" />
      </svg>
      <svg className="v3-plan v3-milieu" viewBox="0 0 1280 200" preserveAspectRatio="none">
        <path d="M0 200V96C180 70 300 120 460 112C600 104 700 64 860 72C1000 80 1120 118 1280 100V200Z" fill="#0E6A3E" />
      </svg>
      <svg className="v3-plan v3-pres" viewBox="0 0 1280 120" preserveAspectRatio="none">
        <path d="M0 120V58C200 46 420 66 640 60C860 54 1080 40 1280 50V120Z" fill="#0B5733" />
      </svg>
      <div className="v3-plan v3-arbres" dangerouslySetInnerHTML={{ __html: V3_CRETE }} />
    </div>
  )
}

/** Point d'un jalon, version 2 : un sapin. */
export function SapinJalon() {
  return (
    <svg viewBox="0 0 24 28" aria-hidden="true">
      <path d="M12 1L4.5 11h4L3 19h6.5v7h5v-7H21l-5.5-8h4z" fill="currentColor" />
    </svg>
  )
}

/** Point d'un jalon, version 3 : un soleil posé sur l'horizon de la frise, levé pour la date proche. */
export function SoleilJalon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentColor" />
    </svg>
  )
}

/**
 * Fonds 1 à 10 du bloc du haut de la V3 (ordre 2026-11-05-2015), dessinés par scripts/maquette-accueil/gen_fonds_v3.py.
 * Les plans d'une scène partagent un cadre calé en bas ; même parallaxe et même lever du soleil que la V3.
 */
export function FondV3({ n }: { n: number }) {
  const scene = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = scene.current
    const bloc = el?.closest<HTMLElement>(".heros")
    if (!el || !bloc || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return
    let image = 0
    const bouge = (e: PointerEvent) => {
      const r = bloc.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2
      cancelAnimationFrame(image)
      image = requestAnimationFrame(() => el.style.setProperty("--px", x.toFixed(3)))
    }
    const repos = () => el.style.setProperty("--px", "0")
    bloc.addEventListener("pointermove", bouge)
    bloc.addEventListener("pointerleave", repos)
    return () => {
      cancelAnimationFrame(image)
      bloc.removeEventListener("pointermove", bouge)
      bloc.removeEventListener("pointerleave", repos)
    }
  }, [])
  const fond = FONDS_V3[n - 1]
  return (
    <div ref={scene} className="v3-scene v3f" data-fond={n} data-ciel={fond.ciel} aria-hidden="true">
      {fond.couches.map((c, i) => (
        <div
          key={i}
          className={c.role === "soleil" ? "v3f-couche v3f-soleil" : c.role === "ciel" ? "v3f-couche v3f-ciel" : "v3f-couche"}
          style={{ "--d": `${c.profondeur}px`, "--k": i } as React.CSSProperties}
          dangerouslySetInnerHTML={{ __html: c.svg }}
        />
      ))}
    </div>
  )
}
