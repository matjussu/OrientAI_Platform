import type { Metadata } from "next"

import { AppShell } from "@/components/app-shell/AppShell"

import { CalendarClient } from "./calendar-client"

export const metadata: Metadata = {
  title: "Calendrier — OrientAI",
  description:
    "Tes neuf mois d'échéances administratives coordonnées sur une seule page : Parcoursup, MonMaster, DSE, CVEC, inscription, APL.",
}

export default function CalendrierPage() {
  return (
    <AppShell>
      <CalendarClient />
    </AppShell>
  )
}
