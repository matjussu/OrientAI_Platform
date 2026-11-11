"use client"

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"

import { jourIso } from "@/lib/clairiere/dates"
import { FILTRES, NOM_DEMARCHE, TEXTES, dateCourte, dateTelephone, type Demarche, type Etape } from "@/lib/clairiere/echeances"

import { PastilleV3 } from "../../base/cartes"
import { ICONES_V3, MOTIFS_ARBRES, Motif } from "../../base/motifs"
import { useCoquille } from "../../Coquille"
import { TitrePage } from "../../TitrePage"
import { IcoMenu } from "../../icones"
import { rebours, type Item, type Proto } from "./donnees"

/** PROTOTYPE, à jeter (ordre 2026-11-11-0051) : morceaux communs aux trois directions, recopiés d'Echeances.tsx. */

export function IcoCoche({ style }: { style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
      <path d="M5 12l5 5 9-10" />
    </svg>
  )
}

export function IcoExterne() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  )
}

/** Titre lien d'Echeances.tsx : le dernier mot et l'icône ne se séparent pas. */
export function TitreLien({ etape, className = "ech-titre" }: { etape: Etape; className?: string }) {
  const i = etape.titre.lastIndexOf(" ")
  return (
    <a className={className} href={etape.lien} target="_blank" rel="noopener noreferrer">
      {etape.titre.slice(0, i + 1)}
      <span style={{ whiteSpace: "nowrap" }}>
        {etape.titre.slice(i + 1)}
        <IcoExterne />
      </span>
    </a>
  )
}

export function Coche({ p, it }: { p: Proto; it: Item }) {
  const faite = it.statut === "faite"
  return (
    <button
      className={faite ? "coche faite" : "coche"}
      type="button"
      aria-pressed={faite}
      aria-label={`${faite ? TEXTES.faites.bouton : TEXTES.fait} : ${it.etape.titre}`}
      onClick={() => (faite ? p.refaire(it.etape.id) : p.faire(it.etape.id))}
    >
      <IcoCoche />
    </button>
  )
}

export function Toast({ p, tel }: { p: Proto; tel: boolean }) {
  return (
    <div role="status" className="pe3-toast" data-tel={tel || undefined} style={{ pointerEvents: p.toast ? "auto" : "none" }}>
      {p.toast && (
        <p className="toast" style={{ margin: "0" }}>
          <IcoCoche />
          {TEXTES.toast.texte}
          <button className="annuler-t" type="button" onClick={p.annuler}>
            {TEXTES.toast.annuler}
          </button>
        </p>
      )}
    </div>
  )
}

export function Filtres({ p, tel }: { p: Proto; tel: boolean }) {
  return (
    <div className="filtres pe3-filtres" data-tel={tel || undefined} role="group" aria-label="Démarches affichées">
      {FILTRES.map((f) => (
        <button key={f.cle} className="filtre" type="button" aria-pressed={p.filtres[f.cle]} onClick={() => p.basculer(f.cle)}>
          <i style={{ background: p.filtres[f.cle] ? f.couleur : "transparent" }} />
          {f.nom}
        </button>
      ))}
    </div>
  )
}

export function Etiquette({ d }: { d: Demarche }) {
  return <span className={`tag-e ${d}`}>{NOM_DEMARCHE[d]}</span>
}

/** Date de la ligne : celle de main (« Jusqu'au 1er avril », « Dès le 1er juin »), ou « Fait le » pour une étape faite. */
export const dateLigne = (it: Item) => (it.statut === "faite" && it.faiteLe ? `Fait le ${dateCourte(jourIso(new Date(it.faiteLe)))}` : dateTelephone(it.etape))

export function Rebours({ it }: { it: Item }) {
  const r = rebours(it)
  if (!r) return null
  return (
    <span className="pe3-rebours" data-urgente={it.urgente || undefined} data-ouverte={it.statut === "ouverte" || undefined}>
      {r}
    </span>
  )
}

/** Progression : « 3 faites sur 11 », sur les étapes affichées. */
export function compte(items: readonly Item[]) {
  return { faites: items.filter((i) => i.statut === "faite").length, total: items.length }
}

export function Jauge({ faites, total, libelle }: { faites: number; total: number; libelle: string }) {
  const pc = total ? Math.round((faites / total) * 100) : 0
  return (
    <span className="pe3-jauge" role="img" aria-label={`${libelle} : ${faites} faites sur ${total}`}>
      <span style={{ width: `${pc}%` }} />
    </span>
  )
}

/** Mon Master : le bloc de main, phrase dictée par Matteo (vocal 14540), à la lettre. */
export function SansDates({ id }: { id: string }) {
  return (
    <section className="v3-bloc v3-vide" aria-labelledby={id}>
      <PastilleV3 ton="soleil">{ICONES_V3.echeances}</PastilleV3>
      <h2 id={id} className="v3-titre-bloc">
        Mon Master
      </h2>
      <p className="v3-texte">Les dates officielles de Mon Master 2027 n&apos;ont pas encore été publiées.</p>
      <Motif>{MOTIFS_ARBRES.echeances}</Motif>
    </section>
  )
}

export const Note = () => <p className="note-e pe3-note">{TEXTES.note}</p>

