"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react"

import Link from "next/link"
import { useRouter } from "next/navigation"

import { avecStyleV3 } from "@/lib/clairiere/maquette"
import { DUREES } from "@/lib/clairiere/mouvement"
import { auPartageDuContenu } from "@/lib/clairiere/scene"
import "@/styles/clairiere/reglages.css"
// Style V3 (accueil retenu) et base commune (ordre 2026-11-06-1603, C) : tout y est sous [data-version="3"], une page
// sans `version` n'en est pas touchée.
import "@/styles/clairiere/accueil-versions.css"
import "@/styles/clairiere/base-v3.css"

import { BarreLaterale } from "./BarreLaterale"
import { MenuTelephone } from "./MenuTelephone"
import { PlaceRepli } from "./PlaceRepli"
import { IcoMenu } from "./icones"
import { ViewTransition } from "./ViewTransition"

/**
 * Coquille de la refonte Clairière (lot 0). Elle remplace AppShell : barre latérale à l'ordinateur,
 * feuille du bas verte au téléphone (écrans 1.1, 1.2, 1.4, 1.5).
 *
 * Téléphone, retours de Matteo du 16/10 (ordre 2026-10-16-2115) : la page va bord à bord (plus de cadre crème de 8 px
 * ni de coins arrondis autour d'elle, coquille.css) et ne recule plus derrière le menu ou la fiche (échelle 0,93 et coins
 * de 34 px de l'atelier, « page qui recule avec un liseré gris », iphone-3.jpg) : elle reste en place sous le voile, qui
 * l'assombrit.
 *
 * Les deux mises en page sont rendues et l'une est masquée par coquille.css au seuil de 768 px. Ce seuil
 * n'est pas dans l'atelier (il ne donne que 1280 et 390 px) : il est repris de fb1ca08
 * (src/components/app-shell/AppShell.tsx:34).
 *
 * Réglages : la roue et la carte de compte mènent à la page /reglages (lot 3, sous-lot 3b) ; le panneau A11ySettings
 * de fb1ca08 est retiré.
 */
interface ContexteCoquille {
  menuOuvert: boolean
  ouvrirMenu: () => void
  /** Lance la sortie du menu (charte du mouvement) ; il est démonté par finSortieMenu à la fin de l'animation. */
  fermerMenu: () => void
  /** Sortie du menu en cours : le menu est encore monté, il joue son animation de sortie. */
  menuSortie: boolean
  finSortieMenu: () => void
  repliee: boolean
  basculerRepli: () => void
  ouvrirReglages: () => void
  /** Jour local, lu au montage (la vérification le fixe par l'horloge de Playwright). */
  aujourdhui: Date
  /** Une feuille couvre la page du téléphone (le menu, ou la fiche formation) : la page est inerte sous le voile. */
  pageEnRecul: boolean
  /** La fiche formation du téléphone signale son ouverture et sa fermeture (HoteFiche). */
  poserFicheTel: (ouverte: boolean) => void
  /** Maquette de l'accueil au style récent (ordre 2026-11-05-1950), absente partout ailleurs. */
  recent?: boolean
  /** Version de la maquette (avenant de l'ordre 1950, Matteo 14461) : 1, 2 ou 3. */
  version?: 1 | 2 | 3
  /** Fond du bloc du haut de la V3 (ordre 2026-11-05-2015) : 1 à 10, puis 11 à 15 ouverts (avenant, Matteo 14477). */
  fond?: number
}

const Contexte = createContext<ContexteCoquille | null>(null)

export function useCoquille(): ContexteCoquille {
  const c = useContext(Contexte)
  if (!c) throw new Error("useCoquille hors de <Coquille>")
  return c
}

const POLICE = "'Atkinson Hyperlegible Next', system-ui, sans-serif"

