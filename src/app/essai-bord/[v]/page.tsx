import type { Metadata, Viewport } from "next"

import { HomeChat } from "../../home-chat"

/**
 * Essai des bords de l'accueil sous les barres de Safari (ordre 2026-10-21-1845, R1) : la même page que l'accueil, avec
 * l'une des trois variantes de coquille.css (« Bords de l'accueil »), pour que Matteo les compare sur son iPhone en une
 * visite. Route provisoire : la variante gardée passe sur l'accueil, cette route est retirée avant la fusion.
 */
const VARIANTES = ["1", "2", "3"]

export const dynamicParams = false
export function generateStaticParams() {
  return VARIANTES.map((v) => ({ v }))
}

export const metadata: Metadata = { robots: { index: false, follow: false } }

// Variante 3 : viewport-fit=cover ; les autres gardent le viewport de l'accueil (page.tsx).
export async function generateViewport({ params }: { params: Promise<{ v: string }> }): Promise<Viewport> {
  const { v } = await params
  return v === "3" ? { themeColor: "#2A4C37", viewportFit: "cover" } : { themeColor: "#2A4C37" }
}

export default async function EssaiBord({ params }: { params: Promise<{ v: string }> }) {
  const { v } = await params
  return (
    <>
      <i hidden data-bord-essai={v} />
      <HomeChat />
    </>
  )
}
