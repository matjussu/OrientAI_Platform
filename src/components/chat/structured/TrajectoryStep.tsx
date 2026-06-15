"use client"

import { ArrowUpRight, ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"
import type { Piste } from "@/lib/api/narrative-schemas"
import {
  derivePisteReason,
  mergeSources,
  parseMarkdownLink,
} from "@/lib/api/narrative-parse"

import { SourceChip } from "./SourceChip"

interface TrajectoryStepProps {
  piste: Piste
  /** Position dans le fil (1-indexed) : sert de marqueur de jalon. */
  rank: number
  resolveUrl?: (code: string) => string | null
}

/**
 * Un jalon de formation dans le parcours trajectoire.
 *
 * Direction (vs FormationCard) : ici on ne deballe PAS un catalogue de cartes
 * pleines empilees. Chaque formation est une LIGNE dense et lisible - un jalon
 * du fil - dont le detail ("pourquoi cette etape") se DEPLIE a la demande. Le
 * lyceen lit le parcours d'un trait, puis ouvre ce qui l'interesse. Densite
 * d'abord, profondeur sur demande (progressive disclosure, directive UX projet).
 *
 * Implementation : <details>/<summary> natifs.
 *   - a11y gratuite : focusable au clavier, Enter/Espace, etat expand/collapse
 *     annonce par les lecteurs d'ecran, fonctionne sans JS.
 *   - l'ouverture est animee via une grille 0fr -> 1fr (on n'anime jamais
 *     `height`, regle perf : seules les proprietes composables). Respecte
 *     prefers-reduced-motion sans code (transition CSS desactivee globalement).
 *
 * B3 : le titre est un lien SEULEMENT si une url reelle existe (champ url deja
 * resolu par le backend, ou lien markdown du titre). Sinon texte non cliquable -
 * beaucoup de fiches RNCP n'ont pas de vraie URL, c'est structurel et voulu.
 * Jamais de href creux.
 */
export function TrajectoryStep({ piste, rank, resolveUrl }: TrajectoryStepProps) {
  const fromTitle = parseMarkdownLink(piste.titre)
  const title = fromTitle.label
  const url = piste.url ?? fromTitle.url

  const { reason, sources: reasonSources } = derivePisteReason(piste)
  const sources = mergeSources(piste.sources, reasonSources)
  const hasDetail = reason.length > 0 || sources.length > 0

  // Marqueur de niveau lu dans le titre (bac+2 / bac+3 ...) : petit reperage
  // de progression dans le fil, sans fabriquer de donnee absente.
  const level = extractLevelTag(title)

  return (
    <li className="relative">
      {hasDetail ? (
        <details className="trajectory-step group/step">
          <summary
            className={cn(
              "focus-ring-strong flex cursor-pointer list-none items-center gap-2.5 rounded-lg py-1.5",
              "transition-colors duration-150 ease-out hover:bg-soft/40",
            )}
          >
            <StepBullet rank={rank} />
            <span className="min-w-0 flex-1 text-[13.5px] font-medium leading-snug text-ink">
              {title}
            </span>
            {level && <LevelTag label={level} />}
            <ChevronDown
              aria-hidden="true"
              className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-open/step:rotate-180"
            />
          </summary>

          {/* Conteneur anime : grille 0fr -> 1fr (jamais height). */}
          <div className="trajectory-step-detail">
            <div className="overflow-hidden">
              <div className="flex flex-col gap-1.5 pb-2 pl-[30px] pr-1 pt-1">
                {reason && (
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    {reason}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-1.5">
                  {url && <FicheLink url={url} />}
                  {sources.map((code) => (
                    <SourceChip
                      key={code}
                      code={code}
                      url={resolveUrl?.(code) ?? null}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </details>
      ) : (
        // Pas de detail a deplier : ligne statique (titre + niveau + lien).
        <div className="flex items-center gap-2.5 py-1.5">
          <StepBullet rank={rank} />
          {url ? (
            <FicheTitleLink url={url} title={title} />
          ) : (
            <span className="min-w-0 flex-1 text-[13.5px] font-medium leading-snug text-ink">
              {title}
            </span>
          )}
          {level && <LevelTag label={level} />}
        </div>
      )}
    </li>
  )
}

/** Pastille de jalon : marqueur de progression dans le fil (pas un emoji). */
function StepBullet({ rank }: { rank: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-5 shrink-0 items-center justify-center rounded-md bg-soft text-[11px] font-semibold tabular-nums text-muted-foreground"
    >
      {rank}
    </span>
  )
}

/** Etiquette de niveau (bac+2 / bac+3) : reperage discret de progression. */
function LevelTag({ label }: { label: string }) {
  return (
    <span className="shrink-0 rounded-full bg-soft px-2 py-0.5 font-mono text-[10px] font-medium tracking-tight text-muted-foreground">
      {label}
    </span>
  )
}

/** Titre cliquable (ligne sans detail) : ancre accessible vers la vraie fiche. */
function FicheTitleLink({ url, title }: { url: string; title: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "focus-ring-strong group/link inline-flex min-w-0 flex-1 items-start gap-1 rounded-sm",
        "text-[13.5px] font-medium leading-snug text-ink",
        "transition-colors duration-150 ease-out hover:text-primary",
      )}
    >
      <span className="underline decoration-transparent decoration-1 underline-offset-2 transition-[text-decoration-color] duration-150 ease-out group-hover/link:decoration-primary/40">
        {title}
      </span>
      <ArrowUpRight
        aria-hidden="true"
        className="mt-0.5 size-3 shrink-0 text-muted-foreground transition-all duration-200 ease-out group-hover/link:-translate-y-px group-hover/link:translate-x-px group-hover/link:text-primary"
      />
      <span className="sr-only"> (ouvre la fiche dans un nouvel onglet)</span>
    </a>
  )
}

/** Lien fiche compact, affiche dans le detail deplie d'un jalon. */
function FicheLink({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "focus-ring-strong group/fiche inline-flex items-center gap-1 rounded-full bg-primary/8 px-2 py-0.5",
        "text-[11px] font-medium text-primary",
        "transition-colors duration-150 ease-out hover:bg-primary/12",
      )}
    >
      Voir la fiche
      <ArrowUpRight
        aria-hidden="true"
        className="size-2.5 transition-transform duration-200 ease-out group-hover/fiche:-translate-y-px group-hover/fiche:translate-x-px"
      />
      <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
    </a>
  )
}

/** Extrait un tag de niveau lisible du titre ("...bac+2...", "Titre RNCP bac+3"). */
function extractLevelTag(title: string): string | null {
  const m = title.match(/bac\s*\+\s*(\d)/i)
  return m ? `bac+${m[1]}` : null
}
