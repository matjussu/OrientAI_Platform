import type { Metadata } from "next"
import { notFound } from "next/navigation"

import "@/styles/clairiere/compte.css"

import { CompteReel } from "@/components/parcours/CompteReel"
import { comptesOuverts } from "@/lib/comptes/interrupteur"
import { versionMaquette } from "@/lib/clairiere/maquette"

export const metadata: Metadata = { title: "Mon compte - Clairière", robots: { index: false, follow: false } }

type Params = Promise<Record<string, string | string[] | undefined>>

/**
 * Maquette (ordre 2026-11-06-1826, b) : ?style=recent3 porte Mon compte au style de l'accueil retenu, en deux colonnes.
 * Sans lui, l'écran de main. La garde reste synchrone (interrupteur.test.tsx : fermé, la page lève NEXT_NOT_FOUND).
 */
export default function Page({ searchParams }: { searchParams?: Params } = {}) {
  if (!comptesOuverts()) notFound()
  return <CompteSelonAdresse searchParams={searchParams} />
}

async function CompteSelonAdresse({ searchParams }: { searchParams?: Params }) {
  return <CompteReel version={versionMaquette(searchParams ? await searchParams : {})} />
}
