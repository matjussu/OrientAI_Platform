"use client"

import "@/styles/clairiere/accueil-versions.css"

import Link from "next/link"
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

/*
 * Accueil V3 sans compte (ordre 2026-11-06-1535, Matteo 14507) : sous le bloc du haut, les trois cartes de l'écran 1.3 de
 * l'atelier (Raccourcis.tsx, Home-1c-calendrier-vide-ordi), même structure et mêmes textes, portées au style de la V3 :
 * aplats, pastilles de la V3, un petit motif de la scène par carte. Au survol, seuls l'icône, la flèche et le motif
 * bougent (accueil-versions.css, .r3). Raccourcis.tsx n'est pas touché : il reste celui de main et de l'état avec compte
 * sans date.
 */
const ICONES = {
  possibilites: <path d="M6 4h12v16l-6-4-6 4z" />,
  echeances: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  rdv: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
}

/** Sapin de la frise de la V2 (SapinJalon), posé au sol en x, de hauteur h. */
const sapin = (x: number, sol: number, h: number, couleur: string) => {
  const k = h / 26
  return <path className="r3-arbre" d={`M${x} ${sol - 25 * k}L${x - 7.5 * k} ${sol - 15 * k}h${4 * k}L${x - 9 * k} ${sol - 7 * k}h${6.5 * k}v${7 * k}h${5 * k}v${-7 * k}H${x + 9 * k}l${-5.5 * k} ${-8 * k}h${4 * k}z`} fill={couleur} />
}

/** Feuillu rond, posé au sol en x : tronc et houppier en aplats. */
const feuillu = (x: number, sol: number, h: number, couleur: string, tronc: string) => (
  <g className="r3-arbre">
    <rect x={x - 2} y={sol - h * 0.42} width="4" height={h * 0.42} fill={tronc} />
    <circle cx={x} cy={sol - h * 0.64} r={h * 0.34} fill={couleur} />
  </g>
)

/**
 * Motifs : 160 x 84, calés en bas à droite de la carte. Couleurs de la V3 (gen_fonds_v3.py : LOIN, vert, MILIEU,
 * soleil, chemin). La moitié gauche du motif reste basse : la fin du texte passe au-dessus (vérifié par boîtes).
 */
const MOTIFS = {
  // Une petite futaie : les formations qu'on garde.
  possibilites: (
    <>
      <path d="M0 84C34 70 74 60 112 59C136 58 152 61 160 63V84Z" fill="#CFEBD9" />
      {sapin(90, 61, 34, "#2E8C5B")}
      {sapin(110, 60, 58, "#127A49")}
      {sapin(129, 61, 44, "#0E6A3E")}
      {feuillu(145, 62, 30, "#2E8C5B", "#0E6A3E")}
    </>
  ),
  // Le soleil de la frise, à demi levé sur son horizon : les dates.
  echeances: (
    <>
      <g className="r3-soleil">
        <circle cx="112" cy="61" r="22" fill="#F6C445" />
      </g>
      <path d="M0 84C40 70 84 62 120 61C140 61 152 61 160 61V84Z" fill="#CFEBD9" />
      <path d="M78 61.5C100 61 136 61 160 61.5" fill="none" stroke="#127A49" strokeWidth="2" />
      {sapin(150, 62, 30, "#127A49")}
    </>
  ),
  // Le chemin de l'accueil, qui monte vers l'horizon entre deux arbres : aller voir quelqu'un.
  rdv: (
    <>
      <path d="M0 84C36 70 78 61 116 60C138 60 152 62 160 64V84Z" fill="#CFEBD9" />
      <path d="M60 84C80 76 104 68 122 61L128 61C120 68 114 76 112 84Z" fill="#E9D48C" />
      {sapin(102, 62, 50, "#127A49")}
      {feuillu(142, 62, 44, "#2E8C5B", "#0E6A3E")}
    </>
  ),
}

const CARTES = [
  { cle: "possibilites", href: "/mes-possibilites", titre: "Mes possibilités", texte: "Sauvegardez les formations qui vous intéressent pour les retrouver ici.", lien: "Ajouter mes formations" },
  // Texte de la maquette, gardé (ordre 1535). Pour un visiteur, « aucune date à venir » n'est pas établi : on ne connaît pas sa classe (signalé au rapport).
  { cle: "echeances", href: "/echeances", titre: "Échéances", texte: "Aucune date à venir pour l'instant. Les dates clés de votre année s'afficheront ici.", lien: "Voir mes échéances" },
  // Texte de main (décision Matteo 12697, 15/10) et non celui de la maquette (« un conseiller d'orientation ») : le rendez-vous de la prod est avec l'équipe.
  { cle: "rdv", href: "/rendez-vous", titre: "Rendez-vous", texte: "Échangez 20 minutes en visio avec l'équipe de Clairière.", lien: "Prendre rendez-vous" },
] as const

export function RaccourcisV3() {
  return (
    <nav className="raccourcis r3" aria-label="Pour commencer" style={{ height: "196px", flex: "none" }}>
      {CARTES.map((c) => (
        <Link key={c.cle} className="raccourci" data-r3={c.cle} href={c.href}>
          <span className="raccourci-ico">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {ICONES[c.cle]}
            </svg>
          </span>
          <span className="raccourci-titre">{c.titre}</span>
          <span className="raccourci-texte">{c.texte}</span>
          <span className="raccourci-lien">
            {c.lien} <span aria-hidden="true" className="r3-fleche">→</span>
          </span>
          <svg className="r3-motif" viewBox="0 0 160 84" aria-hidden="true">
            {MOTIFS[c.cle]}
          </svg>
        </Link>
      ))}
    </nav>
  )
}
