import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { DemoIcones } from "./DemoIcones"
import { demoVisible } from "./garde"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Démo : survol des icônes - Clairière",
  robots: { index: false, follow: false },
}

export default function DemoIconesPage() {
  if (!demoVisible()) notFound()
  return <DemoIcones />
}
