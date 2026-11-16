"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react"

import { useConversations } from "@/contexts/conversations-context"
import { useDroits } from "@/contexts/droits-context"
import { usePossibilites } from "@/contexts/possibilites-context"
import { useProfile } from "@/contexts/profile-context"
import { useA11yPrefs, type TailleTexte } from "@/hooks/use-a11y-prefs"
import { effacerTout, phraseEffacement, phraseEffacementCompte, viderCetAppareil } from "@/lib/clairiere/effacement"
import { modifierProfil } from "@/lib/parcours/api"
import { entrerParcours } from "@/lib/parcours/routes"

import "@/styles/clairiere/v3-compte.css"

import { Coquille, useCoquille } from "../Coquille"
import { TitrePage } from "../TitrePage"

import { IcoMenuSigne } from "../SigneReponse"

/**
 * Page Réglages de la refonte Clairière (atelier : 9.1 Reg-1-page ordinateur et téléphone haut et bas, 9.2
 * Reg-2-effacer ordinateur et téléphone). Classes et styles en ligne repris de la sortie de
 * scripts/refonte-clairiere/vers-jsx.mjs ; textes de l'atelier.
 *
 * Défilement : comme Échéances, la page défile dans un conteneur posé à l'intérieur du cadre de l'atelier, qui garde
 * overflow hidden et porte les fondus (verify/clairiere/defilement.mjs).
 *
 * À propos : « Comment Claire répond ? » renvoie à une page reportée (README de l'atelier, « Reporté ou écarté ») ; tant qu'elle
 * n'existe pas, c'est une ligne sans lien (aria-disabled), même rendu. Confidentialité et les pages légales ont leur lien (pièce D, 09/11).
 * Décision avant la bascule (liste de Jarvis).
 */

const LIENS_LEGAUX = [
  ["Confidentialité", "/confidentialite"],
  ["Conditions d'utilisation", "/conditions-utilisation"],
  ["Conditions de vente", "/conditions-vente"],
  ["Mentions légales", "/mentions-legales"],
] as const

const DUREE_TOAST_MS = 8000
const CLE_HISTORIQUE = "orientai_history_v2"

// Chaque bouton est écrit à sa taille (14 / 15,5 / 17 px) par la feuille, via data-taille (v3-compte.css) : plus de taille
// en ligne, que les tuiles de Panneaux (v3-compte.css, section 3) n'auraient pu agrandir qu'en !important.
const TAILLES: { valeur: TailleTexte; libelle: string }[] = [
  { valeur: "normal", libelle: "Normal" },
  { valeur: "grand", libelle: "Grand" },
  { valeur: "tres-grand", libelle: "Très grand" },
]

function IcoCorbeille() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  )
}

function IcoSuite() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  )
}

function IcoFermer() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

// ---------- État de la page ----------

