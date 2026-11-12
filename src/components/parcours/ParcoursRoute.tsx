"use client"

import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"

import { useConversations } from "@/contexts/conversations-context"
import { useDroits } from "@/contexts/droits-context"
import { sortieDouce } from "@/lib/clairiere/sortie-v3"
import * as api from "@/lib/parcours/api"
import { CHEMINS, CLE_CHOIX_OFFRE, cheminDeLEtape, etapeDuChemin, modeDuChemin, retourSur } from "@/lib/parcours/routes"

import { coteParcours, Parcours } from "./Parcours"
import { AnnulerParent } from "./Retractation"
import { StripeCadre, useCadreStripe, type ResultatPaiement } from "./StripeCadre"

/** Le parcours continue sans chargement de page : sans cette relecture, le compte précédent restait dans la barre, et rien ne se synchronisait jusqu'au chargement suivant. */
export const apiAvecRelecture = (relireCompte: () => void) => ({
  ...api,
  verifierCode: async (...a: Parameters<typeof api.verifierCode>) => {
    const r = await api.verifierCode(...a)
    if (r.ok) relireCompte()
    return r
  },
})

/** Ce que l'élève peut voir sans session. */
const SANS_SESSION = new Set(["courriel", "code", "refus"])
/** Les étapes de l'onboarding, dans l'ordre : la reprise renvoie à celle que le serveur attend (contrat, section 6). */
const ETAPES_ONBOARDING = new Set(["naissance", "classe", "filiere", "prenom"])
const CLE_CHOIX = CLE_CHOIX_OFFRE

function lireChoix(): { offre: string; accord: boolean } | null {
  try {
    return JSON.parse(sessionStorage.getItem(CLE_CHOIX) ?? "null")
  } catch {
    return null
  }
}

