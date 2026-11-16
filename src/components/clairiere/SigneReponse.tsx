"use client"

/**
 * Le signe discret d'une réponse en cours ou arrivée pendant que l'élève était ailleurs (contrat de reprise, 7.7 ; choix 3 A de Matteo,
 * 15539) : un point soleil qui respire à côté de la conversation dans « Vos questions » pendant que Claire répond, un point fixe
 * « Nouvelle réponse » jusqu'à l'ouverture, et le même point sur le bouton du menu au téléphone. Mouvement réduit : point fixe.
 * Sans tour, rien n'est rendu : la coquille d'avant, au pixel près.
 */
import { usePathname } from "next/navigation"

import { useToursFacultatif } from "@/contexts/tours-context"

import { IcoMenu } from "./icones"
import "@/styles/clairiere/signe-reponse.css"

export type Signe = "repond" | "nouvelle" | null
export const LIBELLE_SIGNE: Record<NonNullable<Signe>, string> = { repond: "Claire répond", nouvelle: "Nouvelle réponse" }

/** Le signe d'une conversation ; rien pour celle qui est affichée, sa page montre déjà l'attente. */
export function useSigne(cid: string): Signe {
  const tours = useToursFacultatif()
  const pathname = usePathname()
  const e = tours?.etats[cid]
  if (!e) return null
  if (e.nouvelle) return "nouvelle"
  return e.enCours && pathname !== `/conversation/${cid}` ? "repond" : null
}

/** Le signe du menu : une nouvelle réponse l'emporte sur une réponse en cours. */
export function useSigneMenu(): Signe {
  const tours = useToursFacultatif()
  const pathname = usePathname()
  if (!tours) return null
  const etats = Object.entries(tours.etats)
  if (etats.some(([, e]) => e.nouvelle)) return "nouvelle"
  return etats.some(([cid, e]) => e.enCours && pathname !== `/conversation/${cid}`) ? "repond" : null
}

export function PointSigne({ signe }: { signe: NonNullable<Signe> }) {
  return <span className="signe-point" data-signe={signe} aria-hidden="true" />
}

/** Dans un lien de « Vos questions » : le point, et son sens pour un lecteur d'écran. */
export function SigneHistorique({ signe }: { signe: Signe }) {
  if (!signe) return null
  return (
    <>
      <PointSigne signe={signe} />
      <span className="sr-only">{`, ${LIBELLE_SIGNE[signe]}`}</span>
    </>
  )
}

/** L'icône du menu au téléphone, avec le point quand une réponse est en cours ou arrivée ailleurs. */
export function IcoMenuSigne(p: Parameters<typeof IcoMenu>[0]) {
  const signe = useSigneMenu()
  if (!signe) return <IcoMenu {...p} />
  return (
    <span className="signe-menu" data-signe={signe}>
      <IcoMenu {...p} />
      <PointSigne signe={signe} />
    </span>
  )
}