function usePage() {
  const { profile, setProfile, clearProfile } = useProfile()
  const { conversations, clearAll } = useConversations()
  const possibilites = usePossibilites()
  const { prefs, basculerDyslexie, choisirTaille } = useA11yPrefs()
  // La page est celle d'avant les comptes (Matteo 14370) ; connecté, le prénom et les questions sont sur le compte, pas seulement sur l'appareil. Droits inconnus : comme sans compte.
  const { moi, rafraichir } = useDroits()
  const connecte = moi?.connecte === true
  // Valeur tapée : gardée telle quelle (espaces compris) ; le profil reçoit la valeur nettoyée.
  const [saisie, setSaisie] = useState<string | null>(null)
  const [confirmer, setConfirmer] = useState(false)
  // « Effacer l'historique » : confirmation de 8 s avec Annuler (Matteo 12752, même composant et même durée que
  // Échéances). L'historique d'avant est gardé le temps de la confirmation, puis abandonné.
  const [avantEffacement, setAvantEffacement] = useState<string | null>(null)
  useEffect(() => {
    if (avantEffacement === null) return
    const t = setTimeout(() => setAvantEffacement(null), DUREE_TOAST_MS)
    return () => clearTimeout(t)
  }, [avantEffacement])

  const enregistrerPrenom = (v: string) => {
    // Refusé : le champ revient à ce que le compte contient, il ne montre pas un prénom qui n'est pas enregistré.
    void modifierProfil({ prenom: v.trim() }).then((r) => {
      if (r.ok) rafraichir()
      else setSaisie(null)
    })
  }

  const changerPrenom = (v: string) => {
    setSaisie(v)
    if (connecte) return
    if (v.trim()) setProfile({ firstName: v, audience: profile?.audience ?? "lyceen" })
    else clearProfile()
  }

  return {
    connecte,
    prenom: saisie ?? (connecte ? (moi?.prenom ?? "") : (profile?.firstName ?? "")),
    changerPrenom,
    quitterPrenom: () => {
      if (connecte && saisie !== null) enregistrerPrenom(saisie)
    },
    retirerPrenom: () => {
      setSaisie("")
      if (connecte) enregistrerPrenom("")
      else clearProfile()
    },
    prefs,
    basculerDyslexie,
    choisirTaille,
    effacerHistorique: () => {
      let brut: string | null = null
      try {
        brut = localStorage.getItem(CLE_HISTORIQUE)
      } catch {
        // stockage bloqué : l'historique vivait en mémoire, Annuler n'aura rien à remettre
      }
      clearAll()
      setAvantEffacement(brut ?? "")
    },
    historiqueEfface: avantEffacement !== null,
    annulerEffacement: () => {
      if (avantEffacement) {
        try {
          localStorage.setItem(CLE_HISTORIQUE, avantEffacement)
          // Le contexte des conversations relit le stockage sur cet événement (conversations-context.tsx).
          window.dispatchEvent(new StorageEvent("storage", { key: CLE_HISTORIQUE }))
        } catch {
          // stockage plein ou bloqué : l'historique ne peut pas être remis, la confirmation se ferme quand même
        }
      }
      setAvantEffacement(null)
    },
    phrase: connecte
      ? phraseEffacementCompte(possibilites?.pret ? possibilites.donnees.items.length : 0, possibilites?.listeCompte ?? false)
      : phraseEffacement(conversations.length, possibilites?.pret ? possibilites.donnees.items.length : 0),
    confirmer,
    ouvrirConfirmation: () => setConfirmer(true),
    fermerConfirmation: () => setConfirmer(false),
    // Rechargement complet : chaque contexte relit un stockage vide, rien ne reste en mémoire.
    toutEffacer: () => viderCetAppareil(),
  }
}

type Page = ReturnType<typeof usePage>

/** Fondus du haut et du bas : montrés quand il reste de la page au-dessus ou au-dessous. */
function useFondus(ref: RefObject<HTMLElement | null>) {
  const [f, setF] = useState({ haut: false, bas: false })
  const lire = useCallback(() => {
    const el = ref.current
    if (!el) return
    const haut = el.scrollTop > 0
    const bas = el.scrollTop + el.clientHeight < el.scrollHeight - 1
    setF((p) => (p.haut === haut && p.bas === bas ? p : { haut, bas }))
  }, [ref])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.addEventListener("scroll", lire, { passive: true })
    const ro = new ResizeObserver(lire)
    ro.observe(el)
    return () => {
      el.removeEventListener("scroll", lire)
      ro.disconnect()
    }
  }, [ref, lire])
  useEffect(lire)
  return f
}

const FONDU_HAUT = { position: "absolute", left: "0", right: "0", top: "0", height: "70px", background: "linear-gradient(#FBF9F3 20%, rgba(251,249,243,0))", pointerEvents: "none", zIndex: "2" } as const
const FONDU_BAS = { position: "absolute", left: "0", right: "0", bottom: "0", height: "80px", background: "linear-gradient(rgba(251,249,243,0), #FBF9F3 85%)", pointerEvents: "none" } as const

