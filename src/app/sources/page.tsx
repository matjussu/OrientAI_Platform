import { ExternalLink } from "lucide-react"

import { DocLayout, DocSection } from "@/components/docs/DocLayout"
import { Badge } from "@/components/ui/badge"

export const metadata = {
  title: "Sources de données — OrientAI",
  description:
    "55 606 fiches officielles indexées : Parcoursup, ONISEP, RNCP, APEC, France Travail Métiers. Aucune source non vérifiable.",
}

const SOURCES = [
  {
    name: "Parcoursup",
    count: "21 000+",
    role: "Formations post-bac de l'enseignement supérieur français",
    url: "https://www.parcoursup.fr",
    notes:
      "Référence officielle pour les vœux post-bac : licences universitaires, BUT, BTS, CPGE, écoles d'ingénieurs/commerce post-bac, IFSI, écoles d'architecture.",
  },
  {
    name: "ONISEP",
    count: "12 000+",
    role: "Office National d'Information sur les Enseignements et les Professions",
    url: "https://www.onisep.fr",
    notes:
      "Service public de l'éducation : fiches métiers, parcours-types, témoignages, débouchés, conditions d'accès, compétences requises.",
  },
  {
    name: "France Travail · Métiers",
    count: "11 000+",
    role: "Annuaire ROME des métiers (ex-Pôle Emploi)",
    url: "https://candidat.francetravail.fr/metierscope",
    notes:
      "Référentiel Opérationnel des Métiers et des Emplois. Utile pour les transitions professionnelles et les voies non-Parcoursup.",
  },
  {
    name: "RNCP",
    count: "8 000+",
    role: "Répertoire National des Certifications Professionnelles",
    url: "https://www.francecompetences.fr/recherche-rncp/",
    notes:
      "Certifications enregistrées par France Compétences : titres pro, formations continues, alternance, VAE.",
  },
  {
    name: "APEC",
    count: "3 600+",
    role: "Association Pour l'Emploi des Cadres",
    url: "https://www.apec.fr",
    notes:
      "Études d'insertion cadres, salaires, secteurs porteurs, témoignages bac+5 et plus.",
  },
] as const

export default function SourcesPage() {
  return (
    <DocLayout
      number="02"
      category="Catalogue"
      title="55 606 fiches officielles. Toutes vérifiables."
      intro="Aucune réponse OrientAI ne s'appuie sur des données non sourcées. Chaque chiffre cité, chaque école nommée, chaque débouché évoqué renvoie à sa fiche d'origine."
    >
      <DocSection index="02.01" title="Les cinq corpus indexés">
        <ul className="flex flex-col gap-4">
          {SOURCES.map((source) => (
            <li
              key={source.name}
              className="flex flex-col gap-3 rounded-lg border border-primary/15 bg-secondary/15 p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-heading text-base font-bold text-primary">
                  {source.name}
                </h3>
                <Badge
                  variant="outline"
                  className="border-primary/20 bg-background text-[10px] uppercase tracking-wide"
                >
                  {source.count} fiches
                </Badge>
              </div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {source.role}
              </p>
              <p className="text-sm leading-relaxed text-foreground/90">{source.notes}</p>
              <a
                href={source.url}
                rel="noopener noreferrer"
                target="_blank"
                className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-primary underline underline-offset-4 hover:text-primary/80 focus-visible:text-primary/80"
              >
                Site officiel
                <ExternalLink aria-hidden="true" className="size-3" />
              </a>
            </li>
          ))}
        </ul>
      </DocSection>

      <DocSection index="02.02" title="Comment OrientAI utilise ces sources">
        <p>
          Chaque corpus est embedded sémantiquement (FAISS), puis lors d&apos;une question
          le pipeline RAG retrieve top-30 fiches, rerank par pertinence métier, filtre les
          fiches obsolètes/dupliquées, génère une réponse contextuelle, puis un{" "}
          <strong className="text-primary">juge de fidélité</strong> (Item 3) compare la
          réponse aux fiches sources et flagge les hallucinations potentielles.
        </p>
        <p>
          Le détail de la méthode est sur la page{" "}
          <a
            href="/methodologie"
            className="text-primary underline underline-offset-4 hover:text-primary/80"
          >
            méthode anti-hallucination
          </a>
          .
        </p>
      </DocSection>

      <DocSection index="02.03" title="Limites assumées">
        <ul className="flex flex-col gap-2 text-sm leading-relaxed">
          <li>
            <strong className="text-primary">Fraîcheur</strong> : les corpus sont
            re-scrappés trimestriellement. Si un cursus vient de changer, l&apos;information
            peut être à jour à 3 mois près.
          </li>
          <li>
            <strong className="text-primary">Couverture</strong> : nous n&apos;indexons
            pas les MOOC, les bootcamps privés non RNCP, les écoles non reconnues par
            l&apos;État. Volontairement.
          </li>
          <li>
            <strong className="text-primary">Géographie</strong> : France métropolitaine
            +outre-mer uniquement. Études à l&apos;étranger : Sprint 14+.
          </li>
        </ul>
      </DocSection>
    </DocLayout>
  )
}
