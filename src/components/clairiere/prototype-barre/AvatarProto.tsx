"use client"

/**
 * PROTOTYPE, à ne jamais fusionner (branche maquette/barre-laterale, ordre Jarvis 2026-11-10-2145, élargi à 6 pistes).
 * Pistes de dessin pour l'avatar du compte, posées sur la variante Calme de la barre :
 *   arbre (A), soleil (B), initiale (C), paysage (D), trait (E), galet (F).
 * La piste se lit sur html[data-proto-avatar] (posé par SelecteurBarre). Sans piste, et toujours en production, ce
 * composant rend ses enfants tels quels : l'avatar de main, au même DOM.
 *
 * Motifs : ceux de la marque (base/motifs.tsx : sapin, feuillu, soleil sur son horizon, reflet ; rochers de l'accueil,
 * fond-v3.gen.ts, deux tons éclairés à gauche) et la palette V3. Jamais le symbole du logo.
 */
import { useId, useSyncExternalStore, type ReactNode } from "react"

import { PALETTE_V3 as P } from "../base/motifs"

type Piste = "arbre" | "soleil" | "initiale" | "paysage" | "trait" | "galet"

function abonner(rappel: () => void) {
  const o = new MutationObserver(rappel)
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-proto-avatar"] })
  return () => o.disconnect()
}
const lire = () => (document.documentElement.dataset.protoAvatar as Piste | undefined) ?? null
const lireServeur = () => null