interface Props {
  /** Contenu à droite de la barre latérale (ordinateur). */
  ordi: ReactNode
  /** Page entière du téléphone. */
  tel: ReactNode
  /** Conteneur de la page du téléphone (l'atelier le varie : 1.1 en ligne, 5.1 en colonne). */
  styleTel?: CSSProperties
  /** Maquette de l'accueil au style récent (ordre 2026-11-05-1950) : version 1, 2 ou 3. */
  version?: 1 | 2 | 3
  /** Fond du bloc du haut de la V3 (ordre 2026-11-05-2015) : 1 à 10, puis 11 à 15 ouverts (avenant, Matteo 14477). */
  fond?: number
  /**
   * Écran porté au style de la V3 par la base commune (ordre 2026-11-06-1603, C) : son nom (« echeances »...). Avec
   * `version={3}`, les variables de main prennent les valeurs de la V3 dans la zone de contenu (base-v3.css). L'accueil
   * ne le passe pas.
   */
  ecran?: string
}

function Fournisseur({ children, version, fond }: { children: ReactNode; version?: 1 | 2 | 3; fond?: number }) {
  const recent = Boolean(version)
  const [menuOuvert, setMenuOuvert] = useState(false)
  const [menuSortie, setMenuSortie] = useState(false)
  const [repliee, setRepliee] = useState(false)
  const [ficheTel, setFicheTel] = useState(false)
  const pageEnRecul = menuOuvert || ficheTel
  // Lu une fois au montage : le rendu serveur et le client peuvent différer d'un jour autour de minuit, sans autre
  // effet qu'un avertissement d'hydratation (les jalons de démo sont tous en 2027).
  const [aujourdhui] = useState(() => new Date())

  // Marqueur d'hydratation : la vérification attend que la coquille réponde aux gestes avant de cliquer
  // (premier passage après démarrage du serveur : clic sur « Menu » perdu avant l'hydratation, 15/10).
  useEffect(() => {
    document.documentElement.dataset.coquille = "prete"
  }, [])

  // Maquette V3 (vague 1 de l'ordre 2026-11-06-1603) : un clic sur un lien interne garde ?style=recent3, sinon l'écran
  // suivant repasse à main. Écoute en capture sur la fenêtre, avant React et Link ; rien hors de la V3.
  const routeur = useRouter()
  useEffect(() => {
    if (version !== 3) return
    const clic = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.("a[href]")
      const href = a?.getAttribute("href")
      if (!a || !href || a.getAttribute("target") === "_blank") return
      const cible = avecStyleV3(href)
      if (cible === href) return
      // preventDefault seul : les onClick des liens jouent encore, et Link, qui voit l'événement empêché, ne navigue pas
      // (next/dist/client/app-dir/link.js, test de defaultPrevented, relu le 06/11).
      e.preventDefault()
      routeur.push(cible)
    }
    window.addEventListener("click", clic, true)
    return () => window.removeEventListener("click", clic, true)
  }, [version, routeur])

  const ouvrirMenu = useCallback(() => {
    setMenuSortie(false)
    setMenuOuvert(true)
  }, [])
  const fermerMenu = useCallback(() => setMenuSortie(true), [])
  const finSortieMenu = useCallback(() => {
    setMenuSortie(false)
    setMenuOuvert(false)
  }, [])
  // Barre latérale de l'ordinateur repliée ou dépliée (étape 2b-a) : la colonne s'anime en largeur et la page se remet
  // en page à chaque image, sans rien basculer à la fin (coquille.css, « Barre latérale de l'ordinateur »).
  // html[data-scene-barre] dure le temps du mouvement : les entrées de la mini-barre ne jouent que sur un geste, jamais
  // au montage d'une page, et les harnais y lisent la fin du mouvement.
  const repliCourant = useRef(false)
  const finScene = useRef<() => void>(() => {})
  const basculerRepli = useCallback(() => {
    const suivant = !repliCourant.current
    repliCourant.current = suivant
    const html = document.documentElement
    html.dataset.sceneBarre = suivant ? "replier" : "deplier"
    // Fin de la scène : à la fin de la transition de largeur de la colonne (un minuteur partait au clic, une image avant
    // la transition, et la colonne mesurait encore 0,09 px à la fin annoncée : conformité 2.4 du 17/10). Minuteur de
    // secours (mouvement réduit : pas de transition), --lent compris (mouvement.css).
    finScene.current()
    const colonne = document.querySelector<HTMLElement>(".cq-barre")
    const lent = Number.parseFloat(getComputedStyle(html).getPropertyValue("--lent")) || 1
    const fin = () => {
      window.clearTimeout(secours)
      colonne?.removeEventListener("transitionend", surFin)
      finScene.current = () => {}
      delete html.dataset.sceneBarre
    }
    const surFin = (e: TransitionEvent) => {
      if (e.target === colonne && e.propertyName === "width") fin()
    }
    colonne?.addEventListener("transitionend", surFin)
    const secours = window.setTimeout(fin, DUREES.ample * lent + 200)
    finScene.current = () => {
      window.clearTimeout(secours)
      colonne?.removeEventListener("transitionend", surFin)
    }
    setRepliee(suivant)
  }, [])
  const router = useRouter()
  const ouvrirReglages = useCallback(() => {
    setMenuSortie(false)
    setMenuOuvert(false)
    router.push("/reglages")
  }, [router])

  const valeur = useMemo(
    () => ({ menuOuvert, ouvrirMenu, fermerMenu, menuSortie, finSortieMenu, repliee, basculerRepli, ouvrirReglages, aujourdhui, pageEnRecul, poserFicheTel: setFicheTel, recent, version, fond }),
    [menuOuvert, ouvrirMenu, fermerMenu, menuSortie, finSortieMenu, repliee, basculerRepli, ouvrirReglages, aujourdhui, pageEnRecul, recent, version, fond],
  )

  return (
    <Contexte.Provider value={valeur}>
      {children}
    </Contexte.Provider>
  )
}

