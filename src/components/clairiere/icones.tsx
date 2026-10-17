import type { CSSProperties, ReactNode } from "react"

/**
 * Icônes de la coquille Clairière, tracés et épaisseurs copiés de l'atelier (sortie de
 * scripts/refonte-clairiere/vers-jsx.mjs sur les écrans 1.1, 1.2, 1.4 et 1.5). La taille vient de
 * clairiere.css (.ico svg, .nav a i svg…) sauf quand l'atelier la pose en attribut.
 */
interface Props {
  taille?: number
  style?: CSSProperties
}

function Svg({ taille, style, epaisseur, jointure = true, children }: Props & { epaisseur: string; jointure?: boolean; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={taille}
      height={taille}
      fill="none"
      stroke="currentColor"
      strokeWidth={epaisseur}
      strokeLinecap="round"
      strokeLinejoin={jointure ? "round" : undefined}
      aria-hidden="true"
      style={style}
    >
      {children}
    </svg>
  )
}

export const IcoPersonne = (p: Props) => (
  <Svg {...p} epaisseur="2">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </Svg>
)
export const IcoSignet = (p: Props) => (
  <Svg {...p} epaisseur="2">
    <path d="M6 4h12v16l-6-4-6 4z" />
  </Svg>
)
// La pastille du jour (.ico-jour) est invisible au repos ; elle s'allume au survol de « Échéances » dans la barre
// latérale (survol-icones.css, choix de Matteo 13011 : Échéances B).
export const IcoCalendrier = (p: Props) => (
  <Svg {...p} epaisseur="2">
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
    <circle className="ico-jour" cx="8.5" cy="15.5" r="2.3" stroke="none" opacity="0" />
  </Svg>
)
export const IcoReglages = (p: Props) => (
  <Svg {...p} epaisseur="1.9">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </Svg>
)
export const IcoReplier = (p: Props) => (
  <Svg {...p} epaisseur="1.8">
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <path d="M9 4v16" />
  </Svg>
)
export const IcoPlus = (p: Props) => (
  <Svg {...p} epaisseur="2.2" jointure={false}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)
export const IcoLoupe = (p: Props) => (
  <Svg {...p} epaisseur="2">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </Svg>
)
export const IcoHorloge = (p: Props) => (
  <Svg {...p} epaisseur="2">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Svg>
)
export const IcoFlecheDroite = (p: Props) => (
  <Svg {...p} epaisseur="2.2">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
)
export const IcoChevron = (p: Props) => (
  <Svg {...p} epaisseur="2">
    <path d="M9 6l6 6-6 6" />
  </Svg>
)
export const IcoMenu = (p: Props) => (
  <Svg {...p} epaisseur="2">
    <path d="M4 7h16M4 12h16M4 17h10" />
  </Svg>
)
export const IcoVerifie = (p: Props) => (
  <Svg {...p} epaisseur="2">
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12l3 3 5-6" />
  </Svg>
)
export const IcoMicro = (p: Props) => (
  <Svg {...p} epaisseur="2">
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </Svg>
)
export const IcoEnvoyer = (p: Props) => (
  <Svg {...p} epaisseur="2.4">
    <path d="M12 19V5M5 12l7-7 7 7" />
  </Svg>
)
