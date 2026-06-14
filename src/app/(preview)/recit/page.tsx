import type { Metadata } from "next"

import { RecitPreviewClient } from "./preview-client"

export const metadata: Metadata = {
  title: "Preview - Mode recit OrientAI",
  robots: { index: false, follow: false },
}

/**
 * Page de preview du rendu "mode recit" structure.
 *
 * Empile les 6 payloads mock (un par format) pour visualiser chaque traitement
 * sans backend live. Route hors prod (noindex) : sert au build des composants,
 * aux captures d'ecran et a la demo VivaTech. Le flag structure reste OFF en
 * prod cote home-chat.
 */
export default function RecitPreviewPage() {
  return <RecitPreviewClient />
}
