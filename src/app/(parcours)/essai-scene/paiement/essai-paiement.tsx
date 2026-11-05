"use client"

import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useState } from "react"

import { Parcours } from "@/components/parcours/Parcours"
import { StripeCadre, useCadreStripe } from "@/components/parcours/StripeCadre"
import etats from "@/components/parcours/gen/etats-ecrans.gen.json"

function Dedans() {
  const q = useSearchParams()
  const offre = q.get("offre") ?? "mois"
  const ecran = q.get("ecran") ?? (offre === "mois" ? "I10-1-tel" : "I10-1b-tel")
  const [session, setSession] = useState<{ clientSecret: string; clePublique: string } | null>(null)
  const [erreur, setErreur] = useState("")
  const cadre = useCadreStripe()
  useEffect(() => {
    fetch("/api/essai-stripe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ offre }) })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        setSession(await r.json())
      })
      .catch((e) => setErreur(String(e)))
  }, [offre])
  const depart = useMemo(() => (etats as Record<string, Record<string, unknown>>)[ecran], [ecran])
  if (erreur) return <p role="alert">{erreur}</p>
  return (
    <>
      <Parcours depart={depart} paiement={cadre.paiement} />
      {session ? <StripeCadre clientSecret={session.clientSecret} clePublique={session.clePublique} cadre={cadre} /> : null}
    </>
  )
}

export function EssaiPaiement() {
  return (
    <Suspense>
      <Dedans />
    </Suspense>
  )
}