/** Graine stable tirée du prénom (FNV-1a), sans casse ni accents : « Léa » et « lea » donnent le même dessin. */
function graine(prenom: string): number {
  let h = 2166136261
  for (const c of prenom.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()) {
    h ^= c.codePointAt(0) ?? 0
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Mélange de deux couleurs (#rrggbb), t de 0 (a) à 1 (b). */
function melange(a: string, b: string, t: number): string {
  const v = (h: string, i: number) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16)
  return `#${[0, 1, 2].map((i) => Math.round(v(a, i) + (v(b, i) - v(a, i)) * t).toString(16).padStart(2, "0")).join("")}`
}

const ENCRE = "#14352A"
const BLANC = "#FFFEFA"
const TRONC = P.pres
const initiale = (p: string) => p.charAt(0).toLocaleUpperCase("fr")
const Lettre = ({ x, y, taille, couleur, prenom }: { x: number; y: number; taille: number; couleur: string; prenom: string }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={taille} fontWeight="800" letterSpacing="-.02em" fill={couleur} style={{ fontFamily: "inherit" }}>
    {initiale(prenom)}
  </text>
)
const Silhouette = ({ cx, cy, couleur }: { cx: number; cy: number; couleur: string }) => (
  <g fill="none" stroke={couleur} strokeWidth="2" strokeLinecap="round">
    <circle cx={cx} cy={cy - 4} r="3.5" />
    <path d={`M${cx - 6} ${cy + 6}a6 6 0 0 1 12 0`} />
  </g>
)

/** Sapin des motifs (base/motifs.tsx), posé au sol en x, de hauteur h. */
const sapin = (x: number, sol: number, h: number, c: string) => {
  const k = h / 26
  return <path d={`M${x} ${sol - 25 * k}L${x - 7.5 * k} ${sol - 15 * k}h${4 * k}L${x - 9 * k} ${sol - 7 * k}h${6.5 * k}v${7 * k}h${5 * k}v${-7 * k}H${x + 9 * k}l${-5.5 * k} ${-8 * k}h${4 * k}z`} fill={c} />
}
const feuillu = (x: number, sol: number, h: number, c: string) => (
  <>
    <rect x={x - 1.5} y={sol - h * 0.42} width="3" height={h * 0.42} rx="1" fill={TRONC} />
    <circle cx={x} cy={sol - h * 0.64} r={h * 0.34} fill={c} />
  </>
)

/** Essences de A : sapin, feuillu rond (motifs), peuplier, feuillu en nuage. Toutes posées au sol en y = 30. */
const ESSENCES = [
  (c: string) => sapin(18, 30, 22, c),
  (c: string) => feuillu(18, 30, 24, c),
  (c: string) => (
    <>
      <rect x="16.5" y="22" width="3" height="8" rx="1" fill={TRONC} />
      <ellipse cx="18" cy="15" rx="5.5" ry="10" fill={c} />
    </>
  ),
  (c: string) => (
    <>
      <rect x="16.5" y="21" width="3" height="9" rx="1" fill={TRONC} />
      <circle cx="13.5" cy="18" r="5.5" fill={c} />
      <circle cx="22.5" cy="18" r="5.5" fill={c} />
      <circle cx="18" cy="12.5" r="6.5" fill={c} />
    </>
  ),
]
const VERTS = [P.loin, P.vert, P.milieu]

/** A, un arbre à soi : une arche pâle, un sol, un arbre dont l'essence et la teinte viennent du prénom. Sans prénom : une pousse. */
function Arbre({ prenom }: { prenom: string | null }) {
  const g = prenom ? graine(prenom) : 0
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <path d="M2 31V17a16 16 0 0 1 32 0v14a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z" fill={P.pale} />
      <path d="M2 30.5c8-3.5 24-3.5 32-.5v1a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z" fill={P.vert} opacity=".22" />
      {prenom ? (
        ESSENCES[g % ESSENCES.length](VERTS[(g >>> 8) % VERTS.length])
      ) : (
        <>
          <path d="M18 30v-9" stroke={P.vert} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18 23c-1-4-4.5-5.5-8-5 .5 3.5 3.5 5.5 8 5Z" fill={P.vert} />
          <path d="M18 21c1-4.5 4.5-6.5 8.5-6-.5 4-4 6.5-8.5 6Z" fill={P.loin} />
        </>
      )}
    </svg>
  )
}

/** B, soleil levant : l'initiale sur un soleil aux deux tiers levé, l'horizon, deux reflets. Sans prénom : le soleil pas encore levé. */
function Soleil({ prenom }: { prenom: string | null }) {
  const id = useId()
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <clipPath id={id}>
        <rect x="0" y="0" width="36" height="26.5" />
      </clipPath>
      <circle cx="18" cy={prenom ? 20 : 26} r="14" fill={P.soleil} clipPath={`url(#${id})`} />
      <path d="M1.5 27.5h33" stroke={P.pale} strokeWidth="2" strokeLinecap="round" />
      <path d="M11 31.5h14M14.5 35h7" stroke={P.soleil} strokeWidth="2" strokeLinecap="round" opacity=".85" />
      {prenom && <Lettre x={18} y={24.5} taille={16} couleur={ENCRE} prenom={prenom} />}
    </svg>
  )
}

/**
 * C, initiale sur une feuille : la lettre en police de titre sur une feuille à deux tons, partagée par sa nervure (le
 * ton plus sombre d'un côté, comme les aplats éclairés de l'illustration), à la tige courte. Teinte de la feuille tirée
 * du prénom parmi les teintes claires de la marque (pâle, chemin, lac) : la lettre encre s'y lit toujours.
 */
const FEUILLES = [P.pale, P.chemin, P.lac]
function Initiale({ prenom }: { prenom: string | null }) {
  const id = useId()
  const base = prenom ? FEUILLES[graine(prenom) % FEUILLES.length] : P.pale
  const feuille = "M4 32C3.5 14.5 14.5 3.5 32 3.5 32.5 21 21.5 32.5 4 32Z"
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <clipPath id={id}>
        <path d={feuille} />
      </clipPath>
      <path d={feuille} fill={base} />
      {/* L'ombre : la moitié basse de la feuille, sous la nervure (diagonale de la tige à la pointe). */}
      <path d="M4 32 32 3.5V36H0Z" fill={melange(base, P.vert, 0.16)} clipPath={`url(#${id})`} />
      <path d="M4 32 1 35" stroke={base} strokeWidth="2.2" strokeLinecap="round" />
      {prenom ? <Lettre x={18.3} y={24.5} taille={18} couleur={ENCRE} prenom={prenom} /> : <Silhouette cx={18} cy={18} couleur={ENCRE} />}
    </svg>
  )
}

