import type { Metadata } from "next"

import { PageLegale } from "@/components/clairiere/PageLegale"
import { pageLegale } from "@/lib/legal/pages"

const page = pageLegale("conditions-vente")

// Brouillon v2 (crochets visibles) : pas d'indexation tant que le texte final n'est pas posé (pièce D, ordre 2026-11-09-1455).
export const metadata: Metadata = { title: `${page.titre} - Clairière`, description: "Conditions générales de vente de Clairière : offres, paiement, résiliation, rétractation, garantie.", robots: { index: false, follow: true } }

export default function Page() {
  return <PageLegale titre={page.titre} html={page.html} version={page.version} ecran="legal" />
}
