"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useRef, useState } from "react"

import * as api from "@/lib/parcours/api"
import { cheminDeLEtape, etapeDuChemin, modeDuChemin, retourSur } from "@/lib/parcours/routes"

import { Parcours } from "./Parcours"

/** Ce que l'élève peut voir sans session. */
const SANS_SESSION = new Set(["courriel", "code"])
/** Les étapes de l'onboarding, dans l'ordre : la reprise renvoie à celle que le serveur attend (contrat, section 6). */
const ETAPES_ONBOARDING = new Set(["naissance", "classe", "filiere", "prenom"])

function Dedans() {
  const chemin = usePathname()
  const q = useSearchParams()
  const router = useRouter()
  const etape = etapeDuChemin(chemin) ?? "courriel"
  const retour = retourSur(q.get("retour"))
  const depuis = q.get("depuis") ?? ""
  const [moi, setMoi] = useState<api.Moi | null | undefined>(undefined)
  const machine = useRef<{ allerA?: (e: string, m: string) => void } | null>(null)

  // Lue une fois à l'arrivée. Inconnue ou en panne : on n'écarte personne, le serveur tranchera à la prochaine écriture.
  useEffect(() => {
    let vivant = true
    api.lireMoi().then((m) => {
      if (!vivant) return
      setMoi(m)
      if (!m) return
      if (!m.connecte && !SANS_SESSION.has(etape) && etape !== "refus") {
        router.replace(`/connexion?retour=${encodeURIComponent(chemin)}`)
        return
      }
      if (m.connecte && m.onboarding && m.onboarding !== etape) {
        router.replace(cheminDeLEtape(m.onboarding, "inscrire"))
        return
      }
      if (m.connecte && !m.onboarding && (SANS_SESSION.has(etape) || ETAPES_ONBOARDING.has(etape))) router.replace(retour)
    })
    return () => {
      vivant = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule lecture à l'arrivée dans le parcours
  }, [])

  // Le bouton retour du navigateur : l'adresse a changé sans que la machine ait bougé.
  useEffect(() => {
    machine.current?.allerA?.(etape, modeDuChemin(chemin))
  }, [etape, chemin])

  const depart = useMemo(
    () => ({ etape, mode: modeDuChemin(chemin), ctx: depuis === "bienvenue" ? "" : depuis, date: "", phase: "type", prenom: "", classe: "", voie: "", offre: "", sans_compte: false, code: "", q: "" }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- l'état de départ ne vaut qu'à l'arrivée
    [],
  )
  const reel = useMemo(
    () => ({
      api,
      moi,
      retour,
      naviguer: (e: string, mode: string) => {
        const c = cheminDeLEtape(e, mode)
        if (!c) return
        const q = new URLSearchParams()
        if (depuis) q.set("depuis", depuis)
        if (retour !== "/") q.set("retour", retour)
        router.push(q.size ? `${c}?${q}` : c)
      },
      sortir: (c: string) => router.push(c),
    }),
    [moi, retour, depuis, router],
  )
  if (moi === undefined) return null
  return <Parcours depart={depart} reel={reel} machineRef={machine} />
}

export function ParcoursRoute() {
  return (
    <Suspense>
      <Dedans />
    </Suspense>
  )
}
