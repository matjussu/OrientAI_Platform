import type { Metadata } from "next"

import { PageLegale } from "@/components/clairiere/PageLegale"
import { pageLegale } from "@/lib/legal/pages"

const page = pageLegale("politique-confidentialite")

// Brouillon v2 (crochets visibles) : pas d'indexation tant que le texte final n'est pas posé (pièce D, ordre 2026-11-09-1455).
export const metadata: Metadata = { title: `${page.titre} - Clairière`, description: "Politique de confidentialité de Clairière : données traitées, durées, droits.", robots: { index: false, follow: true } }

export default function Page() {
  return <PageLegale titre={page.titre} html={page.html} version={page.version} ecran="legal" />
}
