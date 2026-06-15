"use client"

import { Sparkles } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  shouldFallbackToMarkdown,
  type NarrativeBlock,
  type NarrativeResponse,
} from "@/lib/api/narrative-schemas"

import { BlockHeading } from "./BlockHeading"
import { ComparisonTable } from "./ComparisonTable"
import { NarrativeProse } from "./NarrativeProse"
import { NarrativeTimeline } from "./NarrativeTimeline"
import { OptionsList } from "./OptionsList"
import { TrajectoryPath } from "./TrajectoryPath"
import { VigilanceBlock } from "./VigilanceBlock"

interface StructuredAnswerProps {
  narrative: NarrativeResponse
  /**
   * Resolveur code source -> url. En prod il viendra du mapping `sources` de la
   * reponse ; pour le mock/preview on derive des urls de pistes (cf
   * buildSourceResolver). Optionnel : sans lui les chips restent non cliquables.
   */
  resolveUrl?: (code: string) => string | null
  className?: string
}

const STAGGER_STEP_MS = 70

/** Retire le numero de tete d'un heading ("2. Le face a face" -> "Le face a face"). */
function stripHeadingNumber(heading: string | null | undefined): string {
  if (!heading) return ""
  return heading.replace(/^\s*\d+\s*[.)]\s*/, "").trim()
}

/** Options de rendu d'un bloc (variantes selon le format conteneur). */
interface RenderBlockOpts {
  resolveUrl?: (code: string) => string | null
  /**
   * Rendu compact des pistes (jalons deplaiables) au lieu des cartes pleines.
   * Active dans la trajectoire : on LIT un parcours, on ne deroule pas un
   * catalogue de cartes empilees.
   */
  compactOptions?: boolean
}

/**
 * Rend un bloc selon son role. Renvoie null si le bloc n'a rien d'exploitable
 * (ex bloc vide) -> le conteneur ne dessine pas d'espace fantome.
 *
 * Regle de robustesse transverse : un bloc `options` SANS items mais AVEC
 * markdown (cas "conseil") retombe sur son markdown plutot que d'afficher une
 * liste vide. Tout bloc de role inconnu retombe aussi sur son markdown.
 */
function renderBlockBody(
  block: NarrativeBlock,
  opts: RenderBlockOpts = {},
): React.ReactNode {
  const { resolveUrl, compactOptions = false } = opts
  switch (block.role) {
    case "lead":
    case "justification":
    case "closing":
    case "prose":
      return block.markdown ? (
        <NarrativeProse tone={block.role === "lead" ? "lead" : "body"}>
          {block.markdown}
        </NarrativeProse>
      ) : null

    case "passerelles":
      // Les passerelles sont du texte narratif (etapes de transition).
      return block.markdown ? (
        <NarrativeProse>{block.markdown}</NarrativeProse>
      ) : null

    case "vigilance":
      return block.markdown ? <VigilanceBlock markdown={block.markdown} /> : null

    case "comparison_table":
      return block.table ? (
        <ComparisonTable table={block.table} resolveUrl={resolveUrl} />
      ) : block.markdown ? (
        <NarrativeProse>{block.markdown}</NarrativeProse>
      ) : null

    case "options":
      if (block.items && block.items.length > 0) {
        return compactOptions ? (
          <TrajectoryPath items={block.items} resolveUrl={resolveUrl} />
        ) : (
          <OptionsList items={block.items} resolveUrl={resolveUrl} />
        )
      }
      // Pas d'items structures -> fallback markdown (cas "conseil").
      return block.markdown ? (
        <NarrativeProse>{block.markdown}</NarrativeProse>
      ) : null

    default:
      // Role inconnu (drift futur) -> fallback markdown du bloc.
      return block.markdown ? (
        <NarrativeProse>{block.markdown}</NarrativeProse>
      ) : null
  }
}

/**
 * En-tete de section avec ancrage de contrainte optionnel.
 * Le heading est rendu via BlockHeading SAUF pour la timeline (qui gere ses
 * propres titres d'etape).
 */
function BlockSection({
  block,
  resolveUrl,
}: {
  block: NarrativeBlock
  resolveUrl?: (code: string) => string | null
}) {
  const body = renderBlockBody(block, { resolveUrl })
  if (!body) return null

  return (
    <section className="flex flex-col gap-2.5">
      {block.heading && <BlockHeading heading={block.heading} />}
      {body}
    </section>
  )
}

