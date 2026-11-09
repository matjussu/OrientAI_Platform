"use client"

import { useEffect, useId, useRef, useState } from "react"

// Styles des feuilles de Mon compte, tous sous `[data-compte]` : sans effet ailleurs. La page du parent vit dans le groupe du parcours, qui ne les charge pas.
import "@/styles/clairiere/compte.css"

import * as api from "@/lib/parcours/api"
import type { DeclarationRetractation, OffreRetractation, ResultatRetractation } from "@/lib/parcours/api"

/**
 * Annuler (ordre 2026-11-09-1455, pièce A, décision de Matteo 14859 et 14861) : un seul bouton, « Annuler mon abonnement » ou « Annuler mon
 * achat », qui ouvre un choix. « Arrêter tout de suite et être remboursé » est la rétractation (L221-21 al. 3, D221-5), offerte seulement
 * pendant le délai de L221-19, sans compte à rebours affiché ; elle mène à la déclaration (nom et prénom, contrat visé, adresse de l'accusé),
 * confirmée par « Confirmer l'annulation et le remboursement », formule analogue à « confirmer la rétractation » (D221-5), choisie par
 * Matteo pour éviter le jargon. « Garder mon abonnement jusqu'au [date] » est la résiliation (D215-1). Réserve de Jarvis, tracée chez lui :
 * la rétractation passe derrière un clic, alors que D221-5 la veut « directement et facilement accessible ».
 * Écrit à la main, hors de l'atelier, avec les classes des feuilles de Mon compte (`co-boite`, `co-f`, `co-b`).
 */
type Envoi = (d: DeclarationRetractation) => Promise<{ ok: true; corps: ResultatRetractation } | { ok: false; code: string }>
type Cote = "ordi" | "tel"
type Possible = Extract<OffreRetractation, { possible: true }>

