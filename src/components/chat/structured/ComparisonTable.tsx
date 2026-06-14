"use client"

import { ArrowUpRight, Minus } from "lucide-react"
import { motion } from "motion/react"

import { cn } from "@/lib/utils"
import type { ComparisonTable as ComparisonTableData } from "@/lib/api/narrative-schemas"
import {
  detectStatKind,
  extractSourceMarkers,
  isUnavailableValue,
  mergeSources,
  parseMarkdownLink,
  type StatKind,
} from "@/lib/api/narrative-parse"

import { SourceChip } from "./SourceChip"
import { StatCallout } from "./StatCallout"

interface ComparisonTableProps {
  table: ComparisonTableData
  resolveUrl?: (code: string) => string | null
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

/** Une cellule resolue : texte nettoye + meta de rendu. */
interface ResolvedCell {
  text: string
  sources: string[]
  unavailable: boolean
  isStat: boolean
}

/** Raccourcit un libelle d'option pour le label de callout (evite les pavers). */
function truncateLabel(label: string, max = 34): string {
  if (label.length <= max) return label
  return `${label.slice(0, max - 1).trimEnd()}…`
}

function resolveCell(rawValue: string, criterionLabel: string): ResolvedCell {
  const { text, sources } = extractSourceMarkers(rawValue ?? "")
  const unavailable = isUnavailableValue(rawValue ?? "")
  const isStat = !unavailable && detectStatKind(criterionLabel, rawValue ?? "") !== null
  return { text: text || rawValue || "", sources, unavailable, isStat }
}

/** En-tete d'option : libelle nettoye + url eventuelle. */
function OptionHeader({
  rawOption,
  resolveUrl,
}: {
  rawOption: string
  resolveUrl?: (code: string) => string | null
}) {
  const { label, url } = parseMarkdownLink(rawOption)
  if (url) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="focus-ring-strong group/opt inline-flex items-start gap-1 rounded-sm text-[13.5px] font-semibold leading-snug text-ink transition-colors duration-150 ease-out hover:text-primary"
      >
        <span>{label}</span>
        <ArrowUpRight
          aria-hidden="true"
          className="mt-0.5 size-3 shrink-0 text-muted-foreground transition-all duration-200 ease-out group-hover/opt:-translate-y-px group-hover/opt:translate-x-px group-hover/opt:text-primary"
        />
        <span className="sr-only"> (ouvre la fiche dans un nouvel onglet)</span>
      </a>
    )
  }
  void resolveUrl
  return (
    <span className="text-[13.5px] font-semibold leading-snug text-ink">
      {label}
    </span>
  )
}

/** Contenu d'une cellule (partage desktop / mobile). */
function CellContent({
  cell,
  resolveUrl,
  optionUrl,
}: {
  cell: ResolvedCell
  resolveUrl?: (code: string) => string | null
  optionUrl: string | null
}) {
  if (cell.unavailable) {
    return (
      <span className="inline-flex items-center gap-1 text-[12.5px] italic text-muted-foreground/70">
        <Minus aria-hidden="true" className="size-3" strokeWidth={1.75} />
        Non communique
      </span>
    )
  }
  return (
    <span className="flex flex-col gap-1">
      <span
        className={cn(
          "text-[13.5px] leading-snug",
          // Les stats cles (salaire / insertion / selectivite) passent en encre
          // pleine + poids semibold pour ressortir dans la grille.
          cell.isStat ? "font-semibold text-ink" : "text-ink/85",
        )}
      >
        {cell.text}
      </span>
      {cell.sources.length > 0 && (
        <span className="flex flex-wrap gap-1">
          {cell.sources.map((code) => (
            <SourceChip
              key={code}
              code={code}
              url={resolveUrl?.(code) ?? optionUrl}
            />
          ))}
        </span>
      )}
    </span>
  )
}

/**
 * Table comparative face a face du mode recit.
 *
 * Responsive a deux visages, pas un scroll horizontal fragile :
 *   - >= md : vraie <table> semantique. Colonnes = options, lignes = criteres.
 *     scope="col"/"row" pour les lecteurs d'ecran. Lignes zebrees tres legeres
 *     pour le suivi du regard sans bruit.
 *   - < md : la table se reorganise en cartes empilees, une par option, avec
 *     paires label/valeur. Aucune donnee perdue, aucun debordement horizontal.
 *
 * Les valeurs salaire / taux d'emploi / selectivite sont mises en avant (encre
 * pleine + semibold). Les valeurs absentes deviennent une reserve "Non
 * communique" muted (honnetete : le pipeline ne fabrique pas la donnee).
 */
/** Une stat phare extraite pour le bandeau de callouts. */
interface HeadlineStat {
  optionLabel: string
  kind: Exclude<StatKind, null>
  value: string
  criterionLabel: string
  sources: string[]
}

