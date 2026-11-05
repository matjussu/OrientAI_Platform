import type { Metadata } from "next"
import { notFound } from "next/navigation"

import "@/styles/clairiere/compte.css"

import { CompteReel } from "@/components/parcours/CompteReel"
import { comptesOuverts } from "@/lib/comptes/interrupteur"

export const metadata: Metadata = { title: "Mon compte - Clairière", robots: { index: false, follow: false } }

export default function Page() {
  if (!comptesOuverts()) notFound()
  return <CompteReel />
}
