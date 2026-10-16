import type { Metadata } from "next"

import { MesPossibilites } from "@/components/clairiere/possibilites/MesPossibilites"

export const metadata: Metadata = {
  title: "Mes possibilités - Clairière",
  description: "Les formations que vous avez sauvegardées pendant la conversation, rangées par année d'études.",
}

export default function MesPossibilitesPage() {
  return <MesPossibilites />
}
