"use client"

import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"

import { useConversations } from "@/contexts/conversations-context"
import { useDroits } from "@/contexts/droits-context"
import { avecStyleV3 } from "@/lib/clairiere/maquette"
import { sortieDouce } from "@/lib/clairiere/sortie-v3"
import * as api from "@/lib/parcours/api"
import { cheminDeLEtape, etapeDuChemin, modeDuChemin, retourSur } from "@/lib/parcours/routes"

import { Parcours } from "./Parcours"
import { StripeCadre, useCadreStripe, type ResultatPaiement } from "./StripeCadre"
import { IllustrationsClassesV3 } from "./v3/IllustrationsClassesV3"

// Inscription au style de la V3 (ordre 2026-11-06-1826, vague 2) : toutes ses règles vivent sous [data-v3-inscription],
// posé seulement sous ?style=recent3. Sans le paramètre, la feuille ne touche rien (témoin du chantier).
import "@/styles/clairiere/v3-inscription.css"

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
const CLE_CHOIX = "clairiere_choix_offre"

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
  // Maquette V3 (ordre 2026-11-06-1826, a et b) : ?style=recent3 porte la scène au style de l'accueil retenu, se garde
  // d'une étape à l'autre, et vers la sortie du parcours (avecStyleV3).
  const v3 = q.get("style") === "recent3"
  const garde = (c: string) => (v3 ? avecStyleV3(c) : c)
  const [moi, setMoi] = useState<api.Moi | null | undefined>(undefined)
  const [offres, setOffres] = useState<api.Offres | null>(null)
  const [lien, setLien] = useState<api.LienParent | null>(null)
  const [session, setSession] = useState<api.SessionPaiement | null>(null)
  const [etape, setEtape] = useState(etapeUrl)
  const [parentOuvert, setParentOuvert] = useState(false)
  const machine = useRef<{ allerA?: (e: string, m: string) => void; avancer?: (e: string) => void; setState?: (s: object) => void } | null>(null)
  const cadre = useCadreStripe(!jeton)
  if (etape !== etapeUrl && !jeton) setEtape(etapeUrl)

  // Lue une fois à l'arrivée. Inconnue ou en panne : on n'écarte personne, le serveur tranchera à la prochaine écriture.
  useEffect(() => {
    let vivant = true
    void api.lireOffres().then((r) => vivant && r.ok && setOffres(r.corps))
    if (jeton) {
      void api.lireLienParent(jeton).then((r) => {
        if (!vivant) return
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
        router.replace(garde(`/connexion?retour=${encodeURIComponent(chemin)}`))
        return
      }
      if (m.connecte && m.onboarding && m.onboarding !== etapeUrl && etapeUrl !== "refus") {
        router.replace(garde(cheminDeLEtape(m.onboarding, "inscrire")))
        return
      }
      if (m.connecte && !m.onboarding && (etapeUrl === "courriel" || etapeUrl === "code" || ETAPES_ONBOARDING.has(etapeUrl))) router.replace(garde(retour))
      // Paiement rechargé sans offre choisie : retour aux offres plutôt qu'un cadre vide.
      if (etapeUrl === "paiement" && !lireChoix()) router.replace(garde("/offres"))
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
      // V3 : le lien « Continuer gratuitement » et les sorties ramènent à la page d'origine en V3.
      retour: v3 ? avecStyleV3(retour) : retour,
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
      refuserLien: jeton ? () => api.refuserLienParent(jeton) : undefined,
      resilierParent: jeton ? () => api.resilierParent(jeton) : undefined,
      naviguer: (e: string, mode: string) => {
        if (jeton) return
        const c = cheminDeLEtape(e, mode)
        if (!c) return
        const p = new URLSearchParams()
        if (depuis) p.set("depuis", depuis)
        if (retour !== "/") p.set("retour", retour)
        if (v3) p.set("style", "recent3")
        router.push(p.size ? `${c}?${p}` : c)
      },
      // V3 : la scène s'efface doucement avant de rendre la page du site (sortie-v3.ts).
      sortir: (c: string) => (v3 ? sortieDouce(() => router.push(avecStyleV3(c)), true) : router.push(c)),
    }),
    [moi, offres, retour, depuis, router, droits.rafraichir, jeton, idSession, relireCompte, v3],
  )

  const moiLu = moi !== undefined
  const lienLu = lien !== null
  const depart = useMemo(() => {
    const base = { etape, mode: modeDuChemin(chemin), ctx: depuis === "bienvenue" || depuis === "compte" ? (depuis === "compte" ? "compte" : "") : depuis, date: "", phase: "type", prenom: "", classe: "", voie: "", offre: lireChoixSur()?.offre ?? "", sans_compte: false, code: "", q: "", vue: "choix" }
    if (!lien) return base
    const etat = lien.etat === "expire" || lien.etat === "refuse" ? "lien_perime" : lien.etat === "utilise" ? (q.get("action") === "resilier" ? "parent_resil" : "lien_utilise") : "parent"
    return { ...base, etape: etat, prenom: lien.prenom ?? "", classe: lien.classe ?? "", offre: lien.offre === "mois" ? "mois" : "pack" }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- l'état de départ ne vaut qu'à l'arrivée
  }, [moiLu, lienLu])

  if (jeton ? !lien : moi === undefined) return null
  const contenu = (
    <>
      <Parcours depart={depart} reel={reel} machineRef={machine} paiement={cadre.paiement} version={v3 ? 3 : undefined} />
      {session ? <StripeCadre clientSecret={session.clientSecret} clePublique={session.clePublique} cadre={cadre} apres={apres} /> : null}
    </>
  )
  if (!v3) return contenu
  return (
    <div data-v3-inscription="" style={{ display: "contents" }}>
      {contenu}
      <IllustrationsClassesV3 />
    </div>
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
