"use client"

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react"

import { useA11yPrefs } from "@/hooks/use-a11y-prefs"
import { majuscule } from "@/lib/clairiere/reponse"

import { useCoquille } from "../Coquille"
import { Halo } from "../Decor"
import { HoteFiche, useFicheOuverte } from "../fiche/HoteFiche"
import { PlaceRepli } from "../PlaceRepli"
import { useDictee } from "../use-dictee"

import { IcoMenuSigne } from "../SigneReponse"
import { BarreMur, Pastille, type MurOuvert } from "@/components/parcours/Mur"
import { comptesOuverts } from "@/lib/comptes/interrupteur"
import { reprendreTexte } from "@/lib/parcours/routes"

import { MentionIA } from "./MentionIA"
import { useSuiviFil, type Suivi } from "./use-suivi-fil"
import type { Variante } from "./Reponse"
import { ViewTransition } from "../ViewTransition"
import { COURBES, DUREES } from "@/lib/clairiere/mouvement"
import { etapesMontrees } from "@/lib/clairiere/rythme-etapes"

/**
 * Lecture d'une conversation (atelier : 2.1 Conv-1-attente, 2.2 Conv-2C-reponse, ordinateur et téléphone). Balisage
 * et styles en ligne recopiés par scripts/refonte-clairiere/vers-jsx.mjs.
 */
export interface EtapeAffichee {
  n: number
  texte: string
  /** Phrase de fin de l'outil (« 14 formations trouvées »), vide si le moteur n'en donne pas. */
  fin: string | null
  /** Outil du moteur ; « redaction » cède sa place et n'est jamais cochée (rythme-etapes.ts, `etapesMontrees`). */
  outil?: string
}

/** Repli des étapes à l'arrivée de la réponse (prototype : grille 1fr à 0fr et fondu, 240 ms, courbe de sortie). */
function useRepli(plie: boolean) {
  const ref = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!plie || !el) return
    el.style.overflow = "hidden"
    el.animate([{ height: `${el.offsetHeight}px`, opacity: 1 }, { height: "0px", opacity: 0, paddingTop: "0px", paddingBottom: "0px" }], {
      duration: DUREES.moyen,
      easing: COURBES.sortie,
      fill: "forwards",
    })
  }, [plie])
  return ref
}

