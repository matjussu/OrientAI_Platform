import type { Viewport } from "next"

import { PrototypeFrise } from "./prototype-frise"

// PROTOTYPE, à jeter (ordre 2026-11-10-2101) : l'accueil entier, frise « Vos dates » au choix (?v=1 à 4, ?barre=0 pour
// les captures). Même barre du navigateur que l'accueil.
export const viewport: Viewport = { themeColor: "#2A4C37" }

export default function Page() {
  return <PrototypeFrise />
}
