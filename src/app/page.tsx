import type { Viewport } from "next"

import { HomeChat } from "./home-chat"

// Haut de l'accueil du téléphone (dégradé de .heros, AccueilTel : #2A4C37 à 0 %) : barre du navigateur assortie.
export const viewport: Viewport = { themeColor: "#2A4C37" }

/** Maquette (ordre 2026-11-05-1950) : ?style=recent et ?compte=oui|non. Sans elles, l'accueil de main, inchangé. */
export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams
  const compte = q.compte === "oui" || q.compte === "non" ? q.compte : undefined
  return <HomeChat recent={q.style === "recent"} compte={compte} />
}
