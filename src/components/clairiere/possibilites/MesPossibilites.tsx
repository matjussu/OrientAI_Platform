"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react"

import { usePossibilites } from "@/contexts/possibilites-context"
import { typographie } from "@/lib/clairiere/corps"
import {
  SANS_DUREE, TEINTE_LEGENDE, cases, chiffres, colonnes, couloirs, legende, libellePiste, libelleRetirer, lieu, nom,
  questionAstuce, suites, type Couloir, type Formation,
} from "@/lib/clairiere/possibilites"
import { lieuLisible } from "@/lib/panneau/noms"
import type { Item } from "@/lib/storage/possibilites"
// Style de l'accueil retenu (ordre 2026-11-06-1603, D) : tout y est sous [data-version="3"][data-ecran="possibilites"].
import "@/styles/clairiere/v3-possibilites.css"

import { Coquille, useCoquille } from "../Coquille"
import { TitrePage } from "../TitrePage"
import { HoteFiche, useFicheOuverte } from "../fiche/HoteFiche"
import { IcoMenu } from "../icones"

/**
 * Mes possibilités de la refonte Clairière (atelier : 5.1 Pos-1-parcours, 5.2 Pos-2-vide, 5.3 Pos-3-une, ordinateur et
 * téléphone). Classes et styles en ligne repris de la sortie de scripts/refonte-clairiere/vers-jsx.mjs ; textes et
 * règles dans lib/clairiere/possibilites.ts.
 *
 * Écarts de balisage avec l'atelier, sans écart de pixel (mesurés le 16/10, docs/refonte-clairiere/lot2b/README.md) :
 * - chaque formation de la frise est un div role=listitem en display: contents (barre, croix, suites), car l'atelier
 *   pose role=listitem sur le lien lui-même, ce qu'axe refuse (aria-allowed-role, aria-required-children) ;
 * - la barre et la ligne du téléphone sont des boutons (elles ouvrent la fiche dans un panneau), styles du bouton
 *   ramenés à ceux du lien de l'atelier ;
 * - titre en h1 au téléphone (h2 dans l'atelier), comme Réglages.
 * Défilement : conteneur posé à l'intérieur du cadre de l'atelier, comme Échéances et Réglages.
 */

/** Formations fixes du carrousel de la page vide (5.2), textes de l'atelier ; le lieu passe par la règle de tous les affichages. */
const CARROUSEL = [
  { nom: "BUT Informatique", lieu: lieuLisible("IUT de Toulouse", "Toulouse") },
  { nom: "Licence Mathématiques, PPPE", lieu: lieuLisible("Université d'Angers", "Angers") },
  { nom: "Formation en soins infirmiers", lieu: lieuLisible("IFSI du CHU de Toulouse", "Toulouse") },
  { nom: "Licence Informatique", lieu: lieuLisible("Université Toulouse III", "Toulouse") },
]

const DUREE_TOAST_MS = 8000

const BOUTON_COMME_LIEN: CSSProperties = { font: "inherit", textAlign: "left", border: "0", cursor: "pointer" }

const lienQuestion = (q: string) => `/?question=${encodeURIComponent(q)}`

function IcoCroix() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function IcoSignet() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 4h12v16l-6-4-6 4z" />
    </svg>
  )
}

function IcoBulle() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
    </svg>
  )
}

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

// ---------- État de la page ----------

interface Page {
  pret: boolean
  items: Item[]
  couloirs: Couloir[]
  ouvrir: (f: Formation, declencheur: HTMLElement) => void
  retirer: (f: Formation) => void
  /** Confirmation du dernier retrait (8 s, Annuler), celle d'Échéances (Matteo 12823). */
  retiree: boolean
  annulerRetrait: () => void
  /** Formations de cet appareil d'avant le compte, en attente du oui (lot 2 de la mémoire, QS-8). */
  aReprendre: number
  repondreReprise: (oui: boolean) => void
}