// ---------- Blocs ----------

function Vous({ page, tel }: { page: Page; tel: boolean }) {
  // « Retirer » masqué quand le champ est vide : rien à retirer (décision D7, Matteo 15138).
  const avecPrenom = page.prenom.trim() !== ""
  const champ = <input className="prenom-r" type="text" value={page.prenom} onChange={(e) => page.changerPrenom(e.target.value)} onBlur={page.quitterPrenom} aria-label="Prénom" style={tel ? { flex: "1", width: "auto" } : undefined} />
  return (
    <section className="regl-bloc" aria-labelledby={tel ? "g-vous-tel" : "g-vous"}>
      <h2 id={tel ? "g-vous-tel" : "g-vous"}>VOUS</h2>
      <div className="regl-carte">
        {tel ? (
          <div className="regl-ligne pile">
            <span>
              <b>Prénom</b>
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", alignSelf: "stretch" }}>
              {champ}
              {avecPrenom && (
                <button className="btn-lien" type="button" onClick={page.retirerPrenom}>
                  Retirer
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="regl-ligne">
            <span>
              <b>Prénom</b>
            </span>
            {champ}
            {avecPrenom && (
              <button className="btn-lien" type="button" style={{ marginLeft: "-10px" }} onClick={page.retirerPrenom}>
                Retirer
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function Lecture({ page, tel }: { page: Page; tel: boolean }) {
  const id = tel ? "g-lecture-tel" : "g-lecture"
  return (
    <section className="regl-bloc" aria-labelledby={id}>
      <h2 id={id}>LECTURE</h2>
      <div className="regl-carte">
        <div className="regl-ligne pile">
          <span>
            <b>Taille du texte</b>
            <small>Pour vos questions et les réponses de Claire.</small>
          </span>
          <div className="segment-r" role="group" aria-label="Taille du texte">
            {TAILLES.map((t) => (
              <button key={t.valeur} type="button" aria-pressed={page.prefs.tailleTexte === t.valeur} data-taille={t.valeur} onClick={() => page.choisirTaille(t.valeur)}>
                {t.libelle}
              </button>
            ))}
          </div>
        </div>
        <div className="regl-ligne">
          <span>
            <b>Police adaptée à la dyslexie</b>
            <small>Lettres plus distinctes, espacements plus grands.</small>
          </span>
          <button className="inter-r" type="button" role="switch" aria-checked={page.prefs.dyslexiaMode} aria-label="Police adaptée à la dyslexie" onClick={page.basculerDyslexie} />
        </div>
      </div>
    </section>
  )
}

function Donnees({ page, tel }: { page: Page; tel: boolean }) {
  const id = tel ? "g-donnees-tel" : "g-donnees"
  return (
    <section className="regl-bloc" aria-labelledby={id}>
      <h2 id={id}>VOS DONNÉES</h2>
      <p className="donnees-r">{page.connecte ? "Vos questions sont gardées sur votre compte. Vos formations sauvegardées et vos réglages sont stockés sur votre appareil." : "Vos questions, vos formations sauvegardées et vos réglages sont stockés sur votre appareil."}</p>
      <div className="resume-actions" style={{ marginTop: "2px" }}>
        <button className="btn-r" type="button" onClick={page.effacerHistorique}>
          <IcoCorbeille />
          Effacer l&apos;historique des questions
        </button>
        <button className="btn-r fort" type="button" onClick={page.ouvrirConfirmation}>
          <IcoCorbeille />
          Tout effacer sur cet appareil
        </button>
      </div>
    </section>
  )
}

/**
 * Écrans Reg-1 (connecté) et 19.24 (sans compte, décision D19), repris tels qu'avant #148 (4535bb1^1) pour la V3 : Matteo
 * a confirmé le 05/11 que #148 avait changé la page par erreur (ordre 2026-11-06-1826, b, demande 2). Le compte vit dans
 * Mon compte ; sans compte, l'appareil se vide ici. Logique gardée de #148 et de la suite : l'entrée dans le parcours par
 * un vrai chargement (entrerParcours, politique de Stripe).
 */
function VotreCompte({ connecte }: { connecte: boolean }) {
  const [vide, setVide] = useState(false)
  // L'adresse n'existe pas au rendu serveur : elle se lit au montage.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (new URLSearchParams(window.location.search).has("vide")) setVide(true)
  }, [])
  return (
    <section className="regl-bloc" aria-labelledby="g-compte">
      <h2 id="g-compte">VOTRE COMPTE</h2>
      <div className="regl-carte">
        {connecte ? (
          <Link className="regl-ligne lien" href="/compte">
            <span>
              <b>Mon compte</b>
              <small>Vos informations, votre abonnement, vos données.</small>
            </span>
            <IcoSuite />
          </Link>
        ) : (
          <a
            className="regl-ligne lien"
            href="/connexion?retour=%2Freglages"
            onClick={(e) => {
              e.preventDefault()
              entrerParcours(e.currentTarget.getAttribute("href") ?? "/connexion")
            }}
          >
            <span>
              <b>Se connecter</b>
              <small>Ou créer un compte gratuit.</small>
            </span>
            <IcoSuite />
          </a>
        )}
        {!connecte && !vide && (
          <div className="regl-ligne">
            <span>
              <b>Effacer cet appareil</b>
              <small>Votre question et vos formations gardées ici.</small>
            </span>
            <button
              type="button"
              className="co-l"
              onClick={() => {
                // Même effacement que viderCetAppareil, avec l'adresse d'avant #148 qui porte le message.
                effacerTout()
                window.location.assign("/reglages?vide=1")
              }}
              style={{ padding: "0", border: "0", background: "none", color: "#A92409", font: "inherit", fontSize: "15px", fontWeight: "600", textDecoration: "underline", cursor: "pointer" }}
            >
              Effacer
            </button>
          </div>
        )}
        {!connecte && vide && (
          <div className="regl-ligne">
            <span>
              <b>Cet appareil est vide</b>
              <small>Il ne garde plus rien.</small>
            </span>
          </div>
        )}
      </div>
    </section>
  )
}

function APropos({ tel }: { tel: boolean }) {
  const id = tel ? "g-propos-tel" : "g-propos"
  const reportee = (titre: string) => (
    <span className="regl-ligne lien" aria-disabled="true">
      <span>
        <b>{titre}</b>
      </span>
      <IcoSuite />
    </span>
  )
  return (
    <section className="regl-bloc" aria-labelledby={id}>
      <h2 id={id}>À PROPOS</h2>
      <div className="regl-carte">
        {reportee("Comment Claire répond ?")}
        {/* Pièce D (ordre 2026-11-09-1455) : la confidentialité et les trois autres pages légales existent ; les mentions légales doivent
            rester facilement accessibles (LCEN, art. 1-1), et c'est ici que le site les liste. */}
        {LIENS_LEGAUX.map(([titre, href]) => (
          <Link key={href} className="regl-ligne lien" href={href}>
            <span>
              <b>{titre}</b>
            </span>
            <IcoSuite />
          </Link>
        ))}
        <Link className="regl-ligne lien" href="/accessibilite">
          <span>
            <b>Accessibilité</b>
          </span>
          <IcoSuite />
        </Link>
      </div>
    </section>
  )
}

/** Confirmation de « Tout effacer » : fenêtre au centre (ordinateur) ou feuille du bas (téléphone), écran 9.2. */
function Confirmation({ page, tel }: { page: Page; tel: boolean }) {
  const annuler = useRef<HTMLButtonElement>(null)
  const boite = useRef<HTMLDivElement>(null)
  // Fermer change à chaque rendu (objet page recréé) : lu par une référence, l'effet ne tourne qu'à l'ouverture.
  const fermer = useRef(page.fermerConfirmation)
  useEffect(() => {
    fermer.current = page.fermerConfirmation
  })
  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    annuler.current?.focus()
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermer.current()
      if (e.key !== "Tab" || !boite.current) return
      const f = [...boite.current.querySelectorAll<HTMLElement>("button")]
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
  const titre = tel ? "eff-titre-tel" : "eff-titre"
  const texte = tel ? "eff-texte-tel" : "eff-texte"
  return (
    <>
      <div className="voile" aria-hidden="true" style={{ zIndex: "5" }} onClick={page.fermerConfirmation} />
      {/* div et non aside comme dans l'atelier : axe refuse un rôle de dialogue sur aside (aria-allowed-role, mesuré le 16/10). */}
      <div
        ref={boite}
        className="signal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titre}
        aria-describedby={texte}
        style={
          tel
            ? { left: "8px", right: "8px", bottom: "8px", borderRadius: "30px", padding: "18px 20px 22px", zIndex: "6" }
            : { left: "50%", top: "50%", width: "500px", transform: "translate(-50%, -50%)", borderRadius: "24px", padding: "22px 26px 24px", boxShadow: "0 30px 80px -20px rgba(5,14,9,.55)", zIndex: "6" }
        }
      >
        {tel && <div aria-hidden="true" style={{ alignSelf: "center", width: "38px", height: "5px", borderRadius: "9px", background: "#DAD5C6", margin: "-6px 0 -4px" }} />}
        <div className="signal-tete">
          <h3 id={titre}>Tout effacer sur cet appareil ?</h3>
          <button className="ico" type="button" aria-label="Fermer" style={{ width: "44px", height: "44px", color: "#1F3D2B", marginRight: "-8px" }} onClick={page.fermerConfirmation}>
            <IcoFermer />
          </button>
        </div>
        <p className="signal-sous" id={texte}>
          {page.phrase}
        </p>
        <div className="signal-pied">
          <button ref={annuler} className="btn-sig annuler" type="button" onClick={page.fermerConfirmation}>
            Annuler
          </button>
          <button className="btn-sig envoyer-sig" type="button" onClick={page.toutEffacer}>
            Tout effacer
          </button>
        </div>
      </div>
    </>
  )
}

/** Confirmation « Historique effacé. » avec Annuler, en position absolue comme le toast d'Échéances. */
function Toast({ page, style }: { page: Page; style: React.CSSProperties }) {
  return (
    <div role="status" style={style}>
      {page.historiqueEfface && (
        <p className="toast" style={{ margin: "0" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12l5 5 9-10" />
          </svg>
          Historique effacé.
          {/* Connecté, le serveur a déjà effacé : Annuler ne rendrait que l'appareil, et ferait croire à un retour. */}
          {!page.connecte && (
            <button className="annuler-t" type="button" onClick={page.annulerEffacement}>
              Annuler
            </button>
          )}
        </p>
      )}
    </div>
  )
}

// ---------- Ordinateur ----------

function PageOrdi({ page }: { page: Page }) {
  // V3 : l'aspect d'avant #148 (décision 12 de Matteo). Droits connus (comptes ouverts) : Lecture | Votre compte et
  // À propos ; droits inconnus ou en panne : la page d'avant les comptes.
  const { moi } = useDroits()
  const avant148 = moi !== null
  const ref = useRef<HTMLDivElement>(null)
  const fondus = useFondus(ref)
  return (
    <>
      <main id="main" tabIndex={-1} data-vt-logo="" inert={page.confirmer} style={{ position: "relative", outline: "none", flex: "1", minWidth: "0", display: "flex", flexDirection: "column" }}>
        <section className="poss" aria-labelledby="regl-titre" style={{ gap: "24px" }}>
          <div ref={ref} className="ech-page regl-defile" style={{ position: "absolute", inset: "0", overflowY: "auto", scrollbarWidth: "none", padding: "30px 30px 24px", display: "flex", flexDirection: "column", gap: "24px" }}>
            <div className="poss-tete">
              <div>
                <TitrePage id="regl-titre">Réglages</TitrePage>
              </div>
            </div>
            <div className="regl-grille">
              <div className="regl-col">
                {!avant148 && <Vous page={page} tel={false} />}
                <Lecture page={page} tel={false} />
              </div>
              <div className="regl-col">
                {avant148 ? <VotreCompte connecte={moi.connecte} /> : <Donnees page={page} tel={false} />}
                <APropos tel={false} />
              </div>
            </div>
          </div>
          {fondus.haut && <div aria-hidden="true" data-fondu="haut" style={FONDU_HAUT} />}
          {fondus.bas && <div aria-hidden="true" data-fondu="bas" style={FONDU_BAS} />}
        </section>
        <Toast page={page} style={{ position: "absolute", left: "0", right: "0", bottom: "24px", display: "flex", justifyContent: "center", zIndex: "5", pointerEvents: page.historiqueEfface ? "auto" : "none" }} />
      </main>
      {page.confirmer && <Confirmation page={page} tel={false} />}
    </>
  )
}

// ---------- Téléphone ----------

function PageTel({ page }: { page: Page }) {
  const { ouvrirMenu } = useCoquille()
  const ref = useRef<HTMLDivElement>(null)
  const fondus = useFondus(ref)
  return (
    <>
      <main id="main-tel" tabIndex={-1} inert={page.confirmer} className="lecture" aria-labelledby="regl-titre-tel" style={{ outline: "none", borderRadius: "30px" }}>
        <div style={{ flex: "none", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", padding: "0 6px", borderBottom: "1px solid #EDE8DC", position: "relative", zIndex: "3", background: "#FBF9F3" }}>
          <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#1F3D2B" }} onClick={ouvrirMenu}>
            <IcoMenuSigne />
          </button>
          <h1 id="regl-titre-tel" style={{ margin: "0", flex: "1", minWidth: "0", textAlign: "center", fontSize: "15px", fontWeight: "700" }}>
            Réglages
          </h1>
          <span aria-hidden="true" style={{ width: "44px", height: "44px", flex: "none" }} />
        </div>
        <div style={{ flex: "1", minHeight: "0", overflow: "hidden", position: "relative" }}>
          <div ref={ref} className="ech-page regl-defile" style={{ position: "absolute", inset: "0", overflowY: "auto", scrollbarWidth: "none", padding: "18px 16px 24px", display: "flex", flexDirection: "column", gap: "24px" }}>
            <Vous page={page} tel />
            <Lecture page={page} tel />
            <Donnees page={page} tel />
            <APropos tel />
          </div>
          {fondus.haut && <div aria-hidden="true" data-fondu="haut" style={FONDU_HAUT} />}
          {fondus.bas && <div aria-hidden="true" data-fondu="bas" style={FONDU_BAS} />}
        </div>
      </main>
      <Toast page={page} style={{ position: "absolute", left: "8px", right: "8px", bottom: "30px", display: "flex", justifyContent: "center", zIndex: "5", pointerEvents: page.historiqueEfface ? "auto" : "none" }} />
      {page.confirmer && <Confirmation page={page} tel />}
    </>
  )
}

function Contenu({ vue }: { vue: "ordi" | "tel" }): ReactNode {
  const page = usePage()
  return vue === "ordi" ? <PageOrdi page={page} /> : <PageTel page={page} />
}

/** La V3 à l'ordinateur ; le téléphone reste celui de main tant qu'il n'est pas porté (BACKLOG). */
export function Reglages() {
  return (
    <Coquille
      ecran="reglages"
      ordi={<Contenu vue="ordi" />}
      tel={<Contenu vue="tel" />}
      styleTel={{ position: "relative", overflow: "hidden", background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", gap: "8px" }}
    />
  )
}
