"use client"

import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useRef, useState } from "react"

import { Parcours } from "@/components/parcours/Parcours"
import etats from "@/components/parcours/gen/etats-ecrans.gen.json"

/** Recette sur téléphone : scénarios fixes, dans l'ordre, pour que deux passages se comparent (protocole de /verify-web, section 8). */
const SCENARIOS: [string, string, string][] = [
  ["1", "Date de naissance : tapez 14032005", "I9-1"],
  ["2", "Classe : touchez Licence 3, le vent passe", "I9-2"],
  ["3", "Offres : faites défiler, touchez une carte", "I9-5"],
  ["4", "Paiement : touchez le numéro de carte, le clavier s'ouvre", "I10-1"],
  ["5", "Sceau : carte 4242 4242 4242 4242, 12 / 30, 123, Payer", "I10-1"],
  ["6", "Code : tapez 123456", "I13-5"],
]

function useImagesParSeconde() {
  const [mesure, setMesure] = useState({ ips: 0, p95: 0 })
  useEffect(() => {
    let id = 0
    let avant = performance.now()
    let t: number[] = []
    const pas = (m: number) => {
      t.push(m - avant)
      avant = m
      if (t.length >= 60) {
        const tri = [...t].sort((a, b) => a - b)
        setMesure({ ips: Math.round(1000 / (t.reduce((a, b) => a + b, 0) / t.length)), p95: Math.round(tri[Math.floor(tri.length * 0.95)]) })
        t = []
      }
      id = requestAnimationFrame(pas)
    }
    id = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(id)
  }, [])
  return mesure
}

function Panneau({ ecran, choisir }: { ecran: string; choisir: (e: string) => void }) {
  const [ouvert, setOuvert] = useState(true)
  const { ips, p95 } = useImagesParSeconde()
  const reduit = useRef(false)
  useEffect(() => {
    reduit.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  }, [])
  const socle: React.CSSProperties = { position: "fixed", zIndex: 50, right: 8, bottom: 8, maxWidth: 320, borderRadius: 12, background: "#14352A", color: "#F4F1E8", font: "600 13px/1.35 system-ui, sans-serif" }
  if (!ouvert)
    return (
      <button type="button" onClick={() => setOuvert(true)} style={{ ...socle, border: 0, padding: "8px 12px" }}>
        {ips} i/s, p95 {p95} ms
      </button>
    )
  return (
    <div style={{ ...socle, padding: 12 }}>
      <p style={{ margin: "0 0 6px" }}>
        {ips} images/s, p95 {p95} ms{reduit.current ? ", mouvement réduit" : ""}
      </p>
      <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 4 }}>
        {SCENARIOS.map(([n, texte, e]) => (
          <li key={n}>
            <button type="button" aria-pressed={ecran.startsWith(e)} onClick={() => choisir(e)} style={{ width: "100%", minHeight: 36, padding: "4px 8px", border: 0, borderRadius: 8, textAlign: "left", font: "inherit", cursor: "pointer", background: ecran.startsWith(e) ? "#F6C445" : "rgba(244,241,232,.14)", color: ecran.startsWith(e) ? "#14352A" : "inherit" }}>
              {n}. {texte}
            </button>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => setOuvert(false)} style={{ marginTop: 6, minHeight: 32, border: 0, background: "none", color: "inherit", font: "inherit", textDecoration: "underline", cursor: "pointer" }}>
        Replier
      </button>
    </div>
  )
}

function Dedans() {
  const q = useSearchParams()
  const nu = q.get("nu") === "1"
  const [ecran, setEcran] = useState(q.get("ecran") ?? "I9-1")
  const depart = useMemo(() => {
    const table = etats as Record<string, Record<string, unknown>>
    return table[ecran] ?? table[`${ecran}-tel`]
  }, [ecran])
  return (
    <>
      <Parcours depart={depart} />
      {nu ? null : <Panneau ecran={ecran} choisir={setEcran} />}
    </>
  )
}

export function EssaiScene() {
  return (
    <Suspense>
      <Dedans />
    </Suspense>
  )
}