/**
 * Priorite d'affichage des stats phares : le salaire parle le plus a un lyceen,
 * puis l'insertion, puis la selectivite.
 */
const STAT_PRIORITY: Record<Exclude<StatKind, null>, number> = {
  salary: 0,
  employment: 1,
  selectivity: 2,
}

/**
 * Extrait UNE stat phare par option : la plus prioritaire disponible. Sert au
 * bandeau de callouts au-dessus de la table - les chiffres qui pesent dans la
 * decision, visibles avant meme de lire la grille.
 */
function extractHeadlineStats(table: ComparisonTableData): HeadlineStat[] {
  const out: HeadlineStat[] = []
  for (const opt of table.options) {
    const optLabel = parseMarkdownLink(opt).label
    let best: HeadlineStat | null = null
    for (const crit of table.criteria) {
      const raw = crit.values[opt] ?? ""
      if (isUnavailableValue(raw)) continue
      const kind = detectStatKind(crit.label, raw)
      if (!kind) continue
      if (best && STAT_PRIORITY[kind] >= STAT_PRIORITY[best.kind]) continue
      const { text, sources } = extractSourceMarkers(raw)
      best = {
        optionLabel: optLabel,
        kind,
        value: text || raw,
        criterionLabel: crit.label,
        sources: mergeSources(crit.sources, sources),
      }
    }
    if (best) out.push(best)
  }
  return out
}

export function ComparisonTable({ table, resolveUrl }: ComparisonTableProps) {
  const { options, criteria } = table

  // Pre-resolution des en-tetes d'options (url pour relier les chips sources).
  const optionMeta = options.map((opt) => parseMarkdownLink(opt))
  const headlineStats = extractHeadlineStats(table)

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
      className="flex flex-col gap-3"
    >
      {/* Bandeau de stats phares : le chiffre decisif par option, mis en avant
          avant la grille detaillee. N'apparait que si au moins une stat existe. */}
      {headlineStats.length > 0 && (
        <div className="flex flex-wrap gap-2.5">
          {headlineStats.map((stat) => (
            <StatCallout
              key={`${stat.optionLabel}-${stat.criterionLabel}`}
              kind={stat.kind}
              value={stat.value}
              label={`${truncateLabel(stat.optionLabel)} - ${stat.criterionLabel}`}
              sources={stat.sources}
              resolveUrl={resolveUrl}
            />
          ))}
        </div>
      )}

      {/* Desktop : vraie table semantique */}
      <div className="hidden overflow-hidden rounded-xl bg-paper ring-1 ring-foreground/8 md:block">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            Comparaison de {options.length} formations selon {criteria.length}{" "}
            criteres
          </caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="w-[28%] px-4 py-3 align-bottom">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  Critere
                </span>
              </th>
              {options.map((opt) => (
                <th key={opt} scope="col" className="px-4 py-3 align-bottom">
                  <OptionHeader rawOption={opt} resolveUrl={resolveUrl} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {criteria.map((crit, rowIdx) => (
              <tr
                key={crit.label}
                className={cn(
                  "border-b border-border/60 last:border-b-0",
                  rowIdx % 2 === 1 && "bg-soft/30",
                )}
              >
                <th
                  scope="row"
                  className="px-4 py-3 align-top text-[12.5px] font-medium text-muted-foreground"
                >
                  {crit.label}
                </th>
                {options.map((opt, colIdx) => {
                  const cell = resolveCell(crit.values[opt] ?? "", crit.label)
                  return (
                    <td key={opt} className="px-4 py-3 align-top">
                      <CellContent
                        cell={cell}
                        resolveUrl={resolveUrl}
                        optionUrl={optionMeta[colIdx]?.url ?? null}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile : cartes empilees par option */}
      <div className="flex flex-col gap-3 md:hidden">
        {options.map((opt, colIdx) => (
          <div
            key={opt}
            className="overflow-hidden rounded-xl bg-paper ring-1 ring-foreground/8"
          >
            <div className="border-b border-border bg-soft/40 px-3.5 py-2.5">
              <OptionHeader rawOption={opt} resolveUrl={resolveUrl} />
            </div>
            <dl className="divide-y divide-border/60">
              {criteria.map((crit) => {
                const cell = resolveCell(crit.values[opt] ?? "", crit.label)
                return (
                  <div
                    key={crit.label}
                    className="flex items-start justify-between gap-4 px-3.5 py-2.5"
                  >
                    <dt className="text-[12px] font-medium text-muted-foreground">
                      {crit.label}
                    </dt>
                    <dd className="text-right">
                      <CellContent
                        cell={cell}
                        resolveUrl={resolveUrl}
                        optionUrl={optionMeta[colIdx]?.url ?? null}
                      />
                    </dd>
                  </div>
                )
              })}
            </dl>
          </div>
        ))}
      </div>
    </motion.div>
  )
}
