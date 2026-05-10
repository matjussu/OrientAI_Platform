import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { AppShell } from "@/components/app-shell/AppShell"
import { Badge } from "@/components/ui/badge"

interface DocLayoutProps {
  number: string
  category: string
  title: string
  intro: string
  children: React.ReactNode
}

export function DocLayout({ number, category, title, intro, children }: DocLayoutProps) {
  return (
    <AppShell>
      <article className="relative mx-auto w-full max-w-4xl px-4 py-10 sm:py-16">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-4 right-2 select-none text-[10rem] font-bold leading-none tracking-tighter text-primary/[0.04] sm:right-8 sm:text-[14rem]"
        >
          {number}
        </span>

        <header className="relative flex flex-col gap-4">
          <Link
            href="/"
            className="focus-ring-strong inline-flex w-fit items-center gap-1.5 rounded-sm text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:text-primary focus-visible:text-primary"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Retour à l&apos;app
          </Link>
          <Badge
            variant="outline"
            className="w-fit border-primary/20 bg-secondary/30 text-[10px] uppercase tracking-wide text-primary"
          >
            {category}
          </Badge>
          <h1 className="font-heading text-3xl font-bold leading-[1.1] tracking-tight text-primary sm:text-5xl">
            {title}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {intro}
          </p>
        </header>

        <div className="relative mt-12 flex flex-col gap-12">{children}</div>

        <DocFooter />
      </article>
    </AppShell>
  )
}

/**
 * Footer commun aux pages docs (/inria, /sources, /methodologie, /accessibilite).
 * Lien permanent vers la déclaration d'accessibilité — exigence RGAA 4.1
 * (le lien "Accessibilité" doit être présent sur toutes les pages d'un service
 * se déclarant institutionnel).
 */
function DocFooter() {
  return (
    <footer className="mt-16 flex flex-col items-start gap-2 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:gap-6">
      <span>OrientAI Platform · v0.1.0 · open source</span>
      <nav aria-label="Pages institutionnelles" className="flex flex-wrap gap-4">
        <Link
          href="/accessibilite"
          className="focus-ring-strong rounded-sm transition-colors hover:text-primary focus-visible:text-primary"
        >
          Accessibilité&nbsp;: partiellement conforme
        </Link>
        <Link
          href="/inria"
          className="focus-ring-strong rounded-sm transition-colors hover:text-primary focus-visible:text-primary"
        >
          Projet INRIA
        </Link>
        <Link
          href="/methodologie"
          className="focus-ring-strong rounded-sm transition-colors hover:text-primary focus-visible:text-primary"
        >
          Méthodologie
        </Link>
      </nav>
    </footer>
  )
}

interface DocSectionProps {
  index: string
  title: string
  children: React.ReactNode
}

export function DocSection({ index, title, children }: DocSectionProps) {
  return (
    <section className="grid gap-4 border-t border-primary/10 pt-8 md:grid-cols-[120px_1fr]">
      <div className="flex flex-col gap-1">
        <span className="font-mono text-xs text-muted-foreground/70">{index}</span>
        <h2 className="font-heading text-lg font-bold tracking-tight text-primary">
          {title}
        </h2>
      </div>
      <div className="flex flex-col gap-4 text-base leading-relaxed text-foreground/90">
        {children}
      </div>
    </section>
  )
}