export function Etapes({ etapes: recues, enCours, plie = false }: { etapes: EtapeAffichee[]; enCours: boolean; plie?: boolean }) {
  const ref = useRepli(plie)
  const etapes = etapesMontrees(recues, enCours)
  return (
    <ol className="etapes" ref={ref}>
      {etapes.map((e, i) => {
        const cours = enCours && i === etapes.length - 1
        // Clé par position, pas par numéro d'étape (ordre 2026-10-17-1610) : la ligne « Claire lit votre question »
        // (page-conversation.tsx) devient la première étape du moteur sans être démontée ; avec la clé `n`, elle
        // disparaissait d'un coup et l'étape revenait en fondu à la même place (un clignement, mesure du 17/10). Seul
        // son texte change, en fondu (clé du texte, lot1.css).
        return cours ? (
          <li key={i} className="etape cours">
            <span className="marque" aria-hidden="true" style={{ background: "none", width: "26px", height: "26px", margin: "-2px -2px 0" }}>
              {/* Place du symbole, vide : le symbole voyage d'étape en étape au-dessus du fil (SymboleVoyageur) et se pose
                  ici. Elle garde la mise en page de l'atelier, où l'image et le point ::after se partagent la marque
                  (le symbole y est décalé de 4,5 px vers la gauche ; sans cette place, le point se recentre). */}
              <span className="place-symbole" style={{ width: "26px", height: "26px", display: "block", flex: "none" }} />
            </span>
            <span key={e.texte} className="reflet">{majuscule(e.texte)}</span>
          </li>
        ) : (
          <li key={i} className="etape faite">
            <span className="marque">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12l5 5 9-10" />
              </svg>
            </span>
            <span>
              {majuscule(e.texte)}
              {e.fin && <small>{e.fin}</small>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

interface ChampProps {
  variante: Variante
  enCours: boolean
  /** Après une crise, « Écrire à Claire » (3.1 ordinateur et téléphone) au lieu d'une invitation à « une autre question ». */
  apresCrise?: boolean
  mur?: MurOuvert | null
  onFermerMur?: () => void
  retour?: string
  onEnvoyer: (question: string) => void
  onArreter: () => void
}

function EnveloppeMur({ mur, variante, retour, onFermer, children }: { mur: MurOuvert | null; variante: "ordi" | "tel"; retour: string; onFermer?: () => void; children: ReactNode }) {
  if (!mur) return <>{children}</>
  return (
    <BarreMur mur={mur} variante={variante} lieu="conversation" retour={retour} onFermer={onFermer ?? (() => {})}>
      {children}
    </BarreMur>
  )
}

export function ChampConversation({ variante, enCours, apresCrise = false, onEnvoyer, onArreter, mur, onFermerMur, retour = "/" }: ChampProps) {
  const [valeur, setValeur] = useState("")
  // Refusée à l'envoi, la question revient dans la barre : l'élève ne perd pas ce qu'il a écrit (D13 A, 14.3).
  const rendue = mur?.question
  // Retour des offres : la question écrite attend dans la barre (14.5).
  useEffect(() => {
    const t = reprendreTexte(window.location.pathname)
    if (!t) return
    const id = setTimeout(() => setValeur((v) => v || t), 0)
    return () => clearTimeout(id)
  }, [])
  const [rendueVue, setRendueVue] = useState(rendue)
  if (rendue !== rendueVue) {
    setRendueVue(rendue)
    if (rendue) setValeur(rendue)
  }
  const id = useId()
  const dictee = useDictee(setValeur)
  const tel = variante === "tel"
  const envoyer = (e?: FormEvent) => {
    e?.preventDefault()
    const q = valeur.trim()
    if (q.length < 3 || enCours) return
    onEnvoyer(q)
    setValeur("")
  }
  const touche = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) envoyer(e)
  }
  const style = tel
    ? { position: "relative" as const, width: "auto", padding: "8px 8px 8px 16px", flexDirection: "row" as const, gap: "8px", border: "1px solid #DAD5C6", boxShadow: "0 0 0 5px rgba(94,138,90,.10), 0 16px 34px -14px rgba(31,61,43,.35)" }
    : { width: "720px", maxWidth: "100%", position: "relative" as const, padding: "10px 10px 10px 20px", flexDirection: "row" as const, gap: "10px", border: "1px solid #DAD5C6", boxShadow: "0 0 0 6px rgba(94,138,90,.10), 0 18px 40px -16px rgba(31,61,43,.35)" }
  const placeholder = enCours ? "Claire prépare sa réponse…" : apresCrise ? "Écrire à Claire" : tel ? "Posez une autre question" : "Posez une autre question à Claire"
  return (
    <EnveloppeMur mur={mur && mur.code !== "COMPTE_REQUIS" ? mur : null} variante={variante} retour={retour} onFermer={onFermerMur}>
    <ViewTransition name={`champ-${variante}`} share="vt-champ" default="none">
    <form className="champ champ-ligne" style={style} action="#" onSubmit={envoyer}>
      <label className="vh" htmlFor={`q-${id}`}>
        Votre question
      </label>
      <textarea
        id={`q-${id}`}
        placeholder={placeholder}
        disabled={enCours}
        style={tel ? { height: "24px", fontSize: "16px" } : undefined}
        value={enCours ? "" : valeur}
        onChange={(e) => setValeur(e.target.value)}
        onKeyDown={touche}
      />
      {enCours ? (
        <button className="arreter" type="button" onClick={onArreter} {...(tel ? { "aria-label": "Arrêter la réponse", style: { width: "44px", padding: "0", justifyContent: "center" } } : {})}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="5" y="5" width="14" height="14" rx="3" />
          </svg>
          {!tel && "Arrêter"}
        </button>
      ) : (
        <>
          <button className="micro" type="button" {...dictee.bouton}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          </button>
          <button className="envoyer" type="submit" aria-label="Envoyer" style={{ width: "44px", padding: "0", justifyContent: "center" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </>
      )}
    </form>
    </ViewTransition>
    </EnveloppeMur>
  )
}

interface VueProps {
  titre: string
  /** Les tours de la conversation, déjà rendus (bulles et réponses), dans l'ordre. */
  fil: ReactNode
  champ: ReactNode
  /** Symbole du tour en cours, posé dans le conteneur défilant (SymboleVoyageur). */
  symbole?: ReactNode
  /** Confirmation d'un signalement (4.6) : dans la lecture au-dessus du champ (ordinateur), après la page (téléphone). */
  confirmation?: ReactNode
  /** Fenêtre ouverte par-dessus la page (Signaler, 4.5) : voile et fenêtre, hors de la lecture ; la page devient inerte. */
  calque?: ReactNode
  /**
   * Fil ancré en bas (à partir du 2e tour) : un fil plus court que la fenêtre se pose contre le champ, comme 4.3 et 4.4
   * ordinateur (atelier : justify-content flex-end) ; ici margin-top: auto, qui garde le défilement jusqu'en haut quand
   * le fil dépasse (flex-end le coupe). Accord Jarvis 15/10 23h30, point 2. Au téléphone, le premier élément du fil porte
   * la marge (page-conversation.tsx).
   */
  ancreBas?: boolean
  /** Confirmation 4.6 affichée : au téléphone, le fil garde 176 px sous lui (Pan-6-signale-tel) pour ne rien cacher. */
  confirmationVisible?: boolean
  /** État du tour en cours : le fil suit la réflexion puis l'arrivée de la réponse (use-suivi-fil.ts). */
  suivi?: Suivi
}

const SANS_TOUR: Suivi = { enCours: false, arrivee: null }

export function VueConversationOrdi({ titre, fil, champ, symbole, confirmation, calque, ancreBas = false, suivi = SANS_TOUR }: VueProps) {
  const filRef = useRef<HTMLDivElement>(null)
  useSuiviFil(filRef, suivi)
  const { repliee, basculerRepli } = useCoquille()
  // Fiche ouverte (2.4) : la page passe en ligne, la fiche en colonne de 440 px à droite (atelier : main > lecture + fiche).
  const fiche = useFicheOuverte()
  // Texte très grand (réglage 3b, écran 9.3) : classes de l'atelier, seules la question et la réponse grossissent.
  const tresGrand = useA11yPrefs().prefs.tailleTexte === "tres-grand"
  return (
    <>
      <main id="main" tabIndex={-1} data-vt-logo="" inert={Boolean(calque)} style={{ outline: "none", flex: "1", minWidth: "0", display: "flex", flexDirection: fiche ? "row" : "column", gap: "12px" }}>
        {/* Titre de page pour les lecteurs d'écran (axe page-has-heading-one) ; l'atelier n'en a pas : masqué (.vh). */}
        <h1 className="vh">Conversation avec Claire</h1>
        <section className={tresGrand ? "lecture tg-o" : "lecture"} aria-label="Conversation" style={comptesOuverts() ? { overflow: "clip" } : undefined}>
          {/* Barre repliée : l'en-tête de l'atelier 2.4 (seul écran qui dessine la conversation repliée), une pastille
              avec le symbole et « Afficher le menu ». Toujours rendue (PlaceRepli) : sa taille et le padding de l'en-tête suivent la
              colonne de la barre (coquille.css, « Place du symbole ») ; repliée, symbole commun en (32 ; 36,5), bouton en
              (71 ; 30), en-tête de 70 px comme l'atelier. */}
          <div className="lecture-tete" data-tete="conv" data-repliee={repliee || undefined}>
            <div style={{ display: "flex", alignItems: "center", minWidth: "0" }}>
              <PlaceRepli repliee={repliee} onAfficher={basculerRepli} variante="conv" />
              <h2>{titre}</h2>
            </div>
            <Pastille variante="ordi" />
          </div>
          {/* Marge basse de 118 px : celle des écrans 6.x, 3.x et 4.x ordinateur (2.x n'en met pas ; invisible tant que le
              fil est en haut) ; le dernier contenu ne passe pas sous le champ flottant quand le fil est défilé en bas. */}
          {/* Fil en région live (RGAA / WCAG 4.1.3), comme #conversation de fb1ca08 (Conversation.tsx:173-177) : la
              refonte l'avait perdu, et la réponse de Claire n'était annoncée nulle part (tests/e2e/screen-reader-cues,
              rouges sur #102, 16/10). Ajouts seulement : un bloc arrivé en cascade (lot1.css) est déjà entier. */}
          <div ref={filRef} className="fil" data-defilant="" role="log" aria-label="Conversation avec Claire" aria-live="polite" aria-relevant="additions" style={{ paddingBottom: "118px" }}>
            <MentionIA variante="ordi" />
            <div className="fil-col" style={ancreBas ? { marginTop: "auto" } : undefined}>
              {fil}
            </div>
            {symbole}
          </div>
          <div className="fondu-bas" aria-hidden="true" />
          <Halo nom="conversation-ordi" />
          <div style={{ position: "absolute", left: "0", right: "0", bottom: "22px", display: "flex", justifyContent: "center", padding: "0 24px" }}>{champ}</div>
          {confirmation}
        </section>
        <HoteFiche vue="ordi" />
      </main>
      {calque}
    </>
  )
}

export function VueConversationTel({ titre, fil, champ, symbole, confirmation, calque, confirmationVisible = false, suivi = SANS_TOUR }: VueProps) {
  const filRef = useRef<HTMLDivElement>(null)
  useSuiviFil(filRef, suivi)
  const { ouvrirMenu } = useCoquille()
  // Texte très grand (réglage 3b, écran 9.3) : classes de l'atelier, seules la question et la réponse grossissent.
  const tresGrand = useA11yPrefs().prefs.tailleTexte === "tres-grand"
  return (
    <>
      <main id="main-tel" tabIndex={-1} inert={Boolean(calque)} className={tresGrand ? "lecture tg-t" : "lecture"} aria-label="Conversation" style={{ ...(comptesOuverts() ? { overflow: "clip" } : {}), outline: "none", borderRadius: "30px" }}>
        <h1 className="vh">Conversation avec Claire</h1>
        <div style={{ flex: "none", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", padding: "0 6px", borderBottom: "1px solid #EDE8DC" }}>
          <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#1F3D2B" }} onClick={ouvrirMenu}>
            <IcoMenuSigne />
          </button>
          <h2 style={{ margin: "0", flex: "1", minWidth: "0", textAlign: "center", fontSize: "15px", fontWeight: "700", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titre}</h2>
          {comptesOuverts() ? <Pastille variante="tel" /> : <span aria-hidden="true" style={{ width: "44px", height: "44px", flex: "none" }} />}
        </div>
        {/* Marge basse de 116 px : celle des écrans 6.1 et 6.2 téléphone (2.x n'en met pas ; invisible tant que le fil est
            en haut) ; en vrai, le dernier contenu ne passe pas sous le champ flottant. */}
        <div ref={filRef} className="fil" data-defilant="" role="log" aria-label="Conversation avec Claire" aria-live="polite" aria-relevant="additions" style={{ padding: `22px 18px ${confirmationVisible ? 176 : 116}px`, gap: "22px" }}>
          <MentionIA variante="tel" />
          {fil}
          {symbole}
        </div>
        <div className="fondu-bas" aria-hidden="true" style={{ height: "130px" }} />
        <Halo nom="conversation-tel" />
        <div style={{ position: "absolute", left: "10px", right: "10px", bottom: "28px" }}>{champ}</div>
      </main>
      {confirmation}
      {calque}
      <HoteFiche vue="tel" />
    </>
  )
}