/** Cadre de l'ordinateur : celui de main (main > section.poss > page qui défile). */
export function CadreOrdi({ p, dir, entete, children }: { p: Proto; dir: string; entete?: ReactNode; children: ReactNode }) {
  return (
    <main id="main" tabIndex={-1} data-vt-logo="" className="pe3" data-dir={dir} style={{ position: "relative", outline: "none", flex: "1", minWidth: "0", display: "flex", flexDirection: "column" }}>
      <section className="poss" aria-labelledby="ech-titre" style={{ gap: "22px" }}>
        <div className="ech-page ech-defile pe3-page" style={{ position: "absolute", inset: "0", overflowY: "auto", scrollbarWidth: "none", padding: "30px 30px 24px" }}>
          <div className="ech-tete pe3-tete">
            <TitrePage id="ech-titre">Échéances</TitrePage>
            {p.campagne !== "monmaster" && entete}
          </div>
          {p.campagne === "monmaster" ? p.pret && <SansDates id="ech-vide-titre" /> : children}
        </div>
      </section>
      <Toast p={p} tel={false} />
    </main>
  )
}

/** Cadre du téléphone : en-tête de main (menu, titre), page qui défile. */
export function CadreTel({ p, dir, children }: { p: Proto; dir: string; children: ReactNode }) {
  const { ouvrirMenu } = useCoquille()
  return (
    <>
      <main id="main-tel" tabIndex={-1} className="lecture pe3" data-dir={dir} aria-labelledby="ech-titre-tel" style={{ outline: "none", borderRadius: "30px" }}>
        <div className="pe3-tel-tete">
          <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px" }} onClick={ouvrirMenu}>
            <IcoMenu />
          </button>
          <h1 id="ech-titre-tel">Échéances</h1>
          <span aria-hidden="true" style={{ width: "44px", height: "44px", flex: "none" }} />
        </div>
        <div style={{ flex: "1", minHeight: "0", overflow: "hidden", position: "relative" }}>
          <div className="ech-page ech-defile pe3-page" style={{ position: "absolute", inset: "0", overflowY: "auto", scrollbarWidth: "none", padding: "16px 16px 28px" }}>
            {p.campagne === "monmaster" ? p.pret && <SansDates id="ech-vide-titre-tel" /> : children}
          </div>
        </div>
      </main>
      <Toast p={p} tel />
    </>
  )
}

/** Bloc vert de la prochaine étape (contenu de main : libellé, date, titre, texte, deux boutons). */
export function Prochaine({ p, id, compact = false }: { p: Proto; id: string; compact?: boolean }) {
  const t = p.tete
  if (!t) return null
  const it = p.tous.find((i) => i.etape.id === t.etape.id)
  return (
    <section className="pe3-prochaine" data-compact={compact || undefined} aria-labelledby={id}>
      <div className="pe3-pq">
        <span className="pe3-pl">
          <i className="v3-demi-soleil" aria-hidden="true" />
          {TEXTES.prochaine}
        </span>
        {t.ouvre && <span className="pe3-po">Ouvre le</span>}
        <span className="pe3-pd">{dateCourte(t.date)}</span>
        {it && <Rebours it={it} />}
      </div>
      <div className="pe3-pt">
        <h2 id={id}>{t.titre}</h2>
        {!compact && <p>{t.texte}</p>}
      </div>
      <div className="pe3-pa">
        <a className="pe3-btn plein" href={t.etape.lien} target="_blank" rel="noopener noreferrer">
          {t.etape.tete.bouton}
          <IcoExterne />
        </a>
        <button className="pe3-btn creux" type="button" onClick={() => p.faire(t.etape.id)}>
          <IcoCoche />
          {TEXTES.fait}
        </button>
      </div>
    </section>
  )
}

/** Sélecteur du skill `prototype` d'Emil Kowalski (PICKER.md, recopié ; position du haut : le toast occupe le bas). */
export function Selecteur({ noms, courant, choisir }: { noms: readonly string[]; courant: number; choisir: (i: number) => void }) {
  const nav = useRef<HTMLElement>(null)
  const surligne = useRef<HTMLSpanElement>(null)
  const [pret, setPret] = useState(false)

  useLayoutEffect(() => {
    const place = () => {
      const el = nav.current?.querySelectorAll<HTMLButtonElement>(".proto-picker-item")[courant]
      if (!el || !surligne.current) return
      surligne.current.style.width = el.offsetWidth + "px"
      surligne.current.style.transform = `translateX(${el.offsetLeft}px)`
    }
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [courant])

  useEffect(() => {
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setPret(true)))
    return () => cancelAnimationFrame(r)
  }, [])

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const n = parseInt(e.key, 10)
      if (n >= 1 && n <= noms.length) choisir(n - 1)
      else if (e.key === "ArrowRight") choisir((courant + 1) % noms.length)
      else if (e.key === "ArrowLeft") choisir((courant - 1 + noms.length) % noms.length)
    }
    document.addEventListener("keydown", touche)
    return () => document.removeEventListener("keydown", touche)
  }, [courant, choisir, noms.length])

  return (
    <nav ref={nav} className="proto-picker" aria-label="Prototype variants" data-position="top" data-ready={pret || undefined}>
      <span ref={surligne} className="proto-picker-highlight" aria-hidden="true" />
      {noms.map((n, i) => (
        <button key={n} type="button" className="proto-picker-item" data-active={i === courant || undefined} aria-current={i === courant ? "true" : undefined} onClick={() => choisir(i)}>
          {n}
        </button>
      ))}
    </nav>
  )
}
