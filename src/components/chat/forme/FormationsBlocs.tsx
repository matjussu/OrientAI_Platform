"use client"

import { ArrowDown, ArrowUp, ArrowUpDown, ExternalLink } from "lucide-react"
import { useMemo, useState } from "react"

import type { Bloc, Chiffre, FormationBloc, Formations } from "@/lib/api/forme-schemas"
import { cn } from "@/lib/utils"

import { formaterValeur } from "./decouper"

/**
 * Blocs de formations construits par le code (lot B « forme », OrientIA docs/forme/CONTRAT-forme-lotB.md, sections 2
 * et 5.3). Le back choisit la forme (fiche, liste, tableau) ; ce composant ne fait que la rendre. Chaque chiffre est
 * suivi de sa source ; le nom officiel est un lien quand la base en a un, jamais un lien fabriqué.
 */

const TITRE_PLATEFORME = { parcoursup: "Parcoursup", monmaster: "MonMaster" } as const
const VISIBLES_GROUPE = 10

function LienExterne({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn("focus-ring-strong", className)}>
      {children}
      <ExternalLink aria-hidden="true" className="ml-0.5 inline-block size-3 align-[-1px]" />
      <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
    </a>
  )
}

function NomFormation({ f, titre: Titre = "p", compact = false }: { f: FormationBloc; titre?: "p" | "h4"; compact?: boolean }) {
  const lieu = [f.etablissement, f.commune].filter(Boolean).join(", ")
  return (
    <div className="min-w-0">
      <Titre className={cn("font-semibold leading-snug text-ink", compact ? "text-[13px] sm:text-[14px]" : "text-[14px]")}>
        {f.lien ? (
          <LienExterne href={f.lien} className="underline decoration-primary/30 underline-offset-2 hover:decoration-primary">
            {f.nom}
          </LienExterne>
        ) : (
          f.nom
        )}
      </Titre>
      {f.specialite ? <p className="text-[12.5px] leading-snug text-ink/80">{f.specialite}</p> : null}
      {lieu || f.apprentissage ? (
        <p className="text-[12px] leading-snug text-muted-foreground">
          {lieu}
          {f.apprentissage ? `${lieu ? " · " : ""}en apprentissage` : ""}
        </p>
      ) : null}
    </div>
  )
}

/** Libellé court de la source : la session n'est ajoutée que si le libellé ne la dit pas déjà. */
export function texteSource(c: Chiffre): string {
  return c.session && !c.source.libelle.includes(c.session) ? `${c.source.libelle}, ${c.session}` : c.source.libelle
}

function SourceChiffre({ c }: { c: Chiffre }) {
  const texte = texteSource(c)
  return c.source.url ? (
    <LienExterne href={c.source.url} className="font-mono text-[10.5px] leading-tight text-muted-foreground hover:text-ink">
      {texte}
    </LienExterne>
  ) : (
    <span className="font-mono text-[10.5px] leading-tight text-muted-foreground">{texte}</span>
  )
}

/** Dans une cellule de tableau, la source tient dans une icône : lien nommé pour les lecteurs d'écran, info-bulle sinon. */
function SourceIcone({ c }: { c: Chiffre }) {
  const texte = `source : ${texteSource(c)}`
  return c.source.url ? (
    <a
      href={c.source.url}
      target="_blank"
      rel="noopener noreferrer"
      title={texte}
      className="focus-ring-strong inline-flex rounded text-muted-foreground hover:text-ink"
    >
      <ExternalLink aria-hidden="true" className="size-3" />
      <span className="sr-only">{texte} (ouvre dans un nouvel onglet)</span>
    </a>
  ) : (
    <span title={texte} className="inline-flex text-[10px] text-muted-foreground">
      <span aria-hidden="true">·</span>
      <span className="sr-only">{texte}</span>
    </span>
  )
}

