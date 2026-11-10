import { useId } from "react"

import { PALETTE_V3 as P, sapin } from "./base/motifs"

/**
 * Avatar du compte, dessin « Paysage » (choix de Matteo, Telegram 15054, ordre 2026-11-10-2320 ; piste D du prototype,
 * branche maquette/barre-laterale) : une vignette ronde de la clairière, ciel, soleil, colline et sapin, motifs et
 * palette de la V3 (base/motifs.tsx). Pas de lettre : le prénom est écrit à côté. Le ciel et le côté du soleil viennent
 * du prénom, toujours les mêmes pour un même prénom. Sans prénom (visiteur, droits inconnus) : la colline seule, ciel
 * pâle. Décoratif (aria-hidden) : le nom de la commande est le texte voisin.
 */

/** Graine stable tirée du prénom (FNV-1a 32 bits), sans casse ni accents ni espaces autour : « Léa » et « lea » sont un. */
export function graine(prenom: string): number {
  let h = 2166136261
  for (const c of prenom.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()) {
    h ^= c.codePointAt(0) ?? 0
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const CIELS = [P.vert, P.loin, P.milieu]
/** Ciel du visiteur et second plan de colline : la palette V3 mêlée (#CFEBD9 vers #127A49 à 35 % et 25 %). */
const CIEL_VIDE = "#8dc3a7"
const COLLINE_LOIN = "#a0cfb5"

export function paysageDuPrenom(prenom: string | null): { ciel: string; soleil: "gauche" | "droite" | null } {
  if (!prenom?.trim()) return { ciel: CIEL_VIDE, soleil: null }
  const g = graine(prenom)
  return { ciel: CIELS[g % CIELS.length], soleil: (g >>> 8) % 2 === 0 ? "gauche" : "droite" }
}

export function AvatarPaysage({ prenom, className }: { prenom: string | null; className: string }) {
  const id = useId()
  const { ciel, soleil } = paysageDuPrenom(prenom)
  return (
    <span className={className} data-ciel={ciel} data-soleil={soleil ?? "aucun"} aria-hidden="true">
      <svg viewBox="0 0 36 36" focusable="false">
        <clipPath id={id}>
          <circle cx="18" cy="18" r="17" />
        </clipPath>
        <g clipPath={`url(#${id})`}>
          <rect width="36" height="36" fill={ciel} />
          {soleil && <circle cx={soleil === "gauche" ? 11 : 25} cy="19" r="6" fill={P.soleil} />}
          <path d="M-2 25c9-5 18-6 26-4s10 2 14 1V38H-2Z" fill={P.pale} />
          <path d="M-2 31c10-4 22-4 40-1V38H-2Z" fill={COLLINE_LOIN} />
          {soleil && sapin(soleil === "gauche" ? 25 : 11, 24, 14, P.milieu)}
        </g>
        <circle cx="18" cy="18" r="17" fill="none" stroke={P.pale} strokeOpacity=".35" />
      </svg>
    </span>
  )
}