/**
 * D, paysage miniature : une vignette ronde de la clairière (ciel, soleil, colline, un sapin), comme un morceau de
 * l'illustration de l'accueil. Ciel et place du soleil tirés du prénom. Sans prénom : la colline seule, ciel pâle.
 */
const CIELS = [P.vert, P.loin, P.milieu]
function Paysage({ prenom }: { prenom: string | null }) {
  const id = useId()
  const g = prenom ? graine(prenom) : 0
  const ciel = prenom ? CIELS[g % CIELS.length] : melange(P.pale, P.vert, 0.35)
  const gauche = (g >>> 8) % 2 === 0
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <clipPath id={id}>
        <circle cx="18" cy="18" r="17" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="36" height="36" fill={ciel} />
        {prenom && <circle cx={gauche ? 11 : 25} cy="19" r="6" fill={P.soleil} />}
        <path d="M-2 25c9-5 18-6 26-4s10 2 14 1V38H-2Z" fill={P.pale} />
        <path d="M-2 31c10-4 22-4 40-1V38H-2Z" fill={melange(P.pale, P.vert, 0.25)} />
        {prenom && sapin(gauche ? 25 : 11, 24, 14, P.milieu)}
      </g>
      <circle cx="18" cy="18" r="17" fill="none" stroke={P.pale} strokeOpacity=".35" />
    </svg>
  )
}

/** E, initiale au trait soleil : aucune forme de fond, la lettre en police de titre soulignée du trait de la page active. */
function Trait({ prenom }: { prenom: string | null }) {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      {prenom ? <Lettre x={18} y={25} taille={25} couleur={BLANC} prenom={prenom} /> : <Silhouette cx={18} cy={16} couleur={BLANC} />}
      <path d="M9 32h18" stroke={P.soleil} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/** F, galet : l'initiale sur un galet irrégulier à deux tons (face éclairée, face à l'ombre), d'après les rochers de l'accueil, éclaircis pour la lettre. */
function Galet({ prenom }: { prenom: string | null }) {
  const id = useId()
  const galet = "M4 25.5C2.5 18 6 9.5 13.5 6.5 20 4 28.5 6 32 12.5c3 5.5 2 13-3 16.5-5 3.5-14 4-19.5 2.5C6.5 30.5 4.6 28.5 4 25.5Z"
  const clair = melange(P.pale, BLANC, 0.25)
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <clipPath id={id}>
        <path d={galet} />
      </clipPath>
      <path d={galet} fill={clair} />
      <path d="M24 3 38 3 38 36 14 36C22 30 26 20 24 3Z" fill={melange(P.pale, P.loin, 0.3)} clipPath={`url(#${id})`} />
      {prenom ? <Lettre x={17.5} y={24} taille={17} couleur={ENCRE} prenom={prenom} /> : <Silhouette cx={17.5} cy={18} couleur={ENCRE} />}
    </svg>
  )
}

const DESSINS: Record<Piste, (p: { prenom: string | null }) => ReactNode> = { arbre: Arbre, soleil: Soleil, initiale: Initiale, paysage: Paysage, trait: Trait, galet: Galet }

/**
 * `prenom` : le prénom affiché à côté (null : visiteur, ou pas de prénom). `children` : l'avatar de main, rendu tel quel
 * sans piste.
 */
export function AvatarProto({ prenom, children }: { prenom: string | null; children: ReactNode }) {
  const piste = useSyncExternalStore(abonner, lire, lireServeur)
  if (process.env.NODE_ENV === "production" || !piste || !DESSINS[piste]) return children
  const Dessin = DESSINS[piste]
  return (
    <span className="avatar avatar-proto" data-piste={piste}>
      <Dessin prenom={prenom} />
    </span>
  )
}