/**
 * Rendu visuel de la reponse structuree du mode recit OrientIA.
 *
 * Trois niveaux de robustesse :
 *  1. FALLBACK : si truncated, parse_confidence < 0.5, ou zero bloc -> on rend
 *     markdown_full proprement (source de verite) au lieu d'un demi-rendu.
 *  2. Par bloc : chaque bloc retombe sur son propre markdown si son rendu type
 *     n'est pas disponible (table absente, options sans items, role inconnu).
 *  3. Par champ : titres/pourquoi/cellules sont lus defensivement (cf
 *     narrative-parse) - un champ pollue ou vide ne casse pas le rendu.
 *
 * Overlays (subtils, jamais tape-a-l'oeil) :
 *  - reassure : registre legerement plus doux (un liseret ambiance plus chaud).
 *  - anchor_constraint : la contrainte de l'utilisateur est mise en evidence en
 *    tete sous forme de rappel discret.
 *
 * La trajectoire a un traitement dedie (timeline verticale) ; les autres
 * formats partagent l'empilement de sections.
 */
export function StructuredAnswer({
  narrative,
  resolveUrl,
  className,
}: StructuredAnswerProps) {
  // Niveau 1 : fallback markdown_full.
  if (shouldFallbackToMarkdown(narrative)) {
    return (
      <div className={cn("flex flex-col gap-3", className)}>
        {narrative.truncated && (
          <p className="text-[12px] italic text-muted-foreground">
            Reponse affichee en version integrale.
          </p>
        )}
        <NarrativeProse>{narrative.markdown_full}</NarrativeProse>
      </div>
    )
  }

  const { reassure } = narrative.overlays
  const isTrajectoire = narrative.format === "trajectoire"

  return (
    <div
      className={cn(
        "flex flex-col gap-5",
        // Overlay reassure : ambiance legerement plus chaude (liseret soft a
        // gauche du bloc, tres subtil). Pas un encart, juste un registre.
        reassure && "rounded-xl bg-soft/25 p-4 -m-1 ring-1 ring-accent/10",
        className,
      )}
    >
      {reassure && <ReassureChip />}

      {isTrajectoire ? (
        <TrajectoireLayout narrative={narrative} resolveUrl={resolveUrl} />
      ) : (
        narrative.blocks.map((block, i) => (
          <BlockSection
            key={`${block.role}-${i}`}
            block={block}
            resolveUrl={resolveUrl}
          />
        ))
      )}
    </div>
  )
}

/**
 * Petit liseret "ton rassurant". Marqueur d'intention, jamais un gros encart -
 * l'overlay doit rester subtil (regle du contrat).
 */
function ReassureChip() {
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-paper px-2.5 py-1 text-[11px] font-medium text-muted-foreground ring-1 ring-accent/15">
      <Sparkles aria-hidden="true" className="size-3 text-accent" strokeWidth={1.75} />
      On avance ensemble, etape par etape
    </span>
  )
}

/**
 * Layout dedie trajectoire : un PARCOURS lu de haut en bas, pas un catalogue.
 *
 * L'enchainement lead ("d'ou tu pars") -> passerelles -> options ("le chemin
 * concret") -> closing ("premier pas") devient une suite d'etapes le long d'un
 * rail vertical. La difference cle avec l'iteration 0 : l'etape "le chemin
 * concret" rend ses formations en COMPACT (jalons deplaiables via
 * compactOptions), au lieu d'empiler des cartes pleines. Le lyceen lit la
 * progression d'un trait et ouvre la formation qui l'interesse.
 */
function TrajectoireLayout({
  narrative,
  resolveUrl,
}: {
  narrative: NarrativeResponse
  resolveUrl?: (code: string) => string | null
}) {
  // Dans la trajectoire, le role `options` ("le chemin concret") passe en
  // compact. Les autres roles gardent leur rendu narratif (prose).
  const renderStep = (block: NarrativeBlock) =>
    renderBlockBody(block, {
      resolveUrl,
      compactOptions: block.role === "options",
    })

  const steps = narrative.blocks.filter((b) => renderStep(b) !== null)

  return (
    <NarrativeTimeline>
      {steps.map((block, i) => (
        <NarrativeTimeline.Step
          key={`${block.role}-${i}`}
          index={i + 1}
          title={stripHeadingNumber(block.heading) || defaultStepTitle(block.role)}
          isLast={i === steps.length - 1}
        >
          {renderStep(block)}
        </NarrativeTimeline.Step>
      ))}
    </NarrativeTimeline>
  )
}

function defaultStepTitle(role: NarrativeBlock["role"]): string {
  switch (role) {
    case "lead":
      return "Ton point de depart"
    case "passerelles":
      return "Les passerelles"
    case "options":
      return "Le chemin concret"
    case "closing":
      return "Premier pas"
    default:
      return "Etape"
  }
}

export { STAGGER_STEP_MS }
