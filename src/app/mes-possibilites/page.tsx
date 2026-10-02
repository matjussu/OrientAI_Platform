import type { Metadata } from "next"

import { AppShell } from "@/components/app-shell/AppShell"
import { MesPossibilites } from "@/components/possibilites/MesPossibilites"

export const metadata: Metadata = {
  title: "Mes possibilités - OrientAI",
  description: "Les formations que tu as enregistrées pendant la conversation, rangées par année d'études.",
}

export default function MesPossibilitesPage() {
  return (
    <AppShell>
      <MesPossibilites />
    </AppShell>
  )
}
