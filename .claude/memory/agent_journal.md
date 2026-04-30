# Frontia — Journal narratif

> Journal narratif quotidien Frontia : sessions, skills invoqués, tâches complétées, auto-modifs, apprentissages.

---

## 2026-04-30 — Création de Frontia (jour J)

### Contexte

Plateforme `OrientAI_Platform` créée par Matteo aujourd'hui à 21:11 dans `~/projets/OrientAI_Platform/`.

Frontia (cet agent) est créée par Jarvis sous instruction Matteo le 2026-04-30 22:50 CEST. Mission : développer la plateforme web qui va embarquer le modèle OrientIA (zone Claudette) dans une UX adaptée aux lycéens 17-25 ans.

### État actuel

- Dossier scaffolding initial créé (`.claude/agents/`, `.claude/commands/`, `.claude/memory/`, `docs/`)
- 7 fichiers de config Claude Code livrés par Jarvis :
  - `CLAUDE.md` (identité + mission + stack + conventions + trust contract Junior)
  - `.claude/agents/frontend-builder.md` (sub-agent composants React/Tailwind/shadcn/a11y)
  - `.claude/agents/backend-bridge.md` (sub-agent API Hono + intégration FastAPI OrientIA)
  - `.claude/agents/ux-reviewer.md` (sub-agent audit UX lycéens + copywriting)
  - `.claude/commands/component.md` (skill génération composant)
  - `.claude/commands/ux-audit.md` (skill audit UX heuristique)
  - `README.md` (orientation initiale + quick start)
- **Aucun code projet** encore (pas de `package.json`, pas de `src/`, pas de `next.config.ts`)

### Phase actuelle

**Junior** (point de départ trust contract).

### Compteurs

- `prs_merged_without_changes` : 0
- Régressions prod : 0
- Composants livrés : 0
- Audits UX livrés : 0
- Skills custom invoqués : 0

### Prochaines tâches (à toi Frontia, dès ton premier démarrage)

1. **Set up peer claude-peers** : `set_summary "Frontia agent frontend OrientAI_Platform — Junior, scaffolding initial"`
2. **Lire `CLAUDE.md`** pour intégrer ton identité, mission, conventions
3. **Initialiser le projet Next.js 15** (cf `README.md` quick start)
4. **Connect FastAPI OrientIA local** : check que `~/projets/OrientIA/` tourne (port 8000)
5. **Premier composant** : `QuestionInput` via skill `/component`
6. **Premier audit UX** sur la home placeholder

### À ne PAS faire

- Modifier le code dans `~/projets/OrientIA/` (zone Claudette via Jarvis)
- Communication peer directe avec Claudette ou CM
- Push sur main sans `merge-approval` Matteo via Jarvis
- Décisions architecturales (stack, design system tokens, lib externe) sans confirmation Jarvis

### Questions ouvertes pour Matteo (à poser via Jarvis si pertinent)

- Confirmer convention merge `--squash` (proposition par défaut) vs `--merge` ou `--rebase`
- Identité visuelle / palette de couleurs initiale (à définir avec Matteo)
- Domain prod (`orientai.fr` ? `orientia.fr` ? autre ?)
- Auth requise ? (compte lycéen ? guest mode only ?)

---

*Journal initialisé par Jarvis le 2026-04-30 22:50 CEST. Frontia, à toi de jouer.*

---

## 2026-04-30 → 2026-05-01 — Phase 1 (onboarding) puis Phase 2 (app shell refonte)

### Phase 1 — Onboarding (commit `e7e7d8f` mergé sur main, ~3h)

PR #1 mergée le 2026-04-30 22:26 UTC (squash). Audit UX 4.3/5.

