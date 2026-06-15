"use client"

import type { Piste } from "@/lib/api/narrative-schemas"

import { STAGGER_STEP_MS_LOCAL } from "./constants"
import { FormationCard } from "./FormationCard"

interface OptionsListProps {
  items: Piste[]
  resolveUrl?: (code: string) => string | null
}

/**
 * Liste de cartes formation (pistes) avec apparition en cascade.
 *
 * La premiere piste est la plus pertinente (contrat) : FormationCard lui donne
 * un traitement de rang 1 (ring primary). On garde l'ordre du pipeline tel quel.
 *
 * Stagger plafonne : au-dela de ~6 cartes, on borne le delai cumule pour ne pas
 * faire attendre l'utilisateur (regle Emil : le stagger est decoratif, il ne
 * doit jamais ralentir la lecture). Les trajectoires peuvent avoir 15 items.
 */
export function OptionsList({ items, resolveUrl }: OptionsListProps) {
  const MAX_STAGGER_INDEX = 6

  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((piste, i) => (
        <FormationCard
          key={`${piste.titre}-${i}`}
          piste={piste}
          rank={i + 1}
          delayMs={Math.min(i, MAX_STAGGER_INDEX) * STAGGER_STEP_MS_LOCAL}
          resolveUrl={resolveUrl}
        />
      ))}
    </ul>
  )
}
