"use client"

import { IcoReplier } from "./icones"

/**
 * Barre repliée, devant un titre : la place du symbole commun (posé par la coquille, SymboleReplie) et le bouton
 * « Afficher le menu ». Toujours rendue : barre ouverte, elle est de taille nulle et masquée ; au repli et au dépli, sa
 * taille suit la colonne de la barre (coquille.css, « Place du symbole »), pour que le titre glisse au lieu de sauter.
 * Variantes : « page » (Échéances, Mes possibilités, Rendez-vous, Réglages), « conv » (pastille de la conversation),
 * « docs » (ancienne coquille).
 */
export function PlaceRepli({ repliee, onAfficher, variante }: { repliee: boolean; onAfficher: () => void; variante: "page" | "conv" | "docs" }) {
  return (
    <span className={`repli-place repli-${variante}`} data-visible={repliee || undefined}>
      <span className="logo-place" aria-hidden="true" />
      <button className="ico" type="button" aria-label="Afficher le menu" onClick={onAfficher}>
        <IcoReplier />
      </button>
    </span>
  )
}
