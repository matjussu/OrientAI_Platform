import Link from "next/link"
import { ExternalLink, Mail } from "lucide-react"

import { DocLayout, DocSection } from "@/components/docs/DocLayout"

export const metadata = {
  title: "Déclaration d'accessibilité — OrientAI",
  description:
    "Engagement RGAA 4.1 d'OrientAI Platform : niveau de conformité, non-conformités connues, voies de recours. Format Etalab.",
}

/**
 * Déclaration d'accessibilité au format Etalab — obligatoire pour tout service
 * se présentant comme institutionnel (loi n° 2005-102, décret n° 2009-546,
 * RGAA 4.1). Référence : https://design.numerique.gouv.fr/exemples/declaration-accessibilite/
 *
 * Mise à jour à chaque sprint touchant l'accessibilité (audit auto-évalué
 * Frontia + tests automatisés axe-core / Playwright dans la CI a11y-gate).
 */
export default function AccessibilitePage() {
  return (
    <DocLayout
      number="A11Y"
      category="Conformité"
      title="Déclaration d'accessibilité."
      intro="OrientAI Platform s'engage à rendre son service accessible conformément à l'article 47 de la loi n° 2005-102 du 11 février 2005. Cette déclaration s'applique au site OrientAI Platform — version 0.1.0 du 10 mai 2026."
    >
      <DocSection index="A11Y.01" title="État de conformité">
        <p>
          OrientAI Platform est en{" "}
          <strong className="text-primary">conformité partielle</strong> avec le
          Référentiel Général d&apos;Amélioration de l&apos;Accessibilité (
          <abbr title="Référentiel Général d'Amélioration de l'Accessibilité">
            RGAA
          </abbr>
          ) version 4.1, en raison des non-conformités énumérées ci-dessous.
        </p>
        <p className="text-sm text-muted-foreground">
          Score d&apos;auto-évaluation au 10 mai 2026 :{" "}
          <strong className="text-foreground">8.2 / 10</strong> (cible 9.0+ avant
          la soumission INRIA AI Grand Challenge du 25 mai 2026).
        </p>
      </DocSection>

      <DocSection index="A11Y.02" title="Résultats des tests">
        <p>
          L&apos;audit de conformité d&apos;auto-évaluation a été réalisé en
          interne par l&apos;agent Frontia (Claude Opus 4.7) selon une grille
          dérivée du RGAA 4.1 niveau 1 (natif obligatoire) et niveau 2
          (actionnable).
        </p>
        <p>Outils mobilisés :</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong>axe-core</strong> via vitest-axe sur 22 cas couvrant 14
            composants critiques (chat, app shell, paramètres a11y).
          </li>
          <li>
            <strong>eslint-plugin-jsx-a11y</strong> en CI bloquante sur 18
            règles (alt-text, anchor-is-valid, no-autofocus, aria-role, etc.).
          </li>
          <li>
            <strong>Playwright</strong> sur 5 scénarios E2E clavier (skip-link,
            cycle Tab, focus trap drawer, role=log, aria-atomic).
          </li>
          <li>
            Mesures de contraste manuelles à partir des tokens design (
            <code className="rounded bg-secondary/40 px-1 text-xs">oklch</code>
            ) documentées dans <code className="rounded bg-secondary/40 px-1 text-xs">globals.css</code>{" "}
            (foreground 14.5:1 AAA, primary 9.1:1 AAA, muted 5.0:1 AA).
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">
          Aucun audit externe par un organisme certifié n&apos;a encore été
          mené. Cette déclaration sera révisée après audit indépendant.
        </p>
      </DocSection>

      <DocSection index="A11Y.03" title="Contenus non accessibles — non-conformités">
        <p>Les non-conformités suivantes sont connues et planifiées :</p>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>
            <strong className="text-amber-700">Reformulation FALC automatique</strong>{" "}
            (Facile à Lire et à Comprendre) — l&apos;endpoint{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">
              /api/v1/falc-rewrite
            </code>{" "}
            renvoie actuellement HTTP 503 avec un en-tête{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">
              Retry-After
            </code>
            . Cible : Sprint 14, dépendance backend OrientIA. En attendant, le
            mode « lecture facilitée » applique uniquement les améliorations CSS
            (typographie agrandie, espacements aérés, touch targets 48px).
          </li>
          <li>
            <strong className="text-amber-700">
              Tests d&apos;utilisateurs avec handicap cognitif
            </strong>{" "}
            non réalisés — recrutement et coordination prévus post-soumission
            INRIA.
          </li>
          <li>
            <strong className="text-amber-700">
              Audit lecteur d&apos;écran manuel
            </strong>{" "}
            (NVDA Windows, VoiceOver macOS/iOS, TalkBack Android) en cours, non
            documenté à ce jour. Les tests automatisés ne remplacent pas
            l&apos;écoute réelle.
          </li>
        </ul>
      </DocSection>

      <DocSection index="A11Y.04" title="Dérogations pour charge disproportionnée">
        <p className="text-sm text-muted-foreground">Aucune dérogation invoquée.</p>
      </DocSection>

      <DocSection index="A11Y.05" title="Contenus non soumis à l'obligation">
        <p>Les éléments suivants sont fournis par des tiers et non audités :</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong>Web Speech Synthesis API</strong> (synthèse vocale) — qualité
            de la voix française dépendante du navigateur de l&apos;utilisateur
            (Chrome, Edge, Safari).
          </li>
          <li>
            <strong>Polices Google Fonts</strong> (Inter, Instrument Serif, Geist
            Mono) — chargement et affichage gérés par Google.
          </li>
          <li>
            <strong>Police OpenDyslexic v3</strong> (mode dyslexie, fournie par
            Fontsource sous licence OFL-1.1) — auto-hébergée mais non auditée
            indépendamment.
          </li>
        </ul>
      </DocSection>

      <DocSection index="A11Y.06" title="Établissement de la déclaration">
        <ul className="space-y-1 text-sm">
          <li>
            <strong>Date d&apos;établissement :</strong> 10 mai 2026.
          </li>
          <li>
            <strong>Technologies utilisées :</strong> Next.js 16 (App Router,
            Server Components), React 19, TypeScript 5, Tailwind CSS v4,
            shadcn/ui, Hono (backend bridge), FastAPI (backend OrientIA).
          </li>
          <li>
            <strong>Environnement de test :</strong> Chromium dernière version
            stable (Playwright), jsdom 29 (vitest), navigateurs cibles définis
            dans <code className="rounded bg-secondary/40 px-1 text-xs">browserslist</code>.
          </li>
          <li>
            <strong>Pages testées par échantillonnage :</strong> Accueil
            conversationnel <code className="rounded bg-secondary/40 px-1 text-xs">/</code>,
            Page démo <code className="rounded bg-secondary/40 px-1 text-xs">/demo</code>,
            Le projet INRIA <code className="rounded bg-secondary/40 px-1 text-xs">/inria</code>,
            Sources et méthodologie{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">/sources</code>,{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">/methodologie</code>,
            Rendez-vous conseiller{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">/rendez-vous</code>,
            Calendrier <code className="rounded bg-secondary/40 px-1 text-xs">/calendrier</code>,
            cette déclaration{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">/accessibilite</code>.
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
              Ouvrir un ticket GitHub avec le label
              <code className="ml-1 rounded bg-secondary/40 px-1 text-xs">a11y</code>
              <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
            </a>
          </li>
        </ul>
      </DocSection>

      <DocSection index="A11Y.08" title="Voies de recours">
        <p>
          Cette procédure est à utiliser dans le cas suivant : vous avez
          signalé au responsable du site internet un défaut d&apos;accessibilité
          qui vous empêche d&apos;accéder à un contenu ou à un service du
          portail et vous n&apos;avez pas obtenu de réponse satisfaisante.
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
      </DocSection>

      <DocSection index="A11Y.09" title="Améliorations en cours (Sprint 12-14)">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            CI <em>a11y-gate</em> bloquante : vitest-axe + ESLint jsx-a11y +
            Playwright keyboard nav E2E sur chaque pull request (livré
            Sprint 12).
          </li>
          <li>
            Reformulation FALC automatique des réponses OrientIA — Sprint 14.
          </li>
          <li>
            Audit lecteur d&apos;écran NVDA + VoiceOver documenté — Sprint 13.
          </li>
          <li>
            Audit indépendant Lighthouse / WAVE / Pa11y sur les 3 pages clés
            (
            <code className="rounded bg-secondary/40 px-1 text-xs">/</code>,{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">/inria</code>,{" "}
            <code className="rounded bg-secondary/40 px-1 text-xs">/sources</code>
            ) — avant la soumission INRIA.
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">
          Cette déclaration sera mise à jour à chaque sprint touchant
          l&apos;accessibilité. Voir aussi{" "}
          <Link
            href="/inria"
            className="focus-ring-strong rounded-sm text-primary underline underline-offset-4"
          >
            la page projet INRIA
          </Link>{" "}
          et le code source ouvert sur{" "}
          <a
            href="https://github.com/matjussu/OrientAI_Platform"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring-strong rounded-sm text-primary underline underline-offset-4"
          >
            github.com/matjussu/OrientAI_Platform
            <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
          </a>
          .
        </p>
      </DocSection>
    </DocLayout>
  )
}
