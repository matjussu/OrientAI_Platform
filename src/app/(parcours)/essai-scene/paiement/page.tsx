import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { EssaiPaiement } from "./essai-paiement"

export const metadata: Metadata = { title: "Essai du paiement", robots: { index: false, follow: false } }

/** Mesures Stripe de l'étude v2, section 5.5 : mode test seulement, jamais servie en production. */
export default function Page() {
  if (process.env.VERCEL_ENV === "production") notFound()
  return <EssaiPaiement />
}
