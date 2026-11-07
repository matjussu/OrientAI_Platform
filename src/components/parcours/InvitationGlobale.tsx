"use client"

import "@/styles/clairiere/parcours.css"
import "@/styles/clairiere/v3-compte.css"
// Le téléphone en V3 (ordre 2026-11-07-2016, chantier B2) : feuille à part, ses règles visent [data-parcours="tel"] seul.
import "@/styles/clairiere/v3-invitation.css"

import { entrerParcours } from "@/lib/parcours/routes"
import { useEffect, useRef, useState } from "react"

import { Invitation as InvitationOrdi } from "./gen/MurOrdi.gen"
import { Invitation as InvitationTel } from "./gen/MurTel.gen"

/**
 * À l'ordinateur (V3, ordre 2026-11-06-1826, b, demande 5 ; textes retenus par Matteo, décision 8) : le texte selon la
 * porte d'entrée. Le téléphone prend les mêmes textes depuis l'ordre 2026-11-07-2016 (chantier B2 : décision de la V3 déjà
 * prise par Matteo à l'ordinateur, portée au téléphone). La porte se lit dans ce que l'appelant passe déjà, sans toucher aux appelants :
 * - aucun `retour` : la barre latérale (« Se connecter / Ou créer un compte »), un visiteur qui n'a rien demandé ;
 * - `retour` = /rendez-vous : « Me prévenir » des rendez-vous ;
 * - tout autre `retour` (accueil ou conversation après une question refusée, pastille d'une conversation) : le texte de
 *   main, qui tient puisqu'une question a été posée. Le mur garde le sien (Machine.tsx et Mur.tsx ne passent pas ici).
 * Les faits cités : questions chaque semaine avec un compte gratuit, dates selon la classe ; aucun chiffre, il dépend des
 * réglages du serveur.
 */
const TEXTES_V3: Record<"visite" | "rendez-vous", string> = {
  visite: "Avec un compte gratuit, vous posez vos questions à Claire chaque semaine et vos dates s'affichent selon votre classe.",
  "rendez-vous": "Pour être prévenu de l'ouverture des rendez-vous avec l'équipe de Clairière, créez un compte gratuit.",
}
const porteV3 = (retour?: string): keyof typeof TEXTES_V3 | null => {
  if (retour === undefined) return "visite"
  if (retour === "/rendez-vous") return "rendez-vous"
  return null
}

/** L'invitation (17.2, 19.4) par-dessus n'importe quelle page. Le texte de l'élève reste dans sa barre, derrière. */
export default function InvitationGlobale({ retour, sessionExpiree, onFermer }: { retour?: string; sessionExpiree?: boolean; onFermer: () => void }) {
  const [ouvert, setOuvert] = useState(false)
  // Chargée côté navigateur seulement (droits-context.tsx) : la fenêtre existe toujours ici.
  const [tel] = useState(() => window.innerWidth < 768)
  // Lue une fois à l'ouverture, comme la taille : la porte ne change pas tant que l'invitation est ouverte.
  const [porte] = useState(() => (sessionExpiree ? null : porteV3(retour)))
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
    entrerParcours(`${chemin}?retour=${encodeURIComponent(r)}`)
  }
  const v = {
    invit_ouverte: ouvert ? "oui" : "non",
    invit_titre: sessionExpiree ? "Reconnectez-vous" : "Inscrivez-vous",
    invit_txt: sessionExpiree ? "Votre session a expiré. Ce que vous avez écrit reste dans la barre." : porte ? TEXTES_V3[porte] : "Pour continuer de discuter avec Claire, vous devez créer un compte.",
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
    <div data-parcours={tel ? "tel" : "ordi"} data-version={3} data-porte={porte ?? undefined} style={{ position: "fixed", inset: 0, zIndex: 60, pointerEvents: ouvert ? "auto" : "none" }}>
      <Vue v={v} />
    </div>
  )
}
