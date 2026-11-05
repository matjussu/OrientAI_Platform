import type { Metadata } from "next"

import { ParcoursRoute } from "@/components/parcours/ParcoursRoute"

export const metadata: Metadata = { robots: { index: false, follow: false } }

/**
 * Un seul layout pour toutes les étapes : Next ne le démonte pas d'une adresse à l'autre, c'est ce qui garde la scène, le
 * vent et la carte qui glisse, avec de vraies adresses et le bouton retour (étude v2, section 6.1). Les pages ne rendent rien.
 */
export default function LayoutReel({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ParcoursRoute />
      {children}
    </>
  )
}
