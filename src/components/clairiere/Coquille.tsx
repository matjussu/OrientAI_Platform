"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react"

import { useRouter } from "next/navigation"

import { auPartageDuContenu } from "@/lib/clairiere/scene"
import "@/styles/clairiere/reglages.css"

import { BarreLaterale } from "./BarreLaterale"
import { MenuTelephone } from "./MenuTelephone"
import { IcoMenu, IcoReplier } from "./icones"
import { ViewTransition } from "./ViewTransition"

/**
 * Coquille de la refonte Clairière (lot 0). Elle remplace AppShell : barre latérale à l'ordinateur,
 * feuille du bas verte au téléphone, page qui recule quand le menu s'ouvre (écrans 1.1, 1.2, 1.4, 1.5).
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
  /** La page du téléphone recule derrière une feuille : le menu, ou la fiche formation (atelier 1.4 et 2.4, même recul). */
  pageEnRecul: boolean
  /** La fiche formation du téléphone signale son ouverture et sa fermeture (HoteFiche). */
  poserFicheTel: (ouverte: boolean) => void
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
}

function Fournisseur({ children }: { children: ReactNode }) {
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

  const ouvrirMenu = useCallback(() => {
    setMenuSortie(false)
    setMenuOuvert(true)
  }, [])
  const fermerMenu = useCallback(() => setMenuSortie(true), [])
  const finSortieMenu = useCallback(() => {
    setMenuSortie(false)
    setMenuOuvert(false)
  }, [])
  const basculerRepli = useCallback(() => setRepliee((r) => !r), [])
  const router = useRouter()
  const ouvrirReglages = useCallback(() => {
    setMenuSortie(false)
    setMenuOuvert(false)
    router.push("/reglages")
  }, [router])

  const valeur = useMemo(
    () => ({ menuOuvert, ouvrirMenu, fermerMenu, menuSortie, finSortieMenu, repliee, basculerRepli, ouvrirReglages, aujourdhui, pageEnRecul, poserFicheTel: setFicheTel }),
    [menuOuvert, ouvrirMenu, fermerMenu, menuSortie, finSortieMenu, repliee, basculerRepli, ouvrirReglages, aujourdhui, pageEnRecul],
  )

  return (
    <Contexte.Provider value={valeur}>
      {children}
    </Contexte.Provider>
  )
}

export function Coquille(props: Props) {
  return (
    <Fournisseur>
      <CoquilleAtelier {...props} />
    </Fournisseur>
  )
}

function CoquilleAtelier({ ordi, tel, styleTel = { background: "#F4F1E8", padding: "8px", display: "flex" } }: Props) {
  const { menuOuvert, repliee, pageEnRecul } = useCoquille()
  return (
    <>
      <div className="cq-ordi" style={{ width: "100%", height: "100dvh", background: "#F4F1E8", padding: "12px", display: "flex", gap: "12px", fontFamily: POLICE, color: "#1F3D2B" }}>
        {!repliee && <BarreLaterale />}
        {/* Zone de contenu nommée : transitions entre pages (src/lib/clairiere/scene.ts). Aucun élément ajouté ; seule une
            navigation (paire de part et d'autre) l'anime, jamais une mise à jour dans la page (default « none »). */}
        <ViewTransition name="contenu-ordi" share="vt-contenu" default="none" onShare={auPartageDuContenu}>{ordi}</ViewTransition>
      </div>

      <div
        className="cq-tel"
        style={
          pageEnRecul
            ? { width: "100%", height: "100dvh", position: "relative", overflow: "hidden", background: "#0F1F16", fontFamily: POLICE, color: "#1F3D2B" }
            : { width: "100%", height: "100dvh", fontFamily: POLICE, color: "#1F3D2B" }
        }
      >
        {/* Écrans 1.4 et 2.4 : la page recule (réduite à .93, décalée de 22 px, coins de 34 px) derrière la feuille. */}
        <div
          data-page-recul=""
          aria-hidden={pageEnRecul || undefined}
          inert={pageEnRecul}
          style={
            pageEnRecul
              ? { position: "absolute", left: "0", top: "0", width: "100%", height: "100%", ...styleTel, borderRadius: "34px", transform: "translateY(22px) scale(.93)", transformOrigin: "top center", overflow: "hidden" }
              : { width: "100%", height: "100%", ...styleTel }
          }
        >
          <ViewTransition name="contenu-tel" share="vt-contenu" default="none" onShare={auPartageDuContenu}>{tel}</ViewTransition>
        </div>
        {menuOuvert && <MenuTelephone />}
      </div>
    </>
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
      {!repliee && <BarreLaterale classe="cq-u-barre" />}
      <div className="cq-u-page" data-page-recul="" aria-hidden={menuOuvert || undefined} inert={menuOuvert}>
        {/* Contenu nommé comme celui de la coquille neuve (scene.ts) : la transition joue aussi vers et depuis ces pages.
            Une seule arborescence aux deux tailles : le nom suit la largeur, pour s'apparier à contenu-ordi ou contenu-tel. */}
        <ViewTransition name={telephone ? "contenu-tel" : "contenu-ordi"} share="vt-contenu" default="none" onShare={auPartageDuContenu}>
        <main id="main" tabIndex={-1} className="lecture cq-u-main" style={{ outline: "none" }}>
          <div className="lecture-tete cq-u-ordi-tete">
            {repliee && (
              <button className="ico" type="button" aria-label="Afficher le menu" onClick={basculerRepli}>
                <IcoReplier />
              </button>
            )}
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
