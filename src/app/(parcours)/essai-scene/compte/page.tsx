import type { Metadata } from "next"
import { notFound } from "next/navigation"

import "@/styles/clairiere/compte.css"

import { EssaiCompte } from "./essai-compte"

export const metadata: Metadata = { title: "Essai de Mon compte", robots: { index: false, follow: false } }

/** Cible des comparaisons de Mon compte à l'atelier (?ecran=Compte-2-ordi), jamais servie en production. */
export default function Page() {
  if (process.env.VERCEL_ENV === "production") notFound()
  return <EssaiCompte />
}
