"use client"

import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"

import { useDroits } from "@/contexts/droits-context"
import { effacerTout } from "@/lib/clairiere/effacement"
import * as api from "@/lib/parcours/api"

import { PageCompte } from "./PageCompte"

/** Mon compte sur le serveur : sans session, la connexion, puis retour ici ; onboarding inachevé, l'étape qui manque. */
export function CompteReel() {
  const router = useRouter()
  const { rafraichir } = useDroits()
  const [moi, setMoi] = useState<api.Moi | null | undefined>(undefined)
  useEffect(() => {
    let vivant = true
    void api.lireMoi().then((m) => {
      if (!vivant) return
      if (m && !m.connecte) router.replace("/connexion?retour=%2Fcompte")
      else if (m?.onboarding) router.replace(`/bienvenue/${m.onboarding}`)
      else setMoi(m)
    })
    return () => {
      vivant = false
    }
  }, [router])
  const reel = useMemo(() => (moi ? { api, moi, rafraichir, effacerAppareil: effacerTout } : null), [moi, rafraichir])
  if (moi === undefined) return null
  // Lecture impossible : on ne montre pas un compte inventé.
  if (!reel) return <p role="alert" style={{ padding: 24 }}>Votre compte ne s&apos;affiche pas pour le moment. Vérifiez votre connexion, puis réessayez.</p>
  return <PageCompte reel={reel} />
}
