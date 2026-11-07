"use client"

import "@/styles/clairiere/accueil-v3.css"

import { useEffect, useRef } from "react"

import { CarteV3, CartesV3 } from "../base/cartes"
import { FAMILLES, ICONES_V3 } from "../base/motifs"

import { FOND_V3 } from "./fond-v3.gen"

/**
 * Pièces de l'accueil de l'ordinateur au style V3 (accueil retenu par Matteo, en prod par l'ordre 2026-11-07-1603). La
 * structure reste celle de main (Accueil.tsx) ; seuls changent la palette, le fond du bloc du haut, les points de la
 * frise et les cartes d'un visiteur sans compte.
 */

/**
 * Fond du bloc du haut : le 11 en vert (ordre 2026-11-06-1418), dessiné par scripts/clairiere-v3/gen_fond_v3.py. Les
 * plans partagent un cadre calé en bas ; ils se décalent un peu sous la souris (le plus lointain le moins), jamais sous
 * un mouvement réduit.
 */
export function FondV3() {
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
    <div ref={scene} className="v3-scene v3f" data-fond="11v" aria-hidden="true">
      {FOND_V3.couches.map((c, i) => (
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

/** Point d'un jalon : un soleil posé sur l'horizon de la frise, levé pour la date proche. */
export function SoleilJalon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentColor" />
    </svg>
  )
}

/*
 * Accueil sans compte (ordre 2026-11-06-1535, Matteo 14507) : sous le bloc du haut, les trois cartes de l'écran 1.3 de
 * l'atelier (Raccourcis.tsx, Home-1c-calendrier-vide-ordi), même structure et mêmes textes, portées au style de la V3.
 * Cartes, pastilles et motifs viennent de la base commune (../base). Raccourcis.tsx reste celui d'un compte sans date.
 */
const CARTES = [
  { cle: "possibilites", href: "/mes-possibilites", titre: "Mes possibilités", texte: "Sauvegardez les formations qui vous intéressent pour les retrouver ici.", lien: "Ajouter mes formations" },
  // Phrase retenue par Matteo (ordre 2026-11-06-1603) : pour un visiteur, « aucune date à venir » n'était pas établi, on ne connaît pas sa classe.
  { cle: "echeances", href: "/echeances", titre: "Échéances", texte: "Les dates clés de votre année s'afficheront ici une fois votre classe connue.", lien: "Voir mes échéances" },
  // Texte de main (décision Matteo 12697, 15/10, confirmé à l'ordre 2026-11-06-1603) : le rendez-vous de la prod est avec l'équipe.
  { cle: "rdv", href: "/rendez-vous", titre: "Rendez-vous", texte: "Échangez 20 minutes en visio avec l'équipe de Clairière.", lien: "Prendre rendez-vous" },
] as const

/** Les trois cartes, famille de motifs retenue par Matteo (14524) : la mer. */
export function RaccourcisV3() {
  return (
    <CartesV3 label="Pour commencer" style={{ height: "196px", flex: "none" }} famille="mer">
      {CARTES.map((c) => (
        <CarteV3 key={c.cle} cle={c.cle} href={c.href} titre={c.titre} texte={c.texte} lien={c.lien} icone={ICONES_V3[c.cle]} motif={FAMILLES.mer[c.cle]} />
      ))}
    </CartesV3>
  )
}
