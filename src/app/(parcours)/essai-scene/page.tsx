import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { EssaiScene } from "./essai-scene"

export const metadata: Metadata = { title: "Essai de la scène", robots: { index: false, follow: false } }

/**
 * Page d'essai de la scène (L0), jamais servie en production. Une préversion et le serveur local seulement : elle ne
 * parle à aucune API, aucun champ n'est envoyé. Elle sert aussi de cible aux comparaisons avec l'atelier (?ecran=I10-1-ordi&nu=1).
 */
export default function Page() {
  if (process.env.VERCEL_ENV === "production") notFound()
  return <EssaiScene />
}
