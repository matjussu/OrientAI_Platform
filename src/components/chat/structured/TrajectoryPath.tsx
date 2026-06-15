"use client"

import type { Piste } from "@/lib/api/narrative-schemas"

import { TrajectoryStep } from "./TrajectoryStep"

interface TrajectoryPathProps {
  items: Piste[]
  resolveUrl?: (code: string) => string | null
}

/**
 * Le "chemin concret" d'une trajectoire, en version COMPACTE.
 *
 * Retour Matteo (iteration 1) : la trajectoire empilait des FormationCard
 * pleines comme un catalogue a scroller. Ici on rend les formations cles comme
 * un fil de jalons denses (TrajectoryStep), dont le detail se deplie a la
 * demande. L'utilisateur LIT un parcours, il ne deroule pas un catalogue.
 *
 * On garde l'ordre du pipeline (les formations cles d'abord). Pas de stagger
 * lourd ici : la timeline parente porte deja le rythme d'entree, et un jalon
 * doit etre lisible immediatement (regle Emil : le stagger ne ralentit jamais
 * la lecture). Les jalons heritent simplement de l'apparition de l'etape.
 */
export function TrajectoryPath({ items, resolveUrl }: TrajectoryPathProps) {
  if (items.length === 0) return null

  return (
    <ol className="flex flex-col divide-y divide-border/50">
      {items.map((piste, i) => (
        <TrajectoryStep
          key={`${piste.titre}-${i}`}
          piste={piste}
          rank={i + 1}
          resolveUrl={resolveUrl}
        />
      ))}
    </ol>
  )
}
