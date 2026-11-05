import type { Metadata } from "next"

import "@/styles/clairiere/compte.css"

import { CompteReel } from "@/components/parcours/CompteReel"

export const metadata: Metadata = { title: "Mon compte - Clairière", robots: { index: false, follow: false } }

export default function Page() {
  return <CompteReel />
}
