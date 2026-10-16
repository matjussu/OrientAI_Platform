"use client"

import { useSyncExternalStore } from "react"

const rien = () => () => {}

/**
 * false au rendu serveur et pendant l'hydratation, true ensuite. Pour ce qui dépend du jour : l'accueil est pré-rendu au
 * build (next build : « ○ / »), donc avec la date du build ; un élève qui le visite un autre jour reçoit un HTML qui ne
 * correspond pas au rendu du client (erreur React 418, mesurée le 15/10 avec un jour du navigateur au 10/02/2027).
 */
export function useApresHydratation(): boolean {
  return useSyncExternalStore(rien, () => true, () => false)
}
