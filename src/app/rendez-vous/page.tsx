import type { Metadata } from "next"

import { RendezVous } from "@/components/clairiere/rendez-vous/RendezVous"

export const metadata: Metadata = {
  title: "Rendez-vous - Clairière",
  description: "Vingt minutes en visio avec l'équipe qui fabrique Clairière.",
}

export default function RendezVousPage() {
  return <RendezVous />
}
