"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type KeyboardEvent } from "react"

import { useConversations } from "@/contexts/conversations-context"
import { libelleJour } from "@/lib/clairiere/historique"
import { compteResultats, rechercher, type Morceaux, type Resultat } from "@/lib/clairiere/recherche-historique"

import { useCoquille } from "./Coquille"
import { IcoHorloge } from "./icones"
import { IcoMenuSigne } from "./SigneReponse"
import { useDebordement } from "./use-debordement"

/**
 * Recherche dans l'historique (atelier : écran 1.7, Home-4-recherche-ordi et Home-4-recherche-tel). Balisage, classes et
 * tracés recopiés par scripts/refonte-clairiere/vers-jsx.mjs ; résultats calculés par lib/clairiere/recherche-historique.
 */
function Surligne({ morceaux }: { morceaux: Morceaux }) {
  return (
    <>
      {morceaux.map((m, i) => (m.vu ? <mark key={i}>{m.texte}</mark> : m.texte))}
    </>
  )
}

const IcoLoupeRecherche = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
)

const IcoCroix = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

function useResultats(terme: string): Resultat[] {
  const { conversations } = useConversations()
  return rechercher(conversations, terme)
}

/**
 * Barre latérale de l'ordinateur : la loupe de « Vos questions » devient ce champ. Le premier résultat est sélectionné
 * (classe `actif` de l'atelier) ; les flèches déplacent la sélection, Entrée ouvre, Échap ferme.
 */
export function RechercheBarre({ fermer }: { fermer: () => void }) {
  const [terme, setTerme] = useState("")
  const [choisi, setChoisi] = useState(0)
  const resultats = useResultats(terme)
  const { setActiveId } = useConversations()
  const champ = useRef<HTMLInputElement>(null)
  const liens = useRef<(HTMLAnchorElement | null)[]>([])
  const refListe = useRef<HTMLUListElement>(null)
  const defile = useDebordement(refListe, resultats.length)

  useEffect(() => champ.current?.focus(), [])

  const touche = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") fermer()
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      const n = resultats.length
      if (n) setChoisi((c) => (c + (e.key === "ArrowDown" ? 1 : n - 1)) % n)
    } else if (e.key === "Enter") liens.current[choisi]?.click()
  }

  return (
    <>
      <div className="cherche-hist" role="search">
        <IcoLoupeRecherche />
        <label className="vh" htmlFor="h-cherche">
          Rechercher dans vos questions
        </label>
        <input
          ref={champ}
          id="h-cherche"
          type="search"
          autoComplete="off"
          value={terme}
          onChange={(e) => {
            setTerme(e.target.value)
            setChoisi(0)
          }}
          onKeyDown={touche}
        />
        <button type="button" aria-label="Fermer la recherche" onClick={fermer}>
          <IcoCroix />
        </button>
      </div>
      {terme.trim() && (
        <>
          <p className="res-lib" role="status" style={{ position: "relative", padding: "4px 10px 0" }}>
            {compteResultats(resultats.length)}
          </p>
          <ul ref={refListe} className={defile ? "resultats-hist defile" : "resultats-hist"} aria-label="Résultats de la recherche">
            {resultats.map((r, i) => (
              <li key={r.id}>
                <Link
                  ref={(a) => {
                    liens.current[i] = a
                  }}
                  href={`/conversation/${r.id}`}
                  className={i === choisi ? "actif" : undefined}
                  onClick={() => setActiveId(r.id)}
                >
                  <b>
                    <Surligne morceaux={r.titre} />
                  </b>
                  <small>{r.extrait ? <Surligne morceaux={r.extrait} /> : "Dans le titre"}</small>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

/**
 * Page « Vos questions » du téléphone, ouverte par « Tout voir » du menu (écran 1.7). Sans terme : toutes les
 * questions en cartes, sans ligne d'extrait (aucun artboard ; même carte que les résultats, supposé).
 */
export function PageQuestions() {
  const { ouvrirMenu, aujourdhui } = useCoquille()
  const { conversations, setActiveId, hydrated } = useConversations()
  const [terme, setTerme] = useState("")
  const resultats = useResultats(terme)
  const cherche = terme.trim().length > 0
  // Appareil neuf (retour de Matteo du 21/10 : la page n'affichait que le champ de recherche) : même phrase que le menu
  // et la barre latérale, une fois l'historique lu (hydrated), pour ne pas l'afficher un instant à qui a des questions.
  const vide = hydrated && !cherche && conversations.length === 0
  const cartes = cherche
    ? resultats
    : conversations.map((c) => ({ id: c.id, quand: c.updatedAt, titre: [{ texte: c.title, vu: false }], extrait: undefined }))

  return (
    // <main> à la place du <section> de l'atelier (même boîte) : l'en-tête et la liste sont dans un seul repère, au
    // premier niveau (axe : landmark-main-is-top-level et region, 15/10).
    <main id="main-tel" tabIndex={-1} className="lecture" aria-labelledby="vq-titre" style={{ outline: "none", borderRadius: "30px" }}>
      <div style={{ flex: "none", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", padding: "0 6px", borderBottom: "1px solid #EDE8DC", position: "relative", zIndex: "3", background: "#FBF9F3" }}>
        <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#1F3D2B" }} onClick={ouvrirMenu}>
          <IcoMenuSigne />
        </button>
        <h1 id="vq-titre" style={{ margin: "0", flex: "1", minWidth: "0", textAlign: "center", fontSize: "15px", fontWeight: "700" }}>
          Vos questions
        </h1>
        <span aria-hidden="true" style={{ width: "44px", height: "44px", flex: "none" }} />
      </div>
      <div className="ech-page" style={{ flex: "1", minHeight: "0", overflow: "auto", position: "relative", padding: "18px 16px 24px", display: "flex", flexDirection: "column", gap: "20px" }}>
        <div className="cherche-clair" role="search">
          <IcoLoupeRecherche />
          <label className="vh" htmlFor="h-cherche-t">
            Rechercher dans vos questions
          </label>
          <input id="h-cherche-t" type="search" autoComplete="off" value={terme} onChange={(e) => setTerme(e.target.value)} />
          {cherche && (
            <button type="button" aria-label="Effacer la recherche" onClick={() => setTerme("")}>
              <IcoCroix />
            </button>
          )}
        </div>
        {cherche && (
          <p role="status" style={{ margin: "-8px 0 -6px", fontSize: "12.5px", fontWeight: "700", letterSpacing: ".06em", color: "#4D5C51" }}>
            {compteResultats(resultats.length)}
          </p>
        )}
        {vide && (
          <p style={{ margin: "0", display: "flex", alignItems: "center", gap: "10px", padding: "12px 14px", borderRadius: "14px", border: "1.5px dashed #DAD5C6", fontSize: "14px", color: "#4D5C51" }}>
            <IcoHorloge taille={18} style={{ flex: "none" }} />
            Elles s&apos;afficheront ici.
          </p>
        )}
        <ul className="res-cartes" aria-label={cherche ? "Résultats de la recherche" : "Vos questions"}>
          {cartes.map((r) => (
            <li key={r.id}>
              <Link className="res-carte" href={`/conversation/${r.id}`} onClick={() => setActiveId(r.id)}>
                <span>{libelleJour(r.quand, aujourdhui)}</span>
                <b>
                  <Surligne morceaux={r.titre} />
                </b>
                {r.extrait !== undefined && <small>{r.extrait ? <Surligne morceaux={r.extrait} /> : "Dans le titre"}</small>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
