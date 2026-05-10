import { Award, Compass, ShieldCheck, Sparkles } from "lucide-react"

import { DocLayout, DocSection } from "@/components/docs/DocLayout"

export const metadata = {
  title: "Le projet INRIA — OrientAI",
  description:
    "OrientAI candidate au INRIA AI Grand Challenge 2026. Excellence technique, accessibilité totale, partenariat institutionnel.",
}

const CRITERIA = [
  {
    icon: Compass,
    label: "Excellence technique",
    description:
      "Pipeline RAG anti-hallucination (retrieve → rerank → filter → generate → judge), Faithfulness Item 3, traçabilité complète des sources.",
  },
  {
    icon: ShieldCheck,
    label: "Accessibilité rigoureuse",
    description:
      "RGAA 4.1 niveau 1 natif (sémantique HTML5 stricte, contrastes AA/AAA, axe-core green) + niveau 2 actionnable réel sur 3 features livrées : synthèse vocale (Web Speech API fr-FR), contrôle du flux (effet machine à écrire désactivable) et mode dyslexie (police OpenDyslexic + espacements BDA). Reformulation FALC en chantier Sprint 14.",
  },
  {
    icon: Award,
    label: "Signal institutionnel",
    description:
      "Atmosphère institutionnelle française assumée (palette bleu institutionnel + corail, papier crème, sources officielles cliquables), slogan « L'humain au centre, la technologie comme boussole ».",
  },
] as const

export default function InriaPage() {
  return (
    <DocLayout
      number="01"
      category="Concours"
      title="OrientAI au AI Grand Challenge INRIA 2026."
      intro="Réduire l'anxiété d'orientation par un accompagnement IA rigoureux, sourcé et profondément accessible. Livrable jury : 25 mai 2026."
    >
      <DocSection index="01.01" title="Le défi">
        <p>
          Chaque année en France, plus d&apos;un million d&apos;élèves de terminale doivent
          formuler des vœux Parcoursup. La majorité y arrive avec un mélange d&apos;anxiété
          et de méconnaissance — le vocabulaire institutionnel (PASS, L.AS, BUT, RNCP,
          CPGE) reste opaque, les conseils tournent en boucle dans les CIO surchargés, et
          les LLM grand public hallucinent gaiement sur les sigles, les écoles, les chiffres.
        </p>
        <p>
          OrientAI propose une troisième voie : un assistant conversationnel
          <strong className="text-primary"> rigoureusement sourcé</strong> sur 55 606 fiches
          officielles (Parcoursup, ONISEP, RNCP, APEC, France Travail Métiers), avec un
          juge de fidélité qui flag chaque réponse douteuse, et une accessibilité de niveau
          État.
        </p>
      </DocSection>

      <DocSection index="01.02" title="Les trois axes du dossier">
        <ul className="grid gap-4 sm:grid-cols-1">
          {CRITERIA.map(({ icon: Icon, label, description }) => (
            <li
              key={label}
              className="flex gap-3 rounded-lg border border-primary/15 bg-secondary/20 p-4"
            >
              <Icon
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-primary"
              />
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-primary">{label}</span>
                <span className="text-sm leading-relaxed text-muted-foreground">
                  {description}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </DocSection>

      <DocSection index="01.03" title="État d'avancement (mai 2026)">
        <ul className="flex flex-col gap-2 text-sm">
          <li>
            <strong className="text-primary">Backend OrientIA</strong> · pipeline RAG
            opérationnel, Faithfulness Judge actif (Sprint 11 P0), wording anti-hallu v5
            en finalisation (Sprint 11 P1.1).
          </li>
          <li>
            <strong className="text-primary">Plateforme Frontia</strong> · app shell
            chat live, identité visuelle Direction A (papier crème + bleu
            institutionnel + corail, Instrument Serif éditorial), RGAA niveau 1 natif
            (axe green), drawer paramètres a11y prêt, onboarding personnalisé,
            booking conseiller intégré.
          </li>
          <li>
            <strong className="text-primary">Branchement réel</strong> · Sprint 12,
            dès que le backend est exposé sur un endpoint public, la chaîne devient
            end-to-end testable.
          </li>
          <li>
            <strong className="text-primary">RGAA niveau 2 actionnable</strong> · trois
            features livrées Sprint 12 (synthèse vocale fr-FR, contrôle du flux,
            mode dyslexie OpenDyslexic). Reformulation FALC automatique des réponses
            en chantier Sprint 14 — différenciateur jury majeur.
          </li>
        </ul>
      </DocSection>

      <DocSection index="01.04" title="Pourquoi assumer le code institutionnel">
        <blockquote className="border-l-4 border-secondary pl-5 text-base italic text-muted-foreground sm:text-lg">
          « Aucun LLM grand public n&apos;assume le code institutionnel français. Notre
          pari : c&apos;est rigoureux comme l&apos;État, mais c&apos;est pour toi. »
        </blockquote>
        <p>
          ChatGPT, MistralChat, Perplexity proposent des UX neutres, blanches, génériques.
          Pour un lycéen méfiant face aux conseils IA — surtout les premiers de famille à
          étudier — l&apos;atmosphère <strong>institutionnelle française assumée</strong>{" "}
          est un signal de confiance réflexif. Bleu institutionnel, papier crème, sources
          cliquables, mention des CIO, de l&apos;ONISEP et de France Travail : autant de
          signaux que ce n&apos;est pas encore une lubie de la Silicon Valley, c&apos;est
          un outil qui s&apos;intègre dans l&apos;écosystème public d&apos;orientation.
        </p>
      </DocSection>

      <DocSection index="01.05" title="Équipe & contact">
        <p>
          OrientAI est porté par <strong>Matteo Le Pietre</strong> — étudiant en M1
          Informatique, fondateur du projet, dev lead backend OrientIA et orchestration
          générale. Architecture en triple agent : Jarvis (orchestration), Claudette (dev
          backend), Frontia (frontend + UX) — voir{" "}
          <a
            href="https://github.com/matjussu/OrientAI_Platform"
            className="text-primary underline underline-offset-4 hover:text-primary/80"
            rel="noopener noreferrer"
            target="_blank"
          >
            github.com/matjussu/OrientAI_Platform
          </a>
          .
        </p>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Sparkles aria-hidden="true" className="size-4 text-accent" />
          Plateforme open & ouverte — soumission INRIA livrable 25/05/2026.
        </p>
      </DocSection>
    </DocLayout>
  )
}