function usePage(): Page {
  const possibilites = usePossibilites()
  const pret = possibilites?.pret ?? false
  const items = possibilites?.donnees.items ?? []
  const rafraichir = possibilites?.rafraichirEnregistrees
  const rafraichi = useRef(false)
  // À l'ouverture, les instantanés sont rafraîchis par la route des fiches (contrat 5.5), une fois.
  useEffect(() => {
    if (!pret || !rafraichir || rafraichi.current) return
    rafraichi.current = true
    if (items.length) void rafraichir()
  }, [pret, rafraichir, items.length])
  // Dernier retrait, gardé 8 s pour Annuler ; un nouveau retrait remplace le précédent (qui reste retiré).
  const [retrait, setRetrait] = useState<{ item: Item; rang: number } | null>(null)
  useEffect(() => {
    if (!retrait) return
    const t = setTimeout(() => setRetrait(null), DUREE_TOAST_MS)
    return () => clearTimeout(t)
  }, [retrait])
  const liste = couloirs(items)
  return {
    pret,
    items,
    couloirs: liste,
    ouvrir: (f, declencheur) =>
      possibilites?.ouvrir(
        f.item.id,
        liste.flatMap((c) => c.formations).map((x) => ({ id: x.item.id, instantane: x.i })),
        declencheur,
      ),
    retirer: (f) => setRetrait(possibilites?.retirer(f.item.id) ?? null),
    retiree: retrait !== null,
    annulerRetrait: () => {
      if (retrait) possibilites?.remettre(retrait.item, retrait.rang)
      setRetrait(null)
    },
    aReprendre: possibilites?.aReprendre ?? 0,
    repondreReprise: (oui) => void possibilites?.repondreReprise(oui),
  }
}

/** La question de la reprise (QS-8, tranchée par Jarvis) : une fois, tant que l'élève n'a pas répondu. Au style de l'astuce. */
function Reprise({ page, tel }: { page: Page; tel: boolean }) {
  if (!page.aReprendre) return null
  const n = page.aReprendre
  return (
    <div className="astuce" role="group" aria-label="Formations de cet appareil" style={tel ? { flexDirection: "column", alignItems: "flex-start" } : undefined}>
      <p style={{ margin: "0" }}>
        Cet appareil a {n === 1 ? "1 formation enregistrée" : `${n} formations enregistrées`} sans compte. Les ajouter à votre liste ?
      </p>
      <span style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
        <button className="btn-claire" type="button" onClick={() => page.repondreReprise(true)}>
          Les ajouter
        </button>
        <button type="button" style={{ ...BOUTON_COMME_LIEN, color: "#1F3D2B", textDecoration: "underline" }} onClick={() => page.repondreReprise(false)}>
          Non merci
        </button>
      </span>
    </div>
  )
}

/** Ma liste sur le compte : ce que Claire a ajouté se dit sur la carte (PLAN-SITE 3). Retirer reste le même bouton. */
const AJOUTEE_PAR_CLAIRE = "Ajoutée par Claire"

// ---------- Blocs communs ----------

function Vide({ tel }: { tel: boolean }) {
  return (
    <div className="vide-p" style={tel ? { flex: "1", padding: "0 6px", gap: "14px" } : { flex: "1" }}>
      <div className="carrousel" aria-hidden="true">
        {CARROUSEL.map((c) => (
          <div key={c.nom} className="mini-carte">
            <div>
              <b>{c.nom}</b>
              <span>{c.lieu}</span>
            </div>
            <span className="garder">
              <IcoSignet />
            </span>
          </div>
        ))}
      </div>
      <h2 style={tel ? { fontSize: "21px" } : undefined}>Rien de sauvegardé pour l&apos;instant</h2>
      <p style={tel ? { fontSize: "15.5px" } : undefined}>
        Quand Claire vous propose des formations, touchez le signet d&apos;une carte pour la sauvegarder ici.
      </p>
      <Link className="btn-claire" href="/">
        <IcoBulle />
        Poser une question à Claire
      </Link>
    </div>
  )
}

function Astuce({ f, tel }: { f: Formation; tel: boolean }) {
  const q = questionAstuce(f.i)
  return (
    <div className="astuce" style={tel ? { flexDirection: "column", alignItems: "flex-start" } : undefined}>
      {/* Espaces insécables de la typographie française (corps.ts), guillemets compris (Jarvis 16/10). */}
      <p>{typographie(`Pour voir d'autres voies, demandez à Claire, par exemple : « ${q} »`)}</p>
      <Link className="btn-claire" href={lienQuestion(q)}>
        <IcoBulle />
        Demander à Claire
      </Link>
    </div>
  )
}

