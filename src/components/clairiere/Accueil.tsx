"use client"

import { BarreMur, type MurOuvert } from "@/components/parcours/Mur"
import { useDroits } from "@/contexts/droits-context"
import { comptesOuverts } from "@/lib/comptes/interrupteur"
import { questionDuRappel } from "@/lib/comptes/rappels-dates"
import Link from "next/link"
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type ReactNode } from "react"

import { useProfile } from "@/contexts/profile-context"
import { jalonsDe, jourIso, phraseDate, prochainesDates } from "@/lib/clairiere/dates"
import { soleilLeve } from "@/lib/clairiere/echelle"
import { questionsDe } from "@/lib/clairiere/questions-profil"
import { regleDe } from "@/lib/clairiere/regle-classe"
import { prenomAffiche, saluReduit, SALUT_REDUIT } from "@/lib/clairiere/prenom"
import { CLE_RENDEZ_VOUS, lireRendezVous, type RendezVous } from "@/lib/clairiere/rendez-vous"
import { noterEnvoi } from "@/lib/clairiere/scene"

import { FondV3, RaccourcisV3, useAppuiTel } from "./accueil-v3/AccueilV3"
import { FriseEchelle } from "./accueil-v3/FriseEchelle"
import { useCoquille } from "./Coquille"
import { Grain, Halo } from "./Decor"
import { IcoChevron, IcoEnvoyer, IcoMicro, IcoReplier, IcoVerifie } from "./icones"
import { IcoMenuSigne } from "./SigneReponse"
import { Raccourcis } from "./Raccourcis"
import { useApresHydratation } from "./use-apres-hydratation"
import { useClavierCouvrant } from "./use-clavier"
import { useDictee } from "./use-dictee"
import { ViewTransition } from "./ViewTransition"

/**
 * Accueil sans conversation (atelier : 1.1 Dir-1-matiere et Home-1-tel-d1, 1.2 Home-1b-sans-menu-ordi,
 * 1.3 Home-1c-calendrier-vide, 1.5 Home-2-retour-ordi et Home-2-retour-tel, 1.6 Home-3-rdv). Styles en ligne repris par
 * scripts/refonte-clairiere/vers-jsx.mjs ; jalons extraits de l'écran 1.1 (src/lib/clairiere/donnees-atelier.json) ;
 * questions proposées et phrase grise selon le profil (questions-profil.ts, ordre 2026-12-02-0910, point 3).
 *
 * Dictée (bouton micro) : use-dictee.ts, comme le champ de la conversation (lot 1b).
 */
interface Props {
  onSubmit: (question: string) => void
}

// Une suggestion est un lien (comme dans l'atelier) vers l'accueil avec la question pré-remplie ; le clic remplit
// le champ sans recharger.
const lienSuggestion = (s: string) => `/?question=${encodeURIComponent(s)}`

/**
 * La question pré-remplie par l'adresse : `?question=` (suggestions, retour d'un mur), ou `?rappel=<id>` venu du bouton « Faire le point
 * avec Claire » d'un e-mail de rappel (lot 7 de la mémoire) : la question vient de la liste fermée `QUESTIONS_DES_RAPPELS`, jamais de
 * l'adresse. L'élève l'envoie lui-même : rien ne part tout seul.
 */
export function questionDeLAdresse(recherche: string): string {
  const p = new URLSearchParams(recherche)
  return p.get("question")?.slice(0, 500) ?? questionDuRappel(p.get("rappel")) ?? ""
}

function useChamp(onSubmit: (q: string) => void) {
  const [valeur, setValeur] = useState(() => {
    if (typeof window === "undefined") return ""
    return questionDeLAdresse(window.location.search)
  })
  const envoyer = (e?: FormEvent) => {
    e?.preventDefault()
    const q = valeur.trim()
    if (q.length < 3) return
    // Départ du passage vers la conversation (scene.ts). Le champ garde son texte : il s'efface avec l'accueil, comme
    // dans le prototype ; l'accueil est démonté par la navigation.
    noterEnvoi((e?.currentTarget as Element | undefined)?.closest("form") ?? null)
    onSubmit(q)
  }
  const touche = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) envoyer(e)
  }
  // Retour d'une navigation interne (mur depuis l'accueil, 19.5) : l'adresse n'est pas encore à jour au premier rendu.
  useEffect(() => {
    const q = questionDeLAdresse(window.location.search)
    if (!q || !comptesOuverts()) return
    const t = setTimeout(() => setValeur((v) => v || q), 0)
    return () => clearTimeout(t)
  }, [])
  return { valeur, setValeur, envoyer, touche }
}

