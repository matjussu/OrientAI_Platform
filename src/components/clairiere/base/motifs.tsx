import type { ReactNode } from "react"

/**
 * Base commune V3 (ordre 2026-11-06-1603, C) : les motifs de l'accueil retenu (V3, fond 11v), en pièces réutilisables.
 * Tirés tels quels des cartes de l'accueil (lot 1535) et des familles du lot 1603 ; l'accueil les importe d'ici, son DOM
 * ne change pas (témoin du lot). Couleurs : celles de gen_fonds_v3.py (LOIN, vert, MILIEU, PRÈS, soleil, chemin), plus
 * l'eau, seule teinte ajoutée.
 */

/** Icônes des pastilles (trait de 2, 24 x 24), celles des trois cartes de l'accueil. */
export const ICONES_V3 = {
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
export const sapin = (x: number, sol: number, h: number, couleur: string) => {
  const k = h / 26
  return <path className="r3-arbre" d={`M${x} ${sol - 25 * k}L${x - 7.5 * k} ${sol - 15 * k}h${4 * k}L${x - 9 * k} ${sol - 7 * k}h${6.5 * k}v${7 * k}h${5 * k}v${-7 * k}H${x + 9 * k}l${-5.5 * k} ${-8 * k}h${4 * k}z`} fill={couleur} />
}

/** Feuillu rond, posé au sol en x : tronc et houppier en aplats. */
export const feuillu = (x: number, sol: number, h: number, couleur: string, tronc: string) => (
  <g className="r3-arbre">
    <rect x={x - 2} y={sol - h * 0.42} width="4" height={h * 0.42} fill={tronc} />
    <circle cx={x} cy={sol - h * 0.64} r={h * 0.34} fill={couleur} />
  </g>
)

/**
 * Motifs : 160 x 84, calés en bas à droite de la carte. Couleurs de la V3 (gen_fonds_v3.py : LOIN, vert, MILIEU,
 * soleil, chemin). La moitié gauche du motif reste basse : la fin du texte passe au-dessus (vérifié par boîtes).
 */
export const MOTIFS_ARBRES = {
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
export const PALETTE_V3 = { pale: "#CFEBD9", loin: "#2E8C5B", vert: "#127A49", milieu: "#0E6A3E", pres: "#0B5733", soleil: "#F6C445", chemin: "#E9D48C", neige: "#FFFEFA", eau: "#C4E4E2", lac: "#A9D6D2", vague: "#86C3BE" }
export const plan = (z: 0 | 1 | 2, contenu: ReactNode) => (
  <g className="r3-plan" data-z={z}>
    {contenu}
  </g>
)
export const vague = (x: number, y: number, l: number) => <path className="r3-vague" d={`M${x} ${y}q${l / 4} -3 ${l / 2} 0t${l / 2} 0`} fill="none" stroke={PALETTE_V3.vague} strokeWidth="2" strokeLinecap="round" />
/** Une bande d'eau aux bouts ronds, de x1 à x2, haute de h : la mer d'une vignette, qui n'atteint pas le bord. */
export const eau = (x1: number, x2: number, y: number, h: number) => (
  <path d={`M${x1 + h / 2} ${y}H${x2 - h / 2}a${h / 2} ${h / 2} 0 0 1 0 ${h}H${x1 + h / 2}a${h / 2} ${h / 2} 0 0 1 0 ${-h}Z`} fill={PALETTE_V3.eau} />
)
export const reflet = (x: number, y: number, l: number) => <path d={`M${x - l / 2} ${y}h${l}`} stroke={PALETTE_V3.soleil} strokeWidth="2.5" strokeLinecap="round" />

export type Famille = "arbres" | "montagne" | "mer" | "lac" | "collines"
export const FAMILLES: Record<Famille, Record<"possibilites" | "echeances" | "rdv", ReactNode>> = {
  // Les motifs livrés au lot 1535, rangés en plans, pour comparer.
  arbres: {
    possibilites: (
      <>
        {plan(0, <path d="M0 84C34 70 74 60 112 59C136 58 152 61 160 63V84Z" fill={PALETTE_V3.pale} />)}
        {plan(1, <>{sapin(90, 61, 34, PALETTE_V3.loin)}{sapin(129, 61, 44, PALETTE_V3.milieu)}</>)}
        {plan(2, <>{sapin(110, 60, 58, PALETTE_V3.vert)}{feuillu(145, 62, 30, PALETTE_V3.loin, PALETTE_V3.milieu)}</>)}
      </>
    ),
    echeances: (
      <>
        {plan(0, <g className="r3-soleil"><circle cx="112" cy="61" r="22" fill={PALETTE_V3.soleil} /></g>)}
        {plan(1, <><path d="M0 84C40 70 84 62 120 61C140 61 152 61 160 61V84Z" fill={PALETTE_V3.pale} /><path d="M78 61.5C100 61 136 61 160 61.5" fill="none" stroke={PALETTE_V3.vert} strokeWidth="2" /></>)}
        {plan(2, sapin(150, 62, 30, PALETTE_V3.vert))}
      </>
    ),
    rdv: (
      <>
        {plan(0, <path d="M0 84C36 70 78 61 116 60C138 60 152 62 160 64V84Z" fill={PALETTE_V3.pale} />)}
        {plan(1, <><path d="M60 84C80 76 104 68 122 61L128 61C120 68 114 76 112 84Z" fill={PALETTE_V3.chemin} />{sapin(102, 62, 50, PALETTE_V3.vert)}</>)}
        {plan(2, feuillu(142, 62, 44, PALETTE_V3.loin, PALETTE_V3.milieu))}
      </>
    ),
  },
  // Une petite montagne : deux sommets, un col, quelques sapins au pied.
  montagne: {
    possibilites: (
      <>
        {plan(0, <><path d="M84 70L118 24L152 70Z" fill={PALETTE_V3.loin} /><path d="M118 24L109.5 35.5L114 34L118 38L122 34L126.5 35.5Z" fill={PALETTE_V3.neige} /></>)}
        {plan(1, <><path d="M112 72L136 44L160 72Z" fill={PALETTE_V3.vert} /><path d="M0 84C34 74 74 68 112 67C136 66 152 68 160 69V84Z" fill={PALETTE_V3.pale} /></>)}
        {plan(2, <>{sapin(98, 70, 24, PALETTE_V3.milieu)}{sapin(108, 70, 16, PALETTE_V3.pres)}</>)}
      </>
    ),
    echeances: (
      <>
        {plan(0, <g className="r3-soleil"><circle cx="124" cy="46" r="16" fill={PALETTE_V3.soleil} /></g>)}
        {plan(1, <path d="M64 84L106 38L124 58L142 36L160 56V84Z" fill={PALETTE_V3.vert} />)}
        {plan(2, <path d="M0 84C40 76 84 70 120 70C140 70 152 71 160 72V84Z" fill={PALETTE_V3.pale} />)}
      </>
    ),
    rdv: (
      <>
        {plan(0, <><path d="M88 66L122 26L156 66Z" fill={PALETTE_V3.loin} /><path d="M122 26L114 35.5L118 34.5L122 38L126 34.5L130 35.5Z" fill={PALETTE_V3.neige} /></>)}
        {plan(1, <><path d="M0 84C36 74 78 66 116 65C138 65 152 66 160 67V84Z" fill={PALETTE_V3.pale} /><path d="M64 84C84 78 104 72 118 66L124 66C118 72 114 78 112 84Z" fill={PALETTE_V3.chemin} /></>)}
        {plan(2, <>{sapin(146, 68, 30, PALETTE_V3.vert)}{sapin(98, 70, 20, PALETTE_V3.milieu)}</>)}
      </>
    ),
  },
  // La mer, retenue par Matteo (14524) : trois vignettes posées dans la carte, jamais coupées par son bord ni par son
  // coin arrondi (l'eau est une bande aux bouts ronds, x de 56 à 144). Chaque objet fait corps avec son eau : il est dans
  // le même plan qu'elle et y trempe (coque, pied de l'île), si bien qu'aucun jour ne s'ouvre au survol. Le voilier va à
  // Mes possibilités et l'île à Rendez-vous (inversion demandée par Matteo, 14524).
  mer: {
    possibilites: (
      <>
        {plan(
          1,
          <>
            {eau(56, 144, 58, 18)}
            <g className="r3-bateau">
              <path d="M102 60V22L122 58Z" fill={PALETTE_V3.vert} />
              <path d="M99 58V30L85 58Z" fill={PALETTE_V3.loin} />
              <path d="M82 61H120L113 69H89Z" fill={PALETTE_V3.pres} />
            </g>
          </>,
        )}
        {plan(2, <>{vague(64, 71, 12)}{vague(124, 72, 10)}</>)}
      </>
    ),
    echeances: (
      <>
        {plan(0, <g className="r3-soleil"><circle cx="100" cy="58" r="17" fill={PALETTE_V3.soleil} /></g>)}
        {plan(1, <>{eau(56, 144, 57, 19)}{reflet(100, 63, 24)}{reflet(100, 68, 14)}{reflet(100, 73, 6)}</>)}
        {plan(2, <>{vague(64, 70, 10)}{vague(126, 69, 10)}</>)}
      </>
    ),
    rdv: (
      <>
        {plan(
          1,
          <>
            {eau(56, 144, 58, 18)}
            <path d="M76 65C84 52 116 50 128 65Z" fill={PALETTE_V3.loin} />
            {sapin(94, 58, 22, PALETTE_V3.milieu)}
            {sapin(110, 57, 32, PALETTE_V3.vert)}
          </>,
        )}
        {plan(2, <><g className="r3-ondule">{vague(62, 71, 12)}</g>{vague(132, 71, 9)}</>)}
      </>
    ),
  },
  // Un lac : une rive de sapins, l'eau devant, le soleil et son reflet, un chemin qui y descend.
  lac: {
    possibilites: (
      <>
        {plan(0, <path d="M36 84C66 72 108 66 160 66V84Z" fill={PALETTE_V3.pale} />)}
        {plan(1, <>{sapin(106, 70, 30, PALETTE_V3.vert)}{sapin(121, 70, 42, PALETTE_V3.milieu)}{sapin(137, 70, 26, PALETTE_V3.loin)}</>)}
        {plan(2, <ellipse cx="122" cy="75" rx="34" ry="6.5" fill={PALETTE_V3.lac} />)}
      </>
    ),
    echeances: (
      <>
        {plan(0, <g className="r3-soleil"><circle cx="122" cy="62" r="13" fill={PALETTE_V3.soleil} /></g>)}
        {plan(1, <path d="M28 84C60 72 100 66 160 66V84Z" fill={PALETTE_V3.pale} />)}
        {plan(2, <><ellipse cx="122" cy="75" rx="34" ry="6.5" fill={PALETTE_V3.lac} />{reflet(122, 73, 18)}{reflet(122, 77.5, 9)}</>)}
      </>
    ),
    rdv: (
      <>
        {plan(0, <path d="M30 84C62 72 104 66 160 66V84Z" fill={PALETTE_V3.pale} />)}
        {plan(1, <>{sapin(128, 70, 28, PALETTE_V3.vert)}{sapin(144, 70, 20, PALETTE_V3.milieu)}<ellipse cx="130" cy="74" rx="27" ry="6" fill={PALETTE_V3.lac} /></>)}
        {plan(2, <path d="M62 84C80 80 94 77 104 75L110 76C102 79 96 81 92 84Z" fill={PALETTE_V3.chemin} />)}
      </>
    ),
  },
  // Des collines : trois rondeurs l'une devant l'autre, le soleil entre deux, un chemin qui les passe.
  collines: {
    possibilites: (
      <>
        {plan(0, <path d="M56 84C80 62 112 50 140 55C150 57 156 60 160 62V84Z" fill={PALETTE_V3.pale} />)}
        {plan(1, <><path d="M84 84C100 66 126 60 160 66V84Z" fill={PALETTE_V3.loin} />{feuillu(128, 63, 22, PALETTE_V3.milieu, PALETTE_V3.pres)}</>)}
        {plan(2, <path d="M112 84C126 74 146 72 160 74V84Z" fill={PALETTE_V3.vert} />)}
      </>
    ),
    echeances: (
      <>
        {plan(0, <g className="r3-soleil"><circle cx="120" cy="58" r="16" fill={PALETTE_V3.soleil} /></g>)}
        {plan(1, <path d="M48 84C76 64 100 56 118 66C126 71 129 77 131 84Z" fill={PALETTE_V3.loin} />)}
        {plan(2, <path d="M108 84C122 66 140 59 160 61V84Z" fill={PALETTE_V3.vert} />)}
      </>
    ),
    rdv: (
      <>
        {plan(0, <><path d="M40 84C70 66 110 54 160 58V84Z" fill={PALETTE_V3.pale} />{feuillu(146, 58, 24, PALETTE_V3.loin, PALETTE_V3.milieu)}</>)}
        {plan(1, <path d="M96 84C114 72 138 68 160 70V84Z" fill={PALETTE_V3.vert} />)}
        {plan(2, <path d="M66 84C82 76 104 66 124 60L128 60C112 68 100 76 96 84Z" fill={PALETTE_V3.chemin} />)}
      </>
    ),
  },
}
export const estFamille = (v: string | null): v is Famille => v === "arbres" || v === "montagne" || v === "mer" || v === "lac" || v === "collines"

/** Le cadre d'un motif de carte : 160 x 84, calé en bas à droite de son parent (classe r3-motif, accueil-versions.css). */
export function Motif({ children }: { children: ReactNode }) {
  return (
    <svg className="r3-motif" viewBox="0 0 160 84" aria-hidden="true">
      {children}
    </svg>
  )
}

/**
 * Le vol d'oiseaux du fond 11 (gen_fonds_v3.py) : quatre oiseaux qui battent des ailes, le vol dérive et revient
 * (classes v3f-vol et v3f-oiseau, accueil-versions.css). Couleur : currentColor.
 */
export function Oiseaux({ largeur = 92 }: { largeur?: number }) {
  return (
    <svg viewBox="1284 288 100 52" width={largeur} aria-hidden="true" style={{ overflow: "visible" }}>
      <g className="v3f-vol" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <g className="v3f-oiseau" style={{ "--o": 0 } as React.CSSProperties}><path d="M1288.0 325.8 Q1294.6 323.4 1300.0 330.0 Q1305.4 323.4 1312.0 325.8" /></g>
        <g className="v3f-oiseau" style={{ "--o": 1 } as React.CSSProperties}><path d="M1329.0 306.9 Q1334.0 305.1 1338.0 310.0 Q1342.0 305.1 1347.0 306.9" /></g>
        <g className="v3f-oiseau" style={{ "--o": 2 } as React.CSSProperties}><path d="M1360.0 332.5 Q1365.5 330.5 1370.0 336.0 Q1374.5 330.5 1380.0 332.5" /></g>
        <g className="v3f-oiseau" style={{ "--o": 3 } as React.CSSProperties}><path d="M1315.0 293.6 Q1318.8 292.1 1322.0 296.0 Q1325.2 292.1 1329.0 293.6" /></g>
      </g>
    </svg>
  )
}
