"use client"

import "@/styles/clairiere/accueil-versions.css"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { type ReactNode, useEffect, useRef } from "react"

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

/*
 * Familles d'illustration des trois cartes (ordre 2026-11-06-1603, A) : ?cartes=arbres|montagne|mer|lac|collines. Même
 * cadre 160 x 84, mêmes aplats et mêmes couleurs que la V3 ; la moitié gauche reste basse (le texte passe au-dessus).
 * Chaque forme est rangée dans un plan (0 loin, 1 milieu, 2 près) : l'effet de survol 2 les décale en profondeur.
 * La seule teinte nouvelle est l'eau (eau, lac, vague), pour la mer et le lac : sans elle, une mer verte ne se lit pas.
 */
const C = { pale: "#CFEBD9", loin: "#2E8C5B", vert: "#127A49", milieu: "#0E6A3E", pres: "#0B5733", soleil: "#F6C445", chemin: "#E9D48C", neige: "#FFFEFA", eau: "#C4E4E2", lac: "#A9D6D2", vague: "#86C3BE" }
const plan = (z: 0 | 1 | 2, contenu: ReactNode) => (
  <g className="r3-plan" data-z={z}>
    {contenu}
  </g>
)
const vague = (x: number, y: number, l: number) => <path className="r3-vague" d={`M${x} ${y}q${l / 4} -3 ${l / 2} 0t${l / 2} 0`} fill="none" stroke={C.vague} strokeWidth="2" strokeLinecap="round" />
const reflet = (x: number, y: number, l: number) => <path d={`M${x - l / 2} ${y}h${l}`} stroke={C.soleil} strokeWidth="2.5" strokeLinecap="round" />

