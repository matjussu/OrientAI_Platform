"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react"

import { A11ySettings } from "@/components/a11y/A11ySettings"

import { BarreLaterale } from "./BarreLaterale"
import { MenuTelephone } from "./MenuTelephone"
import { IcoMenu, IcoReplier } from "./icones"

/**
 * Coquille de la refonte Clairière (lot 0). Elle remplace AppShell : barre latérale à l'ordinateur,
 * feuille du bas verte au téléphone, page qui recule quand le menu s'ouvre (écrans 1.1, 1.2, 1.4, 1.5).
 *
 * Les deux mises en page sont rendues et l'une est masquée par coquille.css au seuil de 768 px. Ce seuil
 * n'est pas dans l'atelier (il ne donne que 1280 et 390 px) : il est repris de fb1ca08
 * (src/components/app-shell/AppShell.tsx:34).
 *
 * Réglages : le panneau A11ySettings de fb1ca08 reste ouvert par la roue jusqu'au lot 3 (page Réglages).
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
  const [reglages, setReglages] = useState(false)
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
  const ouvrirReglages = useCallback(() => {
    setMenuSortie(false)
    setMenuOuvert(false)
    setReglages(true)
  }, [])

  const valeur = useMemo(
    () => ({ menuOuvert, ouvrirMenu, fermerMenu, menuSortie, finSortieMenu, repliee, basculerRepli, ouvrirReglages, aujourdhui }),
    [menuOuvert, ouvrirMenu, fermerMenu, menuSortie, finSortieMenu, repliee, basculerRepli, ouvrirReglages, aujourdhui],
  )

  return (
    <Contexte.Provider value={valeur}>
      {children}
      <A11ySettings open={reglages} onOpenChange={setReglages} />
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
  const { menuOuvert, repliee } = useCoquille()
  return (
    <>
      <div className="cq-ordi" style={{ width: "100%", height: "100dvh", background: "#F4F1E8", padding: "12px", display: "flex", gap: "12px", fontFamily: POLICE, color: "#1F3D2B" }}>
        {!repliee && <BarreLaterale />}
        {ordi}
      </div>

      <div
        className="cq-tel"
        style={
          menuOuvert
            ? { width: "100%", height: "100dvh", position: "relative", overflow: "hidden", background: "#0F1F16", fontFamily: POLICE, color: "#1F3D2B" }
            : { width: "100%", height: "100dvh", fontFamily: POLICE, color: "#1F3D2B" }
        }
      >
        {/* Écran 1.4 : la page recule (réduite à .93, décalée de 22 px, coins de 34 px) derrière la feuille. */}
        <div
          data-page-recul=""
          aria-hidden={menuOuvert || undefined}
          inert={menuOuvert}
          style={
            menuOuvert
              ? { position: "absolute", left: "0", top: "0", width: "100%", height: "100%", ...styleTel, borderRadius: "34px", transform: "translateY(22px) scale(.93)", transformOrigin: "top center", overflow: "hidden" }
              : { width: "100%", height: "100%", ...styleTel }
          }
        >
          {tel}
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

function CoquilleAncienneCorps({ titre, children }: { titre: string; children: ReactNode }) {
  const { menuOuvert, repliee, ouvrirMenu, basculerRepli } = useCoquille()
  return (
    <div className={menuOuvert ? "cq-u cq-menu-ouvert" : "cq-u"}>
      {!repliee && <BarreLaterale classe="cq-u-barre" />}
      <div className="cq-u-page" data-page-recul="" aria-hidden={menuOuvert || undefined} inert={menuOuvert}>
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
      </div>
      {menuOuvert && <MenuTelephone />}
    </div>
  )
}
