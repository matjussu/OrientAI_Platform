"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { useDroits } from "@/contexts/droits-context"
import { usePossibilites } from "@/contexts/possibilites-context"
import type { Formations } from "@/lib/api/forme-schemas"
import { ANNEE, texteProposition, type DoneMemoire, type Proposition } from "@/lib/clairiere/memoire-tour"
import { envoyerGesteListe } from "@/lib/comptes/liste-navigateur"
import { instantaneDuBloc } from "@/lib/storage/possibilites"

/**
 * Sous la dernière réponse de Claire (ordre 2026-11-14-1855, lot 6 ; PLAN-SITE v4, 7 ; CONTRAT v1.8, 5.3 et 5.5.4 ; textes :
 * TEXTES-ELEVE-SITE 1). Rien n'est rangé : ces lignes vivent dans l'écran et disparaissent à la question suivante ou au rechargement.
 *
 * Textes au ton d'entreprise (ordre 2026-11-15-1330, validés par Matteo, 15470).
 * - une ligne par proposition, Confirmer et Ignorer (`POST /api/v1/memoire/reponse`, reponses-memoire.ts) ; 409 `AVIS_ATTENDU` : « Enregistrement… »
 *   et 5 essais à 2 s (CONTRAT 5.5.4 v1.7, supposés ; l'essai du 15/11 a mesuré 65 à 493 ms entre l'avis et l'envoi) ; 410 : la phrase de
 *   Mon compte ;
 * - « Votre profil a été mis à jour. Voir », mémoire allumée seulement (`a_change`), tue après un Confirmer réussi du même tour ;
 * - « Ajouté à votre liste : {formation}. Retirer », « Retiré de votre liste : {formation}. Annuler » (`liste_ajouts`,
 *   `liste_retraits`, M-L7). Ma liste est relue au compte un instant après : l'envoi signé arrive après la réponse.
 */
export const ESSAIS_AVIS = 5
export const ECART_ESSAIS_MS = 2_000
const RELIRE_LISTE_MS = 3_000

type Etat = "question" | "attente" | "oui" | "non" | "pas_encore" | "expiree" | "echec"

// `overflowWrap: anywhere` : une valeur de 120 caractères sans espace (break-ui du 15/11, 320 px) passe à la ligne au lieu de déborder.
const styleLigne = { margin: "0", display: "flex", flexWrap: "wrap" as const, alignItems: "baseline", gap: "6px 12px", fontSize: "14.5px", lineHeight: "1.45", color: "#4D5C51", minWidth: 0, maxWidth: "100%", overflowWrap: "anywhere" as const }
const styleLien = { padding: "0", border: "0", background: "none", font: "inherit", fontWeight: 600, color: "#14352A", textDecoration: "underline", textUnderlineOffset: "3px", cursor: "pointer" }

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

function LigneProposition({ p, conversationId, tourId, ecart, confirme }: { p: Proposition; conversationId: string; tourId: string; ecart: number; confirme: () => void }) {
  const { moi } = useDroits()
  const [etat, setEtat] = useState<Etat>("question")
  const [allumee, setAllumee] = useState(true)
  const vivant = useRef(true)
  useEffect(() => () => void (vivant.current = false), [])
  const repondre = async (reponse: "oui" | "non") => {
    setEtat("attente")
    for (let essai = 1; essai <= ESSAIS_AVIS; essai++) {
      let r: Response | null = null
      try {
        r = await fetch("/api/v1/memoire/reponse", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ conversation_id: conversationId, tour_id: tourId, n: p.n, reponse, champ: p.champ, type: p.type, valeur: p.valeur, ...(p.lies ? { lies: p.lies } : {}) }),
        })
      } catch {
        r = null
      }
      if (!vivant.current) return
      if (r?.ok) {
        const corps = (await r.json().catch(() => null)) as { reponse?: "oui" | "non"; allumee?: boolean } | null
        setAllumee(corps?.allumee !== false)
        setEtat(corps?.reponse === "oui" ? "oui" : "non")
        if (corps?.reponse === "oui") confirme()
        return
      }
      if (r?.status === 410) return setEtat("expiree")
      if (r?.status !== 409) return setEtat("echec")
      if (essai < ESSAIS_AVIS) await pause(ecart)
    }
    if (vivant.current) setEtat("pas_encore")
  }
  if (etat === "oui")
    return (
      <>
        <p style={styleLigne} role="status">
          {allumee ? (
            <>
              Profil mis à jour.{" "}
              <Link href="/compte" style={styleLien}>
                Voir
              </Link>
            </>
          ) : (
            "Pris en compte pour cette conversation."
          )}
        </p>
        {ANNEE.has(p.champ) && moi?.classe ? (
          <p style={styleLigne}>
            Votre classe dans Mon compte reste {moi.classe}.{" "}
            <Link href="/compte" style={styleLien}>
              Modifier
            </Link>
          </p>
        ) : null}
      </>
    )
  if (etat === "non")
    return (
      <p style={styleLigne} role="status">
        Aucune modification.
      </p>
    )
  if (etat === "pas_encore" || etat === "expiree" || etat === "echec")
    return (
      <p style={styleLigne} role="status">
        {etat === "expiree" ? "Cette modification n'est plus disponible. Vous pouvez la faire depuis Mon compte." : "Modification impossible pour le moment. Vous pouvez la faire depuis Mon compte."}
      </p>
    )
  return (
    <p style={styleLigne}>
      <span style={{ minWidth: 0, maxWidth: "100%" }}>{texteProposition(p)}</span>
      {etat === "attente" ? (
        <span aria-live="polite">Enregistrement…</span>
      ) : (
        <span style={{ display: "inline-flex", gap: "12px" }}>
          <button type="button" style={styleLien} onClick={() => void repondre("oui")}>
            Confirmer
          </button>
          <button type="button" style={styleLien} onClick={() => void repondre("non")}>
            Ignorer
          </button>
        </span>
      )}
    </p>
  )
}