function Fiche({ f }: { f: FormationBloc }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4" data-forme="fiche">
      <NomFormation f={f} titre="h4" />
      {f.chiffres.length > 0 && (
        <dl className="grid grid-cols-1 gap-x-5 gap-y-2.5 sm:grid-cols-2">
          {f.chiffres.map((c) => (
            <div key={c.champ} className="flex flex-col">
              <dt className="text-[12px] text-muted-foreground">{c.libelle}</dt>
              <dd className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-[16px] font-semibold tabular-nums text-ink">{formaterValeur(c.valeur, c.unite)}</span>
                <SourceChiffre c={c} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

function Liste({ formations }: { formations: FormationBloc[] }) {
  return (
    <ul className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card" data-forme="liste">
      {formations.map((f) => (
        <li key={f.id} className="flex flex-col gap-2.5 px-4 py-3">
          <NomFormation f={f} />
          {f.chiffres.length > 0 && (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
              {f.chiffres.map((c) => (
                <div key={c.champ} className="flex min-w-0 flex-col">
                  <dt className="text-[11px] leading-tight text-muted-foreground">{c.libelle}</dt>
                  <dd className="flex min-w-0 flex-col">
                    <span className="text-[14px] font-semibold tabular-nums text-ink">{formaterValeur(c.valeur, c.unite)}</span>
                    <SourceChiffre c={c} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </li>
      ))}
    </ul>
  )
}

type Tri = { champ: string; sens: "asc" | "desc" } | null

function valeurDe(f: FormationBloc, champ: string): number | null {
  const c = f.chiffres.find((x) => x.champ === champ)
  return c && typeof c.valeur === "number" ? c.valeur : null
}

/** Tri numérique ; les valeurs manquantes restent en bas dans les deux sens (contrat 2.2, R3). */
export function trier(formations: FormationBloc[], tri: NonNullable<Tri>): FormationBloc[] {
  return [...formations].sort((a, b) => {
    const va = valeurDe(a, tri.champ)
    const vb = valeurDe(b, tri.champ)
    if (va === null && vb === null) return 0
    if (va === null) return 1
    if (vb === null) return -1
    return tri.sens === "asc" ? va - vb : vb - va
  })
}

function Tableau({ bloc }: { bloc: Bloc }) {
  const [tri, setTri] = useState<Tri>(null)
  const [tout, setTout] = useState(false)
  const colonnes = useMemo(() => {
    const vues = new Map<string, string>()
    for (const f of bloc.formations) for (const c of f.chiffres) if (!vues.has(c.champ)) vues.set(c.champ, c.libelle)
    return [...vues.entries()]
  }, [bloc.formations])

  const groupe = bloc.groupe_par_etablissement && tri === null
  const lignes = tri
    ? trier(bloc.formations, tri)
    : groupe
      ? [...bloc.formations].sort((a, b) => (a.etablissement ?? "").localeCompare(b.etablissement ?? "", "fr"))
      : bloc.formations
  const limite = bloc.groupe_par_etablissement && !tout ? VISIBLES_GROUPE : lignes.length
  const visibles = lignes.slice(0, limite)

  const cliquer = (champ: string) =>
    setTri((t) => (t?.champ !== champ ? { champ, sens: "desc" } : t.sens === "desc" ? { champ, sens: "asc" } : null))

  return (
    <div className="flex flex-col gap-2" data-forme="tableau">
      {/* Zone qui défile horizontalement sur téléphone : focusable pour être parcourue au clavier (axe
          « scrollable-region-focusable », WCAG 2.1.1), d'où le tabIndex sur une région nommée. */}
      <div
        className="overflow-x-auto rounded-xl border border-border bg-card"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        role="region"
        aria-label={`Tableau de ${bloc.formations.length} formations, triable par colonne`}
      >
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="min-w-[116px] px-2 py-2 text-[12px] font-semibold text-muted-foreground sm:min-w-[240px] sm:px-3">
                Formation
              </th>
              {colonnes.map(([champ, libelle]) => {
                const actif = tri?.champ === champ
                const Icone = !actif ? ArrowUpDown : tri.sens === "asc" ? ArrowUp : ArrowDown
                return (
                  <th
                    key={champ}
                    scope="col"
                    aria-sort={actif ? (tri.sens === "asc" ? "ascending" : "descending") : "none"}
                    className="px-2 py-2 text-right align-bottom text-[12px] font-semibold leading-tight text-muted-foreground sm:px-3"
                  >
                    <button
                      type="button"
                      onClick={() => cliquer(champ)}
                      className="focus-ring-strong inline-flex items-center gap-1 rounded hover:text-ink"
                    >
                      {libelle}
                      <Icone aria-hidden="true" className="size-3" />
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {visibles.map((f, k) => {
              const entete = groupe && (k === 0 || f.etablissement !== visibles[k - 1].etablissement)
              return [
                entete ? (
                  <tr key={`g-${f.id}`} className="bg-soft/70">
                    <th colSpan={colonnes.length + 1} scope="colgroup" className="px-2 py-1.5 text-left text-[12px] font-semibold text-ink sm:px-3">
                      {f.etablissement}
                    </th>
                  </tr>
                ) : null,
                <tr key={f.id} className="border-b border-border last:border-0">
                  <td className="px-2 py-2 align-top sm:px-3">
                    <NomFormation f={groupe ? { ...f, etablissement: null } : f} compact />
                  </td>
                  {colonnes.map(([champ]) => {
                    const c = f.chiffres.find((x) => x.champ === champ)
                    return (
                      <td key={champ} className="px-2 py-2 text-right align-top sm:px-3">
                        {c ? (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap">
                            <span className="font-semibold tabular-nums text-ink">{formaterValeur(c.valeur, c.unite)}</span>
                            <SourceIcone c={c} />
                          </span>
                        ) : (
                          <span className="text-muted-foreground">
                            <span aria-hidden="true">·</span>
                            <span className="sr-only">non disponible</span>
                          </span>
                        )}
                      </td>
                    )
                  })}
                </tr>,
              ]
            })}
          </tbody>
        </table>
      </div>
      {lignes.length > limite && (
        <button
          type="button"
          onClick={() => setTout(true)}
          className="focus-ring-strong w-fit rounded-md text-[12.5px] font-medium text-primary underline-offset-2 hover:underline"
        >
          Voir les {lignes.length - limite} autres formations
        </button>
      )}
    </div>
  )
}

function BlocRendu({ bloc, titre }: { bloc: Bloc; titre: boolean }) {
  return (
    <section className="flex flex-col gap-2" aria-label={`Formations ${TITRE_PLATEFORME[bloc.plateforme]}`}>
      {titre && (
        <h4 className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {TITRE_PLATEFORME[bloc.plateforme]}
        </h4>
      )}
      {bloc.forme === "fiche" ? (
        <Fiche f={bloc.formations[0]} />
      ) : bloc.forme === "liste" ? (
        <Liste formations={bloc.formations} />
      ) : (
        <Tableau bloc={bloc} />
      )}
    </section>
  )
}

export function FormationsBlocs({ formations }: { formations: Formations }) {
  const deux = formations.blocs.length > 1
  return (
    <div className="flex flex-col gap-4" data-testid="formations">
      {formations.blocs.map((b) => (
        <BlocRendu key={b.plateforme} bloc={b} titre={deux} />
      ))}
    </div>
  )
}