/** Mur revenu de la conversation (19.5) : l'adresse le porte une fois, puis on l'efface pour qu'un rechargement ne le rouvre pas. */
function useMurAccueil() {
  const [mur, setMur] = useState<MurOuvert | null>(null)
  const { ouvrirInvitation } = useDroits()
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const code = q.get("mur")
    if ((code !== "QUOTA_EPUISE" && code !== "PAUSE" && code !== "COMPTE_REQUIS") || !comptesOuverts()) return
    // Après coup : les deux mises en page, ordinateur et téléphone, lisent la même adresse au même moment.
    setTimeout(() => window.history.replaceState(null, "", "/"), 0)
    setTimeout(() => {
      if (code === "COMPTE_REQUIS") ouvrirInvitation({ retour: "/" })
      else setMur({ code, motif: q.get("motif") })
    }, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule lecture à l'arrivée
  }, [])
  return { mur, fermer: () => setMur(null) }
}

function BarreAccueil({ variante, largeur, children }: { variante: "ordi" | "tel"; largeur?: string; children: ReactNode }) {
  const { mur, fermer } = useMurAccueil()
  if (!mur) return <>{children}</>
  return (
    <BarreMur mur={mur} variante={variante} lieu="accueil" retour="/" onFermer={fermer} style={{ width: largeur, maxWidth: "100%" }}>
      {children}
    </BarreMur>
  )
}

const MOIS_LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
const NBSP = "\u00a0"

/**
 * Heure du rendez-vous au format de l'atelier (« 18 h 00 », espaces insécables). Le type RendezVous (lot 0) ne fixe
 * pas le format d'écriture ; « 18:00 », « 18h00 » et « 18 h 00 » sont lus, toute autre forme est rendue telle quelle.
 */
function heureAffichee(heure: string): string {
  const m = heure.trim().match(/^(\d{1,2})\s*[h:]\s*(\d{2})$/)
  return m ? `${Number(m[1])}${NBSP}h${NBSP}${m[2]}` : heure
}

/**
 * Carte du téléphone, écran 1.6 : « 18 février, 18 h 00 : visio avec Ella ». La ligne du rendez-vous, initiale en
 * minuscule, garde son dernier mot (le prénom) attaché par une espace insécable, comme dans l'atelier.
 */
export function phraseRendezVous(rdv: RendezVous): string {
  const [, mois, jour] = rdv.date.split("-").map(Number)
  const quoi = `${rdv.quoi.charAt(0).toLowerCase()}${rdv.quoi.slice(1)}`.replace(/ (\S+)$/, `${NBSP}$1`)
  return `${jour} ${MOIS_LONG[mois - 1]}, ${heureAffichee(rdv.heure)} : ${quoi}`
}

/**
 * Rendez-vous de l'appareil, lu après l'hydratation : le serveur ne voit pas le stockage local, et le lire pendant le
 * rendu donnait un HTML différent au client (erreur React 418, harnais accueil.verif.mjs du 15/10). Suit aussi les
 * changements faits dans un autre onglet (événement storage).
 */
function useRendezVous(): RendezVous | null {
  const brut = useSyncExternalStore(
    (rappel) => {
      window.addEventListener("storage", rappel)
      return () => window.removeEventListener("storage", rappel)
    },
    () => {
      try {
        return localStorage.getItem(CLE_RENDEZ_VOUS)
      } catch {
        return null
      }
    },
    () => null,
  )
  return useMemo(() => (brut ? lireRendezVous() : null), [brut])
}

/**
 * Le prénom du salut : celui du profil de l'appareil, sinon, pour un compte connecté, celui du compte, que la barre
 * latérale affiche déjà (ordre 2026-11-07-1603, point 1 : un compte connecté sans profil local lisait « Bonjour. »).
 */
function Salut({ taille, centre }: { taille: string; centre: boolean }) {
  const { profile } = useProfile()
  const { moi } = useDroits()
  const prenom = profile?.firstName || (moi?.connecte ? moi.prenom : null)
  // Prénom long : salut réduit, prénom entier (décision D5). Espace insécable avant « ? » : le point d'interrogation ne
  // part jamais seul à la ligne (casse 11, 1024 px).
  // À l'ordinateur, le salut réduit garde aussi la largeur du champ (720 px au plus) : à 1536 px, sur une ligne, le prénom
  // de 30 lettres touchait encore le vol d'oiseaux du dessin (rejeu du 11/11) ; il passe sur deux lignes.
  const reduit = saluReduit(prenom)
  const corps = reduit ? `calc(${taille} * ${SALUT_REDUIT})` : taille
  return (
    <h1 className="salut" style={centre ? { fontSize: corps, textAlign: "center", position: "relative", ...(reduit ? { maxWidth: "720px" } : {}) } : { fontSize: corps }}>
      {prenom ? `Bonjour ${prenomAffiche(prenom)}.` : "Bonjour."}
      <span style={{ color: "#CFDCC6" }}>{"Quelle est votre question\u00a0?"}</span>
    </h1>
  )
}

