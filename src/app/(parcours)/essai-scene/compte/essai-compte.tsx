"use client"

import { useSearchParams } from "next/navigation"
import { Suspense } from "react"

import { PageCompte } from "@/components/parcours/PageCompte"
import etats from "@/components/parcours/gen/etats-compte.gen.json"

function Dedans() {
  const ecran = useSearchParams().get("ecran") ?? "Compte-2-ordi"
  return <PageCompte depart={(etats as Record<string, Record<string, unknown>>)[ecran]} />
}

export function EssaiCompte() {
  return (
    <Suspense>
      <Dedans />
    </Suspense>
  )
}
