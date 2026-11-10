import type { Metadata } from "next"

import { PageLegale } from "@/components/clairiere/PageLegale"
import { pageLegale } from "@/lib/legal/pages"
import { apercu } from "@/lib/apercu"

const page = pageLegale("conditions-vente")

export const metadata: Metadata = apercu(`${page.titre} - Clairière`, "Conditions générales de vente de Clairière : offres, paiement, résiliation, rétractation, garantie.")

export default function Page() {
  return <PageLegale titre={page.titre} html={page.html} version={page.version} ecran="legal" />
}
