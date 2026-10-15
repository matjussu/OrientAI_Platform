"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"

import { COURBES, DUREES, FACTEUR_SORTIE, mouvementReduit } from "@/lib/clairiere/mouvement"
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
 *
 * Mouvement (charte du prototype ; pas de ligne propre à Signaler, celles des feuilles et apparitions) : au téléphone
 * la feuille monte de toute sa hauteur en 320 ms, courbe « tiroir », comme le menu ; à l'ordinateur la fenêtre apparaît
 * en 240 ms (fondu et 8 px), courbe « sortie » ; le voile s'assombrit. Sortie plus rapide (x 0,75), puis démontage.
 * Mouvement réduit : fondus seuls. Animations sans état persistant à l'entrée : l'écran figé reste celui de l'atelier.
 */
export type EtatEnvoi = "saisie" | "envoi" | "echec" | "envoye"

const IcoFermer = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

interface Props {
  variante: Variante
  /** `envoye` : signalement parti, la fenêtre sort puis appelle `onFini`. */
  etat: EtatEnvoi
  /** Appelé une fois la sortie jouée (fermeture, ou envoi réussi). */
  onFini: () => void
  onEnvoyer: (motif: Motif, detail: string) => void
}

const FEUILLE_BAS = { transform: "translateY(calc(100% + 16px))" }
const FEUILLE_HAUT = { transform: "translateY(0px)" }
const FENETRE_BAS = { opacity: 0, transform: "translate(-50%, calc(-50% + 8px))" }
const FENETRE_HAUT = { opacity: 1, transform: "translate(-50%, -50%)" }

export function FenetreSignaler({ variante, etat, onFini, onEnvoyer }: Props) {
  const tel = variante === "tel"
  const [motif, setMotif] = useState<Motif>(MOTIFS[0].valeur)
  const [detail, setDetail] = useState("")
  const boite = useRef<HTMLDivElement>(null)
  const voile = useRef<HTMLDivElement>(null)
  const fini = useRef(onFini)
  useEffect(() => {
    fini.current = onFini
  })

  // Entrée, avant la première peinture.
  useLayoutEffect(() => {
    const b = boite.current
    const v = voile.current
    if (!b || !v) return
    const reduit = mouvementReduit()
    v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduit ? DUREES.moyen : tel ? DUREES.ample : DUREES.moyen, easing: COURBES.doux })
    if (reduit) b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUREES.moyen, easing: COURBES.doux })
    else if (tel) b.animate([FEUILLE_BAS, FEUILLE_HAUT], { duration: DUREES.ample, easing: COURBES.tiroir })
    else b.animate([FENETRE_BAS, FENETRE_HAUT], { duration: DUREES.moyen, easing: COURBES.sortie })
  }, [tel])

  // Sortie, puis démontage par la page. Une seule à la fois.
  const sortant = useRef(false)
  const sortir = useCallback(() => {
    const b = boite.current
    const v = voile.current
    if (sortant.current) return
    sortant.current = true
    if (!b || !v) return fini.current()
    const reduit = mouvementReduit()
    const duree = reduit ? DUREES.moyen : (tel ? DUREES.ample : DUREES.moyen) * FACTEUR_SORTIE
    const options: KeyframeAnimationOptions = { duration: duree, easing: reduit ? COURBES.doux : tel ? COURBES.tiroir : COURBES.sortie, fill: "forwards" }
    v.animate([{ opacity: 1 }, { opacity: 0 }], { ...options, easing: COURBES.doux })
    const a = reduit ? b.animate([{ opacity: 1 }, { opacity: 0 }], options) : b.animate(tel ? [FEUILLE_HAUT, FEUILLE_BAS] : [FENETRE_HAUT, FENETRE_BAS], options)
    a.finished.then(
      () => fini.current(),
      () => fini.current(),
    )
  }, [tel])
  useEffect(() => {
    if (etat === "envoye") sortir()
  }, [etat, sortir])
  const fermer = useRef(sortir)
  useEffect(() => {
    fermer.current = sortir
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
  const envoi = etat === "envoi" || etat === "envoye"
  return (
    <>
      <div ref={voile} className="voile" aria-hidden="true" style={{ zIndex: "5" }} onClick={sortir} />
      {/* div et non l'aside de l'atelier : role="dialog" n'est pas permis sur un aside (axe aria-allowed-role, 16/10). */}
      <div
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
          <button className="ico" type="button" aria-label="Fermer" style={{ width: "44px", height: "44px", color: "#1F3D2B", marginRight: "-8px" }} onClick={sortir}>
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
          <button className="btn-sig annuler" type="button" onClick={sortir}>
            Annuler
          </button>
          <button className="btn-sig envoyer-sig" type="submit" disabled={envoi} aria-busy={envoi || undefined} onClick={() => onEnvoyer(motif, detail.trim())}>
            Envoyer
          </button>
        </div>
      </div>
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
