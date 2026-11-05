"use client"

import "@/styles/clairiere/parcours.css"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { Invitation as InvitationOrdi } from "./gen/MurOrdi.gen"
import { Invitation as InvitationTel } from "./gen/MurTel.gen"

/** L'invitation (17.2, 19.4) par-dessus n'importe quelle page. Le texte de l'élève reste dans sa barre, derrière. */
export default function InvitationGlobale({ retour, sessionExpiree, onFermer }: { retour?: string; sessionExpiree?: boolean; onFermer: () => void }) {
  const router = useRouter()
  const [ouvert, setOuvert] = useState(false)
  // Chargée côté navigateur seulement (droits-context.tsx) : la fenêtre existe toujours ici.
  const [tel] = useState(() => window.innerWidth < 768)
  const avant = useRef<HTMLElement | null>(null)
  useEffect(() => {
    avant.current = document.activeElement as HTMLElement | null
    const id = requestAnimationFrame(() => setOuvert(true))
    const t = setTimeout(() => document.querySelector<HTMLElement>(".vi-creer")?.focus({ preventScroll: true }), 60)
    return () => {
      cancelAnimationFrame(id)
      clearTimeout(t)
    }
  }, [])
  const fermer = () => {
    setOuvert(false)
    setTimeout(() => {
      onFermer()
      avant.current?.focus?.({ preventScroll: true })
    }, 240)
  }
  const aller = (chemin: string) => {
    const r = retour ?? window.location.pathname
    onFermer()
    router.push(`${chemin}?retour=${encodeURIComponent(r)}`)
  }
  const v = {
    invit_ouverte: ouvert ? "oui" : "non",
    invit_titre: sessionExpiree ? "Reconnectez-vous" : "Inscrivez-vous",
    invit_txt: sessionExpiree ? "Votre session a expiré. Ce que vous avez écrit reste dans la barre." : "Pour continuer de discuter avec Claire, vous devez créer un compte.",
    invit_action: sessionExpiree ? "Recevoir un code" : "Créez votre compte gratuitement",
    invit_cnx: !sessionExpiree,
    vers_creer: () => aller(sessionExpiree ? "/connexion" : "/inscription"),
    vers_cnx: () => aller("/connexion"),
    ferme_invit: fermer,
    fond_invit: (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) fermer()
    },
    touche_invit: (e: React.KeyboardEvent) => {
      if (e.key === "Escape") fermer()
    },
  }
  const Vue = tel ? InvitationTel : InvitationOrdi
  return (
    <div data-parcours={tel ? "tel" : "ordi"} style={{ position: "fixed", inset: 0, zIndex: 60, pointerEvents: ouvert ? "auto" : "none" }}>
      <Vue v={v} />
    </div>
  )
}
