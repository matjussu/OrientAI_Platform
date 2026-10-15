import type { Metadata } from "next"

import { CoquilleAncienne } from "@/components/clairiere/Coquille"

import { CalendarClient } from "./calendar-client"

export const metadata: Metadata = {
  title: "Échéances - Clairière",
  description:
    "Tes neuf mois d'échéances administratives coordonnées sur une seule page : Parcoursup, MonMaster, DSE, CVEC, inscription, APL.",
}

export default function CalendrierPage() {
  return (
    <CoquilleAncienne titre="Échéances">
      <CalendarClient />
    </CoquilleAncienne>
  )
}