export function Coquille(props: Props) {
  return (
    <Fournisseur version={props.version} fond={props.fond}>
      <CoquilleAtelier {...props} />
    </Fournisseur>
  )
}

function CoquilleAtelier({ ordi, tel, version, ecran, styleTel = { background: "#F4F1E8", padding: "8px", display: "flex" } }: Props) {
  const { menuOuvert, repliee, pageEnRecul } = useCoquille()
  return (
    <>
      <div className="cq-ordi" data-recent={version === 1 || undefined} data-version={version} data-ecran={(version && ecran) || undefined} style={{ width: "100%", height: "100dvh", background: "#F4F1E8", padding: "12px", display: "flex", gap: "12px", fontFamily: POLICE, color: "#1F3D2B" }}>
        <ColonneBarre repliee={repliee} />
        <SymboleReplie repliee={repliee} />
        {/* Zone de contenu nommée : transitions entre pages (src/lib/clairiere/scene.ts). Aucun élément ajouté ; seule une
            navigation (paire de part et d'autre) l'anime, jamais une mise à jour dans la page (default « none »). */}
        <ViewTransition name="contenu-ordi" share="vt-contenu" default="none" onShare={auPartageDuContenu}>{ordi}</ViewTransition>
      </div>

      <div className="cq-tel" style={{ width: "100%", height: "100dvh", position: "relative", overflow: "hidden", fontFamily: POLICE, color: "#1F3D2B" }}>
        <div data-page-tel="" aria-hidden={pageEnRecul || undefined} inert={pageEnRecul} style={{ width: "100%", height: "100%", ...styleTel }}>
          <ViewTransition name="contenu-tel" share="vt-contenu" default="none" onShare={auPartageDuContenu}>{tel}</ViewTransition>
        </div>
        {menuOuvert && <MenuTelephone />}
      </div>
    </>
  )
}

/**
 * Colonne de la barre latérale (étape 2b-a) : montée en permanence, refermée en largeur quand la barre est repliée puis
 * masquée (visibility : rien n'y reste atteignable au clavier), pour que le mouvement ait ses deux états et que la barre
 * garde le sien (défilement, recherche) d'un repli à l'autre.
 */
function ColonneBarre({ repliee, classe }: { repliee: boolean; classe?: string }) {
  return (
    <div className={classe ? `cq-barre ${classe}` : "cq-barre"} data-repliee={repliee || undefined}>
      <BarreLaterale />
    </div>
  )
}

