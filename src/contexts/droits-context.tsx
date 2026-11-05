"use client"

import dynamic from "next/dynamic"
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { lireMoi, type Moi } from "@/lib/parcours/api"
import { comptesOuverts } from "@/lib/comptes/interrupteur"

const CLE = "clairiere_droits_v1"
const Invitation = dynamic(() => import("@/components/parcours/InvitationGlobale"), { ssr: false })

type Droits = {
  /** Null : inconnu ou en panne. La barre reste alors ouverte et le serveur tranche (contrat, section 6). */
  moi: Moi | null
  rafraichir: () => void
  ouvrirInvitation: (o?: { retour?: string; sessionExpiree?: boolean }) => void
}

const Contexte = createContext<Droits>({ moi: null, rafraichir: () => {}, ouvrirInvitation: () => {} })
export const useDroits = () => useContext(Contexte)

function lireGarde(): Moi | null {
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? "null") as Moi | null
  } catch {
    return null
  }
}

/** Les droits lus au serveur : au montage, au retour sur l'onglet, à chaque fin de tour et après un paiement. Jamais une garantie. */
export function DroitsProvider({ children }: { children: ReactNode }) {
  const [moi, setMoi] = useState<Moi | null>(null)
  const [invitation, setInvitation] = useState<{ retour?: string; sessionExpiree?: boolean } | null>(null)
  const rafraichir = useCallback(() => {
    // Comptes fermés : ni appel ni droits, donc partout la page d'avant.
    if (!comptesOuverts()) return
    void lireMoi().then((m) => {
      if (!m) return
      setMoi(m)
      try {
        localStorage.setItem(CLE, JSON.stringify(m))
      } catch {
        // Stockage plein ou refusé : la valeur en mémoire suffit.
      }
    })
  }, [])
  useEffect(() => {
    if (!comptesOuverts()) return
    const garde = lireGarde()
    if (garde) queueMicrotask(() => setMoi(garde))
    rafraichir()
    const auRetour = () => {
      if (document.visibilityState === "visible") rafraichir()
    }
    document.addEventListener("visibilitychange", auRetour)
    return () => document.removeEventListener("visibilitychange", auRetour)
  }, [rafraichir])
  const valeur = useMemo(() => ({ moi, rafraichir, ouvrirInvitation: (o?: { retour?: string; sessionExpiree?: boolean }) => setInvitation(o ?? {}) }), [moi, rafraichir])
  return (
    <Contexte.Provider value={valeur}>
      {children}
      {invitation ? <Invitation retour={invitation.retour} sessionExpiree={invitation.sessionExpiree} onFermer={() => setInvitation(null)} /> : null}
    </Contexte.Provider>
  )
}

/** Maquette de l'accueil (ordre 2026-11-05-1915) seulement : un état de compte forcé par l'adresse, sans session ni base. */
export function DroitsForces({ moi, children }: { moi: Moi; children: ReactNode }) {
  const parent = useDroits()
  const valeur = useMemo(() => ({ ...parent, moi }), [parent, moi])
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>
}
