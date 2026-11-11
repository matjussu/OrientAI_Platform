import type { Viewport } from "next"

import { PrototypeEcheances } from "./prototype-echeances"

// PROTOTYPE, à jeter (ordre 2026-11-11-0051) : la page Échéances, l'actuelle et trois directions au choix (?v=1 à 4).
// Réglages : ?jour=AAAA-MM-JJ, ?classe=terminale (seconde, licence2...), ?barre=0 (sans le sélecteur, pour les captures).
export const viewport: Viewport = { themeColor: "#2A4C37" }

export default function Page() {
  return <PrototypeEcheances />
}
