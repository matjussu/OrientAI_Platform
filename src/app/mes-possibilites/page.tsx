import type { Metadata } from "next"

import { CoquilleAncienne } from "@/components/clairiere/Coquille"
import { MesPossibilites } from "@/components/possibilites/MesPossibilites"

export const metadata: Metadata = {
  title: "Mes possibilités - Clairière",
  description: "Les formations que tu as enregistrées pendant la conversation, rangées par année d'études.",
}

export default function MesPossibilitesPage() {
  return (
    <CoquilleAncienne titre="Mes possibilités">
      <MesPossibilites />
    </CoquilleAncienne>
  )
}
