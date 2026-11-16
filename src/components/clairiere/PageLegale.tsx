"use client"

import "@/styles/clairiere/legal.css"

import { useEffect } from "react"

import { Coquille, useCoquille } from "./Coquille"

import { IcoMenuSigne } from "./SigneReponse"
import { TitrePage } from "./TitrePage"

/**
 * Les pages légales (ordre 2026-11-09-1455, pièce D) : conditions d'utilisation, conditions de vente, politique de confidentialité,
 * mentions légales. Le gabarit de Réglages (coquille V3, titre de page, défilement dans le cadre ; au téléphone, l'en-tête avec le menu).
 * Le texte arrive déjà rendu par le serveur (src/lib/legal/markdown.ts, qui échappe tout) : aucun HTML venu d'ailleurs.
 */
/**
 * `/confidentialite#section-4` (« En savoir plus » de Mon compte, décision de Matteo 15229) : le texte est rendu deux fois, l'ancre est donc
 * un `data-ancre` (markdown.ts) et non un `id`. On défile jusqu'à la copie visible, dans son cadre de défilement. Sans JavaScript, la page
 * s'ouvre en haut : rien n'est caché.
 */
export function allerALAncre(): boolean {
  const ancre = decodeURIComponent(window.location.hash.slice(1))
  if (!/^section-\d+$/.test(ancre)) return false
  const cible = [...document.querySelectorAll<HTMLElement>(`[data-ancre="${ancre}"]`)].find((e) => e.getClientRects().length > 0)
  cible?.scrollIntoView({ block: "start" })
  return Boolean(cible)
}

export function PageLegale({ titre, html, version, ecran }: { titre: string; html: string; version: string; ecran: string }) {
  useEffect(() => {
    // La coquille peut monter sa mise en page après le premier rendu : un essai par image, une seconde au plus.
    if (!/^#section-\d+$/.test(window.location.hash)) return
    let essais = 0
    let image = 0
    const essayer = () => {
      if (!allerALAncre() && ++essais < 60) image = requestAnimationFrame(essayer)
    }
    essayer()
    const auChangement = () => allerALAncre()
    window.addEventListener("hashchange", auChangement)
    return () => {
      cancelAnimationFrame(image)
      window.removeEventListener("hashchange", auChangement)
    }
  }, [])
  return (
    <Coquille
      ecran={ecran}
      ordi={<Ordi titre={titre} html={html} version={version} />}
      tel={<Tel titre={titre} html={html} version={version} />}
      styleTel={{ position: "relative", overflow: "hidden", background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", gap: "8px" }}
    />
  )
}

type Texte = { titre: string; html: string; version: string }

/** Pas de ligne « Version » à l'écran (demande de Matteo, 10/11) : l'empreinte du texte reste lisible dans data-version. */
function Corps({ html, version }: { html: string; version: string }) {
  return <div className="legal-texte" data-version={version} dangerouslySetInnerHTML={{ __html: html }} />
}

function Ordi({ titre, html, version }: Texte) {
  return (
    <main id="main" tabIndex={-1} data-vt-logo="" style={{ position: "relative", outline: "none", flex: "1", minWidth: "0", display: "flex", flexDirection: "column" }}>
      <section className="poss" aria-labelledby="legal-titre" style={{ gap: "24px" }}>
        <div className="ech-page legal-defile" style={{ position: "absolute", inset: "0", overflowY: "auto", padding: "30px 30px 40px", display: "flex", flexDirection: "column", gap: "18px" }}>
          <div className="poss-tete">
            <div>
              <TitrePage id="legal-titre">{titre}</TitrePage>
            </div>
          </div>
          <Corps html={html} version={version} />
        </div>
      </section>
    </main>
  )
}

function Tel({ titre, html, version }: Texte) {
  const { ouvrirMenu } = useCoquille()
  return (
    <main id="main-tel" tabIndex={-1} className="lecture" aria-labelledby="legal-titre-tel" style={{ outline: "none", borderRadius: "30px" }}>
      <div style={{ flex: "none", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", padding: "0 6px", borderBottom: "1px solid #EDE8DC", position: "relative", zIndex: "3", background: "#FBF9F3" }}>
        <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#1F3D2B" }} onClick={ouvrirMenu}>
          <IcoMenuSigne />
        </button>
        <h1 id="legal-titre-tel" style={{ margin: "0", flex: "1", minWidth: "0", textAlign: "center", fontSize: "15px", fontWeight: "700" }}>
          {titre}
        </h1>
        <span aria-hidden="true" style={{ width: "44px", height: "44px", flex: "none" }} />
      </div>
      <div style={{ flex: "1", minHeight: "0", overflow: "hidden", position: "relative" }}>
        <div className="ech-page legal-defile" style={{ position: "absolute", inset: "0", overflowY: "auto", padding: "18px 18px 32px" }}>
          <Corps html={html} version={version} />
        </div>
      </div>
    </main>
  )
}
