import type { Metadata } from "next"

import { PageLegale } from "@/components/clairiere/PageLegale"
import { pageLegale } from "@/lib/legal/pages"
import { apercu } from "@/lib/apercu"

const page = pageLegale("conditions-utilisation")

export const metadata: Metadata = apercu(`${page.titre} - Clairière`, "Conditions d'utilisation de Clairière.")

export default function Page() {
  return <PageLegale titre={page.titre} html={page.html} version={page.version} ecran="legal" />
}
