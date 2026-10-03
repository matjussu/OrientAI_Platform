"use client"

/**
 * Frise de « Mes possibilités » sur téléphone, repensée (contrat 5.3, `renderFrisePhone` de la maquette retenue) : une
 * formation par ligne, nom entier jamais tronqué, puis sa barre posée sur une règle bac+1 à bac+5 et « après ». La règle
 * reste collée en haut pendant le défilement, toutes les barres s'alignent sur elle. Aucun défilement latéral.
 * Poursuites : dans la fiche, pas au survol.
 */
import type { CSSProperties } from "react"

import { LIBELLE_DOMAINE, type Domaine } from "@/lib/panneau/domaines"
import { SANS_DUREE } from "@/lib/panneau/durees"
import { couloir, repliTelephone, type EntreeFrise } from "@/lib/panneau/frise"
import { suitesGenerales } from "@/lib/panneau/suites"
import { cn } from "@/lib/utils"

import { acces, DISPARUE, libelleOuvrir, lieu, nom, places, teinte } from "./commun"

const PISTE: CSSProperties = { gridTemplateColumns: "repeat(5, minmax(0, 1fr)) minmax(0, 0.8fr)" }
// La règle déborde de la marge de la page (-mx-4) pour couvrir toute la largeur, puis se recale sur la piste des lignes :
// marge de la page (1rem) + bordure (1px) + padding (0.75rem) de chaque ligne. Sans ce recalage, « bac+1 » tombait à
// droite du début des barres (capture du 02/10, 390 px).
const REGLE: CSSProperties = { ...PISTE, paddingInline: "calc(1rem + 1px + 0.75rem)" }

interface Props {
  domaines: (Domaine | null)[]
  liste: EntreeFrise[]
  total: number
  deplies: ReadonlySet<string>
  basculerDeplie: (cle: string) => void
  ouvrir: (e: EntreeFrise, declencheur: HTMLElement, contexte: EntreeFrise[]) => void
}

const cleDomaine = (d: Domaine | null) => d ?? "aucun"

export function FriseTelephone({ domaines, liste, total, deplies, basculerDeplie, ouvrir }: Props) {
  const couloirs = domaines.map((d) => {
    const c = couloir(liste, d)
    return { c, r: repliTelephone(c, deplies.has(cleDomaine(d))) }
  })
  // Une double licence est dans ses deux couloirs, mais lue une seule fois (précédent/suivant du panneau).
  const vues = new Set<string>()
  const lecture = couloirs.flatMap(({ r }) => r.visibles).filter((e) => !vues.has(e.item.id) && vues.add(e.item.id))

  return (
    <div className="flex flex-col gap-3.5">
      <div
        aria-hidden="true"
        data-testid="regle-annees"
        className="sticky top-0 z-[5] -mx-4 grid border-b border-border bg-card/95 pt-2 pb-1.5 backdrop-blur-sm"
        style={REGLE}
      >
        {[1, 2, 3, 4, 5].map((k) => (
          <span key={k} className="text-center font-mono text-[10.5px] leading-tight tracking-[0.04em] text-muted-foreground">
            bac<b className="block font-heading text-[15px] font-normal italic leading-tight tracking-normal text-ink">+{k}</b>
          </span>
        ))}
        <span className="self-end text-center font-mono text-[10.5px] leading-tight text-muted-foreground">après</span>
      </div>

      {couloirs.map(({ c, r }) => {
        const cle = cleDomaine(c.domaine)
        const t = teinte(c.domaine)
        const titreId = `frise-tel-${cle}`
        const unique = total === 1 ? r.visibles[0] : undefined
        const fantomes = unique?.placement ? suitesGenerales(unique.item.instantane.type, unique.item.instantane.type_libelle).slice(0, 2) : []
        return (
          <section key={cle} aria-labelledby={titreId} className="flex flex-col gap-2">
            <h2 id={titreId} className="flex items-center gap-2 font-heading text-[21px] italic leading-tight text-ink">
              <span aria-hidden="true" className={cn("size-2.5 rounded-full", t.trait)} />
              {c.domaine ? LIBELLE_DOMAINE[c.domaine] : "Domaine non précisé"}
              <span className="font-mono text-[12px] not-italic text-muted-foreground">{c.total}</span>
            </h2>
            <ul className="flex flex-col gap-2">
              {r.visibles.map((e) => {
                const disparue = !!e.item.disparue_le
                return (
                  <li key={e.item.id}>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={libelleOuvrir(e)}
                      onClick={(ev) => ouvrir(e, ev.currentTarget, lecture)}
                      className={cn(
                        "focus-ring-strong flex w-full min-w-0 flex-col gap-2 rounded-[14px] border border-border bg-card px-3 pt-2.5 pb-3 text-left active:bg-soft",
                        disparue && "text-muted-foreground",
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block text-[14.5px] font-semibold leading-snug [overflow-wrap:anywhere]">
                          {nom(e)}
                        </span>
                        <span className="block text-[12px] leading-snug text-muted-foreground [overflow-wrap:anywhere]">
                          {lieu(e)}
                          {disparue ? (
                            <> · {DISPARUE}</>
                          ) : (
                            <>
                              {acces(e) && (
                                <>
                                  {" "}· accès <b className={cn("font-mono font-medium", t.texte)}>{acces(e)}</b>
                                </>
                              )}
                              {places(e) && <> · {places(e)}</>}
                            </>
                          )}
                        </span>
                      </span>
                      {e.placement ? (
                        <span aria-hidden="true" className="relative grid h-3 items-center" style={PISTE}>
                          <span className="absolute inset-0 grid" style={PISTE}>
                            {Array.from({ length: 6 }, (_, k) => (
                              <i key={k} className={cn(k > 0 && "border-l border-dashed border-border")} />
                            ))}
                          </span>
                          <span
                            className={cn("relative z-[1] mx-0.5 h-2.5 rounded-[5px]", disparue ? "bg-muted-foreground/50" : t.trait)}
                            style={{ gridRow: 1, gridColumn: `${e.placement.annees[0]} / ${e.placement.annees[1] + 1}` }}
                          />
                          <span
                            className={cn("relative z-[1] mx-1 h-0 border-t-2 border-dashed opacity-50", disparue ? "border-muted-foreground" : t.bordure)}
                            style={{ gridRow: 1, gridColumn: `${e.placement.annees[1] + 1} / 7` }}
                          />
                        </span>
                      ) : (
                        <span className="text-[12px] text-muted-foreground">{SANS_DUREE}</span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
            {fantomes.length > 0 && (
              <div className="flex flex-wrap gap-1.5" aria-label="Suites générales">
                {fantomes.map((s) => (
                  <span key={s} className="rounded-[10px] border-[1.5px] border-dashed border-border px-2.5 py-1 text-[12px] text-ink/80">
                    Ensuite : {s.split(",")[0]}
                  </span>
                ))}
              </div>
            )}
            {r.repliable && (
              <button
                type="button"
                aria-expanded={!r.replie}
                onClick={() => basculerDeplie(cle)}
                className="focus-ring-strong min-h-11 self-start rounded-[10px] bg-soft px-3 text-[13px] font-semibold text-ink hover:bg-soft/70"
              >
                {r.replie ? `Voir les ${r.caches} autres` : "Réduire"}
              </button>
            )}
          </section>
        )
      })}

      <p className="text-[12px] text-muted-foreground">
        Trait plein : les années de la formation. Pointillés : ce qu&apos;elle ouvre ensuite.
      </p>
    </div>
  )
}
