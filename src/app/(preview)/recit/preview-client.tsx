"use client"

import { useState } from "react"

import { cn } from "@/lib/utils"
import {
  NARRATIVE_MOCKS,
  NARRATIVE_PREVIEW_ORDER,
} from "@/lib/api/seed/narrative-mock"
import type { NarrativeFormat } from "@/lib/api/narrative-schemas"
import { StructuredAnswer } from "@/components/chat/structured/StructuredAnswer"
import { buildSourceResolver } from "@/components/chat/structured/source-resolver"

/** Libelles humains + intention de chaque format pour l'en-tete de carte. */
const FORMAT_META: Record<
  NarrativeFormat,
  { label: string; intent: string; question: string }
> = {
  comparaison: {
    label: "Comparaison",
    intent: "Table face a face, stats cles mises en avant dans la grille",
    question: "BUT GEA ou BTS Comptabilite-Gestion, lequel choisir ?",
  },
  trajectoire: {
    label: "Trajectoire",
    intent: "Un parcours lu d'un trait, formations cles depliables",
    question: "Comment devenir data analyst en partant d'un bac general ?",
  },
  validation: {
    label: "Validation",
    intent: "Reponse directe, justification chiffree, alternatives",
    question: "Le master MIAGE a Lille, ca debouche vraiment sur un bon salaire ?",
  },
  shortlist: {
    label: "Shortlist",
    intent: "Le palmares, cartes formation classees par pertinence",
    question: "Donne-moi les meilleures formations bac+5 en biotech.",
  },
  conseil: {
    label: "Conseil",
    intent: "Pistes, points de vigilance, prochaine etape",
    question: "Je suis perdu·e apres une L1 de droit, quoi faire ?",
  },
  exploratoire: {
    label: "Exploratoire",
    intent: "Familles de pistes pour ouvrir le champ",
    question: "J'aime les sciences et l'art, vers quoi me tourner ?",
  },
}

export function RecitPreviewClient() {
  const formats = NARRATIVE_PREVIEW_ORDER
  const [active, setActive] = useState<NarrativeFormat | "all">("all")
  const visible = active === "all" ? formats : [active]

  return (
    <main id="main" className="min-h-[100dvh] px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto w-full max-w-3xl">
        <PreviewHeader />

        {/* Nav formats : pills filtrantes */}
        <nav
          aria-label="Filtrer par format de reponse"
          className="mb-10 flex flex-wrap gap-2"
        >
          <FilterPill
            label="Tous"
            active={active === "all"}
            onClick={() => setActive("all")}
          />
          {formats.map((fmt) => (
            <FilterPill
              key={fmt}
              label={FORMAT_META[fmt].label}
              active={active === fmt}
              onClick={() => setActive(fmt)}
            />
          ))}
        </nav>

        <div className="flex flex-col gap-12">
          {visible.map((fmt) => (
            <FormatShowcase key={fmt} format={fmt} />
          ))}
        </div>

        <footer className="mt-16 border-t border-border pt-6 text-center text-[12px] text-muted-foreground">
          Donnees mock issues du gate de validation OrientIA. Le flag du mode
          recit reste desactive en production.
        </footer>
      </div>
    </main>
  )
}

function PreviewHeader() {
  return (
    <header className="mb-8">
      <span className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground ring-1 ring-foreground/8">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
        Demo for the AI Grand Challenge 2026
      </span>
      <h1 className="mt-4 font-heading text-4xl italic leading-tight text-ink">
        Le mode recit, format par format.
      </h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
        Chaque reponse d&apos;OrientAI prend la forme la plus utile a ta question :
        une table comparative, une trajectoire etape par etape, un palmares
        source. Voici les six formats, rendus a partir de reponses reelles.
      </p>
    </header>
  )
}

function FilterPill({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "focus-ring-strong rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200 ease-out active:scale-[0.97]",
        active
          ? "bg-primary text-primary-foreground"
          : "bg-paper text-muted-foreground ring-1 ring-foreground/8 hover:text-ink hover:ring-foreground/15",
      )}
    >
      {label}
    </button>
  )
}

/**
 * Une vitrine de format : la question utilisateur (bulle), puis la reponse
 * assistant (avatar O + StructuredAnswer), encadrees comme dans le chat reel.
 */
function FormatShowcase({ format }: { format: NarrativeFormat }) {
  const narrative = NARRATIVE_MOCKS[format]
  const meta = FORMAT_META[format]
  const resolveUrl = buildSourceResolver(narrative)

  return (
    <section aria-labelledby={`fmt-${format}`} className="scroll-mt-6">
      {/* Eyebrow format + intention */}
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2
          id={`fmt-${format}`}
          className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent"
        >
          {meta.label}
        </h2>
        <span className="text-[12.5px] text-muted-foreground">{meta.intent}</span>
        <span className="ml-auto flex items-center gap-2 font-mono text-[10px] text-muted-foreground/70">
          <span>confiance {Math.round(narrative.parse_confidence * 100)}%</span>
          {narrative.overlays.reassure && (
            <span className="rounded-full bg-soft px-1.5 py-0.5">reassure</span>
          )}
          {narrative.overlays.anchor_constraint && (
            <span className="rounded-full bg-soft px-1.5 py-0.5">contrainte</span>
          )}
        </span>
      </div>

      {/* Cadre conversation */}
      <div className="overflow-hidden rounded-2xl bg-background/40 p-5 ring-1 ring-foreground/8 sm:p-6">
        {/* Bulle question utilisateur */}
        <div className="mb-5 flex w-full justify-end">
          <div className="max-w-[78%] rounded-[18px_18px_4px_18px] bg-primary px-4 py-3 text-[14.5px] leading-snug text-primary-foreground">
            {meta.question}
          </div>
        </div>

        {/* Reponse assistant */}
        <article aria-label={`Reponse OrientAI - format ${meta.label}`} className="flex w-full gap-3.5">
          <div
            aria-hidden="true"
            className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-[13px] font-bold text-primary-foreground"
          >
            O
          </div>
          <div className="min-w-0 flex-1">
            <StructuredAnswer narrative={narrative} resolveUrl={resolveUrl} />
          </div>
        </article>
      </div>
    </section>
  )
}