/** Le nom d'une formation : la trame `formations` de cette réponse, sinon Ma liste, sinon rien de mieux que « une formation ». */
function nomDe(id: string, formations: Formations | undefined, liste: { id: string; instantane: { nom: string } }[]): string {
  for (const b of formations?.blocs ?? []) for (const f of b.formations) if (f.id === id) return f.nom
  return liste.find((i) => i.id === id)?.instantane.nom ?? "une formation"
}

export function SousLaReponse({ conversationId, tourId, memoire, formations, ecart = ECART_ESSAIS_MS }: { conversationId: string; tourId: string; memoire: DoneMemoire; formations?: Formations; ecart?: number }) {
  const { moi } = useDroits()
  const possibilites = usePossibilites()
  const [retirees, setRetirees] = useState<Set<string>>(new Set())
  const [remises, setRemises] = useState<Set<string>>(new Set())
  // Un Confirmer de ce tour a réussi : « Profil mis à jour. Voir » le dit déjà, la ligne `a_change` se tait (redite, Jarvis 15/11).
  const [confirme, setConfirme] = useState(false)
  // Noms des formations retirées par Claire, pris avant que la liste relue ne les perde.
  const [noms] = useState(() => new Map(memoire.liste_retraits.map((id) => [id, nomDe(id, formations, possibilites?.donnees.items ?? [])])))
  const relire = possibilites?.relireDuCompte
  const mouvements = memoire.liste_ajouts.length + memoire.liste_retraits.length
  useEffect(() => {
    if (!mouvements || !relire) return
    const t = setTimeout(() => void relire(), RELIRE_LISTE_MS)
    return () => clearTimeout(t)
  }, [mouvements, relire])
  const instantaneDe = (id: string) => {
    for (const b of formations?.blocs ?? []) for (const f of b.formations) if (f.id === id) return instantaneDuBloc(f)
    return null
  }
  const lignes = [
    ...memoire.propositions.map((p) => <LigneProposition key={`p${p.n}`} p={p} conversationId={conversationId} tourId={tourId} ecart={ecart} confirme={() => setConfirme(true)} />),
    ...(memoire.a_change && moi?.memoire_allumee && !confirme
      ? [
          <p key="maj" style={styleLigne}>
            Votre profil a été mis à jour.{" "}
            <Link href="/compte" style={styleLien}>
              Voir
            </Link>
          </p>,
        ]
      : []),
    ...memoire.liste_ajouts.map((id) => (
      <p key={`a${id}`} style={styleLigne}>
        {retirees.has(id) ? (
          `Retiré de votre liste : ${nomDe(id, formations, possibilites?.donnees.items ?? [])}.`
        ) : (
          <>
            Ajouté à votre liste : {nomDe(id, formations, possibilites?.donnees.items ?? [])}.{" "}
            <button
              type="button"
              style={styleLien}
              onClick={() => {
                possibilites?.retirer(id)
                setRetirees(new Set([...retirees, id]))
              }}
            >
              Retirer
            </button>
          </>
        )}
      </p>
    )),
    ...memoire.liste_retraits.map((id) => {
      const inst = instantaneDe(id) ?? possibilites?.donnees.items.find((i) => i.id === id)?.instantane ?? null
      return (
        <p key={`r${id}`} style={styleLigne}>
          {remises.has(id) ? (
            `Ajouté à votre liste : ${noms.get(id)}.`
          ) : (
            <>
              Retiré de votre liste : {noms.get(id)}.{" "}
              {inst ? (
                <button
                  type="button"
                  style={styleLien}
                  onClick={async () => {
                    // Au serveur directement (ajouter y est idempotent), puis relu : la copie locale peut ne pas encore savoir que Claire l'a retirée.
                    const r = await envoyerGesteListe({ geste: "ajouter", id, instantane: inst })
                    if (!r) return
                    setRemises(new Set([...remises, id]))
                    await relire?.()
                  }}
                >
                  Annuler
                </button>
              ) : null}
            </>
          )}
        </p>
      )
    }),
  ]
  // Mémoire fermée sur le site (`/moi` rend `memoire_allumee: null` : variable absente ou 0014 manquante), ou élève sans compte : rien, même si
  // le moteur rendait `done.memoire`. Sans cette garde, l'absence tenait au seul moteur (CONTRAT M-F1) ; mesuré le 15/11 sur un build sans
  // CLAIRIERE_MEMOIRE : un `done.memoire` doublé faisait paraître Confirmer et Ignorer, et Confirmer finissait sur un 404.
  if (!lignes.length || moi?.memoire_allumee == null) return null
  return (
    <div className="sous-reponse" aria-label="Ce que Claire a noté" style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "-4px" }}>
      {lignes}
    </div>
  )
}