function Dedans() {
  const chemin = usePathname()
  const q = useSearchParams()
  const router = useRouter()
  const params = useParams<{ jeton?: string }>()
  const jeton = params.jeton
  const droits = useDroits()
  const { relireCompte } = useConversations()
  const etapeUrl = etapeDuChemin(chemin) ?? (jeton ? "parent" : "courriel")
  const retour = retourSur(q.get("retour"))
  const depuis = q.get("depuis") ?? ""
  const [moi, setMoi] = useState<api.Moi | null | undefined>(undefined)
  const [offres, setOffres] = useState<api.Offres | null>(null)
  const [lien, setLien] = useState<api.LienParent | null>(null)
  const [retractationParent, setRetractationParent] = useState<api.OffreRetractation | null>(null)
  const [session, setSession] = useState<api.SessionPaiement | null>(null)
  const [etape, setEtape] = useState(etapeUrl)
  const [parentOuvert, setParentOuvert] = useState(false)
  const machine = useRef<{ allerA?: (e: string, m: string) => void; avancer?: (e: string) => void; setState?: (s: object) => void } | null>(null)
  // Portefeuilles fermés tant que la case au paiement n'est pas cochée et enregistrée (pièce B), pour l'élève comme pour le parent.
  const cadre = useCadreStripe(false)
  if (etape !== etapeUrl && !jeton) setEtape(etapeUrl)

  // Lue une fois à l'arrivée. Inconnue ou en panne : on n'écarte personne, le serveur tranchera à la prochaine écriture.
  useEffect(() => {
    let vivant = true
    void api.lireOffres().then((r) => vivant && r.ok && setOffres(r.corps))
    if (jeton) {
      // Lue avant d'afficher : la scène ne reprend son état de départ qu'une fois. Lien non payé : « rien à rétracter ».
      void Promise.all([api.lireLienParent(jeton), api.lireRetractationParent(jeton)]).then(([r, rt]) => {
        if (!vivant) return
        setRetractationParent(rt.ok ? rt.corps : null)
        setLien(r.ok ? r.corps : { etat: "expire", prenom: null, offre: "mois", classe: null })
        if (r.ok && r.corps.etat === "ouvert") setParentOuvert(true)
        setMoi(null)
      })
      return () => {
        vivant = false
      }
    }
    void api.lireMoi().then((m) => {
      if (!vivant) return
      setMoi(m)
      if (!m) return
      if (!m.connecte && !SANS_SESSION.has(etapeUrl)) {
        router.replace(`/connexion?retour=${encodeURIComponent(chemin)}`)
        return
      }
      if (m.connecte && m.onboarding && m.onboarding !== etapeUrl && etapeUrl !== "refus") {
        router.replace(cheminDeLEtape(m.onboarding, "inscrire"))
        return
      }
      if (m.connecte && !m.onboarding && (etapeUrl === "courriel" || etapeUrl === "code" || ETAPES_ONBOARDING.has(etapeUrl))) router.replace(retour)
      // Paiement rechargé sans offre choisie : retour aux offres plutôt qu'un cadre vide.
      if (etapeUrl === "paiement" && !lireChoix()) router.replace("/offres")
    })
    return () => {
      vivant = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule lecture à l'arrivée dans le parcours
  }, [])

  // Le bouton retour du navigateur : l'adresse a changé sans que la machine ait bougé.
  useEffect(() => {
    if (!jeton) machine.current?.allerA?.(etapeUrl, modeDuChemin(chemin))
  }, [etapeUrl, chemin, jeton])

  // La session se crée à l'arrivée sur le paiement : c'est le seul endroit où le serveur relit âge, droit et offre.
  const demandee = useRef(false)
  useEffect(() => {
    if (etapeUrl !== "paiement" || jeton || demandee.current) return
    const choix = lireChoix()
    if (!choix) return
    demandee.current = true
    void api.creerSession(choix.offre === "pack" ? "pack" : "mois", choix.accord).then((r) => {
      if (r.ok) setSession(r.corps)
      else if (r.code === "DEJA_ABONNE") machine.current?.avancer?.("deja")
      else if (r.code === "ACCORD_PARENT_REQUIS") machine.current?.avancer?.("mineur")
      else machine.current?.setState?.({ pa_etat: "echec" })
    })
  }, [etapeUrl, jeton])

  // Lien du parent ouvert : sa session.
  useEffect(() => {
    if (!jeton || !parentOuvert || demandee.current) return
    demandee.current = true
    void api.creerSessionParent(jeton).then((r) => {
      if (r.ok) setSession(r.corps)
      else machine.current?.setState?.({ pa_etat: "echec" })
    })
  }, [jeton, parentOuvert])

  // Retour par redirection de Stripe : même confirmation, le droit est idempotent.
  useEffect(() => {
    const s = q.get("session_id")
    if (etapeUrl === "merci" && s) void api.confirmerPaiement(s).then(() => droits.rafraichir())
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois au retour
  }, [])

  const apres = useCallback(
    async (id: string): Promise<ResultatPaiement> => {
      const r = await api.confirmerPaiement(id, jeton)
      droits.rafraichir()
      return r.ok ? { ok: true, actif: r.corps.actif } : { ok: true, actif: false }
    },
    [jeton, droits],
  )
  const idSession = session?.sessionId
  const reel = useMemo(
    () => ({
      api: apiAvecRelecture(relireCompte),
      moi,
      offres,
      retour,
      rafraichir: droits.rafraichir,
      choisir: (c: { offre: string; accord: boolean }) => {
        try {
          sessionStorage.setItem(CLE_CHOIX, JSON.stringify(c))
        } catch {
          // Navigation privée : le rechargement ramènera aux offres.
        }
      },
      attendreActivation: async () => {
        for (let i = 0; i < 15 && idSession; i++) {
          const r = await api.confirmerPaiement(idSession, jeton)
          if (r.ok && r.corps.actif) return
          await new Promise((f) => setTimeout(f, 2000))
        }
      },
      jeton,
      retractationParent,
      refuserLien: jeton ? () => api.refuserLienParent(jeton) : undefined,
      resilierParent: jeton ? () => api.resilierParent(jeton) : undefined,
      noterDemarrage: idSession ? (oui: boolean) => api.noterDemarrage(idSession, oui, jeton) : undefined,
      naviguer: (e: string, mode: string) => {
        if (jeton) return
        const c = cheminDeLEtape(e, mode)
        if (!c) return
        const p = new URLSearchParams()
        if (depuis) p.set("depuis", depuis)
        if (retour !== "/") p.set("retour", retour)
        router.push(p.size ? `${c}?${p}` : c)
      },
      // À l'ordinateur (V3), la scène s'efface doucement avant de rendre la page du site (sortie-v3.ts) ; le téléphone sort
      // comme dans main.
      sortir: (c: string) => (coteParcours() === "ordi" ? sortieDouce(() => router.push(c), true) : router.push(c)),
    }),
    [moi, offres, retour, depuis, router, droits.rafraichir, jeton, idSession, relireCompte, retractationParent],
  )

  const moiLu = moi !== undefined
  const lienLu = lien !== null
  const depart = useMemo(() => {
    const base = { etape, mode: modeDuChemin(chemin), ctx: depuis === "bienvenue" || depuis === "compte" ? (depuis === "compte" ? "compte" : "") : depuis, date: "", phase: "type", prenom: "", classe: "", voie: "", offre: lireChoixSur()?.offre ?? "", sans_compte: false, code: "", q: "", vue: "choix" }
    if (!lien) return base
    // « annule » (casse 1 bis, ordre 2026-11-11-2130) : l'écran du lien périmé, tel quel (option A de TEXTES-A-VALIDER.md, en attente de Matteo).
    const etat = lien.etat === "expire" || lien.etat === "refuse" || lien.etat === "annule" ? "lien_perime" : lien.etat === "utilise" ? (q.get("action") === "resilier" || q.get("action") === "annuler" ? "parent_resil" : "lien_utilise") : "parent"
    return { ...base, etape: etat, prenom: lien.prenom ?? "", classe: lien.classe ?? "", offre: lien.offre === "mois" ? "mois" : "pack" }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- l'état de départ ne vaut qu'à l'arrivée
  }, [moiLu, lienLu])

  if (jeton ? !lien : moi === undefined) return null
  // Annuler, chez le parent (pièce A, décision de Matteo 14859) : pendant le délai, « Annuler » comme le bouton « Résilier » de son e-mail
  // mènent au choix, hors de la scène. Hors délai, Premium va à l'écran de résiliation de la scène (son état de départ, plus haut).
  const action = q.get("action")
  if (jeton && lien?.etat === "utilise" && (action === "annuler" || action === "resilier") && (retractationParent?.possible || lien.offre !== "mois"))
    return <AnnulerParent jeton={jeton} offre={retractationParent} pack={lien.offre !== "mois"} retour={() => router.replace(`/parent/${encodeURIComponent(jeton)}`)} />
  return (
    <>
      <Parcours depart={depart} reel={reel} machineRef={machine} paiement={cadre.paiement} />
      {session ? <StripeCadre clientSecret={session.clientSecret} clePublique={session.clePublique} cadre={cadre} apres={apres} /> : null}
    </>
  )
}

const lireChoixSur = () => (typeof window === "undefined" ? null : lireChoix())

export function ParcoursRoute() {
  return (
    <Suspense>
      <Dedans />
    </Suspense>
  )
}
