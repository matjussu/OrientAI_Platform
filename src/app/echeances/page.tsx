import type { Metadata } from "next"

import { Echeances } from "@/components/clairiere/echeances/Echeances"
import { apercu } from "@/lib/apercu"

export const metadata: Metadata = apercu("Échéances - Clairière", "Les dates de Parcoursup, de la bourse et du logement, et de la rentrée, mois par mois.")

export default function EcheancesPage() {
  return <Echeances />
}