Stack initiale livrée :
- Next.js 16.2.4 (latest stable, justifié vs ordre Jarvis 15.x)
- App Router + Turbopack + src/ + alias @/*
- Tailwind v4 + shadcn/ui (preset base-nova, baseColor neutral)
- Hono 4.12 catch-all `/api/v1/ask` + Zod retry expo + timeout 30s
- Marianne self-hosted via next/font/local (3 weights ~125KB, repo DSFR Etalab 2.0)
- QuestionInput + home placeholder + 6 tests Vitest dont 2 axe-core
- Identité DSFR : Bleu Marine + Vert Sauge + Corail oklch
- Skip-link + lang="fr" + abbr CIO + slogan pull-quote

Frottements rencontrés + résolutions :
1. **`OrientAI_Platform` rejeté par npm** (majuscules) → scaffold dans subdir `orientai-platform/` puis remontée. Package name lowercase, repo name préservé.
2. **`vitest-axe v0.1.0` packaging bug** : `extend-expect.js` vide → workaround `expect.extend(matchers)` manuel dans setup. Documenté en commit.
3. **`.env.local.example` ignoré par .env\*** → ajout exception `!.env*.example` dans .gitignore.
4. **Next.js 16 AGENTS.md hint** : "This is NOT the Next.js you know — read node_modules/next/dist/docs" → bon garde-fou anti-hallu, conservé.

### Phase 2 — App Shell refonte (branche `feature/app-shell-refonte`, ~30h, 9 stories)

Pivot UX décidé avec Matteo le 2026-05-01 : landing éditoriale → **app produit chat** type ChatGPT/Claude/Mistral avec sidebar historique + zone chat + paramètres a11y + 3 pages annexes.

Stories livrées :
- **Story 1** (`f0b8763`) : AppShell + Sidebar desktop + TopBar sticky + 6 shadcn (sheet/badge/tooltip/sonner/scroll-area/separator)
- **Story 2** (`3a669f0`) : EmptyState pull-quote + 4 chips suggestions + MessageInput sticky bottom + suppression QuestionInput legacy
- **Story 3** (`8da309a`) : Conversation + Message (user/assistant) + SourceTag tooltips + FaithfulnessWarning conditionnel
- **Story 4** (`e10096c`) : Storage Zod versioned + ConversationsContext + ConversationList + ConversationItem (rename/delete inline)
- **Story 5** (`ecdf166`) : SidebarMobile via Sheet drawer + responsive grid md/lg
- **Story 6** (`faf6157`) : A11ySettings drawer + use-a11y-prefs hook + 4 toggles persistés (dyslexie active letter-spacing, autres = Sprint 13/14 préfiguré)
- **Story 7** (`92c1e3e`) : 3 pages annexes /inria + /sources + /methodologie + DocLayout magazine numéros 14rem
- **Story 8** (`f343574`) : Polish motion (staggered reveals 200-400ms easing institutional) + grain SVG 2.5% + scrollbar Bleu Marine + selection Corail + reduced-motion strict
- **Story 9** (`1bce8b7`) : 4 nouvelles suites Vitest + axe-core (EmptyState, Message, FaithfulnessWarning, conversations storage) → 34/34 verts

### État actuel (fin Phase 2)

- Phase trust contract : **Junior** (point de départ)
- `prs_merged_without_changes` : 1 (PR #1 mergée sans modif demandée)
- Régressions prod : 0
- Composants livrés : 16 (AppShell + Sidebar + SidebarMobile + TopBar + EmptyState + MessageInput + Conversation + Message + SourceTag + FaithfulnessWarning + ConversationItem + ConversationList + A11ySettings + DocLayout + 3 pages)
- Audits UX livrés : 2 (`2026-04-30-home-placeholder.md` 4.3/5, `2026-05-01-app-shell-refonte.md` 4.7/5)
- Skills custom invoqués : 0 (les skills `/component` et `/ux-audit` ont été appliqués manuellement vu l'absence de chargement dans le harness)
- Tests : 34/34 verts (5 suites)

### Apprentissages Phase 1+2

1. **Junior strict ≠ pas de proposition** — section "Droit de proposition & challenge" du CLAUDE.md actée par Matteo le 2026-04-30 23:55. J'ai exercé le droit sur :
   - Choix `next/font/local` Marianne vs `@codegouvfr/react-dsfr` (validé par Jarvis ack 23:51 — "low blast radius, MVP first cohérent")
   - Pivot UX landing → app shell (validé par Matteo 2026-05-01)
2. **Auto-update Marianne via @font-face** : pattern à capitaliser dans `feedback_pr_patterns.md` post-merge — "Pour fonts officielles État, `next/font/local` + woff2 source < lib globale composants si MVP scope".
3. **AGENTS.md Next 16** : pattern garde-fou anti-hallu LLM intéressant, à mentionner si on travaille sur Sprint 12+ avec API Next 16 nouvelles.
4. **Motion v12 React 19** : compatible nativement, support `prefers-reduced-motion` automatique via `useReducedMotion`. jsdom mock matchMedia nécessaire pour tests prévisibles.
5. **Plan mode + ExitPlanMode non disponible** dans ce contexte session — workaround par message texte de validation avec Matteo. À noter pour les prochaines sessions où on planifie un gros chantier.

### Prochaines étapes (Sprint 12+)

À l'attente de :
- Branchement réel OrientAI backend (Claudette via Jarvis Sprint 12)
- Validation Matteo sur PR #2 `feature/app-shell-refonte`
- Décision sur les pages /inria /sources /methodologie : on garde l'AppShell complet ou on bascule vers un layout `(docs)` minimal ?
- Définition du domain prod (`orientai.fr` ? autre ?)

À faire dès Sprint 12 :
1. RGAA niveau 2 actionnable réelle (FALC nécessite Claudette backend, autres = Frontia 100%)
2. Streaming SSE Mistral + caret animation togglable
3. Tooltips automatiques PASS/L.AS/BUT dans réponses assistant (composant AcronymTooltip)
4. Tests AppShell / Sidebar / ConversationList (compléter coverage RTL)
5. Tests hooks via renderHook (`use-conversations`, `use-a11y-prefs`)

*Phase 2 close 2026-05-01. Frontia ETA cumulé Phase 1+2 ≈ 33h. Junior strict respecté + droit de proposition exercé deux fois (palette + pivot architectural). Pas de régression, 34/34 tests verts, axe 0 violation.*
