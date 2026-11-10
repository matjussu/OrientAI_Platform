import type { Metadata } from "next"

import { RendezVous } from "@/components/clairiere/rendez-vous/RendezVous"
import { RendezVousBientot } from "@/components/parcours/RendezVousBientot"
import { comptesOuverts } from "@/lib/comptes/interrupteur"
import { apercu } from "@/lib/apercu"

export const metadata: Metadata = apercu(
  "Rendez-vous - Clairière",
  comptesOuverts() ? "Bientôt : vingt minutes en visio avec l'équipe de Clairière." : "Vingt minutes en visio avec l'équipe de Clairière.",
)

export default function RendezVousPage() {
  return comptesOuverts() ? <RendezVousBientot /> : <RendezVous />
}
