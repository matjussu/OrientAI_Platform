"use client"

/**
 * Page « Mes possibilités » (OrientIA docs/panneau/CONTRAT-panneau.md, sections 5.2 et 5.3). Les vrais états 0, 1, 6
 * et 30, sans l'encadré récapitulatif (Matteo). La frise change de forme sous 600 px de largeur de conteneur, comme la
 * maquette retenue : la largeur est celle de la colonne de la page, pas de la fenêtre (la barre latérale en prend une
 * partie sur ordinateur).
 *
 * À l'ouverture, les enregistrements sont rafraîchis par la route des fiches (contrat 5.5) ; en cas d'échec, la frise
 * reste dessinée sur les instantanés.
 */
import { useEffect, useMemo, useRef, useState, type RefObject } from "react"

import { usePossibilites } from "@/contexts/possibilites-context"
import { LIBELLE_DOMAINE, type Domaine } from "@/lib/panneau/domaines"
import { dans, domainesPresents, entrees, type EntreeFrise } from "@/lib/panneau/frise"
import { cn } from "@/lib/utils"

import { teinte } from "./commun"
import { FriseOrdi } from "./FriseOrdi"
import { FriseTelephone } from "./FriseTelephone"
import { FriseVide } from "./FriseVide"

export const SEUIL_TELEPHONE_PX = 600

/** Largeur du conteneur, mesurée par ResizeObserver (qui rend aussi la taille initiale). `null` avant la mesure. */
function useLargeur(ref: RefObject<HTMLElement | null>): number | null {
  const [largeur, setLargeur] = useState<number | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return
    const obs = new ResizeObserver(([e]) => setLargeur(e.contentRect.width))
    obs.observe(el)
    return () => obs.disconnect()
  }, [ref])
  // Sans ResizeObserver (navigateur très ancien) : la frise d'ordinateur, qui défile latéralement au besoin.
  return typeof ResizeObserver === "undefined" ? Number.POSITIVE_INFINITY : largeur
}

export function MesPossibilites() {
  const possibilites = usePossibilites()
  const conteneur = useRef<HTMLDivElement>(null)
  const largeur = useLargeur(conteneur)
  const [filtre, setFiltre] = useState<Domaine | null | "tous">("tous")
  const [deplies, setDeplies] = useState<ReadonlySet<string>>(new Set())
  const rafraichi = useRef(false)

  const pret = possibilites?.pret ?? false
  const items = possibilites?.donnees.items
  const rafraichir = possibilites?.rafraichirEnregistrees

  useEffect(() => {
    if (!pret || !rafraichir || rafraichi.current) return
    rafraichi.current = true
    if (items?.length) void rafraichir()
  }, [pret, rafraichir, items])

  const liste = useMemo(() => entrees(items ?? []), [items])
  const domaines = useMemo(() => domainesPresents(liste), [liste])
  const filtreActif = filtre !== "tous" && domaines.includes(filtre) ? filtre : "tous"
  const affiches = filtreActif === "tous" ? domaines : [filtreActif]

  if (!possibilites) return null
  const n = liste.length

  const ouvrir = (e: EntreeFrise, declencheur: HTMLElement, contexte: EntreeFrise[]) =>
    possibilites.ouvrir(
      e.item.id,
      contexte.map((x) => ({ id: x.item.id, instantane: x.item.instantane })),
      declencheur,
    )
  const retirer = (e: EntreeFrise) => possibilites.basculer(e.item.id, e.item.instantane)
  const basculerDeplie = (cle: string) =>
    setDeplies((d) => {
      const s = new Set(d)
      if (s.has(cle)) s.delete(cle)
      else s.add(cle)
      return s
    })

  const telephone = largeur !== null && largeur < SEUIL_TELEPHONE_PX

  return (
    <div ref={conteneur} className="mx-auto flex w-full max-w-[1180px] min-w-0 flex-col gap-4 px-4 pt-5 pb-10 min-[600px]:px-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-[32px] italic leading-tight text-ink">Mes possibilités</h1>
        <p className="text-[14px] text-muted-foreground">
          {n === 0
            ? "Les formations que tu enregistres, rangées par année d'études."
            : `${n} formation${n > 1 ? "s" : ""} enregistrée${n > 1 ? "s" : ""}, rangée${n > 1 ? "s" : ""} par année d'études.`}
        </p>
      </header>

      {!pret || largeur === null ? (
        <p role="status" className="sr-only">
          Chargement de tes enregistrements
        </p>
      ) : n === 0 ? (
        <FriseVide illisible={possibilites.etat === "illisible"} />
      ) : (
        <>
          {domaines.length > 1 && (
            <div role="group" aria-label="Filtrer par domaine" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] min-[600px]:mx-0 min-[600px]:flex-wrap min-[600px]:px-0">
              {(["tous", ...domaines] as const).map((d) => {
                const presse = filtreActif === d
                const compte = d === "tous" ? n : liste.filter((e) => dans(e, d)).length
                return (
                  <button
                    key={d ?? "aucun"}
                    type="button"
                    aria-pressed={presse}
                    onClick={() => setFiltre(d)}
                    className={cn(
                      "focus-ring-strong inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px]",
                      presse ? "border-ink bg-ink text-background" : "border-border bg-card text-ink hover:bg-soft",
                    )}
                  >
                    {d !== "tous" && <span aria-hidden="true" className={cn("size-2 rounded-full", teinte(d).trait)} />}
                    {d === "tous" ? "Tous" : d ? LIBELLE_DOMAINE[d] : "Domaine non précisé"}
                    <span className="font-mono text-[11px] opacity-70">{compte}</span>
                  </button>
                )
              })}
            </div>
          )}

          {n === 1 && (
            <p className="rounded-xl bg-primary/10 px-3 py-2.5 text-[13px] text-ink">
              En pointillés : les suites générales de cette formation. Enregistre d&apos;autres formations pour les comparer
              sur la même frise.
            </p>
          )}

          {telephone ? (
            <FriseTelephone
              domaines={affiches}
              liste={liste}
              total={n}
              deplies={deplies}
              basculerDeplie={basculerDeplie}
              ouvrir={ouvrir}
            />
          ) : (
            <>
              <FriseOrdi
                domaines={affiches}
                liste={liste}
                total={n}
                deplies={deplies}
                basculerDeplie={basculerDeplie}
                ouvrir={ouvrir}
                retirer={retirer}
              />
              <p className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-muted-foreground">
                {domaines.map((d) => (
                  <span key={d ?? "aucun"} className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className={cn("size-2.5 rounded-[3px]", teinte(d).trait)} />
                    {d ? LIBELLE_DOMAINE[d] : "Domaine non précisé"}
                  </span>
                ))}
                <span>
                  Survole ou parcours au clavier une licence, un BUT ou un master : les poursuites possibles parmi tes
                  formations s&apos;éclairent.
                </span>
              </p>
            </>
          )}
        </>
      )}
    </div>
  )
}
