"use client"

import { useEffect, useId, useRef, useState } from "react"

// Styles des feuilles de Mon compte, tous sous `[data-compte]` : sans effet ailleurs. La page du parent vit dans le groupe du parcours, qui ne les charge pas.
import "@/styles/clairiere/compte.css"

import * as api from "@/lib/parcours/api"
import type { DeclarationRetractation, OffreRetractation, ResultatRetractation } from "@/lib/parcours/api"

/**
 * La déclaration de rétractation (D221-5) : nom et prénom, contrat visé, adresse de l'accusé, puis « Confirmer la rétractation ».
 * Écrite à la main, hors de l'atelier : elle n'y existe pas (ordre 2026-11-09-1455, pièce A). Mêmes classes que les feuilles de
 * Mon compte (`co-boite`, `co-f`, `co-b`), donc la même allure, chez l'élève et sur la page du parent.
 */
type Envoi = (d: DeclarationRetractation) => Promise<{ ok: true; corps: ResultatRetractation } | { ok: false; code: string }>

const dernierJour = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(new Date(new Date(iso).getTime() - 1))

export function FormulaireRetractation({ offre, envoyer, fermer, cote = "tel" }: { offre: Extract<OffreRetractation, { possible: true }>; envoyer: Envoi; fermer?: () => void; cote?: "ordi" | "tel" }) {
  const [prenom, setPrenom] = useState(offre.prenom)
  const [nom, setNom] = useState("")
  const [email, setEmail] = useState(offre.email)
  const [etat, setEtat] = useState<"saisie" | "envoi" | "fait">("saisie")
  const [erreur, setErreur] = useState("")
  const [accuse, setAccuse] = useState("")
  const titre = useId()
  const premier = useRef<HTMLInputElement>(null)
  useEffect(() => {
    premier.current?.focus()
  }, [])
  useEffect(() => {
    if (!fermer) return
    const echap = (e: KeyboardEvent) => e.key === "Escape" && etat !== "envoi" && fermer()
    window.addEventListener("keydown", echap)
    return () => window.removeEventListener("keydown", echap)
  }, [fermer, etat])

  const confirmer = () => {
    const d = { prenom: prenom.trim(), nom: nom.trim(), email: email.trim() }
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
        setErreur(r.code === "AUCUN_CONTRAT" ? "Ce contrat ne peut plus être rétracté en ligne : le délai est passé, ou votre rétractation est déjà enregistrée." : "Cela n'a pas marché. Réessayez.")
      }
    })
  }

  const ordi = cote === "ordi"
  const boite = { width: ordi ? "460px" : "calc(100% - 24px)", maxHeight: "calc(100% - 24px)", overflowY: "auto" as const, padding: ordi ? "28px" : "22px", borderRadius: ordi ? "26px" : "22px", display: "flex", flexDirection: "column" as const, gap: "10px" }
  const h2 = { margin: "0", fontSize: ordi ? "26px" : "22px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }
  const texte = { margin: "0", fontSize: "15.5px", lineHeight: "1.4", color: "#4A5C50" }
  const etiquette = { display: "flex", flexDirection: "column" as const, gap: "4px", fontSize: "14.5px", fontWeight: "600" }
  const champ = { maxWidth: "none", height: "44px" }

  if (etat === "fait")
    return (
      <div className="co-boite" role="dialog" aria-modal="true" aria-labelledby={titre} style={boite}>
        <h2 id={titre} style={h2}>
          Rétractation reçue
        </h2>
        <p style={texte}>{`Un accusé de réception part à ${accuse}, avec votre déclaration, sa date et son heure.`}</p>
        <p style={{ ...texte, margin: "0 0 8px" }}>Le remboursement arrive sur votre moyen de paiement, au plus tard 14 jours après aujourd&apos;hui.</p>
        {fermer ? (
          <button type="button" className="co-b" onClick={fermer} style={{ background: "#14352A", color: "#FFFEFA" }}>
            Fermer
          </button>
        ) : null}
      </div>
    )

  return (
    <div className="co-boite" role="dialog" aria-modal="true" aria-labelledby={titre} style={boite}>
      <h2 id={titre} style={h2}>
        Renoncer au contrat
      </h2>
      <p style={texte}>
        {`Vous pouvez changer d'avis jusqu'au ${dernierJour(offre.contrat.jusqu_au)} inclus, sans donner de raison. Le contrat s'arrête dès la confirmation, et l'accès payant avec lui.`}
      </p>
      <p style={texte}>
        {offre.contrat.demarrage_immediat
          ? "Vous avez demandé à commencer tout de suite : vous êtes remboursé de ce que vous avez payé, moins la part des jours déjà écoulés."
          : "Vous êtes remboursé de tout ce que vous avez payé."}{" "}
        Le remboursement part sur votre moyen de paiement sous 14 jours au plus tard.
      </p>
      <div style={{ ...etiquette, fontWeight: "400" }}>
        <b style={{ fontSize: "14.5px" }}>Contrat</b>
        <span style={{ fontSize: "15px" }}>
          {offre.contrat.libelle} (référence {offre.contrat.reference})
        </span>
      </div>
      <label style={etiquette}>
        Prénom
        <input ref={premier} className="co-f" style={champ} type="text" autoComplete="given-name" value={prenom} onChange={(e) => setPrenom(e.target.value.slice(0, 80))} />
      </label>
      <label style={etiquette}>
        Nom
        <input className="co-f" style={champ} type="text" autoComplete="family-name" value={nom} onChange={(e) => setNom(e.target.value.slice(0, 80))} />
      </label>
      <label style={etiquette}>
        E-mail pour recevoir l&apos;accusé de réception
        <input className="co-f" style={champ} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value.slice(0, 200))} />
      </label>
      <p role="status" style={{ margin: "0", minHeight: "20px", fontSize: "14.5px", fontWeight: "600", color: "#A92409" }}>
        {erreur}
      </p>
      <button type="button" className="co-b" onClick={confirmer} disabled={etat === "envoi"} style={{ background: "#14352A", color: "#FFFEFA" }}>
        {etat === "envoi" ? "Envoi en cours" : "Confirmer la rétractation"}
      </button>
      {fermer ? (
        <button type="button" className="co-b" onClick={fermer} disabled={etat === "envoi"} style={{ background: "transparent", color: "#14352A" }}>
          Annuler
        </button>
      ) : null}
    </div>
  )
}

