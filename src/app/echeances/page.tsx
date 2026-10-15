import type { Metadata } from "next"

import { Echeances } from "@/components/clairiere/echeances/Echeances"

export const metadata: Metadata = {
  title: "Échéances - Clairière",
  description: "Les dates de Parcoursup, de la bourse et du logement, et de la rentrée, mois par mois.",
}

export default function EcheancesPage() {
  return <Echeances />
}
