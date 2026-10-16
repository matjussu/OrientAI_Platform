import type { CSSProperties } from "react"

import decor from "@/lib/clairiere/decor.json"
import { boiteHalo, IMAGE_GRAIN, imageHalo, TAILLE_GRAIN, type NomHalo } from "@/lib/clairiere/decor"

const camel = (k: string) => k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())

/**
 * Halo de l'atelier en image pré-calculée (fluidité étape 2a, décision Matteo 12954) : le `filter: blur` de 16 à 90 px
 * était le premier coût mesuré du menu et de la barre latérale sous WebKit (docs/refonte-clairiere/fluidite/README.md,
 * section 2). Écart au flou rendu en direct : décor.verif.mjs.
 */
export function Halo({ nom }: { nom: NomHalo }) {
  const h = decor.halos[nom]
  // pointer-events none : la boîte de l'image déborde celle du halo de 3 fois le flou ; sans lui, elle prenait les clics
  // du bas de la conversation (garde « sous le point » de 3.3 téléphone, conformité du 17/10).
  const style: CSSProperties = { position: "absolute", pointerEvents: "none", background: `url(${imageHalo(nom)}) 0 0 / 100% 100% no-repeat` }
  for (const [k, v] of Object.entries(boiteHalo(nom))) (style as Record<string, string>)[camel(k)] = v
  if ("melange" in h) style.mixBlendMode = h.melange as CSSProperties["mixBlendMode"]
  return <div aria-hidden="true" style={style} />
}

/**
 * Grain des surfaces vertes : tuile pré-calculée du filtre de l'atelier (feTurbulence, decor.json), à la place du
 * filtre SVG recalculé à chaque peinture (second coût mesuré, même section). Seule l'opacité change d'une surface à
 * l'autre.
 */
export function Grain({ style }: { style?: CSSProperties }) {
  return <div className="grain" aria-hidden="true" style={{ background: `url(${IMAGE_GRAIN}) 0 0 / ${TAILLE_GRAIN}px ${TAILLE_GRAIN}px repeat`, ...style }} />
}
