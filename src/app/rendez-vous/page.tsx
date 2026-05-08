import type { Metadata } from "next"

import { AppShell } from "@/components/app-shell/AppShell"

import { BookingClient } from "./booking-client"

export const metadata: Metadata = {
  title: "Prendre rendez-vous — OrientAI",
  description:
    "Réservez un rendez-vous gratuit et confidentiel avec un conseiller d'orientation, en visio ou sur place.",
}

export default function BookingPage() {
  return (
    <AppShell>
      <BookingClient />
    </AppShell>
  )
}
