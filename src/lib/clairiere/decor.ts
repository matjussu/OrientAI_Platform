import decor from "./decor.json"

export type NomHalo = keyof typeof decor.halos
type Halo = (typeof decor.halos)[NomHalo]

/** Image d'un halo pré-calculé (scripts/refonte-clairiere/decor-precalcule.mjs). */
export const imageHalo = (nom: NomHalo) => `/clairiere/decor/halo-${nom}.png`
export const IMAGE_GRAIN = "/clairiere/decor/grain.png"
export const TAILLE_GRAIN = decor.grain.taille

/**
 * Boîte de l'image d'un halo : celle du halo de l'atelier élargie de 3 fois le flou de chaque côté (marge de l'image,
 * decor.json). Les positions en px reculent de la marge ; un « 50 % » reste, sa marge négative grandit d'autant.
 * Même calcul dans le générateur, qui écrit aussi la dérivation des références : la conformité au pixel près compare le
 * site à l'atelier dérivé, un écart entre les deux calculs y rougit.
 */
export function boiteHalo(nom: NomHalo): Record<string, string> {
  const h: Halo = decor.halos[nom]
  const m = 3 * h.flou
  const boite: Record<string, string> = { width: `${h.w + 2 * m}px`, height: `${h.h + 2 * m}px` }
  for (const [k, v] of Object.entries(h.position)) boite[k] = v.endsWith("px") ? `${parseFloat(v) - m}px` : v
  return boite
}
