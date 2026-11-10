import type { Metadata } from "next"

import { PageLegale } from "@/components/clairiere/PageLegale"
import { pageLegale } from "@/lib/legal/pages"

const page = pageLegale("conditions-utilisation")

export const metadata: Metadata = { title: `${page.titre} - Clairière`, description: "Conditions d'utilisation de Clairière." }

export default function Page() {
  return <PageLegale titre={page.titre} html={page.html} version={page.version} ecran="legal" />
}
