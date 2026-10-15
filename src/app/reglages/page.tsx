import type { Metadata } from "next"

import { Reglages } from "@/components/clairiere/reglages/Reglages"

export const metadata: Metadata = {
  title: "Réglages - Clairière",
  description: "Votre prénom, la taille du texte, la police adaptée à la dyslexie et vos données.",
}

export default function ReglagesPage() {
  return <Reglages />
}
