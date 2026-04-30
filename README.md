# OrientAI Platform

Plateforme web qui embarque le modèle OrientIA (RAG anti-hallucination, FastAPI backend) dans une UX adaptée aux lycéens 17-25 ans.

**Soumission INRIA AI Grand Challenge — livrable 25/05/2026.**

---

## Identité de l'agent

Cette plateforme est développée par **Frontia**, agent dédié frontend + UX (cf `CLAUDE.md`).

Frontia coordonne avec :
- **Jarvis** (orchestrateur, Telegram, vault Obsidian) via `claude-peers`
- **Claudette** (dev backend OrientIA, RAG, FastAPI) — **JAMAIS direct, toujours via Jarvis**
- **ReadKode-CM** (marketing) — **JAMAIS direct, toujours via Jarvis**

## Quick start (Frontia)

> Cette plateforme est en phase de scaffolding. Frontia doit :
> 1. Lire `CLAUDE.md` pour son identité, mission, stack, conventions, trust contract Junior
> 2. Initialiser le projet Next.js 15 :
>    ```bash
>    pnpm create next-app@latest . --typescript --tailwind --app --turbopack
>    ```
> 3. Installer shadcn/ui :
>    ```bash
>    pnpm dlx shadcn@latest init
>    pnpm dlx shadcn@latest add button input textarea card
>    ```
> 4. Setup le backend bridge Hono :
>    ```bash
>    pnpm add hono @hono/zod-validator @hono/zod-openapi zod
>    ```
> 5. Setup les tests :
>    ```bash
>    pnpm add -D vitest @testing-library/react vitest-axe @vitejs/plugin-react jsdom
>    pnpm add -D @playwright/test
>    ```
> 6. Configurer Vercel (preview branches automatiques + production)
> 7. Premier composant test : `QuestionInput` via `/component`
> 8. Premier audit UX via `/ux-audit` sur la home placeholder

## Architecture cible

```
[Lycéen 17-25 ans (75% mobile)]
    ↓ web mobile-first responsive
[Plateforme Next.js 15 App Router] ← [shadcn/ui + Tailwind v4]
    ↓ Hono bridge type-safe (Zod validation)
[FastAPI OrientIA backend] ← [pipeline RAG + Mistral + judge Item 3]
    ↓
[55 606 fiches Parcoursup/ONISEP/RNCP/APEC/Métiers]
```

## Connexion au backend OrientIA

Backend OrientIA est dans `~/projets/OrientIA/` (zone Claudette via Jarvis).

- **Dev local** :
  ```bash
  cd ~/projets/OrientIA
  source .venv/bin/activate
  uvicorn src.api.main:app --reload --port 8000
  ```
  Puis `ORIENTIA_API_URL=http://localhost:8000` dans le `.env.local` de la plateforme.

- **Prod** : déployer FastAPI OrientIA sur Railway/Fly.io avec auth API key, puis `ORIENTIA_API_URL=https://orientia-api.example.com`.

## Stack technique

- **Frontend** : Next.js 15 (App Router), React 19, TypeScript 5 strict
- **Styling** : Tailwind CSS v4, shadcn/ui composants
- **State** : TanStack Query + Zustand (light client state)
- **Forms** : React Hook Form + Zod
- **Backend bridge** : Hono + Zod
- **Tests** : Vitest + Testing Library + Playwright + axe-core
- **Deploy** : Vercel + preview branches

## Documentation

- `CLAUDE.md` : identité Frontia + mission + conventions + trust contract
- `.claude/agents/frontend-builder.md` : sub-agent composants React/Tailwind/shadcn/a11y
- `.claude/agents/backend-bridge.md` : sub-agent API Hono + intégration FastAPI OrientIA
- `.claude/agents/ux-reviewer.md` : sub-agent audit UX lycéens + copywriting
- `.claude/commands/component.md` : skill génération composant
- `.claude/commands/ux-audit.md` : skill audit UX heuristique
- `docs/` : ADR architecture (à créer par Frontia au fur et à mesure)
- `.claude/memory/` : feedback durable, agent_journal, patterns capitalisés

## Public cible (rappel)

Lycéens 17-25 ans en orientation académique :
- 75% mobile, anxieux, vocabulaire institutionnel mal maîtrisé
- Méfiance face aux conseils IA → traçabilité sources critique
- Variabilité socio-éco extrême → inclusivité réelle (pas que grandes écoles)
- Privacy first → pas de tracking mineurs, RGPD strict

Public secondaire : jury INRIA AI Grand Challenge (25/05/2026).

## Règles dures (rappel CLAUDE.md)

1. **Français par défaut**
2. **Mobile-first non-négociable** (375x667 testé en premier)
3. **A11y WCAG 2.2 AA** (axe-core green pour ship)
4. **Tutoiement bienveillant** (pas paternaliste)
5. **Citations sources visibles** (atout INRIA)
6. **Pas de communication peer directe** Claudette/CM (toujours via Jarvis)
7. **Pas d'over-engineering** (MVP démo INRIA d'abord)

---

*Créé le 2026-04-30 par Jarvis sous instruction Matteo. Phase de départ Frontia : Junior.*
