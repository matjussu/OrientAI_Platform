import Link from "next/link"
import { ArrowLeft, PlayCircle, Sparkles } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { findSeedForQuestion } from "@/lib/api/seed/answers"
import { DemoMessage } from "./demo-message"

export const metadata = {
  title: "Démonstration — OrientAI",
  description:
    "Conversation pré-remplie avec OrientAI : 4 questions calibrées sur des cas réels. Pour découvrir les capacités sans dépendre du backend live.",
}

const DEMO_FLOW = [
  {
    question: "Je suis en terminale L et tout le monde me dit que ça ne mène à rien, est-ce vrai ?",
    note: "Différenciateur clé — OrientAI sait que la série L n'existe plus depuis 2021 (réforme), info que les LLM grand public ratent souvent.",
  },
  {
    question: "Comment choisir entre PASS et L.AS pour viser kiné ?",
    note: "Cas d'orientation santé classique post-bac.",
  },
  {
    question: "Reconversion à 22 ans, par où commencer ?",
    note: "Cas non-Parcoursup — VAE, MonMaster, alternance, bourses CROUS.",
  },
  {
    question: "Mon BUT informatique, ça mène à quels métiers ?",
    note: "Question débouchés métier post-études — données APEC + ROME.",
  },
] as const

export default function DemoPage() {
  return (
    <div className="bg-grain flex min-h-screen flex-col bg-gradient-to-br from-background via-background to-secondary/10">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:text-primary focus-visible:text-primary"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Retour à l&apos;app
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-tight text-primary">OrientAI</span>
            <Sparkles aria-hidden="true" className="size-3.5 text-accent" />
          </div>
          <Badge
            variant="outline"
            className="border-accent/40 bg-accent/10 text-[10px] uppercase tracking-wide text-accent-foreground"
          >
            <PlayCircle aria-hidden="true" className="mr-1 size-3" />
            Démo
          </Badge>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-10 outline-none sm:py-14"
      >
        <section className="flex flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary/80">
            Mode démonstration
          </p>
          <h1 className="font-heading text-3xl font-bold leading-tight tracking-tight text-primary sm:text-4xl">
            4 questions, 4 réponses sourcées.
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
            Cette page montre l&apos;expérience OrientAI sur des cas réels audités.
            Aucun appel backend en direct — les réponses sont identiques à ce qu&apos;OrientAI
            génère en production.
          </p>
        </section>

        <aside
          role="note"
          className="rounded-lg border border-primary/15 bg-secondary/20 p-4 text-sm text-foreground/90"
        >
          <p className="font-medium text-primary">
            Pourquoi cette démo ?
          </p>
          <p className="mt-1 text-muted-foreground">
            Pour le jury INRIA AI Grand Challenge : si le backend est indisponible le jour J,
            cette page reste fonctionnelle et illustre la rigueur méthodologique
            (sources cliquables, score de fidélité, anti-hallucination).
          </p>
        </aside>

        <ul className="flex flex-col gap-12">
          {DEMO_FLOW.map((demo, index) => {
            const seed = findSeedForQuestion(demo.question)
            return (
              <li key={demo.question} className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-bold text-primary"
                  >
                    {index + 1}
                  </span>
                  <p className="text-xs italic text-muted-foreground/80">{demo.note}</p>
                </div>
                <DemoMessage kind="user" content={demo.question} />
                <DemoMessage
                  kind="assistant"
                  content={seed.answer}
                  sources={[...seed.sources]}
                  faithfulnessScore={seed.faithfulness_score}
                  faithfulnessVerdict={seed.faithfulness_verdict}
                />
              </li>
            )
          })}
        </ul>

        <footer className="mt-4 flex flex-col items-start gap-3 border-t border-border/60 pt-6 text-sm text-muted-foreground">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-4 py-2 text-sm font-medium text-accent-foreground transition-all hover:-translate-y-0.5 hover:bg-accent/20"
          >
            Pose ta propre question
            <ArrowLeft aria-hidden="true" className="size-3.5 rotate-180" />
          </Link>
          <p className="text-xs">
            Réponses calibrées sur les audits Sprint 11 v5b (anti-hallucination).
            Pour vérifier les méthodes : voir{" "}
            <Link
              href="/methodologie"
              className="text-primary underline underline-offset-4 hover:text-primary/80"
            >
              méthode anti-hallucination
            </Link>
            .
          </p>
        </footer>
      </main>
    </div>
  )
}
