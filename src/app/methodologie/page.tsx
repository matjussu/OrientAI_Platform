import { DocLayout, DocSection } from "@/components/docs/DocLayout"

export const metadata = {
  title: "Méthode anti-hallucination — OrientAI",
  description:
    "Pipeline RAG complet : retrieve, rerank, filter, generate, judge faithfulness. Aucune réponse non sourcée n'est livrée.",
}

const PIPELINE_STEPS = [
  {
    name: "Retrieve",
    detail:
      "Top-30 fiches FAISS via embedding sémantique de la question. Rappel large pour ne rien manquer.",
  },
  {
    name: "Rerank",
    detail:
      "Reranker cross-encoder ré-évalue la pertinence question-fiche. Ne garde que les 8 plus pertinentes.",
  },
  {
    name: "Filter",
    detail:
      "Élimine les fiches obsolètes, dupliquées ou hors scope (date, géographie, niveau). Critères stricts.",
  },
  {
    name: "Generate",
    detail:
      "Mistral medium reçoit les 8 fiches + question + system prompt anti-hallu. Génère réponse + citations.",
  },
  {
    name: "Judge",
    detail:
      "Claude Haiku compare la réponse aux fiches retrieved. Verdict FIDELE ou INFIDELE + score 0-1.",
  },
] as const

export default function MethodologiePage() {
  return (
    <DocLayout
      number="03"
      category="Méthode"
      title="Comment OrientAI évite les hallucinations."
      intro="Cinq étapes mesurables, chacune isolable et auditable. Aucune sortie n'est livrée sans avoir traversé tout le pipeline."
    >
      <DocSection index="03.01" title="Le pipeline en cinq étapes">
        <ol className="flex flex-col gap-3">
          {PIPELINE_STEPS.map((step, index) => (
            <li
              key={step.name}
              className="grid grid-cols-[auto_1fr] gap-4 rounded-lg border border-primary/15 bg-secondary/15 p-4"
            >
              <span
                aria-hidden="true"
                className="font-mono text-xl font-bold text-primary/60"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-heading text-base font-bold text-primary">
                  {step.name}
                </h3>
                <p className="text-sm leading-relaxed text-foreground/90">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </DocSection>

      <DocSection index="03.02" title="Le juge de fidélité (Faithfulness Item 3)">
        <p>
          Implémenté Sprint 11 P0, c&apos;est la pièce centrale du dispositif. Pour chaque
          réponse générée par Mistral, un second LLM (Claude Haiku) reçoit en entrée :
          la question utilisateur, la réponse générée, et le sous-ensemble de fiches
          retrieved utilisées comme contexte.
        </p>
        <p>
          Le juge produit un verdict <strong className="text-primary">FIDELE</strong> ou{" "}
          <strong className="text-primary">INFIDELE</strong>, accompagné d&apos;un score
          numérique entre 0 et 1. Si <code className="rounded bg-muted px-1 font-mono text-xs">faithfulness_score &lt; 0.30</code>,
          l&apos;UI affiche un avertissement explicite et oriente vers les sources
          officielles (CIO, ONISEP).
        </p>
      </DocSection>

      <DocSection index="03.03" title="Wording anti-hallucination v5">
        <p>
          Le system prompt OrientAI, en finalisation Sprint 11 P1.1, instruit Mistral
          d&apos;assumer son ignorance plutôt que d&apos;inventer. Les patterns
          souhaités sont explicites :
        </p>
        <blockquote className="border-l-4 border-secondary pl-5 text-sm italic text-muted-foreground">
          « Je n&apos;ai pas cette information dans mes sources. Pour vérifier, consulte
          le CIO ou onisep.fr. »
        </blockquote>
        <p>
          Plutôt que :
        </p>
        <blockquote className="border-l-4 border-destructive/40 pl-5 text-sm italic text-destructive/80">
          « Cette formation existe peut-être. Tu pourrais essayer… »
        </blockquote>
        <p>
          L&apos;ignorance assumée est mesurée comme un succès, pas un échec. Pour des
          lycéens à fort enjeu de décision, mieux vaut un « je ne sais pas » qu&apos;une
          information inventée.
        </p>
      </DocSection>

      <DocSection index="03.04" title="Citations sources visibles">
        <p>
          Pour chaque réponse, le frontend affiche en chip cliquable les fiches RAG
          utilisées avec leur score de pertinence et leur identifiant. Pas d&apos;abstraction,
          pas de boîte noire : l&apos;utilisateur peut tracer chaque chiffre, chaque
          école, chaque débouché jusqu&apos;à la fiche officielle d&apos;origine.
        </p>
        <p>
          C&apos;est la promesse fondamentale d&apos;OrientAI, et l&apos;atout principal
          du dossier INRIA : <strong className="text-primary">vérifiabilité totale</strong>.
        </p>
      </DocSection>

      <DocSection index="03.05" title="Limites du dispositif">
        <ul className="flex flex-col gap-2 text-sm leading-relaxed">
          <li>
            <strong className="text-primary">Latence</strong> : pipeline complet =
            10-15s p50 (Mistral medium). Acceptable pour une question d&apos;orientation,
            inadapté pour du chat rapide.
          </li>
          <li>
            <strong className="text-primary">Couverture</strong> : limité aux corpus
            indexés (cf <a href="/sources" className="text-primary underline underline-offset-4">sources</a>).
            Sortir du périmètre fait basculer en réponse « je ne sais pas ».
          </li>
          <li>
            <strong className="text-primary">Coût</strong> : un appel = ~$0.002. Le
            judge double ce coût mais réduit drastiquement le risque d&apos;hallucination
            non détectée.
          </li>
        </ul>
      </DocSection>
    </DocLayout>
  )
}