/**
 * Symbole de Clairière barre repliée (retour de Matteo du 17/10, 13002) : un seul, posé par la coquille au pixel du
 * symbole du lockup de la barre ouverte, pour qu'il ne bouge ni au repli ni d'une page à l'autre. Il ne voyage pas avec
 * la page qui glisse ; il passe en fondu avec celui de la barre, au même endroit (coquille.css, « Symbole commun »).
 * Les mini-barres des pages lui gardent sa place (.logo-place). Deux teintes : sombre sur le héros de l'accueil.
 */
function SymboleReplie({ repliee }: { repliee: boolean }) {
  const { recent, version } = useCoquille()
  const dossier = recent ? "/clairiere/maquette/symbole-variante" : "/clairiere/symbole"
  return (
    <Link className="logo-coin" href="/" aria-label="Clairière, accueil" data-visible={repliee || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- logo officiel servi tel quel, tailles de l'atelier */}
      <img className="logo-coin-sombre" src={version === 2 ? `${dossier}-jaune.svg` : `${dossier}-sombre.svg`} alt="" width={27} height={27} />
      {/* eslint-disable-next-line @next/next/no-img-element -- logo officiel servi tel quel, tailles de l'atelier */}
      <img className="logo-coin-clair" src={`${dossier}-clair.svg`} alt="" width={27} height={27} />
    </Link>
  )
}

/**
 * Ancien contenu de fb1ca08 (conversation, pages pas encore refaites) dans la nouvelle coquille, en une seule
 * arborescence : il porte de l'état et des identifiants, il ne peut pas être rendu deux fois. Mise en page par
 * coquille.css (aucun écran de l'atelier ne montre ce cas) ; .ancien lui rend preflight et l'ancienne base.
 */
export function CoquilleAncienne({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <Fournisseur>
      <CoquilleAncienneCorps titre={titre}>{children}</CoquilleAncienneCorps>
    </Fournisseur>
  )
}

/** Largeur du téléphone (seuil de coquille.css, 768 px), suivie au redimensionnement ; ordinateur au rendu serveur. */
const TELEPHONE = "(max-width: 767.98px)"
function useTelephone() {
  return useSyncExternalStore(
    (rappel) => {
      const m = window.matchMedia(TELEPHONE)
      m.addEventListener("change", rappel)
      return () => m.removeEventListener("change", rappel)
    },
    () => window.matchMedia(TELEPHONE).matches,
    () => false,
  )
}

function CoquilleAncienneCorps({ titre, children }: { titre: string; children: ReactNode }) {
  const telephone = useTelephone()
  const { menuOuvert, repliee, ouvrirMenu, basculerRepli } = useCoquille()
  return (
    <div className={menuOuvert ? "cq-u cq-menu-ouvert" : "cq-u"}>
      <ColonneBarre repliee={repliee} classe="cq-u-barre" />
      <SymboleReplie repliee={repliee} />
      <div className="cq-u-page" data-page-tel="" aria-hidden={menuOuvert || undefined} inert={menuOuvert}>
        {/* Contenu nommé comme celui de la coquille neuve (scene.ts) : la transition joue aussi vers et depuis ces pages.
            Une seule arborescence aux deux tailles : le nom suit la largeur, pour s'apparier à contenu-ordi ou contenu-tel. */}
        <ViewTransition name={telephone ? "contenu-tel" : "contenu-ordi"} share="vt-contenu" default="none" onShare={auPartageDuContenu}>
        <main id="main" tabIndex={-1} className="lecture cq-u-main" style={{ outline: "none" }}>
          <div className="lecture-tete cq-u-ordi-tete">
            <PlaceRepli repliee={repliee} onAfficher={basculerRepli} variante="docs" />
            <h2>{titre}</h2>
          </div>
          <div className="cq-u-tete-tel">
            <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#1F3D2B" }} onClick={ouvrirMenu}>
              <IcoMenu />
            </button>
            <h2>{titre}</h2>
            <span aria-hidden="true" style={{ width: "44px", height: "44px", flex: "none" }} />
          </div>
          <div className="cq-u-corps ancien">{children}</div>
        </main>
        </ViewTransition>
      </div>
      {menuOuvert && <MenuTelephone />}
    </div>
  )
}
