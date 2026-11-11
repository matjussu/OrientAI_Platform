"use client"

import { useState } from "react"

import { FILTRES, FRISE, TEXTES, type Demarche } from "@/lib/clairiere/echeances"

import { CadreOrdi, CadreTel, Coche, dateLigne, Etiquette, Filtres, IcoCoche, Note, Prochaine, Rebours, TitreLien } from "./Communs"
import { axe, BARRES, parFaiteLe, parFin, type Axe, type Item, type Proto } from "./donnees"

/**
 * PROTOTYPE, à jeter (ordre 2026-11-11-0051). Direction 2, « Le calendrier d'abord ». Axe : le temps. Une grande
 * frise dans l'esprit d'Échelle (accueil) : le trait est le temps, il commence aujourd'hui au bord gauche et finit fin
 * septembre ; chaque mois occupe une largeur proportionnelle à ses jours. Les mois de la frise sont les boutons qui
 * choisissent la période : on clique « mars », la bande de mars s'éclaire sur toute la hauteur et la liste dessous
 * montre ce qu'il y a à faire en mars (les étapes ouvertes pendant au moins un jour de mars).
 * Barres : celles de la frise de main (FRISE), coupées à aujourd'hui ; une étape sans barre dans FRISE est un repère
 * posé à son dernier jour. Géométrie : libellés de pistes 168 px, puis l'axe ; mois, bandes, barres et repères
 * partagent les mêmes bords, calculés par la même fonction (axe, donnees.ts).
 */

const DANS_BARRE = new Set(BARRES.flatMap((b) => b.etapes))

const finMois = (iso: string) => {
  const [a, m] = iso.split("-").map(Number)
  return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10)
}
const dans = (it: Item, debut: string, fin: string) => it.etape.ouverture <= fin && it.etape.fin >= debut

function usePeriode(p: Proto, a: Axe) {
  const aFaire = p.visibles.filter((i) => i.statut === "ouverte" || i.statut === "a-venir")
  const mois = a.mois.map((m) => {
    const fin = finMois(m.iso)
    return { ...m, fin, items: aFaire.filter((i) => dans(i, m.iso, fin)).sort(parFin) }
  })
  const [choix, setChoix] = useState<string | null>(null)
  // Par défaut : le premier mois, à partir d'aujourd'hui, où il y a quelque chose à faire.
  const defaut = mois.find((m) => m.items.length)?.iso ?? mois[0]?.iso
  const courant = mois.find((m) => m.iso === choix) ?? mois.find((m) => m.iso === defaut) ?? mois[0]
  return { mois, courant, choisir: setChoix }
}

const NOM_PISTE: Record<Demarche, string> = Object.fromEntries(FRISE.pistes.map((p) => [p.demarche, p.lib])) as Record<Demarche, string>

function Pistes({ p, a, demarches, tel }: { p: Proto; a: Axe; demarches: Demarche[]; tel: boolean }) {
  const faite = (ids: string[]) => ids.length > 0 && ids.every((id) => p.tous.find((i) => i.etape.id === id)?.statut === "faite")
  return (
    <>
      {demarches.map((d) => (
        <div key={d} className={`d2-piste ${d}`}>
          {BARRES.filter((b) => b.demarche === d && b.fin >= a.debut).map((b) => {
            const g = a.x(b.debut < a.debut ? a.debut : b.debut)
            const w = a.x(b.fin, true) - g
            const f = faite(b.etapes)
            return (
              <span key={b.texte} className="d2-barre" data-faite={f || undefined} data-coupee={b.debut < a.debut || undefined} style={{ left: `${g * 100}%`, width: `${w * 100}%` }} title={b.texte}>
                {f && !tel && <IcoCoche style={{ width: "13px", height: "13px", flex: "none" }} />}
                {!tel && <span>{b.texte}</span>}
              </span>
            )
          })}
          {p.visibles
            .filter((i) => i.etape.demarche === d && !DANS_BARRE.has(i.etape.id) && i.etape.fin >= a.debut)
            .map((i) => (
              <span key={i.etape.id} className="d2-repere" data-faite={i.statut === "faite" || undefined} style={{ left: `${a.x(i.etape.fin, true) * 100}%` }} title={i.etape.titre} />
            ))}
        </div>
      ))}
    </>
  )
}

function Ligne({ p, it }: { p: Proto; it: Item }) {
  return (
    <li className="d2-ligne" data-statut={it.statut} data-urgente={it.urgente || undefined}>
      <div className="d2-quand">
        <span>{dateLigne(it)}</span>
        <Rebours it={it} />
      </div>
      <div className="d2-quoi">
        <TitreLien etape={it.etape} />
        {it.statut !== "faite" && it.etape.detail && <span className="d2-detail">{it.etape.detail}</span>}
        <Etiquette d={it.etape.demarche} />
      </div>
      <Coche p={p} it={it} />
    </li>
  )
}

function ListePeriode({ p, per, id }: { p: Proto; per: ReturnType<typeof usePeriode>; id: string }) {
  const m = per.courant
  if (!m) return null
  return (
    <section className="d2-periode" aria-labelledby={id} aria-live="polite">
      <h2 id={id} className="d2-h">
        {`En ${m.long} ${m.annee}`}
        <small>{m.items.length ? `${m.items.length} ${m.items.length > 1 ? "étapes" : "étape"}` : "Rien à faire ce mois-ci"}</small>
      </h2>
      {m.items.length > 0 && (
        <ul className="d2-liste">
          {m.items.map((i) => (
            <Ligne key={i.etape.id} p={p} it={i} />
          ))}
        </ul>
      )}
    </section>
  )
}

