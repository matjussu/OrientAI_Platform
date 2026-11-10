import type { Metadata } from "next"

import { PageLegale } from "@/components/clairiere/PageLegale"
import { pageLegale } from "@/lib/legal/pages"

const page = pageLegale("politique-confidentialite")

export const metadata: Metadata = { title: `${page.titre} - Clairière`, description: "Politique de confidentialité de Clairière : données traitées, durées, droits." }

export default function Page() {
  return <PageLegale titre={page.titre} html={page.html} version={page.version} ecran="legal" />
}