type Famille = "arbres" | "montagne" | "mer" | "lac" | "collines"
const FAMILLES: Record<Famille, Record<"possibilites" | "echeances" | "rdv", ReactNode>> = {
  // Les motifs livrés au lot 1535, rangés en plans, pour comparer.
  arbres: {
    possibilites: (
      <>
        {plan(0, <path d="M0 84C34 70 74 60 112 59C136 58 152 61 160 63V84Z" fill={C.pale} />)}
        {plan(1, <>{sapin(90, 61, 34, C.loin)}{sapin(129, 61, 44, C.milieu)}</>)}
        {plan(2, <>{sapin(110, 60, 58, C.vert)}{feuillu(145, 62, 30, C.loin, C.milieu)}</>)}
      </>
    ),
    echeances: (
      <>
        {plan(0, <g className="r3-soleil"><circle cx="112" cy="61" r="22" fill={C.soleil} /></g>)}
        {plan(1, <><path d="M0 84C40 70 84 62 120 61C140 61 152 61 160 61V84Z" fill={C.pale} /><path d="M78 61.5C100 61 136 61 160 61.5" fill="none" stroke={C.vert} strokeWidth="2" /></>)}
        {plan(2, sapin(150, 62, 30, C.vert))}
      </>
    ),
    rdv: (
      <>
        {plan(0, <path d="M0 84C36 70 78 61 116 60C138 60 152 62 160 64V84Z" fill={C.pale} />)}
        {plan(1, <><path d="M60 84C80 76 104 68 122 61L128 61C120 68 114 76 112 84Z" fill={C.chemin} />{sapin(102, 62, 50, C.vert)}</>)}
        {plan(2, feuillu(142, 62, 44, C.loin, C.milieu))}
      </>
    ),
  },
  // Une petite montagne : deux sommets, un col, quelques sapins au pied.
  montagne: {
    possibilites: (
      <>
        {plan(0, <><path d="M84 70L118 24L152 70Z" fill={C.loin} /><path d="M118 24L109.5 35.5L114 34L118 38L122 34L126.5 35.5Z" fill={C.neige} /></>)}
        {plan(1, <><path d="M112 72L136 44L160 72Z" fill={C.vert} /><path d="M0 84C34 74 74 68 112 67C136 66 152 68 160 69V84Z" fill={C.pale} /></>)}
        {plan(2, <>{sapin(98, 70, 24, C.milieu)}{sapin(108, 70, 16, C.pres)}</>)}
      </>
    ),
    echeances: (
      <>
        {plan(0, <g className="r3-soleil"><circle cx="124" cy="46" r="16" fill={C.soleil} /></g>)}
        {plan(1, <path d="M64 84L106 38L124 58L142 36L160 56V84Z" fill={C.vert} />)}
        {plan(2, <path d="M0 84C40 76 84 70 120 70C140 70 152 71 160 72V84Z" fill={C.pale} />)}
      </>
    ),
    rdv: (
      <>
        {plan(0, <><path d="M88 66L122 26L156 66Z" fill={C.loin} /><path d="M122 26L114 35.5L118 34.5L122 38L126 34.5L130 35.5Z" fill={C.neige} /></>)}
        {plan(1, <><path d="M0 84C36 74 78 66 116 65C138 65 152 66 160 67V84Z" fill={C.pale} /><path d="M64 84C84 78 104 72 118 66L124 66C118 72 114 78 112 84Z" fill={C.chemin} /></>)}
        {plan(2, <>{sapin(146, 68, 30, C.vert)}{sapin(98, 70, 20, C.milieu)}</>)}
      </>
    ),
  },
  // La mer : un horizon d'eau, une île, le soleil qui se couche, une voile.
  mer: {
    possibilites: (
      <>
        {plan(0, <path d="M30 84C64 72 112 66 160 66V84Z" fill={C.eau} />)}
        {plan(1, <><path d="M94 70C102 59 128 57 142 70Z" fill={C.loin} />{sapin(110, 63, 22, C.milieu)}{sapin(124, 62, 30, C.vert)}</>)}
        {plan(2, <>{vague(66, 79, 14)}{vague(132, 78, 14)}</>)}
      </>
    ),
    echeances: (
      <>
        {plan(0, <g className="r3-soleil"><circle cx="118" cy="64" r="20" fill={C.soleil} /></g>)}
        {plan(1, <path d="M24 84C60 72 104 66 160 66V84Z" fill={C.eau} />)}
        {plan(2, <>{reflet(118, 71, 26)}{reflet(118, 76, 16)}{reflet(118, 81, 8)}{vague(72, 79, 14)}</>)}
      </>
    ),
    rdv: (
      <>
        {plan(0, <path d="M30 84C64 72 112 66 160 66V84Z" fill={C.eau} />)}
        {plan(
          1,
          <g className="r3-bateau">
            <path d="M113 64V30L134 62Z" fill={C.vert} />
            <path d="M110 62V40L97 62Z" fill={C.loin} />
            <path d="M94 66H134L128 73H100Z" fill={C.pres} />
          </g>,
        )}
        {plan(2, <>{vague(70, 79, 14)}{vague(140, 77, 12)}</>)}
      </>
    ),
  },
  // Un lac : une rive de sapins, l'eau devant, le soleil et son reflet, un chemin qui y descend.
  lac: {
    possibilites: (
      <>
        {plan(0, <path d="M36 84C66 72 108 66 160 66V84Z" fill={C.pale} />)}
        {plan(1, <>{sapin(106, 70, 30, C.vert)}{sapin(121, 70, 42, C.milieu)}{sapin(137, 70, 26, C.loin)}</>)}
        {plan(2, <ellipse cx="122" cy="75" rx="34" ry="6.5" fill={C.lac} />)}
      </>
    ),
    echeances: (
      <>
        {plan(0, <g className="r3-soleil"><circle cx="122" cy="62" r="13" fill={C.soleil} /></g>)}
        {plan(1, <path d="M28 84C60 72 100 66 160 66V84Z" fill={C.pale} />)}
        {plan(2, <><ellipse cx="122" cy="75" rx="34" ry="6.5" fill={C.lac} />{reflet(122, 73, 18)}{reflet(122, 77.5, 9)}</>)}
      </>
    ),
    rdv: (
      <>
        {plan(0, <path d="M30 84C62 72 104 66 160 66V84Z" fill={C.pale} />)}
        {plan(1, <>{sapin(128, 70, 28, C.vert)}{sapin(144, 70, 20, C.milieu)}<ellipse cx="130" cy="74" rx="27" ry="6" fill={C.lac} /></>)}
        {plan(2, <path d="M62 84C80 80 94 77 104 75L110 76C102 79 96 81 92 84Z" fill={C.chemin} />)}
      </>
    ),
  },
  // Des collines : trois rondeurs l'une devant l'autre, le soleil entre deux, un chemin qui les passe.
  collines: {
    possibilites: (
      <>
        {plan(0, <path d="M56 84C80 62 112 50 140 55C150 57 156 60 160 62V84Z" fill={C.pale} />)}
        {plan(1, <><path d="M84 84C100 66 126 60 160 66V84Z" fill={C.loin} />{feuillu(128, 63, 22, C.milieu, C.pres)}</>)}
        {plan(2, <path d="M112 84C126 74 146 72 160 74V84Z" fill={C.vert} />)}
      </>
    ),
    echeances: (
      <>
        {plan(0, <g className="r3-soleil"><circle cx="120" cy="58" r="16" fill={C.soleil} /></g>)}
        {plan(1, <path d="M48 84C76 64 100 56 118 66C126 71 129 77 131 84Z" fill={C.loin} />)}
        {plan(2, <path d="M108 84C122 66 140 59 160 61V84Z" fill={C.vert} />)}
      </>
    ),
    rdv: (
      <>
        {plan(0, <><path d="M40 84C70 66 110 54 160 58V84Z" fill={C.pale} />{feuillu(146, 58, 24, C.loin, C.milieu)}</>)}
        {plan(1, <path d="M96 84C114 72 138 68 160 70V84Z" fill={C.vert} />)}
        {plan(2, <path d="M66 84C82 76 104 66 124 60L128 60C112 68 100 76 96 84Z" fill={C.chemin} />)}
      </>
    ),
  },
}
const estFamille = (v: string | null): v is Famille => v === "arbres" || v === "montagne" || v === "mer" || v === "lac" || v === "collines"