function Faites({ p, id }: { p: Proto; id: string }) {
  const f = p.visibles.filter((i) => i.statut === "faite").sort(parFaiteLe)
  if (!f.length) return null
  return (
    <section className="d2-faites" aria-labelledby={id}>
      <h2 id={id} className="d2-h2">
        {TEXTES.titreFaites}
      </h2>
      <ul className="d2-liste">
        {f.map((i) => (
          <Ligne key={i.etape.id} p={p} it={i} />
        ))}
      </ul>
    </section>
  )
}

function BoutonMois({ m, actif, choisir, style }: { m: ReturnType<typeof usePeriode>["mois"][number]; actif: boolean; choisir: (iso: string) => void; style?: React.CSSProperties }) {
  const n = m.items.length
  return (
    <button type="button" className="d2-m" aria-pressed={actif} aria-label={`${m.long} ${m.annee}, ${n} ${n > 1 ? "étapes" : "étape"}`} onClick={() => choisir(m.iso)} style={style}>
      <span className="d2-m-nom">{m.court}</span>
      {n > 0 && <span className="d2-m-n">{n}</span>}
    </button>
  )
}

export function CalendrierOrdi({ p }: { p: Proto }) {
  const a = axe(p.jour)
  const per = usePeriode(p, a)
  const demarches = FILTRES.map((f) => f.cle).filter((d) => p.filtres[d])
  return (
    <CadreOrdi p={p} dir="calendrier" entete={<Filtres p={p} tel={false} />}>
      {p.pret && (
        <>
          <section className="d2-cal" aria-label="Calendrier, choisir un mois">
            <div className="d2-libs" aria-hidden="true">
              <span className="d2-libs-mois" />
              {demarches.map((d) => (
                <span key={d} className="d2-lib">
                  {NOM_PISTE[d]}
                </span>
              ))}
            </div>
            <div className="d2-axe">
              {per.courant && <span className="d2-bande" aria-hidden="true" style={{ left: `${per.courant.g * 100}%`, width: `${(per.courant.d - per.courant.g) * 100}%` }} />}
              <div className="d2-mois" role="group" aria-label="Mois">
                {per.mois.map((m) => (
                  <BoutonMois key={m.iso} m={m} actif={m.iso === per.courant?.iso} choisir={per.choisir} style={{ left: `${m.g * 100}%`, width: `${(m.d - m.g) * 100}%` }} />
                ))}
              </div>
              <div className="d2-pistes" aria-hidden="true">
                {per.mois.slice(1).map((m) => (
                  <i key={m.iso} className="d2-cran" style={{ left: `${m.g * 100}%` }} />
                ))}
                <Pistes p={p} a={a} demarches={demarches} tel={false} />
              </div>
              <span className="d2-auj" aria-hidden="true">
                <i className="v3-demi-soleil" />
                aujourd&apos;hui
              </span>
            </div>
          </section>
          <div className="d2-bas">
            <ListePeriode p={p} per={per} id="d2-per" />
            <aside className="d2-cote">
              <Prochaine p={p} id="d2-pe" />
              <Faites p={p} id="d2-faites" />
            </aside>
          </div>
          <Note />
        </>
      )}
    </CadreOrdi>
  )
}

export function CalendrierTel({ p }: { p: Proto }) {
  const a = axe(p.jour)
  const per = usePeriode(p, a)
  const demarches = FILTRES.map((f) => f.cle).filter((d) => p.filtres[d])
  return (
    <CadreTel p={p} dir="calendrier">
      <Filtres p={p} tel />
      {p.pret && (
        <>
          <div className="d2-tel-cal">
            <div className="d2-axe" aria-hidden="true">
              {per.courant && <span className="d2-bande" style={{ left: `${per.courant.g * 100}%`, width: `${(per.courant.d - per.courant.g) * 100}%` }} />}
              <div className="d2-pistes">
                {per.mois.slice(1).map((m) => (
                  <i key={m.iso} className="d2-cran" style={{ left: `${m.g * 100}%` }} />
                ))}
                <Pistes p={p} a={a} demarches={demarches} tel />
              </div>
              {/* Initiale de chaque mois au milieu de ses colonnes ; aucune pour un mois de moins de 5 % de l'axe (le mois entamé). */}
              <div className="d2-fm-tel">
                {per.mois
                  .filter((m) => m.d - m.g >= 0.05)
                  .map((m) => (
                    <span key={m.iso} style={{ left: `${((m.g + m.d) / 2) * 100}%` }}>
                      {m.court.slice(0, 1).toUpperCase()}
                    </span>
                  ))}
              </div>
              <span className="d2-auj">
                <i className="v3-demi-soleil" />
                aujourd&apos;hui
              </span>
            </div>
            <div className="d2-mois-tel" role="group" aria-label="Mois">
              {per.mois.map((m) => (
                <BoutonMois key={m.iso} m={m} actif={m.iso === per.courant?.iso} choisir={per.choisir} />
              ))}
            </div>
          </div>
          <ListePeriode p={p} per={per} id="d2-per-tel" />
          <Prochaine p={p} id="d2-pe-tel" />
          <Faites p={p} id="d2-faites-tel" />
          <Note />
        </>
      )}
    </CadreTel>
  )
}
