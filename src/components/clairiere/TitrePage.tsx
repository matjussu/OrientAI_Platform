"use client"

import { useCoquille } from "./Coquille"
import { PlaceRepli } from "./PlaceRepli"

/**
 * Titre d'une page de l'ordinateur (Échéances, Mes possibilités, Rendez-vous, Réglages). Barre repliée, la place du
 * symbole commun et le bouton « Afficher le menu » le précèdent, calés au pixel sur le symbole du lockup de la barre
 * ouverte (retour de Matteo du 17/10, 13002 : coquille.css, « Place du symbole »). Hors du h1 : le titre garde son
 * seul nom.
 */
export function TitrePage({ id, children }: { id: string; children: string }) {
  const { repliee, basculerRepli } = useCoquille()
  return (
    <div className="titre-ligne">
      <PlaceRepli repliee={repliee} onAfficher={basculerRepli} variante="page" />
      <h1 id={id}>{children}</h1>
    </div>
  )
}
