"use client"

import { useEffect, useRef, useState } from "react"

import { DETAIL_MAX, MOTIFS, type Motif } from "@/lib/clairiere/signalement"

import { PhrasePanne } from "./LignePanne"
import type { Variante } from "./Reponse"

/**
 * Fenêtre Signaler (atelier : 4.5 Pan-5-signaler, petite fenêtre à l'ordinateur, feuille du bas au téléphone ; README de
 * l'atelier, Signaler) et confirmation « Merci, c'est transmis. » (4.6 Pan-6-signale). Balisage, styles en ligne et
 * tracés recopiés par scripts/refonte-clairiere/vers-jsx.mjs ; comportement de la confirmation de Réglages (9.2) :
 * focus gardé dans la fenêtre, Échap et le voile ferment, le focus revient au drapeau.
 *
 * Le motif de l'atelier est coché à l'ouverture (premier motif, écran 4.5). L'identifiant du tour part avec le
 * signalement sans être affiché (contrat C3). Échec d'envoi : la fenêtre reste ouverte, ligne `.panne` au-dessus des
 * boutons (Q11, décision Matteo 12697).
 */
export type EtatEnvoi = "saisie" | "envoi" | "echec"

const IcoFermer = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

interface Props {
  variante: Variante
  etat: EtatEnvoi
  onFermer: () => void
  onEnvoyer: (motif: Motif, detail: string) => void
}

export function FenetreSignaler({ variante, etat, onFermer, onEnvoyer }: Props) {
  const tel = variante === "tel"
  const [motif, setMotif] = useState<Motif>(MOTIFS[0].valeur)
  const [detail, setDetail] = useState("")
  const boite = useRef<HTMLElement>(null)
  // onFermer change à chaque rendu de la page : lu par une référence, l'effet ne tourne qu'à l'ouverture.
  const fermer = useRef(onFermer)
  useEffect(() => {
    fermer.current = onFermer
  })
  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    boite.current?.querySelector<HTMLInputElement>("input:checked")?.focus()
    const touche = (e: KeyboardEvent) => {
      // Les deux mises en page sont montées (coquille.css masque l'une) : seule la fenêtre visible répond aux touches.
      if (!boite.current || boite.current.offsetParent === null) return
      if (e.key === "Escape") fermer.current()
      if (e.key !== "Tab") return
      // Les boutons radio d'un même groupe ne comptent que pour celui qui est coché (ordre de tabulation du navigateur).
      const f = [...boite.current.querySelectorAll<HTMLElement>("button:not([disabled]), textarea, input:checked")]
      const i = f.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey && i <= 0) {
        e.preventDefault()
        f.at(-1)?.focus()
      } else if (!e.shiftKey && i === f.length - 1) {
        e.preventDefault()
        f[0].focus()
      }
    }
    document.addEventListener("keydown", touche)
    return () => {
      document.removeEventListener("keydown", touche)
      avant?.focus()
    }
  }, [])

  const titre = tel ? "sig-titre-tel" : "sig-titre"
  const champ = tel ? "sig-detail-tel" : "sig-detail"
  const envoi = etat === "envoi"
  return (
    <>
      <div className="voile" aria-hidden="true" style={{ zIndex: "5" }} onClick={onFermer} />
      <aside
        ref={boite}
        className="signal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titre}
        style={
          tel
            ? { left: "8px", right: "8px", bottom: "8px", borderRadius: "30px", padding: "18px 20px 22px", zIndex: "6" }
            : { left: "50%", top: "50%", width: "520px", transform: "translate(-50%, -50%)", borderRadius: "24px", padding: "22px 26px 24px", boxShadow: "0 30px 80px -20px rgba(5,14,9,.55)", zIndex: "6" }
        }
      >
        {tel && <div aria-hidden="true" style={{ alignSelf: "center", width: "38px", height: "5px", borderRadius: "9px", background: "#DAD5C6", margin: "-6px 0 -4px" }} />}
        <div className="signal-tete">
          <h3 id={titre}>Signaler un problème</h3>
          <button className="ico" type="button" aria-label="Fermer" style={{ width: "44px", height: "44px", color: "#1F3D2B", marginRight: "-8px" }} onClick={onFermer}>
            <IcoFermer />
          </button>
        </div>
        <p className="signal-sous">Qu&apos;est-ce qui ne va pas dans cette réponse ?</p>
        <fieldset className="choix">
          <legend className="vh">Motif du signalement</legend>
          {MOTIFS.map((m) => (
            <label key={m.valeur} className={m.valeur === motif ? "choix-l pris" : "choix-l"}>
              <input type="radio" name={tel ? "motif-tel" : "motif"} checked={m.valeur === motif} onChange={() => setMotif(m.valeur)} />
              <span>{m.libelle}</span>
            </label>
          ))}
        </fieldset>
        <label className="signal-lib" htmlFor={champ}>
          Un détail à ajouter ? (facultatif)
        </label>
        <textarea
          id={champ}
          className="signal-champ"
          placeholder="Par exemple : le coût indiqué n'est pas le bon"
          maxLength={DETAIL_MAX}
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
        />
        <p className="signal-mention">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          <span>Nous envoyons cette question et cette réponse avec votre signalement, rien d&apos;autre de votre conversation.</span>
        </p>
        {etat === "echec" && <PhrasePanne>Le signalement n&apos;est pas parti. Réessayez dans un instant.</PhrasePanne>}
        <div className="signal-pied">
          <button className="btn-sig annuler" type="button" onClick={onFermer}>
            Annuler
          </button>
          <button className="btn-sig envoyer-sig" type="submit" disabled={envoi} aria-busy={envoi || undefined} onClick={() => onEnvoyer(motif, detail.trim())}>
            Envoyer
          </button>
        </div>
      </aside>
    </>
  )
}

/** Confirmation 4.6 ; le conteneur `role="status"` reste monté pour que l'annonce soit lue. */
export function ConfirmationSignalement({ visible, variante }: { visible: boolean; variante: Variante }) {
  // Place de l'atelier (Pan-6-signale). Ordinateur : dans la lecture, au-dessus du champ ; l'atelier dit 116 px du bas de
  // l'artboard, soit 103 px du bord intérieur de la lecture (12 px de marge, 1 px de bordure), même centre. Téléphone :
  // comme l'atelier, hors de la page (VueConversationTel la pose après elle), 104 px du bas, 8 px des bords.
  const style =
    variante === "tel"
      ? { position: "absolute" as const, left: "8px", right: "8px", bottom: "104px", display: "flex", justifyContent: "center", pointerEvents: "none" as const }
      : { position: "absolute" as const, left: "0", right: "0", bottom: "103px", display: "flex", justifyContent: "center", pointerEvents: "none" as const }
  return (
    <div role="status" style={style}>
      {visible && (
        <p className="toast" style={{ margin: "0" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12l5 5 9-10" />
          </svg>
          Merci, c&apos;est transmis.
        </p>
      )}
    </div>
  )
}
