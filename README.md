# OrientAI Platform

> Plateforme web qui aide les lycéens et étudiants (17-25 ans) à explorer leur orientation post-bac avec une IA conversationnelle ancrée sur des sources officielles vérifiées — Parcoursup, ONISEP, RNCP, APEC, Métiers.

🌐 **En ligne** : [orientai-platform.fr](https://orientai-platform.fr)

---

## Pourquoi ce projet

Ce projet est notre soumission au **Concours INRIA AI Grand Challenge 2026** (livrable 25 mai 2026).

Le constat de départ : les outils IA généralistes (ChatGPT, Mistral chat, etc.) **hallucinent fréquemment sur l'orientation française**. Confusion entre BUT et DUT, écoles disparues citées comme actives, codes RNCP inventés, statistiques Parcoursup imaginées. Pour un lycéen anxieux qui découvre Parcoursup, ces erreurs ne sont pas anodines.

Notre réponse : un pipeline **RAG anti-hallucination** adossé à **55 606 fiches officielles** (Parcoursup + ONISEP + RNCP + APEC + Métiers), avec citation des sources visible côté utilisateur, et un mécanisme de « fallback gracieux » quand le modèle n'est pas sûr — il le dit, plutôt que d'inventer.

## Ce que fait la plateforme

- **Conversation orientation** — pose tes questions ("c'est quoi un BUT ?", "différence entre prépa et fac de droit ?", "métiers accessibles avec un bac STMG ?") et reçois une réponse adaptée (réponse courte, comparaison, fiche détaillée) selon la nature de la demande.
- **Sources visibles** — chaque réponse cite ses fiches sources. Lien direct vers Parcoursup, ONISEP ou autre. Si l'IA ne sait pas, elle le dit et propose un humain.
- **Calendrier Parcoursup** — démarches et échéances clés de l'année, présentées en frise éditoriale.
- **Rendez-vous conseiller** — prise de RDV inline avec récap de la conversation transmis au conseiller (sur accord explicite, anonymisé).
- **Accessibilité native** — conformité RGAA 4.1 / WCAG 2.2 AA, gate axe-core en CI sur chaque PR. Mode FALC, synthèse vocale et option dyslexie sur la roadmap.

## Vision

|  |  |
|---|---|
| **Public cible** | Lycéens et étudiants 17-25 ans (75 % mobile-first) |
| **Différenciation** | Anti-hallu via RAG · sources visibles · ton bienveillant non-paternaliste |
| **Privacy** | RGPD strict · pas de tracking mineurs · conversations minimisées |
| **A11y** | RGAA 4.1 obligatoire · roadmap FALC, synthèse vocale, OpenDyslexic |

**Slogan** : *« L'humain au centre, la technologie comme boussole. »*

## Architecture

```
[Lycéen 17-25 ans · 75 % mobile]
      ↓
[Plateforme Next.js 16 App Router]   ← shadcn/ui · Tailwind v4 · police Marianne
      ↓ Hono bridge type-safe (validation Zod)
[FastAPI OrientIA backend]           ← pipeline RAG · Mistral · judge anti-hallu
      ↓
[55 606 fiches Parcoursup · ONISEP · RNCP · APEC · Métiers]
```

## État du projet

🟡 **Bêta** — soumission INRIA au 25 mai 2026, ouverture publique progressive ensuite.

Petite équipe (2 étudiants), beaucoup de transparence : la rigueur méthodologique INRIA (anti-hallu, traçabilité, accessibilité) est l'angle qu'on défend, plus que la course aux features. On documente nos limites avant nos promesses.

## Documentation

- [`docs/vision-design-ux.md`](./docs/vision-design-ux.md) — identité visuelle et principes UX
- [`docs/integration/`](./docs/integration/) — état de l'art, contrat HTTP, spec FastAPI, plan d'intégration, audit production-readiness
- [`docs/ux-audits/`](./docs/ux-audits/) — audits UX heuristiques internes
- [`docs/accessibility-plan-2026-05-04.md`](./docs/accessibility-plan-2026-05-04.md) — plan RGAA 4.1 détaillé

## Stack

Next.js 16 · React 19 · TypeScript strict · Tailwind CSS v4 · shadcn/ui · Hono · Zod · Vitest + Playwright + axe-core · Vercel · police Marianne (État français) auto-hébergée.

## Contact

[matteolepietre@gmail.com](mailto:matteolepietre@gmail.com)
