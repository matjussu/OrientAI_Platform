import type { Viewport } from "next"

import { reglages } from "@/lib/comptes/reglages"

import { HomeChat } from "./home-chat"

// Haut de l'accueil du téléphone (dégradé de .heros, AccueilTel : #2A4C37 à 0 %) : barre du navigateur assortie.
export const viewport: Viewport = { themeColor: "#2A4C37" }

/** Maquette (ordre 2026-11-05-1950 et son avenant) : ?style=recent|recent2|recent3 et ?compte=oui|non. Sans elles, l'accueil de main, inchangé. */
export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams
  const compte = q.compte === "oui" || q.compte === "non" ? q.compte : undefined
  const version = q.style === "recent" ? 1 : q.style === "recent2" ? 2 : q.style === "recent3" ? 3 : undefined
  // fond=11v : le 11 en vert (ordre 2026-11-06-1418), 16e entrée de fonds-v3.gen.ts.
  const n = q.fond === "11v" ? 16 : Number(q.fond)
  const fond = version === 3 && Number.isInteger(n) && n >= 1 && n <= 16 ? n : undefined
  // Chiffres de la carte du visiteur : ceux que le compteur applique (ordre 2026-11-06-1509), lus à chaque requête.
  const { questionsSansCompte, quotaSemaine } = reglages()
  return <HomeChat version={version} fond={fond} compte={compte} chiffres={{ questionsSansCompte, quotaSemaine }} />
}
