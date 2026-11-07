"use client"

import Link from "next/link"
import { type CSSProperties, type ReactNode, type RefObject, useEffect, useRef } from "react"

import { Motif } from "./motifs"

/**
 * Cartes de la base commune V3 (ordre 2026-11-06-1603, C) : celles de l'accueil sans compte (lot 1535), en composants.
 * Même balisage que l'accueil (classes raccourcis, r3, raccourci de clairiere.css et accueil-v3.css), si bien
 * que l'accueil les utilise sans que son DOM change (témoin du lot).
 *
 * Effet de survol et repos : attributs du conteneur (base-v3.css, « Cartes : repos et survol »), ceux que Matteo a
 * retenus (14524) : le repos 1 (contour fin) et le survol 2 (plans en profondeur, corrigé).
 */

/** Teinte de la pastille : les trois de la maquette (vert pâle, soleil, encre) et le vert plein. */
export type Ton = "pale" | "soleil" | "encre" | "vert"

/**
 * Survol : la position de la souris dans la carte, de -1 à 1 (--tx, --ty), lue par le CSS. Rien sous un mouvement réduit
 * ni sans souris.
 */
function useSuitSouris(nav: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = nav.current
    if (!el || !window.matchMedia("(prefers-reduced-motion: no-preference) and (hover: hover)").matches) return
    let image = 0
    const bouge = (e: PointerEvent) => {
      const carte = (e.target as Element).closest<HTMLElement>(".raccourci")
      if (!carte) return
      const r = carte.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2, y = ((e.clientY - r.top) / r.height - 0.5) * 2
      cancelAnimationFrame(image)
      image = requestAnimationFrame(() => {
        carte.style.setProperty("--tx", x.toFixed(3))
        carte.style.setProperty("--ty", y.toFixed(3))
      })
    }
    const sort = (e: PointerEvent) => {
      const carte = (e.target as Element).closest<HTMLElement>(".raccourci")
      if (!carte || carte.contains(e.relatedTarget as Node | null)) return
      cancelAnimationFrame(image)
      carte.style.setProperty("--tx", "0")
      carte.style.setProperty("--ty", "0")
    }
    el.addEventListener("pointermove", bouge)
    el.addEventListener("pointerout", sort)
    return () => {
      cancelAnimationFrame(image)
      el.removeEventListener("pointermove", bouge)
      el.removeEventListener("pointerout", sort)
    }
  }, [nav])
}

/** Rangée de cartes : grille de trois colonnes (clairiere.css, .raccourcis), au style de la V3 (.r3). */
export function CartesV3({ label, style, famille, children }: { label: string; style?: CSSProperties; famille?: string; children: ReactNode }) {
  const nav = useRef<HTMLElement>(null)
  useSuitSouris(nav)
  return (
    <nav ref={nav} className="raccourcis r3" aria-label={label} style={style} data-cartes={famille} data-survol="2" data-repos="1">
      {children}
    </nav>
  )
}

/**
 * Une carte : pastille, titre, texte, lien, et un motif en bas à droite que le texte n'atteint pas. `cle` nomme la carte
 * (l'accueil teint la pastille par elle : possibilites, echeances, rdv) ; ailleurs, `ton` choisit la teinte.
 */
export function CarteV3({ cle, ton, href, titre, texte, lien, icone, motif }: { cle: string; ton?: Ton; href: string; titre: string; texte: string; lien: string; icone: ReactNode; motif?: ReactNode }) {
  return (
    <Link className="raccourci" data-r3={cle} data-ton={ton} href={href}>
      <span className="raccourci-ico">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {icone}
        </svg>
      </span>
      <span className="raccourci-titre">{titre}</span>
      <span className="raccourci-texte">{texte}</span>
      <span className="raccourci-lien">
        {lien} <span aria-hidden="true" className="r3-fleche">→</span>
      </span>
      {motif && <Motif>{motif}</Motif>}
    </Link>
  )
}

/** Pastille seule (44 x 44, coins de 12), pour une liste, un titre de page, un état vide. */
export function PastilleV3({ ton, children, taille = 44 }: { ton: Ton; children: ReactNode; taille?: number }) {
  return (
    <span className="v3-pastille" data-ton={ton} style={taille === 44 ? undefined : { width: taille, height: taille }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    </span>
  )
}