/** Confirmation du retrait : composant et style du toast d'Échéances (classes .toast et .annuler-t de l'atelier). */
function Toast({ page, style }: { page: Page; style: CSSProperties }) {
  return (
    <div role="status" style={{ ...style, pointerEvents: page.retiree ? "auto" : "none" }}>
      {page.retiree && (
        <p className="toast" style={{ margin: "0" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12l5 5 9-10" />
          </svg>
          Retirée de Mes possibilités.
          <button className="annuler-t" type="button" onClick={page.annulerRetrait}>
            Annuler
          </button>
        </p>
      )}
    </div>
  )
}

// ---------- Ordinateur ----------

/** Première rangée de chaque couloir (la rangée 1 porte les années). */
/** Barre d'une seule année (PASS) : trop étroite pour son texte ; le lieu et les chiffres passent sur une ligne sous la
 * barre, sur toute la largeur du couloir (Matteo 12823). Elle prend donc deux rangées de la grille. */
const unAn = (f: Formation) => f.placement !== null && f.placement.annees[0] === f.placement.annees[1]
const rangees = (f: Formation) => (unAn(f) ? 2 : 1)

/** Première rangée de chaque formation, couloir par couloir (la rangée 1 porte les années). */
function placerRangees(cs: Couloir[]): number[][] {
  let r = 2
  return cs.map((c) => c.formations.map((f) => ((r += rangees(f)), r - rangees(f))))
}

function Frise({ page }: { page: Page }) {
  const rangs = placerRangees(page.couloirs)
  // V3 : chaque année porte un demi-disque vert sur la ligne des années (classe de la base).
  return (
    <div className="frise-p" role="list" aria-label="Formations sauvegardées, rangées par année d'études">
      {" "}
      <div className="frise-fond" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>{" "}
      <span aria-hidden="true" style={{ gridRow: "1" }} />{" "}
      {["1RE ANNÉE", "2E ANNÉE", "3E ANNÉE", "4E ANNÉE", "5E ANNÉE", "ENSUITE"].map((a, k) => (
        <span key={a} className="frise-an" aria-hidden="true" style={{ gridColumn: String(k + 2) }}>
          <i className="v3-demi-soleil" data-teinte="vert" />
          {a}
        </span>
      ))}
      {page.couloirs.map((c, j) => {
        const debut = rangs[j][0]
        const fin = rangs[j].at(-1)! + rangees(c.formations.at(-1)!)
        return [
          <span key={`d-${c.libelle}`} className="frise-dom" style={{ gridRow: `${debut} / ${fin}` }}>
            {c.libelle}
          </span>,
          ...c.formations.map((f, k) => <Barre key={`${c.libelle}-${f.item.id}`} f={f} ligne={rangs[j][k]} page={page} />),
        ]
      })}
    </div>
  )
}

function Barre({ f, ligne, page }: { f: Formation; ligne: number; page: Page }) {
  const col = f.placement ? colonnes(f.placement) : { barre: "2 / 8", croix: "7", suite: null }
  const s = suites(f.i)
  return (
    <div role="listitem" style={{ display: "contents" }}>
      <button
        className={`barre ${f.famille}`}
        type="button"
        style={{ ...BOUTON_COMME_LIEN, gridRow: String(ligne), gridColumn: col.barre }}
        onClick={(e) => page.ouvrir(f, e.currentTarget)}
      >
        <b>{nom(f.i)}</b>
        {f.item.origine === "claire" && <span>{AJOUTEE_PAR_CLAIRE}</span>}
        {!unAn(f) && <span>{lieu(f.i)}</span>}
        {!unAn(f) && <span>{chiffres(f.i)}</span>}
        {!f.placement && <span>{SANS_DUREE}</span>}
      </button>{" "}
      <button
        className="barre-x"
        type="button"
        aria-label={libelleRetirer(f.i)}
        style={{ gridRow: String(ligne), gridColumn: col.croix, justifySelf: "end", alignSelf: "start", position: "relative", margin: "6px 10px 0 0" }}
        onClick={() => page.retirer(f)}
      >
        <IcoCroix />
      </button>{" "}
      {col.suite && s && (
        <span className="suite-p" style={{ gridRow: String(ligne), gridColumn: col.suite }}>
          {s}
        </span>
      )}
      {unAn(f) && (
        <span style={{ gridRow: String(ligne + 1), gridColumn: "2 / 8", margin: "-4px 4px 0", padding: "0 14px", fontSize: "12.5px", lineHeight: "1.35", color: "#4D5C51" }}>
          {[lieu(f.i), chiffres(f.i)].filter(Boolean).join(" · ")}
        </span>
      )}
    </div>
  )
}

function Legende({ page }: { page: Page }) {
  // V3 : la famille de la pastille, que la feuille V3 teinte (la teinte de main reste en ligne).
  return (
    <div className="legende-p">
      {legende(page.items.map((i) => i.instantane.type)).map((l) => (
        <span key={l.famille}>
          <i style={TEINTE_LEGENDE[l.famille]} data-famille={l.famille} />
          {l.libelle}
        </span>
      ))}
      <span>
        <i style={{ border: "1.5px dashed #B9C9AE" }} />
        Suites possibles : repères généraux, à vérifier sur la fiche officielle
      </span>
    </div>
  )
}

function PageOrdi({ page }: { page: Page }) {
  const ref = useRef<HTMLDivElement>(null)
  const fondus = useFondus(ref)
  const n = page.items.length
  // Fiche ouverte : la même colonne qu'en 2.4, à droite de la frise (état sans maquette, accord Jarvis 16/10).
  const fiche = useFicheOuverte()
  return (
    <main id="main" tabIndex={-1} data-vt-logo="" style={{ position: "relative", outline: "none", flex: "1", minWidth: "0", display: "flex", flexDirection: fiche ? "row" : "column", gap: fiche ? "12px" : undefined }}>
      <section className="poss" aria-labelledby="poss-titre">
        <div ref={ref} className="ech-page poss-defile" style={{ position: "absolute", inset: "0", overflowY: "auto", scrollbarWidth: "none", padding: "30px 30px 24px", display: "flex", flexDirection: "column", gap: "24px" }}>
          <div className="poss-tete">
            <div>
              <TitrePage id="poss-titre">Mes possibilités</TitrePage>
            </div>
          </div>
          <Reprise page={page} tel={false} />
          {!page.pret ? null : n === 0 ? (
            <Vide tel={false} />
          ) : (
            <>
              <Frise page={page} />
              <Legende page={page} />
              {n === 1 && <Astuce f={page.couloirs[0].formations[0]} tel={false} />}
            </>
          )}
        </div>
        {fondus.haut && <div aria-hidden="true" data-fondu="haut" style={FONDU_HAUT} />}
        {fondus.bas && <div aria-hidden="true" data-fondu="bas" style={FONDU_BAS} />}
      </section>
      <HoteFiche vue="ordi" />
      <Toast page={page} style={{ position: "absolute", left: "0", right: "0", bottom: "24px", display: "flex", justifyContent: "center", zIndex: "5" }} />
    </main>
  )
}

// ---------- Téléphone ----------

function Ligne({ f, page }: { f: Formation; page: Page }) {
  const s = suites(f.i)
  return (
    <li className="ligne-p">
      <button type="button" style={{ ...BOUTON_COMME_LIEN, display: "flex", flexDirection: "column", gap: "8px", color: "inherit", background: "transparent", padding: "0" }} onClick={(e) => page.ouvrir(f, e.currentTarget)}>
        <b>{nom(f.i)}</b>
        {f.item.origine === "claire" && <span className="lieu-p">{AJOUTEE_PAR_CLAIRE}</span>}
        <span className="lieu-p">{lieu(f.i)}</span>
        <span className="lieu-p">{chiffres(f.i)}</span>
        {f.placement ? (
          <span className="piste" aria-label={libellePiste(f.placement, f.i)}>
            {cases(f.placement, s !== null).map((c, k) => (
              <i key={k} className={c === "plein" ? `plein ${f.famille}` : c === "pointille" ? "pointille" : undefined} />
            ))}
          </span>
        ) : (
          <span className="suite-tel">{SANS_DUREE}</span>
        )}
        {s && <span className="suite-tel">Ensuite&nbsp;: {s}</span>}
      </button>
      <button className="barre-x" type="button" aria-label={libelleRetirer(f.i)} style={{ width: "44px", height: "44px", top: "2px", right: "2px" }} onClick={() => page.retirer(f)}>
        <IcoCroix />
      </button>
    </li>
  )
}

function PageTel({ page }: { page: Page }) {
  const { ouvrirMenu } = useCoquille()
  const ref = useRef<HTMLDivElement>(null)
  const fondus = useFondus(ref)
  const n = page.items.length
  return (
    <>
      <main id="main-tel" tabIndex={-1} className="lecture" aria-labelledby="poss-titre-tel" style={{ outline: "none", borderRadius: "30px" }}>
        <div style={{ flex: "none", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", padding: "0 6px", borderBottom: "1px solid #EDE8DC" }}>
          <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#1F3D2B" }} onClick={ouvrirMenu}>
            <IcoMenu />
          </button>
          <h1 id="poss-titre-tel" style={{ margin: "0", flex: "1", minWidth: "0", textAlign: "center", fontSize: "15px", fontWeight: "700" }}>
            Mes possibilités
          </h1>
          <span aria-hidden="true" style={{ width: "44px", height: "44px", flex: "none" }} />
        </div>
        <div style={{ flex: "1", minHeight: "0", overflow: "hidden", position: "relative" }}>
          <div ref={ref} className="ech-page poss-defile" style={{ position: "absolute", inset: "0", overflowY: "auto", scrollbarWidth: "none", padding: "18px 16px 20px", display: "flex", flexDirection: "column", gap: "14px" }}>
            <Reprise page={page} tel />
            {!page.pret ? null : n === 0 ? (
              <Vide tel />
            ) : (
              <>
                <div className="regle" aria-hidden="true">
                  <span>1re</span>
                  <span>2e</span>
                  <span>3e</span>
                  <span>4e</span>
                  <span>5e</span>
                  <span>Après</span>
                </div>
                {page.couloirs.map((c) => [
                  <p key={`d-${c.libelle}`} style={{ margin: "2px 0 -4px", fontSize: "12.5px", fontWeight: "700", letterSpacing: ".06em", color: "#4D5C51" }}>
                    {c.libelle}
                  </p>,
                  <ul key={`l-${c.libelle}`} style={{ listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "10px" }}>
                    {c.formations.map((f) => (
                      <Ligne key={f.item.id} f={f} page={page} />
                    ))}
                  </ul>,
                ])}
                <p className="suite-tel" style={{ margin: "0" }}>
                  <span style={{ display: "inline-block", width: "18px", height: "10px", border: "1.5px dashed #B9C9AE", borderRadius: "3px", verticalAlign: "-1px", marginRight: "6px" }} />
                  Suites possibles : repères généraux, à vérifier sur la fiche officielle
                </p>
                {n === 1 && <Astuce f={page.couloirs[0].formations[0]} tel />}
              </>
            )}
          </div>
          {fondus.haut && <div aria-hidden="true" data-fondu="haut" style={FONDU_HAUT} />}
          {fondus.bas && <div aria-hidden="true" data-fondu="bas" style={FONDU_BAS} />}
        </div>
      </main>
      <Toast page={page} style={{ position: "absolute", left: "8px", right: "8px", bottom: "30px", display: "flex", justifyContent: "center", zIndex: "5" }} />
      <HoteFiche vue="tel" />
    </>
  )
}

function Contenu({ vue }: { vue: "ordi" | "tel" }): ReactNode {
  const page = usePage()
  return vue === "ordi" ? <PageOrdi page={page} /> : <PageTel page={page} />
}

export function MesPossibilites() {
  return (
    <Coquille
      ecran="possibilites"
      ordi={<Contenu vue="ordi" />}
      tel={<Contenu vue="tel" />}
      styleTel={{ position: "relative", overflow: "hidden", background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", gap: "8px" }}
    />
  )
}
