"use client"

import { useRef, useState } from "react"

import { FILTRES, dateCourte, dateTelephone, type Demarche } from "@/lib/clairiere/echeances"

import { CadreOrdi, CadreTel, Coche, compte, dateLigne, IcoCoche, Jauge, Note, Prochaine, Rebours, TitreLien } from "./Communs"
import { axe, BARRES, DEBUT_ANNEE, parFaiteLe, parFin, type Axe, type Item, type Proto } from "./donnees"

/**
 * PROTOTYPE, à jeter (ordre 2026-11-11-0051). Direction 3, « Par thème ». Axe : la démarche. Trois colonnes (une
 * par thème : Parcoursup, Bourse et logement, Rentrée), chacune avec sa progression, sa petite frise et sa liste à
 * cocher ; au téléphone, trois onglets. Les filtres disparaissent : les thèmes sont la structure de la page.
 * En haut, la prochaine étape tient sur une ligne. Dans une colonne : ce qui reste, par dernier jour, puis ce qui est
 * fait, en bas et en gris. Une étape lointaine (ouvre dans plus de 30 jours) n'affiche que son titre.
 * Géométrie : trois colonnes égales séparées de 20 px ; dans chaque colonne, les petites frises ont le même axe
 * (décembre à septembre) et la même hauteur, et chaque ligne a la même grille (date 76, texte, coche 44).
 */

function MiniFrise({ p, a, d }: { p: Proto; a: Axe; d: Demarche }) {
  const xa = a.x(p.jour)
  return (
    <div className={`d3-frise ${d}`} aria-hidden="true">
      <div className="d3-fm">
        {a.mois.map((m) => (
          <span key={m.iso} style={{ left: `${((m.g + m.d) / 2) * 100}%` }} data-passe={m.d <= xa || undefined}>
            {m.court.slice(0, 1).toUpperCase()}
          </span>
        ))}
      </div>
      <div className="d3-ft">
        <span className="d3-passe" style={{ width: `${xa * 100}%` }} />
        {BARRES.filter((b) => b.demarche === d).map((b) => {
          const g = a.x(b.debut)
          const f = b.etapes.length > 0 && b.etapes.every((id) => p.tous.find((i) => i.etape.id === id)?.statut === "faite")
          return <span key={b.texte} className="d3-barre" data-faite={f || undefined} data-passee={b.fin < p.jour || undefined} style={{ left: `${g * 100}%`, width: `${(a.x(b.fin, true) - g) * 100}%` }} />
        })}
        <span className="d3-auj" style={{ left: `${xa * 100}%` }} />
      </div>
    </div>
  )
}

function Ligne({ p, it, globale }: { p: Proto; it: Item; globale: boolean }) {
  const faite = it.statut === "faite"
  const [j, ...mois] = dateCourte(it.etape.jour).split(" ")
  return (
    <li className="d3-ligne" data-statut={it.statut} data-urgente={it.urgente || undefined} data-lointaine={it.lointaine || undefined} data-globale={globale || undefined}>
      <span className="d3-quand">
        {faite ? (
          <span className="d3-fait">
            <IcoCoche />
          </span>
        ) : (
          <>
            <small>{it.etape.lib === "DÈS LE" ? "Dès le" : "Jusqu'au"}</small>
            <b>{j}</b>
            <span>{mois.join(" ")}</span>
          </>
        )}
      </span>
      <div className="d3-quoi">
        <TitreLien etape={it.etape} />
        {faite && <span className="d3-detail">{dateLigne(it)}</span>}
        {!faite && !it.lointaine && it.etape.detail && <span className="d3-detail">{it.etape.detail}</span>}
        {!faite && <Rebours it={it} />}
        <span className="vh">{dateTelephone(it.etape)}</span>
      </div>
      <Coche p={p} it={it} />
    </li>
  )
}

