import type { Metadata } from "next"

import { PageLegale } from "@/components/clairiere/PageLegale"
import { pageLegale } from "@/lib/legal/pages"

const page = pageLegale("conditions-vente")

export const metadata: Metadata = { title: `${page.titre} - Clairière`, description: "Conditions générales de vente de Clairière : offres, paiement, résiliation, rétractation, garantie." }

export default function Page() {
  return <PageLegale titre={page.titre} html={page.html} version={page.version} ecran="legal" />
}
