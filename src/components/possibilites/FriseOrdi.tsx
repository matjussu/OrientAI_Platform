"use client"

/**
 * Frise de « Mes possibilités » sur ordinateur (contrat 5.2, `renderFrise` de la maquette retenue, sans l'encadré
 * récapitulatif). Colonnes bac+1 à bac+5 puis « Ensuite », une ligne par domaine, une barre par formation sur ses
 * années. Exposée comme des listes de formations par domaine : la grille des années est `aria-hidden`, la durée est
 * dite dans le libellé de chaque barre.
 *
 * Poursuites : au survol (souris) ou au focus d'une barre, les formations reliées par la règle VERS_MASTER s'éclairent
 * et un trait les relie ; les autres s'estompent. Elles sont aussi dans la fiche, donc jamais réservées à la souris.
 */
import { X } from "lucide-react"
import { Fragment, useMemo, useRef, useState, type CSSProperties } from "react"

import { LIBELLE_DOMAINE } from "@/lib/panneau/domaines"
import { suitesGenerales } from "@/lib/panneau/suites"
import { couloir, repliOrdi, type EntreeFrise } from "@/lib/panneau/frise"
import { poursuites } from "@/lib/panneau/poursuites"
import { cn } from "@/lib/utils"

import { acces, DISPARUE, libelleOuvrir, lieu, nom, places, teinte } from "./commun"
import type { Domaine } from "@/lib/panneau/domaines"

const ANNEES = "repeat(5, minmax(132px, 1fr)) 116px"
const COLONNES: CSSProperties = { gridTemplateColumns: `150px ${ANNEES}` }
const EN_TETES = ["1re année", "2e année", "3e année", "4e année", "5e année"]

interface Props {
  domaines: (Domaine | null)[]
  liste: EntreeFrise[]
  /** Nombre total d'enregistrements : à 1, la frise montre en pointillés les deux premières suites générales. */
  total: number
  deplies: ReadonlySet<string>
  basculerDeplie: (cle: string) => void
  ouvrir: (e: EntreeFrise, declencheur: HTMLElement, contexte: EntreeFrise[]) => void
  retirer: (e: EntreeFrise) => void
}

const cleDomaine = (d: Domaine | null) => d ?? "aucun"

