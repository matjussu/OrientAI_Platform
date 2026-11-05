import type { Metadata } from "next"

import { RendezVousBientot } from "@/components/parcours/RendezVousBientot"

export const metadata: Metadata = {
  title: "Rendez-vous - Clairière",
  description: "Bientôt : vingt minutes en visio avec l'équipe de Clairière.",
}

export default function RendezVousPage() {
  return <RendezVousBientot />
}
