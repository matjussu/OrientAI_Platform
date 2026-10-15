import type { Metadata } from "next"

import { CoquilleAncienne } from "@/components/clairiere/Coquille"

import { BookingClient } from "./booking-client"

export const metadata: Metadata = {
  title: "Prendre rendez-vous - Clairière",
  description:
    "Réservez un rendez-vous gratuit et confidentiel avec un conseiller d'orientation, en visio ou sur place.",
}

export default function BookingPage() {
  return (
    <CoquilleAncienne titre="Rendez-vous">
      <BookingClient />
    </CoquilleAncienne>
  )
}
