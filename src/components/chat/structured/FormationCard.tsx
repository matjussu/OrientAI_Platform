"use client"

import { ArrowUpRight } from "lucide-react"
import { motion } from "motion/react"

import { cn } from "@/lib/utils"
import type { Piste } from "@/lib/api/narrative-schemas"
import { derivePisteReason, mergeSources, parseMarkdownLink } from "@/lib/api/narrative-parse"

import { SourceChip } from "./SourceChip"

interface FormationCardProps {
  piste: Piste
  /** Rang 1-indexed dans la liste (1 = piste la plus pertinente). */
  rank: number
  /** Delai de stagger pour l'apparition en cascade (ms). */
  delayMs?: number
  resolveUrl?: (code: string) => string | null
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

/**
 * Carte formation pour les pistes du mode recit.
 *
 * Direction : une carte = une formation, JAMAIS de carte imbriquee
 * (anti-pattern impeccable). Hierarchie claire pilotee par le rang :
 *   - rang 1 (la plus pertinente) : fond paper plein, ring primary subtil,
 *     pastille de rang primary pleine -> elle "ressort" sans crier.
 *   - rangs suivants : fond paper, ring neutre, pastille soft.
 *
 * Le titre devient un lien quand une url est connue (extraite du champ url OU du
 * titre markdown). Lien -> ArrowUpRight + ouverture securisee + focus-ring-strong.
 * La carte entiere reste cliquable au survol (translate-y subtil, ring qui
 * s'intensifie) mais c'est le titre qui porte l'ancre accessible.
 *
 * Le "pourquoi toi" est derive defensivement : champ `pourquoi` quand il est
 * exploitable, sinon fallback sur le markdown nettoye (cf derivePisteReason).
 */
export function FormationCard({
  piste,
  rank,
  delayMs = 0,
  resolveUrl,
}: FormationCardProps) {
  // Titre + url : l'url peut venir du champ structure OU etre encodee dans le
  // titre markdown. parseMarkdownLink gere les deux et nettoie le libelle.
  const fromTitle = parseMarkdownLink(piste.titre)
  const title = fromTitle.label
  const url = piste.url ?? fromTitle.url

  const { reason, sources: reasonSources } = derivePisteReason(piste)
  const sources = mergeSources(piste.sources, reasonSources)
  const isPrimary = rank === 1

  return (
    <motion.li
      initial={{ opacity: 0, y: 10, filter: "blur(3px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.5, delay: delayMs / 1000, ease: EASE_OUT_EXPO }}
      className={cn(
        "group/card relative flex gap-3 rounded-xl bg-paper p-3.5 transition-all duration-200 ease-out",
        isPrimary
          ? "ring-1 ring-primary/25 shadow-[0_1px_2px_rgba(31,63,181,0.04)]"
          : "ring-1 ring-foreground/8",
        "hover:-translate-y-0.5 hover:ring-primary/30",
      )}
    >
      {/* Pastille de rang - marqueur de hierarchie, pas un emoji */}
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg text-[12px] font-semibold tabular-nums",
          isPrimary
            ? "bg-primary text-primary-foreground"
            : "bg-soft text-muted-foreground",
        )}
      >
        {rank}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "focus-ring-strong group/link inline-flex items-start gap-1 self-start rounded-sm",
              "text-[14.5px] font-semibold leading-snug text-ink",
              "transition-colors duration-150 ease-out hover:text-primary",
            )}
          >
            <span className="underline decoration-transparent decoration-1 underline-offset-2 transition-[text-decoration-color] duration-150 ease-out group-hover/link:decoration-primary/40">
              {title}
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-all duration-200 ease-out group-hover/link:-translate-y-px group-hover/link:translate-x-px group-hover/link:text-primary"
            />
            <span className="sr-only"> (ouvre la fiche dans un nouvel onglet)</span>
          </a>
        ) : (
          <span className="text-[14.5px] font-semibold leading-snug text-ink">
            {title}
          </span>
        )}

        {reason && (
          <p className="text-[13.5px] leading-relaxed text-muted-foreground">
            {reason}
          </p>
        )}

        {sources.length > 0 && (
          <div className="mt-0.5 flex flex-wrap gap-1.5">
            {sources.map((code) => (
              <SourceChip
                key={code}
                code={code}
                url={resolveUrl?.(code) ?? url ?? null}
              />
            ))}
          </div>
        )}
      </div>
    </motion.li>
  )
}
