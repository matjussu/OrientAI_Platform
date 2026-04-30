import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { HomeQuestionForm } from "./home-question-form"

export default function HomePage() {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-10 sm:py-16"
    >
      <header className="flex flex-col gap-3 text-center sm:text-left">
        <p className="text-sm font-medium uppercase tracking-wide text-primary">
          OrientAI · MVP démo INRIA
        </p>
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-primary sm:text-4xl">
          Pose ta question d&apos;orientation.
        </h1>
        <p className="text-base text-muted-foreground sm:text-lg">
          Réponses sourcées sur Parcoursup, ONISEP, RNCP. Aucune donnée stockée. Aucune
          inscription.
        </p>
        <p className="text-sm italic text-muted-foreground">
          « L&apos;humain au centre, la technologie comme boussole. »
        </p>
      </header>

      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle className="text-primary">Ta question</CardTitle>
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
        className="grid gap-4 rounded-md bg-secondary/40 p-5 text-sm text-secondary-foreground sm:grid-cols-3"
      >
        <h2 id="trust-heading" className="sr-only">
          Pourquoi tu peux faire confiance à OrientAI
        </h2>
        <div>
          <p className="font-medium text-primary">Sources affichées</p>
          <p className="text-muted-foreground">
            Chaque chiffre cité renvoie à sa fiche Parcoursup, ONISEP ou RNCP d&apos;origine.
          </p>
        </div>
        <div>
          <p className="font-medium text-primary">Anti-hallucination</p>
          <p className="text-muted-foreground">
            Une note de fidélité signale les réponses à recouper avec un CIO ou ONISEP.
          </p>
        </div>
        <div>
          <p className="font-medium text-primary">Aucun tracking</p>
          <p className="text-muted-foreground">
            Pas de compte, pas d&apos;analytics tierce, pas de revente de données.
          </p>
        </div>
      </section>

      <footer className="flex flex-col gap-2 text-xs text-muted-foreground">
        <p>
          Plateforme en construction — démo INRIA AI Grand Challenge (livrable 25 mai 2026).
        </p>
        <p>
          En cas de doute sur une orientation, parle à un{" "}
          <abbr title="Centre d'Information et d'Orientation, gratuit dans ton lycée">CIO</abbr>{" "}
          ou consulte{" "}
          <a
            href="https://www.onisep.fr"
            className="text-primary underline underline-offset-4 hover:text-primary/80 focus-visible:text-primary/80"
            rel="noopener noreferrer"
            target="_blank"
          >
            onisep.fr
          </a>
          .
        </p>
        <p className="opacity-70">
          Typographie Marianne — distribuée sous licence Etalab 2.0 par le Système de Design
          de l&apos;État français.
        </p>
      </footer>
    </main>
  )
}
