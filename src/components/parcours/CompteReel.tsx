"use client"

import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"

import { useConversations } from "@/contexts/conversations-context"
import { useDroits } from "@/contexts/droits-context"
import { type FinDeCompte, lireAuRevoir, quitterAppareil } from "@/lib/clairiere/effacement"
import { oublierEffacementsDuCompte, viderAvantDeconnexion } from "@/lib/comptes/synchro"
import * as api from "@/lib/parcours/api"

import { PageCompte } from "./PageCompte"

/** Mon compte sur le serveur : sans session, la connexion, puis retour ici ; onboarding inachevé, l'étape qui manque. */
export function CompteReel() {
  const router = useRouter()
  const { rafraichir } = useDroits()
  const [moi, setMoi] = useState<api.Moi | null | undefined>(undefined)
  const [etat, setEtat] = useState("")
  // Le lien parti au parent : adresse masquée par le serveur, fin réelle du lien (casse 1, break-ui du 11/11).
  const [attente, setAttente] = useState<{ parent: string; expire_le: string; offre?: "mois" | "pack" } | null>(null)
  const [offres, setOffres] = useState<api.Offres | null>(null)
  const [retractation, setRetractation] = useState<api.OffreRetractation | null>(null)
  const [memoire, setMemoire] = useState<api.VueMemoire | null>(null)
  const [fin, setFin] = useState<FinDeCompte | null>(null)
  const finLue = useRef<FinDeCompte | null>(null)
  const { conversations, clearAll } = useConversations()
  useEffect(() => {
    // Le retour de `quitterAppareil` : l'appareil est vide, il ne reste qu'à le dire.
    // La lecture consomme : gardée pour le second passage de l'effet en mode strict.
    finLue.current ??= lireAuRevoir()
    if (finLue.current) {
      setFin(finLue.current)
      return
    }
    let vivant = true
    void api.lireMoi().then((m) => {
      if (!vivant) return
      if (m && !m.connecte) router.replace("/connexion?retour=%2Fcompte")
      else if (m?.onboarding) router.replace(`/bienvenue/${m.onboarding}`)
      else {
        // L'état se lit avant d'afficher : la machine ne prend ses valeurs de départ qu'une fois.
        void Promise.all([api.lireEtatPaiement(), api.lireOffres(), api.lireRetractation(), api.lireMemoire()]).then(([r, o, rt, mem]) => {
          if (!vivant) return
          if (r.ok) {
            setEtat(r.corps.etat)
            setAttente(r.corps.parent && r.corps.expire_le ? { parent: r.corps.parent, expire_le: r.corps.expire_le, offre: r.corps.offre } : null)
          }
          if (o.ok) setOffres(o.corps)
          // Lecture impossible : pas de bouton plutôt qu'un bouton qui échoue. La fonction reste offerte à la visite suivante.
          setRetractation(rt.ok ? rt.corps : null)
          // Mémoire fermée (variable absente, 0014 manquante) ou illisible : `null`, le bloc ne s'affiche pas.
          setMemoire(mem)
          setMoi(m)
        })
      }
    })
    return () => {
      vivant = false
    }
  }, [router])
  const reel = useMemo(
    () =>
      moi
        ? {
            api,
            moi,
            etat,
            attente,
            offres,
            retractation,
            memoire,
            rafraichir,
            quitterAppareil,
            viderEffacements: viderAvantDeconnexion,
            oublierEffacements: oublierEffacementsDuCompte,
            effacerHistorique: async () => {
              await api.effacerConversationsServeur()
              clearAll()
            },
            // Conversations locales comprises : elles n'existent que dans ce navigateur (étude v2, section 4).
            telecharger: async () => {
              const r = await api.lireExport()
              if (!r.ok) return false
              const donnees = JSON.stringify({ compte: r.corps, cet_appareil: { conversations } }, null, 2)
              const lien = document.createElement("a")
              lien.href = URL.createObjectURL(new Blob([donnees], { type: "application/json" }))
              lien.download = "mes-donnees-clairiere.json"
              lien.click()
              URL.revokeObjectURL(lien.href)
              return true
            },
          }
        : null,
    [moi, etat, attente, offres, retractation, memoire, rafraichir, clearAll, conversations],
  )
  if (fin) return <PageCompte depart={{ [fin]: true, prenom: "" }} />
  if (moi === undefined) return null
  // Lecture impossible : on ne montre pas un compte inventé.
  if (!reel) return <p role="alert" style={{ padding: 24 }}>Votre compte ne s&apos;affiche pas pour le moment. Vérifiez votre connexion, puis réessayez.</p>
  return <PageCompte reel={reel} />
}