const jourLong = (iso: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(new Date(iso))

function styles(cote: Cote) {
  const ordi = cote === "ordi"
  return {
    boite: { width: ordi ? "460px" : "calc(100% - 24px)", maxHeight: "calc(100% - 24px)", overflowY: "auto" as const, padding: ordi ? "28px" : "22px", borderRadius: ordi ? "26px" : "22px", display: "flex", flexDirection: "column" as const, gap: "10px" },
    h2: { margin: "0", fontSize: ordi ? "26px" : "22px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" },
    texte: { margin: "0", fontSize: "15.5px", lineHeight: "1.4", color: "#4A5C50" },
    etiquette: { display: "flex", flexDirection: "column" as const, gap: "4px", fontSize: "14.5px", fontWeight: "600" },
    champ: { maxWidth: "none", height: "44px" },
    plein: { background: "#14352A", color: "#FFFEFA" },
    contour: { background: "transparent", color: "#14352A", boxShadow: "inset 0 0 0 1.5px #14352A" },
    nu: { background: "transparent", color: "#14352A" },
    sous: { margin: "-4px 0 6px", fontSize: "13.5px", lineHeight: "1.35", color: "#4A5C50", textAlign: "center" as const },
  }
}

function useEchap(fermer: (() => void) | undefined, actif: boolean) {
  useEffect(() => {
    if (!fermer) return
    const echap = (e: KeyboardEvent) => e.key === "Escape" && actif && fermer()
    window.addEventListener("keydown", echap)
    return () => window.removeEventListener("keydown", echap)
  }, [fermer, actif])
}

/** Le choix ouvert par « Annuler mon abonnement » ou « Annuler mon achat ». */
export function ChoixAnnulation({
  offre,
  pack,
  garderJusquau,
  rembourser,
  garder,
  fermer,
  pourParent = false,
  cote = "tel",
}: {
  offre: OffreRetractation | null
  pack: boolean
  /** Date de fin du mois payé, ou null si la résiliation n'est pas proposée (pack, ou déjà résilié). */
  garderJusquau: string | null
  rembourser: () => void
  garder: () => void
  fermer: () => void
  pourParent?: boolean
  cote?: Cote
}) {
  const st = styles(cote)
  const titre = useId()
  useEchap(fermer, true)
  const possible = offre?.possible ? offre : null
  const quoi = pourParent ? (pack ? "l'achat" : "l'abonnement") : pack ? "mon achat" : "mon abonnement"
  return (
    <div className="co-boite" role="dialog" aria-modal="true" aria-labelledby={titre} style={st.boite}>
      <h2 id={titre} style={st.h2}>
        {`Annuler ${quoi}`}
      </h2>
      {possible ? (
        <>
          <button type="button" className="co-b" onClick={rembourser} style={{ ...st.plein, marginTop: "8px" }}>
            Arrêter tout de suite et être remboursé
          </button>
          <p style={st.sous}>
            {possible.contrat.demarrage_immediat
              ? "L'accès s'arrête maintenant. Vous êtes remboursé partiellement."
              : "L'accès s'arrête maintenant. Vous êtes remboursé de tout."}
          </p>
        </>
      ) : null}
      {garderJusquau ? (
        <>
          <button type="button" className="co-b" onClick={garder} style={possible ? st.contour : { ...st.plein, marginTop: "8px" }}>
            {`Garder ${pourParent ? "l'abonnement" : "mon abonnement"} jusqu'au ${jourLong(garderJusquau)}`}
          </button>
          <p style={st.sous}>Rien ne sera plus débité. Ensuite, retour au gratuit, sans rien perdre.</p>
        </>
      ) : null}
      <button type="button" className="co-b" onClick={fermer} style={st.nu}>
        Retour
      </button>
    </div>
  )
}

/** La déclaration de rétractation (D221-5). */
export function FormulaireRetractation({ offre, envoyer, fermer, cote = "tel" }: { offre: Possible; envoyer: Envoi; fermer?: () => void; cote?: Cote }) {
  const [prenom, setPrenom] = useState(offre.prenom)
  const [nom, setNom] = useState("")
  const [raison, setRaison] = useState("")
  const [email, setEmail] = useState(offre.email)
  const [etat, setEtat] = useState<"saisie" | "envoi" | "fait">("saisie")
  const [erreur, setErreur] = useState("")
  const [accuse, setAccuse] = useState("")
  const titre = useId()
  const premier = useRef<HTMLInputElement>(null)
  const st = styles(cote)
  useEffect(() => {
    premier.current?.focus()
  }, [])
  useEchap(fermer, etat !== "envoi")

  const confirmer = () => {
    const d = { prenom: prenom.trim(), nom: nom.trim(), email: email.trim(), ...(raison.trim() ? { raison: raison.trim() } : {}) }
    if (!d.prenom || !d.nom) return setErreur("Indiquez votre prénom et votre nom.")
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return setErreur("Vérifiez l'adresse e-mail.")
    setErreur("")
    setEtat("envoi")
    void envoyer(d).then((r) => {
      if (r.ok) {
        setAccuse(d.email)
        setEtat("fait")
      } else {
        setEtat("saisie")
        setErreur(r.code === "AUCUN_CONTRAT" ? "Cet achat ne peut plus être annulé et remboursé en ligne : le délai est passé, ou c'est déjà fait." : "Cela n'a pas marché. Réessayez.")
      }
    })
  }

  if (etat === "fait")
    return (
      <div className="co-boite" role="dialog" aria-modal="true" aria-labelledby={titre} style={st.boite}>
        <h2 id={titre} style={st.h2}>
          C&apos;est annulé
        </h2>
        <p style={st.texte}>{`Un accusé de réception part à ${accuse}, avec votre demande, sa date et son heure.`}</p>
        <p style={{ ...st.texte, margin: "0 0 8px" }}>Le remboursement arrive sur votre moyen de paiement, au plus tard 14 jours après aujourd&apos;hui.</p>
        {fermer ? (
          <button type="button" className="co-b" onClick={fermer} style={st.plein}>
            Fermer
          </button>
        ) : null}
      </div>
    )

  return (
    <div className="co-boite" role="dialog" aria-modal="true" aria-labelledby={titre} style={st.boite}>
      <h2 id={titre} style={st.h2}>
        Arrêter et être remboursé
      </h2>
      <p style={st.texte}>
        {offre.contrat.demarrage_immediat
          ? "L'accès payant s'arrête dès la confirmation. Vous êtes remboursé partiellement, sur votre moyen de paiement, sous 14 jours au plus tard."
          : "L'accès payant s'arrête dès la confirmation. Vous êtes remboursé de tout, sur votre moyen de paiement, sous 14 jours au plus tard."}
      </p>
      <div style={{ ...st.etiquette, fontWeight: "400" }}>
        <b style={{ fontSize: "14.5px" }}>Achat</b>
        <span style={{ fontSize: "15px" }}>{`${offre.contrat.libelle} (référence ${offre.contrat.reference})`}</span>
      </div>
      <label style={st.etiquette}>
        Prénom
        <input ref={premier} className="co-f" style={st.champ} type="text" autoComplete="given-name" value={prenom} onChange={(e) => setPrenom(e.target.value.slice(0, 80))} />
      </label>
      <label style={st.etiquette}>
        Nom
        <input className="co-f" style={st.champ} type="text" autoComplete="family-name" value={nom} onChange={(e) => setNom(e.target.value.slice(0, 80))} />
      </label>
      <label style={st.etiquette}>
        E-mail pour recevoir l&apos;accusé de réception
        <input className="co-f" style={st.champ} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value.slice(0, 200))} />
      </label>
      {/* Facultatif (Matteo 14894) : gardé chiffré avec la déclaration, jamais dans l'accusé ni dans la console. */}
      <label style={st.etiquette}>
        Pourquoi partez-vous ? (facultatif)
        <textarea className="co-f" style={{ ...st.champ, height: "72px", padding: "10px 12px", resize: "vertical", fontFamily: "inherit" }} maxLength={500} value={raison} onChange={(e) => setRaison(e.target.value.slice(0, 500))} />
      </label>
      <p role="status" style={{ margin: "0", minHeight: "20px", fontSize: "14.5px", fontWeight: "600", color: "#A92409" }}>
        {erreur}
      </p>
      <button type="button" className="co-b" onClick={confirmer} disabled={etat === "envoi"} style={st.plein}>
        {etat === "envoi" ? "Envoi en cours" : "Confirmer l'annulation et le remboursement"}
      </button>
      {fermer ? (
        <button type="button" className="co-b" onClick={fermer} disabled={etat === "envoi"} style={st.nu}>
          Retour
        </button>
      ) : null}
    </div>
  )
}

