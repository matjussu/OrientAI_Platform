import { useId, type CSSProperties } from "react"

/**
 * Grain des surfaces vertes, filtre identique à l'atelier (56 des 58 occurrences, inventaire du 15/10) :
 * seul le style (opacité) change d'une surface à l'autre.
 */
export function Grain({ style }: { style?: CSSProperties }) {
  // Les identifiants de useId contiennent des caractères qu'une référence url(#…) ne lit pas sûrement.
  const id = "grain" + useId().replace(/[^a-zA-Z0-9_-]/g, "")
  return (
    <svg className="grain" aria-hidden="true" style={style}>
      <filter id={id}>
        <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  )
}
