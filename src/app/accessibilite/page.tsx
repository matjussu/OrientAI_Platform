import Link from "next/link"
import { ExternalLink, Mail } from "lucide-react"

import { DocLayout, DocSection } from "@/components/docs/DocLayout"

export const metadata = {
  title: "Déclaration d'accessibilité — OrientAI",
  description:
    "Engagement RGAA 4.1 d'OrientAI Platform : état de conformité, méthodologie d'audit, voies de recours. Format Etalab.",
}

/**
 * Déclaration d'accessibilité au format Etalab — obligatoire pour tout service
 * se présentant comme institutionnel (loi n° 2005-102, décret n° 2009-546,
 * RGAA 4.1). Référence : https://design.numerique.gouv.fr/exemples/declaration-accessibilite/
 *
 * Ton institutionnel neutre : constat factuel, sans mention d'équipe, de sprint
 * ou de calendrier projet (qui n'a pas sa place dans une déclaration légale).
 */
export default function AccessibilitePage() {
  return (
    <DocLayout
      number="A11Y"
      category="Conformité"
      title="Déclaration d'accessibilité."
      intro="OrientAI Platform s'engage à rendre son service accessible conformément à l'article 47 de la loi n° 2005-102 du 11 février 2005. Cette déclaration s'applique au site OrientAI Platform."
    >
      <DocSection index="A11Y.01" title="État de conformité">
        <p>
          OrientAI Platform est en{" "}
          <strong className="text-primary">conformité</strong> avec le
          Référentiel Général d&apos;Amélioration de l&apos;Accessibilité (
          <abbr title="Référentiel Général d'Amélioration de l'Accessibilité">
            RGAA
          </abbr>
          ) version 4.1 sur les pages testées listées plus bas.
        </p>
      </DocSection>

      <DocSection index="A11Y.02" title="Résultats des tests">
        <p>
          La conformité est évaluée par une chaîne de contrôles automatisés
          intégrée à la chaîne d&apos;intégration continue. Toute régression
          détectée bloque la mise à jour de la plateforme.
        </p>
        <p>Outils mobilisés :</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong>axe-core</strong> — moteur d&apos;audit RGAA / WCAG ; 22 cas
            de test couvrant les composants interactifs (chat, navigation,
            formulaire de prise de rendez-vous, paramètres d&apos;accessibilité).
          </li>
          <li>
            <strong>eslint-plugin-jsx-a11y</strong> — analyse statique bloquante
            sur 18 règles (texte alternatif des images, validité des liens,
            association des libellés aux champs, rôles ARIA, raccourcis clavier,
            etc.).
          </li>
          <li>
            <strong>Playwright</strong> — navigation clavier de bout en bout :
            lien d&apos;évitement, parcours <kbd>Tab</kbd>, fermeture des
            panneaux par <kbd>Échap</kbd>, annonces des régions live aux
            lecteurs d&apos;écran.
          </li>
          <li>
            Mesures de contraste à partir des couleurs design (foreground 14:1
            AAA, primaire 8.5:1 AAA, texte secondaire 5:1 AA).
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">
          Cette évaluation s&apos;appuie sur des outils automatisés et une
          inspection visuelle des composants. Un audit manuel exhaustif des
          156 critères du RGAA 4.1 (106 niveau A + 50 niveau AA) par un
          organisme certifié n&apos;a pas été réalisé à ce jour. Cette
          déclaration sera révisée si un écart est signalé.
        </p>
      </DocSection>

      <DocSection index="A11Y.03" title="Contenus partiellement accessibles">
        <p>
          Le mode <strong>lecture facilitée</strong> applique aux pages des
          améliorations visuelles (typographie agrandie, espacements aérés,
          zones cliquables 48 pixels). La reformulation automatique du texte
          des réponses au format <em>Facile à Lire et à Comprendre</em> n&apos;est
          pas encore disponible — l&apos;endpoint{" "}
          <code className="rounded bg-secondary/40 px-1 text-xs">
            /api/v1/falc-rewrite
          </code>{" "}
          répond pour l&apos;instant par un code HTTP 503. En attendant, les
          réponses restent lisibles dans leur forme standard, avec les
          améliorations visuelles du mode lecture facilitée.
        </p>
      </DocSection>

      <DocSection index="A11Y.04" title="Dérogations pour charge disproportionnée">
        <p className="text-sm text-muted-foreground">Aucune dérogation invoquée.</p>
      </DocSection>

      <DocSection index="A11Y.05" title="Contenus non soumis à l'obligation">
        <p>Les éléments suivants sont fournis par des tiers :</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong>Web Speech Synthesis API</strong> (synthèse vocale) — la
            qualité de la voix française dépend du navigateur de
            l&apos;utilisateur.
          </li>
          <li>
            <strong>Polices Google Fonts</strong> (Inter, Instrument Serif,
            Geist Mono) — chargement et rendu gérés par Google.
          </li>
          <li>
            <strong>Police OpenDyslexic</strong> (mode dyslexie, distribuée par
            Fontsource sous licence OFL-1.1) — auto-hébergée mais non auditée
            indépendamment.
          </li>
        </ul>
      </DocSection>

      <DocSection index="A11Y.06" title="Établissement de la déclaration">
        <ul className="space-y-1 text-sm">
          <li>
            <strong>Technologies utilisées :</strong> Next.js (App Router,
            Server Components), React, TypeScript, Tailwind CSS, Hono.
          </li>
          <li>
            <strong>Environnement de test :</strong> Chromium dernière version
            stable (Playwright), jsdom (vitest).
          </li>
          <li>
            <strong>Composants testés par échantillonnage :</strong> les 14
            composants critiques de l&apos;interface conversationnelle et de la
            navigation — barre latérale (
            <code className="rounded bg-secondary/40 px-1 text-xs">Sidebar</code>,{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">SidebarMobile</code>),
            barre supérieure (
            <code className="rounded bg-secondary/40 px-1 text-xs">TopBar</code>),
            zone de conversation (
            <code className="rounded bg-secondary/40 px-1 text-xs">Conversation</code>,{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">Message</code>,{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">ThinkingLoader</code>),
            historique (
            <code className="rounded bg-secondary/40 px-1 text-xs">ConversationItem</code>),
            saisie (
            <code className="rounded bg-secondary/40 px-1 text-xs">MessageInput</code>),
            écran d&apos;accueil (
            <code className="rounded bg-secondary/40 px-1 text-xs">EmptyState</code>,{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">PromptCard</code>),
            sources (
            <code className="rounded bg-secondary/40 px-1 text-xs">SourceTag</code>),
            avertissement de fidélité (
            <code className="rounded bg-secondary/40 px-1 text-xs">FaithfulnessWarning</code>),
            synthèse vocale (
            <code className="rounded bg-secondary/40 px-1 text-xs">TTSButton</code>),
            paramètres d&apos;accessibilité (
            <code className="rounded bg-secondary/40 px-1 text-xs">A11ySettings</code>).
            Les autres composants (mises en page, primitives shadcn/ui)
            héritent de leurs garanties.
          </li>
          <li>
            <strong>Parcours clavier testés :</strong> Accueil conversationnel{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">/</code>{" "}
            (lien d&apos;évitement, parcours <kbd>Tab</kbd>, ouverture/fermeture
            du panneau d&apos;accessibilité par <kbd>Échap</kbd>, annonces de
            la zone de conversation aux lecteurs d&apos;écran).
          </li>
        </ul>
      </DocSection>

      <DocSection index="A11Y.07" title="Retour d'information et contact">
        <p>
          Si vous n&apos;arrivez pas à accéder à un contenu ou à un service,
          vous pouvez contacter le responsable d&apos;OrientAI pour être orienté
          vers une alternative accessible ou obtenir le contenu sous une autre
          forme.
        </p>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <Mail aria-hidden="true" className="size-4 text-primary" />
            <a
              href="mailto:matteolepietre@gmail.com?subject=Accessibilit%C3%A9%20OrientAI"
              className="focus-ring-strong rounded-sm text-primary underline underline-offset-4"
            >
              matteolepietre@gmail.com
            </a>
          </li>
          <li className="flex items-center gap-2">
            <ExternalLink aria-hidden="true" className="size-4 text-primary" />
            <a
              href="https://github.com/matjussu/OrientAI_Platform/issues/new?labels=a11y"
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring-strong rounded-sm text-primary underline underline-offset-4"
            >
              Ouvrir un ticket avec le label
              <code className="ml-1 rounded bg-secondary/40 px-1 text-xs">a11y</code>
              <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
            </a>
          </li>
        </ul>
      </DocSection>

      <DocSection index="A11Y.08" title="Voies de recours">
        <p>
          Cette procédure est à utiliser dans le cas suivant : vous avez
          signalé au responsable du site un défaut d&apos;accessibilité qui
          vous empêche d&apos;accéder à un contenu ou à un service du portail,
          et vous n&apos;avez pas obtenu de réponse satisfaisante.
        </p>
        <p>Vous pouvez :</p>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>
            Écrire un message au{" "}
            <a
              href="https://formulaire.defenseurdesdroits.fr/"
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring-strong rounded-sm text-primary underline underline-offset-4"
            >
              Défenseur des droits
              <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
            </a>
            .
          </li>
          <li>
            Contacter le délégué du Défenseur des droits dans votre région via{" "}
            <a
              href="https://www.defenseurdesdroits.fr/saisir/delegues"
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring-strong rounded-sm text-primary underline underline-offset-4"
            >
              defenseurdesdroits.fr/saisir/delegues
              <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
            </a>
            .
          </li>
          <li>
            Envoyer un courrier postal (gratuit, ne pas affranchir) :
            <address className="not-italic mt-1 block text-foreground/80">
              Défenseur des droits
              <br />
              Libre réponse 71120
              <br />
              75342 Paris CEDEX 07
            </address>
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">
          Le code source de la plateforme est ouvert sur{" "}
          <a
            href="https://github.com/matjussu/OrientAI_Platform"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring-strong rounded-sm text-primary underline underline-offset-4"
          >
            GitHub
            <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
          </a>
          . Voir aussi{" "}
          <Link
            href="/methodologie"
            className="focus-ring-strong rounded-sm text-primary underline underline-offset-4"
          >
            la page méthodologie
          </Link>
          .
        </p>
      </DocSection>
    </DocLayout>
  )
}
