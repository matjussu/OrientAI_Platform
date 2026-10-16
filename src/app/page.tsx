import type { Viewport } from "next"

import { HomeChat } from "./home-chat"

// Haut de l'accueil du téléphone (dégradé de .heros, AccueilTel : #2A4C37 à 0 %) : barre du navigateur assortie.
export const viewport: Viewport = { themeColor: "#2A4C37" }

export default function HomePage() {
  return <HomeChat />
}