export function AccueilOrdi({ onSubmit }: Props) {
  const { repliee, basculerRepli, aujourdhui } = useCoquille()
  const { moi } = useDroits()
  // V3 (ordre 2026-11-06-1535) : un visiteur sans compte voit les trois cartes de la maquette à la place de la frise. Depuis
  // l'ordre 2026-12-02-0910 (point 2), un élève dont la classe n'a pas de frise aussi (regle-classe.ts) ; classe inconnue :
  // la frise de Parcoursup, comme avant. Licence 3 et BUT : la frise des dates Mon Master reportées sur 2027 (C1, Matteo 16267).
  const regle = regleDe(moi?.classe)
  const sansFrise = !moi?.connecte || regle?.frise === null
  // Questions proposées et phrase grise selon le profil (même ordre, point 3).
  const q = questionsDe(moi)
  const champ = useChamp(onSubmit)
  const dictee = useDictee(champ.setValeur)
  const id = useId()
  const rdv = useRendezVous()
  // Avant l'hydratation, aucun contenu daté : ni frise ni raccourcis (voir use-apres-hydratation).
  const hydrate = useApresHydratation()
  const dates = hydrate ? prochainesDates(aujourdhui, 4, rdv, jalonsDe(regle?.frise ?? "parcoursup")) : null

  return (
    <main id="main" tabIndex={-1} data-vt-logo="" style={{ outline: "none", flex: "1", minWidth: "0", display: "flex", flexDirection: "column", gap: "12px" }}>
      <section className="heros" data-vt-centre="" style={{ flex: "1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "22px", padding: "40px", background: "linear-gradient(165deg, #2A4C37 0%, #1F3D2B 40%, #182F21 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.09), 0 1px 2px rgba(31,61,43,.18), 0 18px 40px -18px rgba(31,61,43,.45)" }}>
        <FondV3 />
        {/* Mini-barre barre repliée, toujours rendue et passée en fondu (coquille.css, « Symbole commun ») : elle garde la
            place du symbole commun, posé par la coquille en (32 ; 36,5), 27 px, au pixel du lockup de la barre ouverte ;
            l'atelier la posait en 16 et 17 avec un symbole de 26 px, 6 et 3 px plus loin. */}
        <div className="mini-barre repli-fondu" data-visible={repliee || undefined} style={{ position: "absolute", left: "10px", top: "14px", display: "flex", alignItems: "center", gap: "6px", padding: "4px", borderRadius: "14px", background: "rgba(244,241,232,.07)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.08)" }}>
          <span className="logo-place" aria-hidden="true" style={{ margin: "0 6px" }} />
          <button className="ico" type="button" aria-label="Afficher le menu" style={{ color: "#F4F1E8" }} onClick={basculerRepli}>
            <IcoReplier />
          </button>
        </div>
        <Salut taille={repliee ? "62px" : "58px"} centre />
        {/* Largeur de l'atelier (680 px, 720 px barre repliée) ; max-width ajouté pour les écrans plus étroits que
            l'artboard, sans effet à 1280 px. */}
        <BarreAccueil variante="ordi" largeur={repliee ? "720px" : "680px"}>
        <ViewTransition name="champ-ordi" share="vt-champ" default="none">
        <form className="champ" style={{ width: repliee ? "720px" : "680px", maxWidth: "100%", position: "relative", boxShadow: "0 0 0 1px rgba(255,255,255,.5) inset, 0 0 0 7px rgba(244,241,232,.10), 0 30px 60px -20px rgba(8,20,13,.55)" }} action="#" onSubmit={champ.envoyer}>
          <label className="vh" htmlFor={`q-${id}`}>
            Votre question
          </label>
          <textarea id={`q-${id}`} placeholder={q.exemple} value={champ.valeur} onChange={(e) => champ.setValeur(e.target.value)} onKeyDown={champ.touche} />
          <div className="champ-pied">
            <span className="badge-sources">
              <IcoVerifie />
              Sources officielles
            </span>
            <button className="micro" type="button" {...dictee.bouton}>
              <IcoMicro />
            </button>
            <button className="envoyer" type="submit">
              Envoyer
              <IcoEnvoyer />
            </button>
          </div>
        </form>
        </ViewTransition>
        </BarreAccueil>
        <div className="puces" style={{ position: "relative" }}>
          {q.questions.map((s) => (
            <Link key={s} className="puce" href={lienSuggestion(s)} style={{ borderStyle: "none" }} onClick={(e) => {
              e.preventDefault()
              champ.setValeur(s)
            }}>
              {s}
            </Link>
          ))}
        </div>
      </section>

      {dates === null ? (
        <div aria-hidden="true" style={{ height: "196px", flex: "none" }} />
      ) : sansFrise ? (
        <RaccourcisV3 classeConnue={!!moi?.connecte && !!regle} />
      ) : dates.length === 0 ? (
        <Raccourcis />
      ) : (
        <FriseEchelle id={id} dates={dates} mention={regle?.mention?.court ?? null} aujourdhui={aujourdhui} heureRdv={rdv?.heure ? heureAffichee(rdv.heure) : null} />
      )}
    </main>
  )
}

export function AccueilTel({ onSubmit }: Props) {
  const { ouvrirMenu, aujourdhui, version } = useCoquille()
  // V3 au téléphone (ordre 2026-11-07-2016) : la coquille la pose toujours ; la branche « sinon » garde le rendu de main.
  const v3 = version === 3
  const { moi } = useDroits()
  // Visiteur sans compte, version A (décision Matteo 14622, maquette Home-1c-calendrier-vide-tel) : aucune carte. Même
  // règle que la frise de l'ordinateur (AccueilOrdi, sansFrise) : droits inconnus comptent comme visiteur. Une classe sans
  // frise (regle-classe.ts) n'a pas non plus la carte « Prochaine date Parcoursup » (ordre 2026-12-02-0910, arbitrage C4).
  const regle = regleDe(moi?.classe)
  const sansCarte = (v3 && !moi?.connecte) || regle?.frise === null
  const q = questionsDe(moi)
  const champ = useChamp(onSubmit)
  const dictee = useDictee(champ.setValeur)
  const id = useId()
  const rdv = useRendezVous()
  const hydrate = useApresHydratation()
  const prochaine = hydrate ? prochainesDates(aujourdhui, 1, rdv, jalonsDe(regle?.frise ?? "parcoursup"))[0] : undefined
  const estRdv = prochaine?.demarche === "rendez-vous" && rdv
  const page = useRef<HTMLElement>(null)
  const formulaire = useRef<HTMLFormElement>(null)
  useClavierCouvrant(formulaire, page)
  useAppuiTel(page)

  return (
    // <main> à la place du <div class="heros"> de l'atelier : tout l'écran est dans un repère (axe region), même rendu.
    <main ref={page} id="main-tel" tabIndex={-1} className="heros" style={{ outline: "none", flex: "1", display: "flex", flexDirection: "column", background: "linear-gradient(165deg, #2A4C37 0%, #1F3D2B 40%, #182F21 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.09), 0 18px 40px -18px rgba(31,61,43,.45)" }}>
      {/* V3 : pas de halo ni de grain ; la scène est posée dans la zone du milieu (plus bas). */}
      {!v3 && (
        <>
          <Halo nom="accueil-tel-vert" />
          <Halo nom="accueil-tel-or" />
          <Grain style={{ opacity: ".16" }} />
        </>
      )}
      {/* Jonction avec les barres de Safari : la page se fond à ses deux bords dans leur couleur (coquille.css, « Bords de
          l'accueil »). */}
      <div aria-hidden="true" className="bord-fondu haut" />
      <div aria-hidden="true" className="bord-fondu bas" />

      <div style={{ position: "relative", height: "60px", flex: "none", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 6px" }}>
        <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#F4F1E8" }} onClick={ouvrirMenu}>
          <IcoMenuSigne />
        </button>
        <Link href="/" aria-label="Clairière, accueil" style={{ display: "flex" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- logo officiel servi tel quel, tailles de l'atelier */}
          <img src={v3 ? "/clairiere/v3/lockup-sombre.svg" : "/clairiere/lockup-sombre.svg"} alt="" style={{ height: "25px", width: "109px" }} />
        </Link>
        <span aria-hidden="true" style={{ width: "44px", height: "44px" }} />
      </div>

      {/* minHeight 0 et overflow hidden : quand le salut ne tient plus (prénom de 30 lettres à 320 px, casse 6 du rapport
          break-ui), c'est cette zone qui se coupe, jamais le champ ni Envoyer, qui sortaient de l'écran. */}
      <div style={{ position: "relative", flex: "1", minHeight: "0", overflow: "hidden", display: "flex", flexDirection: "column", gap: "22px", padding: "30px 18px 0" }}>
        {/* V3 : la scène de l'ordinateur recomposée pour le portrait (décisions Matteo 14614 et 14631 : mêmes éléments,
            soleil et oiseaux dans le cadre ; fond-v3-portrait.gen.ts). Son cadre occupe la zone du milieu, du bas de
            l'en-tête au haut des suggestions : la fourche des trois chemins se lit au-dessus des suggestions ; sous le
            cadre, l'aplat du plan proche (accueil-v3.css, .acc-bas). Positionnée absolument, elle n'entre pas dans la mise
            en page de la zone. */}
        {v3 && <FondV3 portrait />}
        <Salut taille="40px" centre={false} />
        {prochaine && !sansCarte && (
          <Link className="acc-date" data-leve={(v3 && soleilLeve(jourIso(aujourdhui), prochaine.date)) || undefined} href={estRdv ? "/rendez-vous" : "/echeances"} style={{ display: "flex", alignItems: "center", gap: "14px", padding: "12px 14px", borderRadius: "16px", background: "#FBF9F3", color: "#1F3D2B", textDecoration: "none", boxShadow: "0 10px 24px -14px rgba(0,0,0,.6)", paddingRight: "17px", paddingLeft: "17px", marginRight: "0px", marginLeft: "0px", marginTop: "11px", marginBottom: "11px" }}>
            <span className="acc-date-pt" style={{ width: "12px", height: "12px", flex: "none", borderRadius: "99px", background: "#E8B04B", boxShadow: "0 0 0 4px rgba(232,176,75,.25)" }} />
            <span style={{ flex: "1", display: "flex", flexDirection: "column", gap: "1px" }}>
              <span className="acc-date-lib" style={{ fontSize: "12px", fontWeight: "700", letterSpacing: "0.05em", color: "rgb(122, 84, 16)" }}>{estRdv ? "VOTRE RENDEZ-VOUS" : prochaine.demarche === "monmaster" ? "PROCHAINE DATE MON MASTER" : "PROCHAINE DATE PARCOURSUP"}{!estRdv && regle?.mention && <span data-mention-report="" style={{ fontWeight: "500", letterSpacing: "0" }}>{` · ${regle.mention.court}`}</span>}</span>
              <span style={{ fontSize: "16px", fontWeight: "700" }}>{estRdv ? phraseRendezVous(rdv) : phraseDate(prochaine)}</span>
            </span>
            <IcoChevron taille={18} />
          </Link>
        )}
      </div>

      <div className="acc-bas" style={{ position: "relative", flex: "none", padding: "0 10px 28px", display: "flex", flexDirection: "column", gap: "12px" }}>
        <div className="puces" style={{ overflow: "hidden", marginRight: "-10px" }}>
          {q.questions.map((s, i) => (
            <Link key={s} className="puce" href={lienSuggestion(s)} style={i < 2 ? { borderStyle: "none" } : undefined} onClick={(e) => {
              e.preventDefault()
              champ.setValeur(s)
            }}>
              {s}
            </Link>
          ))}
        </div>
        <BarreAccueil variante="tel">
        <ViewTransition name="champ-tel" share="vt-champ" default="none">
        <form ref={formulaire} className="champ" action="#" onSubmit={champ.envoyer} style={{ padding: "14px 12px 10px 16px", gap: "10px", boxShadow: "0 0 0 1px rgba(255,255,255,.5) inset, 0 0 0 6px rgba(244,241,232,.10), 0 24px 50px -20px rgba(8,20,13,.6)" }}>
          <label className="vh" htmlFor={`q-${id}`}>
            Votre question
          </label>
          <textarea id={`q-${id}`} placeholder={q.exemple} style={{ fontSize: "16px", height: "46px" }} value={champ.valeur} onChange={(e) => champ.setValeur(e.target.value)} onKeyDown={champ.touche} />
          <div className="champ-pied">
            <span className="badge-sources" style={{ fontSize: "13px" }}>
              <IcoVerifie />
              Sources officielles
            </span>
            <button className="micro" type="button" {...dictee.bouton}>
              <IcoMicro />
            </button>
            <button className="envoyer" type="submit" aria-label="Envoyer" style={{ width: "44px", padding: "0", justifyContent: "center" }}>
              <IcoEnvoyer />
            </button>
          </div>
        </form>
        </ViewTransition>
        </BarreAccueil>
      </div>
    </main>
  )
}