export function FriseOrdi({ domaines, liste, total, deplies, basculerDeplie, ouvrir, retirer }: Props) {
  const frise = useRef<HTMLDivElement>(null)
  // Clé « couloir|id » : une double licence a une barre dans chacun de ses deux couloirs (marche M2 des domaines).
  const barres = useRef(new Map<string, HTMLElement>())
  const [eclairage, setEclairage] = useState<{
    actif: string; ids: ReadonlySet<string>; traits: { d: string; x: number; y: number }[]
  } | null>(null)

  const couloirs = useMemo(
    () =>
      domaines.map((d) => {
        const c = couloir(liste, d)
        return { c, r: repliOrdi(c, deplies.has(cleDomaine(d))) }
      }),
    [domaines, liste, deplies],
  )
  // Ordre de lecture des barres visibles, puis des formations sans durée : c'est le précédent/suivant du panneau.
  // Une formation présente dans deux couloirs n'y est lue qu'une fois, à sa première place.
  const lecture = useMemo(() => {
    const vues = new Set<string>()
    return couloirs
      .flatMap(({ c, r }) => [...r.visibles.map((b) => b.entree), ...c.sansDuree])
      .filter((e) => !vues.has(e.item.id) && vues.add(e.item.id))
  }, [couloirs])

  /** Éclaire les poursuites d'une barre : formations reliées, et traits mesurés dans le DOM au moment du geste. */
  const eclairer = (id: string | null, cle?: string) => {
    const source = id ? lecture.find((e) => e.item.id === id) : null
    const cadre = frise.current
    const depart = id && cle ? barres.current.get(`${cle}|${id}`) : null
    if (!id || !source || !cadre || !depart) return setEclairage(null)
    const visibles = lecture.filter((e) => e.placement).map((e) => ({ id: e.item.id, ...e.item.instantane }))
    const p = poursuites({ id, ...source.item.instantane }, visibles)
    if (!p) return setEclairage({ actif: id, ids: new Set(), traits: [] })
    const R = cadre.getBoundingClientRect()
    const A = depart.getBoundingClientRect()
    const traits = p.liees.flatMap((g) => [...barres.current].filter(([k]) => k.endsWith(`|${g.id}`)).map(([, el]) => {
      const B = el.getBoundingClientRect()
      const [P, Q] = p.sens === "depuis" ? [B, A] : [A, B]
      const x1 = P.right - R.left, y1 = P.top + P.height / 2 - R.top
      const x2 = Q.left - R.left, y2 = Q.top + Q.height / 2 - R.top
      const mx = (x1 + x2) / 2
      return { d: `M${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`, x: x2, y: y2 }
    }))
    setEclairage({ actif: id, ids: new Set(p.liees.map((g) => g.id)), traits })
  }
  const actif = eclairage?.actif ?? null
  const liees = eclairage?.ids.size ? eclairage.ids : null

  return (
    <div className="relative overflow-x-auto overscroll-x-contain rounded-[14px] border border-border bg-card">
      <div ref={frise} className="relative min-w-[860px]">
        <div aria-hidden="true" className="grid border-b border-border bg-card" style={COLONNES}>
          <div />
          {EN_TETES.map((t, k) => (
            <div key={t} className="border-l border-border px-3 py-2.5 font-mono text-[11.5px] uppercase leading-tight tracking-[0.06em] text-muted-foreground">
              {t}
              <b className="mt-0.5 block font-heading text-[18px] font-normal normal-case italic leading-tight tracking-normal text-ink">Bac+{k + 1}</b>
            </div>
          ))}
          <div className="border-l border-border px-3 py-2.5 font-mono text-[11.5px] uppercase leading-tight tracking-[0.06em] text-muted-foreground">
            Ensuite
            <b className="mt-0.5 block font-heading text-[18px] font-normal normal-case italic leading-tight tracking-normal text-ink">et après</b>
          </div>
        </div>

        {couloirs.map(({ c, r }) => {
          const cle = cleDomaine(c.domaine)
          const titreId = `frise-${cle}`
          const t = teinte(c.domaine)
          const unique = total === 1 ? c.barres[0]?.entree : undefined
          const fantomes = unique?.placement ? suitesGenerales(unique.item.instantane.type, unique.item.instantane.type_libelle).slice(0, 2) : []
          const rangsBarres = Math.max(r.replie ? 4 : c.nbRangs, fantomes.length, c.barres.length ? 1 : 0)
          const rangPlus = r.replie ? rangsBarres + 1 : 0
          const rangSans = c.sansDuree.length ? rangsBarres + (r.replie ? 2 : 1) : 0
          const nbRangs = Math.max(rangsBarres, rangPlus, rangSans, 1)
          return (
            <section key={cle} aria-labelledby={titreId} className="relative border-b border-border last:border-b-0">
              <div className="grid" style={{ gridTemplateColumns: `150px minmax(0, 1fr)` }}>
                <div className="sticky left-0 z-[2] flex flex-col gap-1.5 border-r border-border bg-card px-3 py-3.5">
                  <h2 id={titreId} className="font-heading text-[19px] italic leading-tight text-ink">
                    {c.domaine ? LIBELLE_DOMAINE[c.domaine] : "Domaine non précisé"}
                  </h2>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {c.total} formation{c.total > 1 ? "s" : ""}
                  </span>
                  {r.repliable && (
                    <button
                      type="button"
                      onClick={() => basculerDeplie(cle)}
                      aria-expanded={!r.replie}
                      className="focus-ring-strong -mx-1 self-start rounded px-1 text-left text-[12px] text-muted-foreground underline underline-offset-[3px] hover:text-ink"
                    >
                      {r.replie ? "Tout afficher" : "Réduire"}
                    </button>
                  )}
                </div>

                <div
                  className="relative grid gap-y-2 py-2.5"
                  style={{ gridTemplateColumns: ANNEES, gridTemplateRows: `repeat(${nbRangs}, minmax(64px, auto))` }}
                >
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid" style={{ gridTemplateColumns: ANNEES }}>
                    {Array.from({ length: 6 }, (_, k) => (
                      <i key={k} className={cn(k > 0 && "border-l border-dashed border-border/70")} />
                    ))}
                  </div>

                  {c.barres.length > 0 && (
                    <ul
                      className="col-span-full grid grid-cols-subgrid grid-rows-subgrid"
                      style={{ gridRow: `1 / span ${rangsBarres}` }}
                    >
                      {r.visibles.map(({ entree: e, rang }) => {
                        const [a, f] = e.placement!.annees
                        const id = e.item.id
                        const eclairee = !!liees && (id === actif || liees.has(id))
                        const estompee = !!liees && !eclairee
                        const disparue = !!e.item.disparue_le
                        return (
                          <li
                            key={id}
                            ref={(el) => {
                              if (el) barres.current.set(`${cle}|${id}`, el)
                              else barres.current.delete(`${cle}|${id}`)
                            }}
                            style={{ gridColumn: `${a} / ${f + 1}`, gridRow: rang + 1 }}
                            onPointerEnter={(ev) => ev.pointerType === "mouse" && eclairer(id, cle)}
                            onPointerLeave={(ev) => ev.pointerType === "mouse" && eclairer(null)}
                            onFocus={() => actif !== id && eclairer(id, cle)}
                            onBlur={(ev) => !ev.currentTarget.contains(ev.relatedTarget as Node | null) && eclairer(null)}
                            className={cn(
                              "group relative mx-1.5 min-w-0 rounded-xl border border-transparent transition-[opacity,box-shadow,transform] duration-200 motion-reduce:transition-none",
                              "hover:shadow-[0_8px_22px_rgba(21,21,26,0.10)] focus-within:shadow-[0_8px_22px_rgba(21,21,26,0.10)]",
                              disparue ? "bg-soft text-muted-foreground" : cn(t.fond, "text-ink"),
                              eclairee && "-translate-y-px border-ink/15 shadow-[0_8px_22px_rgba(21,21,26,0.10)] motion-reduce:translate-y-0",
                              estompee && "opacity-35",
                            )}
                          >
                            <span aria-hidden="true" className={cn("absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded", disparue ? "bg-muted-foreground" : t.trait)} />
                            <button
                              type="button"
                              aria-haspopup="dialog"
                              aria-label={libelleOuvrir(e)}
                              onClick={(ev) => ouvrir(e, ev.currentTarget, lecture)}
                              className="focus-ring-strong flex h-full w-full min-w-0 flex-col gap-0.5 rounded-xl py-2 pr-10 pl-3 text-left"
                            >
                              <span className="truncate text-[13.5px] font-semibold leading-snug">{nom(e)}</span>
                              <span className="truncate text-[12px] text-ink/75">{lieu(e)}</span>
                              <span className="mt-0.5 flex flex-wrap gap-x-2 font-mono text-[11px] text-muted-foreground">
                                {disparue ? (
                                  <span>{DISPARUE}</span>
                                ) : (
                                  <>
                                    {acces(e) && (
                                      <span>
                                        accès <b className={cn("font-medium", t.texte)}>{acces(e)}</b>
                                      </span>
                                    )}
                                    {places(e) && <span>{places(e)}</span>}
                                  </>
                                )}
                              </span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Retirer ${nom(e)}`}
                              onClick={() => retirer(e)}
                              className="focus-ring-strong absolute top-0 right-0 inline-flex size-11 items-center justify-center rounded-xl text-muted-foreground opacity-60 hover:text-ink hover:opacity-100 focus-visible:opacity-100 group-hover:opacity-100"
                            >
                              <X aria-hidden="true" className="size-4" />
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}

                  {unique?.placement &&
                    fantomes.map((s, j) => {
                      const debut = Math.min(unique.placement!.annees[1] + 1, 6)
                      return (
                        <div
                          key={s}
                          aria-hidden="true"
                          style={{ gridColumn: `${debut} / ${Math.min(debut + 2, 7)}`, gridRow: j + 1 }}
                          className="mx-1.5 flex flex-col gap-0.5 rounded-xl border-[1.5px] border-dashed border-border px-3 py-2 text-[12.5px] text-muted-foreground"
                        >
                          <b className="text-[13px] font-semibold text-ink/80">{s.split(",")[0]}</b>
                          <span>suite générale</span>
                        </div>
                      )
                    })}

                  {r.replie && (
                    <div style={{ gridColumn: "1 / -1", gridRow: rangPlus }} className="self-center px-1.5">
                      <button
                        type="button"
                        aria-expanded={false}
                        onClick={() => basculerDeplie(cle)}
                        className="focus-ring-strong min-h-11 rounded-[10px] bg-soft px-3 text-[13px] font-semibold text-ink hover:bg-soft/70"
                      >
                        Voir les {r.caches} autres
                      </button>
                    </div>
                  )}

                  {c.sansDuree.length > 0 && (
                    <div style={{ gridColumn: "1 / -1", gridRow: rangSans }} className="flex flex-col gap-1.5 px-1.5">
                      <p className="text-[12px] text-muted-foreground">Durée non précisée dans nos données</p>
                      <ul className="flex flex-wrap gap-2">
                        {c.sansDuree.map((e) => (
                          <li key={e.item.id} className="group relative max-w-full">
                            <button
                              type="button"
                              aria-haspopup="dialog"
                              aria-label={libelleOuvrir(e)}
                              onClick={(ev) => ouvrir(e, ev.currentTarget, lecture)}
                              className={cn(
                                "focus-ring-strong flex min-h-11 max-w-full flex-col rounded-xl border-[1.5px] border-dashed border-border py-1.5 pr-10 pl-3 text-left",
                                e.item.disparue_le && "text-muted-foreground",
                              )}
                            >
                              <span className="truncate text-[13px] font-semibold">{nom(e)}</span>
                              <span className="truncate text-[11.5px] text-muted-foreground">
                                {e.item.disparue_le ? DISPARUE : lieu(e)}
                              </span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Retirer ${nom(e)}`}
                              onClick={() => retirer(e)}
                              className="focus-ring-strong absolute top-0 right-0 inline-flex size-11 items-center justify-center rounded-xl text-muted-foreground hover:text-ink"
                            >
                              <X aria-hidden="true" className="size-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )
        })}

        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] size-full overflow-visible">
          {(eclairage?.traits ?? []).map((t, k) => (
            <Fragment key={k}>
              <path d={t.d} fill="none" className="stroke-primary" strokeWidth="1.6" strokeDasharray="4 4" opacity="0.85" />
              <circle cx={t.x} cy={t.y} r="3" className="fill-primary" />
            </Fragment>
          ))}
        </svg>
      </div>
    </div>
  )
}