/**
 * La page du parent payeur, sans compte (D215-1 : pas d'espace personnel imposé ; D221-5 : « directement et facilement accessible »).
 * Atteinte par le lien « Renoncer au contrat ici » de ses écrans d'après l'achat (`/parent/<jeton>?action=renoncer`).
 */
export function RenoncerParent({ jeton, offre, retour }: { jeton: string; offre: OffreRetractation | null; retour: () => void }) {
  const titre = { margin: "0", fontSize: "26px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }
  const texte = { margin: "0", fontSize: "15.5px", lineHeight: "1.4", color: "#4A5C50" }
  return (
    <main data-compte="tel" style={{ position: "relative", minHeight: "100dvh", boxSizing: "border-box", padding: "16px", display: "flex", alignItems: "center", justifyContent: "center", background: "#F4F1E8", color: "#1F3D2B" }}>
      <div style={{ width: "100%", maxWidth: "480px", display: "flex", justifyContent: "center" }}>
        {offre?.possible ? (
          <FormulaireRetractation offre={offre} envoyer={(d) => api.retracterParent(jeton, d)} fermer={retour} />
        ) : (
          <div className="co-boite" style={{ width: "calc(100% - 24px)", padding: "22px", borderRadius: "22px", display: "flex", flexDirection: "column", gap: "10px" }}>
            <h1 style={titre}>{offre?.faite ? "Votre rétractation est enregistrée" : "Plus de rétractation en ligne"}</h1>
            <p style={texte}>
              {offre?.faite
                ? "L'accusé de réception est parti par e-mail. Le remboursement arrive sur votre moyen de paiement, au plus tard 14 jours après votre rétractation."
                : "Le délai de 14 jours est passé, ou ce lien ne correspond à aucun achat payé."}
            </p>
            <button type="button" className="co-b" onClick={retour} style={{ background: "transparent", color: "#14352A" }}>
              Retour
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
