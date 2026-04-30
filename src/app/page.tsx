import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { HomeQuestionForm } from "./home-question-form"

export default function HomePage() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-10 sm:py-16"
    >
      <header className="flex flex-col gap-3 text-center sm:text-left">
        <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          OrientAI · MVP démo INRIA
        </p>
        <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          Pose ta question d&apos;orientation.
        </h1>
        <p className="text-base text-muted-foreground sm:text-lg">
          Réponses sourcées sur Parcoursup, ONISEP, RNCP. Aucune donnée stockée. Aucune
          inscription.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Ta question</CardTitle>
          <CardDescription>
            Décris ta situation en quelques phrases — formation actuelle, doute, envie. Plus
            c&apos;est précis, plus la réponse sera utile.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HomeQuestionForm />
        </CardContent>
      </Card>

      <section
        aria-labelledby="trust-heading"
        className="grid gap-4 text-sm text-muted-foreground sm:grid-cols-3"
      >
        <h2 id="trust-heading" className="sr-only">
          Pourquoi tu peux faire confiance à OrientIA
        </h2>
        <div>
          <p className="font-medium text-foreground">Sources affichées</p>
          <p>Chaque chiffre cité renvoie à sa fiche Parcoursup, ONISEP ou RNCP d&apos;origine.</p>
        </div>
        <div>
          <p className="font-medium text-foreground">Anti-hallucination</p>
          <p>Une note de fidélité signale les réponses à recouper avec un CIO ou ONISEP.</p>
        </div>
        <div>
          <p className="font-medium text-foreground">Aucun tracking</p>
          <p>Pas de compte, pas d&apos;analytics tierce, pas de revente de données.</p>
        </div>
      </section>

      <footer className="text-xs text-muted-foreground">
        Plateforme en construction — démo INRIA AI Grand Challenge (livrable 25 mai 2026).{" "}
        <span aria-hidden="true">·</span> En cas de doute sur une orientation, parle à un CIO ou
        consulte{" "}
        <a
          href="https://www.onisep.fr"
          className="underline underline-offset-4 hover:text-foreground focus-visible:text-foreground"
          rel="noopener noreferrer"
          target="_blank"
        >
          onisep.fr
        </a>
        .
      </footer>
    </main>
  )
}