/**
 * La page du parent payeur, sans compte (D215-1 : pas d'espace personnel imposé), atteinte par « Annuler l'abonnement » ou « Annuler
 * l'achat » de son lien (`/parent/<jeton>?action=annuler`), et par le bouton de son e-mail (`?action=resilier`) pendant le délai.
 * Hors délai, ParcoursRoute rend l'écran de résiliation de la scène à la place.
 */
export function AnnulerParent({ jeton, offre, pack, retour }: { jeton: string; offre: OffreRetractation | null; pack: boolean; retour: () => void }) {
  const [vue, setVue] = useState<"choix" | "declaration" | "garde" | "erreur">("choix")
  const st = styles("tel")
  const possible = offre?.possible ? offre : null
  const faite = offre && !offre.possible ? offre.faite : null
  const garderJusquau = !pack ? (possible?.contrat.fin_mois_paye ?? null) : null
  const garder = () =>
    void api.resilierParent(jeton).then((r) => setVue(r.ok ? "garde" : "erreur"))
  return (
    <main data-compte="tel" style={{ position: "relative", minHeight: "100dvh", boxSizing: "border-box", padding: "16px", display: "flex", alignItems: "center", justifyContent: "center", background: "#F4F1E8", color: "#1F3D2B" }}>
      <div style={{ width: "100%", maxWidth: "480px", display: "flex", justifyContent: "center" }}>
        {possible && vue === "choix" ? <ChoixAnnulation offre={possible} pack={pack} garderJusquau={garderJusquau} rembourser={() => setVue("declaration")} garder={garder} fermer={retour} pourParent /> : null}
        {possible && vue === "declaration" ? <FormulaireRetractation offre={possible} envoyer={(d) => api.retracterParent(jeton, d)} fermer={() => setVue("choix")} /> : null}
        {vue === "garde" || vue === "erreur" || !possible ? (
          <div className="co-boite" role="dialog" aria-modal="true" aria-label="Annulation" style={st.boite}>
            <h1 style={st.h2}>
              {vue === "garde" ? "C'est fait" : vue === "erreur" ? "Cela n'a pas marché" : faite ? "C'est annulé" : "Plus rien à annuler en ligne"}
            </h1>
            <p style={st.texte}>
              {vue === "garde"
                ? `Rien ne sera plus débité. L'accès reste ouvert jusqu'au ${garderJusquau ? jourLong(garderJusquau) : "terme du mois payé"}. Vous allez recevoir une confirmation par e-mail.`
                : vue === "erreur"
                  ? "Réessayez dans un instant."
                  : faite
                    ? "L'accusé de réception est parti par e-mail. Le remboursement arrive sur votre moyen de paiement, au plus tard 14 jours après votre demande."
                    : "Le délai de 14 jours est passé, ou ce lien ne correspond à aucun achat payé."}
            </p>
            <button type="button" className="co-b" onClick={vue === "erreur" ? () => setVue("choix") : retour} style={st.nu}>
              Retour
            </button>
          </div>
        ) : null}
      </div>
    </main>
  )
}