const CARTES = [
  { cle: "possibilites", href: "/mes-possibilites", titre: "Mes possibilités", texte: "Sauvegardez les formations qui vous intéressent pour les retrouver ici.", lien: "Ajouter mes formations" },
  // Phrase retenue par Matteo (ordre 2026-11-06-1603) : pour un visiteur, « aucune date à venir » n'était pas établi, on ne connaît pas sa classe.
  { cle: "echeances", href: "/echeances", titre: "Échéances", texte: "Les dates clés de votre année s'afficheront ici une fois votre classe connue.", lien: "Voir mes échéances" },
  // Texte de main (décision Matteo 12697, 15/10, confirmé à l'ordre 2026-11-06-1603) : le rendez-vous de la prod est avec l'équipe.
  { cle: "rdv", href: "/rendez-vous", titre: "Rendez-vous", texte: "Échangez 20 minutes en visio avec l'équipe de Clairière.", lien: "Prendre rendez-vous" },
] as const

/**
 * Essais de l'ordre 2026-11-06-1603 (B), lus dans l'adresse : ?repos=1|2|3 détache les cartes du fond au repos,
 * ?survol=1|2|3 choisit l'effet 3D (accueil-versions.css, « Cartes : repos et survol »). Sans ces paramètres ni
 * ?cartes=, le rendu est celui du lot 1535 (aux textes près).
 */
function useEssaisCartes() {
  const q = useSearchParams()
  const c = q.get("cartes")
  const famille = estFamille(c) ? c : null
  const s = q.get("survol"), r = q.get("repos")
  const survol = s === "1" || s === "2" || s === "3" ? s : null
  const repos = r === "1" || r === "2" || r === "3" ? r : null
  return { famille, survol, repos, essai: Boolean(famille || survol || repos) }
}

/**
 * Survols 1 et 2 : la position de la souris dans la carte, de -1 à 1 (--tx, --ty), lue par le CSS. Rien sous un
 * mouvement réduit ni sans souris.
 */
function useSuitSouris(nav: React.RefObject<HTMLElement | null>, actif: boolean) {
  useEffect(() => {
    const el = nav.current
    if (!el || !actif || !window.matchMedia("(prefers-reduced-motion: no-preference) and (hover: hover)").matches) return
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
  }, [nav, actif])
}

export function RaccourcisV3() {
  const { famille, survol, repos, essai } = useEssaisCartes()
  const nav = useRef<HTMLElement>(null)
  useSuitSouris(nav, survol === "1" || survol === "2")
  return (
    <nav ref={nav} className="raccourcis r3" aria-label="Pour commencer" style={{ height: "196px", flex: "none" }} data-cartes={essai ? (famille ?? "arbres") : undefined} data-survol={survol ?? undefined} data-repos={repos ?? undefined}>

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
            {essai ? FAMILLES[famille ?? "arbres"][c.cle] : MOTIFS[c.cle]}
          </svg>
        </Link>
      ))}
    </nav>
  )
}