function Theme({ p, a, d, id }: { p: Proto; a: Axe; d: Demarche; id: string }) {
  const f = FILTRES.find((x) => x.cle === d)!
  const items = p.tous.filter((i) => i.etape.demarche === d && i.statut !== "passee")
  const reste = items.filter((i) => i.statut !== "faite").sort(parFin)
  const faites = items.filter((i) => i.statut === "faite").sort(parFaiteLe)
  const c = compte(items)
  return (
    <section className={`d3-theme ${d}`} aria-labelledby={id}>
      <div className="d3-tete">
        <h2 id={id}>
          <i className="d3-pastille" aria-hidden="true" />
          {f.nom}
        </h2>
        <span className="d3-n">
          {c.faites} sur {c.total}
        </span>
      </div>
      <Jauge faites={c.faites} total={c.total} libelle={f.nom} />
      <MiniFrise p={p} a={a} d={d} />
      <ul className="d3-liste">
        {reste.map((i) => (
          <Ligne key={i.etape.id} p={p} it={i} globale={i.etape.id === p.tete?.etape.id} />
        ))}
        {faites.map((i) => (
          <Ligne key={i.etape.id} p={p} it={i} globale={false} />
        ))}
      </ul>
    </section>
  )
}

function Progression({ p }: { p: Proto }) {
  const c = compte(p.tous.filter((i) => i.statut !== "passee"))
  return (
    <div className="d3-prog">
      <span>
        <b>{c.faites}</b> {c.faites > 1 ? "faites" : "faite"} sur {c.total}
      </span>
      <Jauge faites={c.faites} total={c.total} libelle="Toutes les démarches" />
    </div>
  )
}

export function ThemesOrdi({ p }: { p: Proto }) {
  const a = axe(p.jour < DEBUT_ANNEE ? p.jour : DEBUT_ANNEE)
  return (
    <CadreOrdi p={p} dir="themes" entete={p.pret ? <Progression p={p} /> : null}>
      {p.pret && (
        <>
          <Prochaine p={p} id="d3-pe" compact />
          <div className="d3-colonnes">
            {FILTRES.map((f) => (
              <Theme key={f.cle} p={p} a={a} d={f.cle} id={`d3-${f.cle}`} />
            ))}
          </div>
          <Note />
        </>
      )}
    </CadreOrdi>
  )
}

export function ThemesTel({ p }: { p: Proto }) {
  const a = axe(p.jour < DEBUT_ANNEE ? p.jour : DEBUT_ANNEE)
  const [onglet, setOnglet] = useState<Demarche>("ps")
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  const cles = FILTRES.map((f) => f.cle)
  const clavier = (e: React.KeyboardEvent) => {
    const k = cles.indexOf(onglet)
    const n = e.key === "ArrowRight" ? (k + 1) % cles.length : e.key === "ArrowLeft" ? (k - 1 + cles.length) % cles.length : -1
    if (n < 0) return
    e.preventDefault()
    e.stopPropagation()
    setOnglet(cles[n])
    refs.current[cles[n]]?.focus()
  }
  return (
    <CadreTel p={p} dir="themes">
      {p.pret && (
        <>
          <Progression p={p} />
          <Prochaine p={p} id="d3-pe-tel" compact />
          <div className="d3-onglets" role="tablist" aria-label="Démarches">
            {FILTRES.map((f) => {
              const c = compte(p.tous.filter((i) => i.etape.demarche === f.cle && i.statut !== "passee"))
              return (
                <button
                  key={f.cle}
                  ref={(el) => {
                    refs.current[f.cle] = el
                  }}
                  type="button"
                  role="tab"
                  id={`d3-tab-${f.cle}`}
                  aria-selected={onglet === f.cle}
                  aria-controls={`d3-panneau-${f.cle}`}
                  tabIndex={onglet === f.cle ? 0 : -1}
                  className={`d3-onglet ${f.cle}`}
                  onClick={() => setOnglet(f.cle)}
                  onKeyDown={clavier}
                >
                  <span>{f.nom}</span>
                  <small>
                    {c.faites}/{c.total}
                  </small>
                </button>
              )
            })}
          </div>
          {FILTRES.map((f) => (
            <div key={f.cle} role="tabpanel" id={`d3-panneau-${f.cle}`} aria-labelledby={`d3-tab-${f.cle}`} hidden={onglet !== f.cle}>
              <Theme p={p} a={a} d={f.cle} id={`d3-tel-${f.cle}`} />
            </div>
          ))}
          <Note />
        </>
      )}
    </CadreTel>
  )
}
