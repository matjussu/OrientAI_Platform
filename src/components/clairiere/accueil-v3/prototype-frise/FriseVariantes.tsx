"use client"

/**
 * PROTOTYPE, à jeter (ordre 2026-11-10-2101, branche maquette/frise-accueil, jamais fusionnée). Skill `prototype`
 * d'Emil Kowalski (~/.claude/skills/prototype) : trois directions de la frise « Vos dates » de l'accueil de l'ordinateur,
 * sur une route isolée (/prototypes/frise) qui rend l'accueil entier autour d'elles. Mêmes données, mêmes textes, même
 * place ; seul le dessin change (règle Matteo 14455). Rien ici n'est importé par le code de prod.
 */

import "@/styles/clairiere/prototype-frise.css"

import Link from "next/link"
import { useLayoutEffect, useRef, useState, useEffect } from "react"

import type { DateClairiere } from "@/lib/clairiere/dates"

export interface DessinFrise {
  id: string
  dates: DateClairiere[]
  aujourdhui: Date
  /** Heure du rendez-vous déjà mise en forme (« 18 h 00 »), comme la frise de main. */
  heureRdv: string | null
}

// ---------------------------------------------------------------------------------------------------------------------
// Géométrie commune : jours entre deux dates, et le soleil de la prochaine date « levé » quand elle est proche.
// ---------------------------------------------------------------------------------------------------------------------
const JOUR = 86_400_000
const jours = (de: string, a: string) => Math.round((Date.parse(a) - Date.parse(de)) / JOUR)
/** Seuil du soleil levé : choix de dessin du prototype (non mesuré, non décidé), à trancher par Matteo. */
const LEVE_SOUS = 14

