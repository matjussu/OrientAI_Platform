"use client"

import { Banknote, TrendingUp, Target } from "lucide-react"

import { cn } from "@/lib/utils"
import type { StatKind } from "@/lib/api/narrative-parse"

import { SourceChip } from "./SourceChip"

interface StatCalloutProps {
  kind: Exclude<StatKind, null>
  /** Valeur affichee, deja nettoyee de ses marqueurs source. Ex "2 370 EUR". */
  value: string
  /** Libelle du critere. Ex "Insertion a 12 mois". */
  label: string
  sources?: string[]
  resolveUrl?: (code: string) => string | null
  className?: string
}

const STAT_META: Record<
  Exclude<StatKind, null>,
  { icon: typeof Banknote; aria: string }
> = {
  salary: { icon: Banknote, aria: "Salaire" },
  employment: { icon: TrendingUp, aria: "Taux d'emploi" },
  selectivity: { icon: Target, aria: "Selectivite" },
}

/**
 * Callout statistique mis en avant (salaire net, taux d'emploi, selectivite).
 *
 * Choix de direction : on NE tombe PAS dans le template "hero-metric" SaaS
 * (gros chiffre + gradient + sous-stats) qui est un anti-pattern impeccable. Ici
 * le chiffre est proeminent mais ANCRE : icone ultra-fine + label contextuel +
 * source citee juste a cote. Le chiffre lui-meme passe en font-heading
 * (Instrument Serif) - la typo signature de Direction A reservee aux moments
 * forts. Un salaire est exactement ce genre de moment pour un lyceen.
 *
 * Pas de bordure laterale coloree (banni). Fond paper + hairline ring concentric,
 * dot accent corail discret en marqueur, comme le reste du systeme.
 */
export function StatCallout({
  kind,
  value,
  label,
  sources = [],
  resolveUrl,
  className,
}: StatCalloutProps) {
  const meta = STAT_META[kind]
  const Icon = meta.icon

  return (
    <div
      className={cn(
        "inline-flex flex-col gap-1 rounded-xl bg-paper px-3.5 py-2.5",
        "ring-1 ring-foreground/8",
        className,
      )}
    >
      <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        <Icon
          aria-hidden="true"
          className="size-3 text-accent"
          strokeWidth={1.75}
        />
        {label}
      </span>
      <span className="font-heading text-[22px] leading-none text-ink">
        {value}
      </span>
      {sources.length > 0 && (
        <span className="mt-0.5 flex flex-wrap gap-1">
          {sources.map((code) => (
            <SourceChip key={code} code={code} url={resolveUrl?.(code) ?? null} />
          ))}
        </span>
      )}
    </div>
  )
}