function iso(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function Tete({ id }: { id: string }) {
  return (
    <div className="frise-tete">
      <h2 id={`fr-${id}`}>Vos dates</h2>
      <Link href="/echeances">
        {"Calendrier complet "}
        <span aria-hidden="true" className="fleche">→</span>
      </Link>
    </div>
  )
}

/** Soleil d'un jalon : demi-disque posé sur la ligne ; la prochaine date est jaune, et levée (disque entier) si proche. */
function Soleil({ prochaine, leve }: { prochaine: boolean; leve: boolean }) {
  return <i className="pf-soleil" data-prochaine={prochaine || undefined} data-leve={leve || undefined} aria-hidden="true" />
}

function etat(d: DateClairiere, i: number, jour: string) {
  return { prochaine: i === 0, leve: i === 0 && jours(jour, d.date) <= LEVE_SOUS }
}

const style = (o: Record<string, string | number>) => o as React.CSSProperties

/**
 * Échelle : le trait va d'un bord à l'autre du bloc et représente le temps. Aujourd'hui au bord gauche, la dernière date
 * au bord droit, chaque date à sa vraie place ; un cran par début de mois. Les textes alternent dessus et dessous,
 * accrochés à leur soleil par un fil vertical, pour que deux dates proches ne se chevauchent pas.
 */
export function FriseEchelle({ id, dates, aujourdhui, heureRdv }: DessinFrise) {
  const jour = iso(aujourdhui)
  const fin = dates[dates.length - 1].date
  const total = Math.max(1, jours(jour, fin))
  const x = (d: string) => Math.min(1, Math.max(0, jours(jour, d) / total))
  const crans: number[] = []
  const m = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth() + 1, 1)
  while (iso(m) <= fin) {
    crans.push(x(iso(m)))
    m.setMonth(m.getMonth() + 1)
  }
  return (
    <section className="frise pf pf-a" aria-labelledby={`fr-${id}`} style={{ height: "196px", flex: "none" }}>
      <Tete id={id} />
      <div className="pf-a-zone">
        <div className="pf-a-axe" aria-hidden="true">
          {crans.map((c) => (
            <i key={c} className="pf-a-cran" style={style({ "--x": c })} />
          ))}
        </div>
        <ol className="pf-a-jalons">
          {dates.map((d, i) => {
            const e = etat(d, i, jour)
            const px = x(d.date)
            return (
              <li
                key={d.date + d.quoi}
                className="pf-a-jalon"
                data-cote={i % 2 === 0 ? "haut" : "bas"}
                data-ancre={px > 0.72 ? "fin" : "debut"}
                data-prochaine={e.prochaine || undefined}
                style={style({ "--x": px })}
              >
                <Soleil {...e} />
                <span className="pf-texte">
                  <span className="pf-date">{d.libelle}</span>
                  <span className="pf-quoi">{d.quoi}</span>
                  {d.demarche === "rendez-vous" && heureRdv && <span className="pf-dans">{heureRdv}</span>}
                </span>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

/** « 1er avril » en { jour: "1", suffixe: "er", mois: "avril" } ; un libellé d'une autre forme est rendu tel quel. */
function decouper(libelle: string) {
  const m = libelle.match(/^(\d{1,2})(er)?\s+(.+)$/)
  return m ? { jour: m[1], suffixe: m[2] ?? "", mois: m[3] } : null
}

/**
 * Agenda : autant de colonnes égales que de dates, séparées par des filets verticaux. Dans chaque colonne tout part du
 * même bord gauche : le chiffre du jour et son mois, le soleil posé sur un bout d'horizon qui va d'un filet à l'autre,
 * puis le texte. Pas de trait continu : la colonne fait la date.
 */
export function FriseAgenda({ id, dates, aujourdhui, heureRdv }: DessinFrise) {
  const jour = iso(aujourdhui)
  return (
    <section className="frise pf pf-b" aria-labelledby={`fr-${id}`} style={{ height: "196px", flex: "none" }}>
      <Tete id={id} />
      <ol className="pf-b-grille" style={style({ "--n": dates.length })}>
        {dates.map((d, i) => {
          const e = etat(d, i, jour)
          const p = decouper(d.libelle)
          return (
            <li key={d.date + d.quoi} className="pf-b-col" data-prochaine={e.prochaine || undefined}>
              <span className="vh">{d.libelle}</span>
              <span className="pf-b-jour" aria-hidden="true">
                {p ? (
                  <>
                    <span className="pf-b-chiffre">
                      {p.jour}
                      {p.suffixe && <sup>{p.suffixe}</sup>}
                    </span>
                    <span className="pf-b-mois">{p.mois}</span>
                  </>
                ) : (
                  <span className="pf-b-chiffre">{d.libelle}</span>
                )}
              </span>
              <span className="pf-b-horizon" aria-hidden="true">
                <Soleil {...e} />
              </span>
              <span className="pf-quoi">{d.quoi}</span>
              {d.demarche === "rendez-vous" && heureRdv && <span className="pf-dans">{heureRdv}</span>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/**
 * Horizon : une ligne d'horizon traverse tout le bloc, d'un bord à l'autre, à hauteur fixe près du bas. Quatre places
 * égales posées dessus (une place sans date reste vide, le rythme ne bouge pas). Chaque soleil est exactement sous le
 * premier caractère de sa date, et tous les textes finissent à la même hauteur au-dessus de l'horizon.
 */
export function FriseHorizon({ id, dates, aujourdhui, heureRdv }: DessinFrise) {
  const jour = iso(aujourdhui)
  return (
    <section className="frise pf pf-c" aria-labelledby={`fr-${id}`} style={{ height: "196px", flex: "none" }}>
      <Tete id={id} />
      <ol className="pf-c-places">
        {dates.map((d, i) => {
          const e = etat(d, i, jour)
          return (
            <li key={d.date + d.quoi} className="pf-c-place" data-prochaine={e.prochaine || undefined}>
              <span className="pf-texte">
                <span className="pf-date">{d.libelle}</span>
                <span className="pf-quoi">{d.quoi}</span>
                {d.demarche === "rendez-vous" && heureRdv && <span className="pf-dans">{heureRdv}</span>}
              </span>
              <Soleil {...e} />
            </li>
          )
        })}
      </ol>
      <i className="pf-c-horizon" aria-hidden="true" />
    </section>
  )
}

// ---------------------------------------------------------------------------------------------------------------------
// Sélecteur : PICKER.md du skill, structure, classes et contrat de comportement repris tels quels.
// ---------------------------------------------------------------------------------------------------------------------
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
        <button
          key={n}
          type="button"
          className="proto-picker-item"
          data-active={i === courant || undefined}
          aria-current={i === courant ? "true" : undefined}
          onClick={() => choisir(i)}
        >
          {n}
        </button>
      ))}
    </nav>
  )
}
