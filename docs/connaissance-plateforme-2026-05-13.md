# Connaissance plateforme OrientAI — 2026-05-13 soir

> **Auteur** : Frontia (agent frontend OrientAI_Platform)
> **Ordre Jarvis** : `2026-05-13-2149-frontia-connaissance-plateforme-par-coeur`
> **Mode** : Read-only, complémentaire à l'audit UI/UX du matin
> **Branche** : `feat/docs-connaissance-plateforme-2026-05-13` (commit dédié, pas merge tout de suite)
> **Lecture** : ~10 min

Ce document cartographie **l'intérieur** d'OrientAI_Platform (architecture, composants, état, contrats, A11y, perf) — complémentaire à l'audit UI/UX matinal (`feat/docs-audit-design-2026-05-13`, 22 screenshots, 15 findings 3HIGH/6MEDIUM/6LOW). Objectif : pouvoir dispatcher des fix le soir-même sans hésitation sur "où ça touche".

---

## 1. Cartographie plateforme (condensé)

### 1.1 Routes Next.js — App Router (`src/app/`)

| Route | Fichier | Type | Statut |
|---|---|---|---|
| `/` | `page.tsx` (RSC) + `home-chat.tsx` (Client) | Chat OrientAI principal | **prod** |
| `/onboarding` | `page.tsx` + `onboarding-client.tsx` | Gate firstName + audience (obligatoire) | **prod** |
| `/rendez-vous` | `page.tsx` + `booking-client.tsx` | Maquette démo réservation conseiller | **prod** (démo non réservable) |
| `/calendrier` | `page.tsx` + `calendar-client.tsx` | Frise 9 mois Parcoursup/MonMaster/DSE/CVEC/APL | **prod** |
| `/accessibilite` | `page.tsx` (RSC) | Déclaration RGAA 4.1 format Etalab | **prod** |
| `/api/[[...route]]` | Hono catchall | API bridge : `/health`, `/v1/ask`, `/v1/falc-rewrite` (stub 503), `/v1/summarize` | **prod** |

**Pages éditoriales retirées (PR #17, #26, etc.)** : `/inria`, `/a-propos`, `/demo`, `/donnees`, `/llm`, `/methodologie`, `/sources` — toutes nettoyées. **Aucun routing résiduel détecté.** `OnboardingGate` mentionne explicitement le retrait `/inria` + `/demo` dans son commentaire (à jour).

### 1.2 Architecture App Router

- **Layout racine** (`src/app/layout.tsx`) : `lang="fr"`, skip-link "Aller au contenu principal", chaîne providers `ProfileProvider > CompletionsProvider > ConversationsProvider > TooltipProvider > OnboardingGate`, fonts Google (`Inter` + `Instrument_Serif` + `Geist_Mono` via `next/font/google` avec `display: swap`), Toaster sonner bottom-right.
- **AppShell** (Client) : sidebar desktop 280px togglable + Sheet mobile + TopBar sticky + `<main id="main" tabIndex={-1}>` (cible skip-link), gestion `desktopSidebarOpen` / `mobileSheetOpen` / `a11yOpen` co-located, single handler `handleToggleSidebar` qui inspecte `matchMedia` runtime (évite useMediaQuery custom).
- **OnboardingGate** : effet de bord invisible, redirige `/onboarding` si pas de profile et hydrated. `EXEMPT_PATHNAMES = ["/onboarding"]` (évite redirect loop).
- **Pas de middleware Next** détecté (root vide).
- **Pas de Server Actions** (data fetching côté client via `fetch /api/v1/ask`).
- **Pas de `loading.tsx` / `error.tsx`** au niveau App Router (gestion d'erreur in-place via toasts + role="alert").

### 1.3 Design system

**Source de vérité** : `src/app/globals.css` (Tailwind v4 + `@theme inline` + `@plugin "@tailwindcss/typography"` + `tw-animate-css` + `shadcn/tailwind.css`).

**Palette "Direction A — Officiel chaleureux"** (validée 2026-05-01, Claude Design) :
- `--background` : Papier crème `#F7F2E9` (atmosphère chaleureuse) + texture SVG noise turbulence 3.5% alpha
- `--primary` : Bleu institutionnel `#1F3FB5` (CTA principal, sidebar, focus) — contraste **8.5:1 AAA** sur fond papier
- `--accent` : Corail chaud `#E55A3C` (highlights, "AI" wordmark, dot indicator)
- `--soft` : Crème mid-tone `#EAE3D3` (panels, scrollbar)
- `--ink` : Encre `#15151A` (texte principal) — contraste **14:1 AAA**
- `--paper` : Blanc pur `#FFFFFF` (cards actives, panels élevés)
- `--sidebar` : Navy `#1B2D6E` (gradient diagonal 168° + halos radiaux multi-couches) — `.sidebar-blue` classe spéciale

**Typographie** : `Inter` (sans) + `Instrument_Serif` (headings éditoriaux, italic) + `Geist_Mono` (mono) via `next/font/google`. **Pas Marianne** comme spécifié dans le CLAUDE.md (drift, voir Phase B HIGH #1).

**Radius scale** : `--radius: 0.75rem` (base), 5 paliers `sm/md/lg/xl/2xl/3xl/4xl` calculés via multiplicateurs (0.6 → 2.6×).

**Focus visible "strong"** : utilities `.focus-ring-strong` (outline 3px Bleu + offset 2px) et `.focus-ring-strong-dark` (Crème sur sidebar navy) — pattern `outline` plutôt que `box-shadow ring` pour ne pas être annulé par offset opaque (WCAG 2.4.7).

**Animations** :
- `.booking-enter` (CSS keyframe) + framer-motion `MESSAGE_INPUT_REVEAL` partagent les **mêmes valeurs** (duration 0.6s · ease `[0.16, 1, 0.3, 1]` easeOutExpo · y 8 · blur 4→0)
- Animations spécifiques : `shimmer`, `thinking-dot`, `mic-listening-pulse/ring`, `typewriter-caret`
- `prefers-reduced-motion` neutralise globalement (`animation-duration: 0.001ms !important`)

**Dark mode** : **dormant** (`.dark` hérite de `:root`, mention "revisité Sprint+1 post-INRIA"). Single light palette pour MVP.

### 1.4 Inventaire des composants (48 fichiers `.tsx`, hors tests)

| Dossier | Composants | Criticité | État |
|---|---|---|---|
| `a11y/` | **A11ySettings** | core | stable |
| `app-shell/` | **AppShell**, **Sidebar**, **SidebarMobile**, **TopBar**, **AudiencePills** | core | stable |
| `booking/` | **BookingStepper**, **CounselorCard**, **DateStrip**, **TimeChips**, **TopicChips**, **ConversationContextPicker**, **BookingRecap**, **BookingConfirmation**, **Avatar** | secondaire | stable |
| `calendar/` | **LyceenCalendar**, **EtudiantCalendar**, **SalarieStub**, **EtudiantSubSelector**, **EditorialHero**, **CalendarTimeline**, **EventCard**, **CompletedEventCard**, **EventGlyph**, **MonthRibbon**, **SectionEyebrow** | secondaire | stable |
| `chat/` | **Conversation**, **Message**, **MessageInput**, **EmptyState** (Hero+Prompts), **PromptCard**, **SourceTag**, **TTSButton**, **ThinkingLoader**, **FaithfulnessWarning** | core | stable |
| `conversations/` | **ConversationItem**, **ConversationList** | core | stable |
| `docs/` | **DocLayout** | secondaire | **1 seul consumer** (`/accessibilite`) — ancienne ambition multi-page docs |
| `onboarding/` | **OnboardingGate** | core | stable |
| `ui/` (shadcn `base-nova`) | badge, button, card, input, scroll-area, separator, sheet, sonner, textarea, tooltip | primitives | stable |

**Total** : **48 composants** (largement au-delà des 16 "fin Phase 2" mentionnés dans le brief — la plateforme a doublé de surface en ~2 mois).

**Tests a11y co-located** : 13 fichiers `*.a11y.test.tsx` (axe-core + testing-library) sur composants critiques. **Tests unitaires** : 8 fichiers `*.test.tsx/.ts`.

### 1.5 Flux UX critiques

**(a) Poser question → réponse RAG** (chemin principal `/`) :
1. `EmptyStateHero` ("Bonjour {firstName}.") + `MessageInput` mode `impact` + grid 2×2 `PromptCard` (4 prompts × audience courante) — animation cascade `booking-enter` 70ms entre éléments
2. `MessageInput` valide Zod live (3-500 chars), `Enter` ou `⌘/Ctrl+Enter` submit
3. `home-chat.tsx` `askOrientAI()` capture history `slice(-6)` (cap aligné backend Pydantic `max_length=6` anti prompt-injection), append user msg via `appendUserMessage`, `setStatus("loading")`, `fetch /api/v1/ask`
4. Backend Hono `/api/v1/ask` → `askOrientia()` client → `${ORIENTIA_API_URL}/answer` POST avec timeout 30s + maxRetries 3 + exponential backoff 500ms × 2^attempt + validation Zod défensif `AnswerOutputSchema`
5. 4 erreurs typées : `OrientiaUnavailableError` (502), `OrientiaTimeoutError` (504), `OrientiaContractDriftError` (422), `VALIDATION_ERROR` (400). Chaque erreur → toast sonner + `role="alert"` + bouton Réessayer
6. Réponse : `Conversation` rend `Message` avec typewriter (`isFresh` + `streamingDisabled` flags), markdown via `react-markdown + remark-gfm`, headings shift `h1→h3` etc. (RGAA 9.1), liens externes `target="_blank" rel="noopener noreferrer"` + icône + SR text "ouvre dans un nouvel onglet"
7. Si `voiceOutput` ON → bouton TTS (Web Speech Synthesis API, voix `fr-FR localService`)
8. Sources tags (`SourceTag`) + `FaithfulnessWarning` selon score/verdict
9. `freshAssistantId` track le seul message qui doit jouer le typewriter (évite replay au remount/navigation)

**(b) Switch persona** (`AudiencePills` dans `TopBar`) : 3 pills `role="radio"` (Lycéen/Étudiant/Salarié), met à jour `profile.audience` via `setAudience()`. Les `PROMPTS` (4 par audience) sont indexés par audience → l'EmptyState réagit instantanément. Pas de re-prompt nécessaire.

**(c) Historique sidebar** : `conversations` triées `updatedAt desc`, `MAX_CONVERSATIONS=50` (`rotateOldest`), localStorage `orientai_history_v2` (bumped v1→v2 le 2026-05-08 lors switch format brut OrientIA), sync cross-tab via `StorageEvent`. **Shadow ref `activeIdRef`** dans `ConversationsContext` pour casser le stale closure bug : 1ère question crée la conv synchroniquement → `appendAssistantMessage` retrouve l'ID via ref même dans le closure stale du fetch await.

**(d) A11ySettings drawer** (Sheet right) : 4 toggles `role="switch"` + `aria-checked` + `aria-label`. Sections "Lecture" (Dyslexie, FALC) + "Audio & animation" (TTS, Stream disabled). Persistance localStorage `orientai_a11y_prefs_v1` + classes `<html>` (`a11y-dyslexia`, `a11y-falc`, `a11y-stream-disabled`). Toast onboarding au premier toggle de chaque préf.

**(e) Onboarding** (`/onboarding`) : 2 questions (firstName + audience radio group), `fieldset` + `legend` + `role="radiogroup"` + `aria-labelledby`, autofocus input après hydration, submit `setProfile + router.replace("/")`. Redirect immédiat vers `/` si profile déjà existant.

**(f) Booking démo** (`/rendez-vous`) : 5 étapes (Conseiller / Format / Date / Créneau / Contexte), `BookingStepper` haut, recap sticky droite à partir étape 1, auto-scroll vers prochaine étape incomplète +250ms après chaque sélection. **`DemoBanner` (PR #25)** + `BookingRecap demoMode` : bouton submit `disabled={!ready || demoMode}` + `aria-disabled` + label "Démonstration — non réservable" + texte explicatif. `handleSubmit` noop (`event.preventDefault()` seul). **Le carry-over P0 H3 mentionné dans le brief Jarvis est en réalité déjà résolu sur main.**

### 1.6 État des branches WIP locales

| Branche | Commits ahead de main | Diagnostic | Recommandation |
|---|---|---|---|
| `feat/docs-audit-design-2026-05-13` | 1 (commit `6020286` audit matin) | Doc audit du matin, complète mais pas mergée | PR ou archive selon décision Matteo |
| `feature/a11y-batch-ab` | 1 (commit `96cc0bc` "déclaration plus précise") | Amélioration `/accessibilite` (composants vs pages + mention audit auto). Déjà partiellement reflétée dans le main actuel. | **À arbitrer** : check si diff toujours pertinent vs main |
| `feature/calendrier-redesign-editorial` | 5 commits | Refonte calendrier (cards + frise cliquable + cocher démarches + supersedes obsolètes) — **déjà mergée via PR #14** `feat(calendrier): refonte UI/UX éditoriale + complétion des démarches` | **Supprimer (mergée)** |
| `feature/sprint12-S1-init-scaffolding-stream-tts` | 0 (vide) | Scaffold streaming + TTS — TTS livré (`use-text-to-speech.ts` + `TTSButton`), streaming partiellement (`orientia-stream-client.ts` existe, **non branché** dans `home-chat.tsx`) | **Supprimer (vide)** + opportunité branchement streaming (cf Phase B HIGH #3) |
| `feature/calendrier-page` | 0 (vide) | Probable rebase artifact | **Supprimer (vide)** |
| `fix/h3-rendez-vous-badge-demo` | 0 (vide) | Carry-over matin déjà résolu via PR #25 sur main | **Supprimer (vide)** |

**Branches remote** (22) : à auditer séparément. Beaucoup paraissent déjà mergées (chore/security, docs/readme-*, feat/refresh-starter-questions, etc.).

### 1.7 A11y RGAA — état détaillé

**Niveau 1 (natif, obligatoire)** :
- ✅ Skip-link `<a href="#main">` (layout)
- ✅ `<main id="main" tabIndex={-1} className="outline-none">` (AppShell)
- ✅ `lang="fr"` (html racine)
- ✅ Contrastes vérifiés AA/AAA dans `globals.css` (commentaires `14:1 AAA`, `8.5:1 AAA`, `5:1 AA`)
- ✅ Focus visible "strong" outline 3px (`.focus-ring-strong[-dark]`)
- ✅ Navigation clavier complète (`Tab` / `Shift+Tab` / `Enter` / `Escape` Sheet)
- ✅ Sémantique HTML5 stricte (vrais `<button>`, `<nav aria-label>`, `<main>`, `<form>`, `<fieldset><legend>`)
- ✅ Reduced motion respecté globalement (`*` reset 0.001ms)
- ✅ ARIA live regions (`role="log" aria-live="polite" aria-relevant="additions"` sur Conversation, `role="status"` micro listening, `aria-live="polite"` counter, `role="alert"` erreurs)
- ✅ `aria-hidden="true"` sur 100% des icônes décoratives
- ✅ `<abbr title>` pour acronymes (RGAA dans `/accessibilite`)
- ✅ `eslint-plugin-jsx-a11y` config `recommended` (override de `eslint-config-next`, bloque en build)
- ⚠️ **Audit axe-core dernière régen inconnue** (`reports/axe.json` présent mais date à vérifier — cf Phase B HIGH #4)

**Niveau 2 actionnable (différenciateur INRIA)** :
- ✅ **Mode FALC visuel** : `html.a11y-falc` ajoute typo +7.5%, espacements aérés, touch targets 48px (validé option B 2026-05-01)
- ⏳ **Mode FALC backend** : `/api/v1/falc-rewrite` renvoie 503 `FALC_NOT_YET_AVAILABLE` avec `Retry-After: 1209600` (~14 jours), `sprint_target: "S14"` — coordination Claudette
- ✅ **Mode Dyslexie** : OpenDyslexic woff2 self-hosted Fontsource (3 fichiers `public/fonts/`), `@font-face display:swap` lazy load (le browser ne télécharge que si classe `html.a11y-dyslexia` appliquée), espacements BDA (letter 5%, word 12%, line-height 1.85→1.95)
- ✅ **Synthèse vocale** : `useTextToSpeech` (Web Speech API, voix `fr-FR localService`) + `TTSButton` toggle par message
- ✅ **Contrôle flux** : `streamingDisabled` désactive typewriter (lecteurs d'écran)
- ✅ **Déclaration RGAA 4.1 Etalab** : `/accessibilite` complète (8 sections), honnête ("audit manuel des 156 critères par organisme certifié n'a pas été réalisé")

### 1.8 Mobile-first + Perf + Config

**Mobile-first** :
- AppShell : sidebar desktop ≥768px (md:), Sheet mobile <768px
- TopBar : breadcrumb caché `sm:flex`, bouton Settings a11y mobile-only (`md:hidden` — desktop a Settings dans footer Sidebar)
- `home-chat.tsx` : max-w 880px (empty) / 780px (conversation)
- `EmptyStatePrompts` grid 2 colonnes `sm:grid-cols-2`
- `booking-client.tsx` : max-w 1320px, recap stack-down sous lg breakpoint
- `MessageInput` mode `impact` : textarea 88px min, padding +4px
- Le brief mentionne 3 HIGH du audit matin sur mobile (375×812) — non vérifié dans cette passe read-only

**Perf** :
- **`next.config.ts` complètement vide** (`{}`) — pas de `images.remotePatterns`, pas de `headers()` (CSP/HSTS), pas de `experimental.optimizePackageImports`, pas de `compress`, pas de `turbo` config (cf Phase B HIGH #2)
- Pas de `loading.tsx` ni Suspense streaming en App Router (chargement page entière)
- `priority` sur le logo (`/logo-orientai.png`) dans Sidebar et OnboardingClient
- Texture noise SVG inline data-URI (pas de requête réseau)
- Lazy load OpenDyslexic via classe `.a11y-dyslexia` (n'est téléchargé que si activé)
- AI SDK v6 `@ai-sdk/gateway` pour Mistral Small (route `/v1/summarize`) — pattern Vercel-native recommandé
- `runtime = "nodejs"` sur Hono catchall (cohérent avec note Vercel : Node.js 24 LTS default 300s timeout)

**Configuration & déploiement** :
- `.env.local.example` : `ORIENTIA_API_URL` (default `http://localhost:8000`), `ORIENTIA_API_KEY` (optional Bearer), `AI_GATEWAY_API_KEY` (auto-injecté via OIDC en prod si lié à team Vercel)
- `.env.local` présent (gitignored), `.env` présent (gitignored, 46 bytes)
- `.vercel/` directory présent → projet déjà linké
- `pnpm` (lock file 277KB)
- Node 22 runtime (cf `package.json` engines absent — à compléter ?)
- `tsconfig.json` strict, `paths: { "@/*": ["./src/*"] }`
- `components.json` shadcn : `style: "base-nova"`, `baseColor: "neutral"`, `rsc: true`
- ESLint flat config (`eslint.config.mjs`), `jsxA11y.flatConfigs.recommended` activé sur `{jsx,tsx}`

**Scripts** : `dev`, `build`, `start`, `lint`, `test` (vitest), `test:a11y`, `test:e2e` (playwright + chromium install).

---

## 2. Inventaire 48 composants — état 1 ligne

| Composant | Rôle 1 ligne | État |
|---|---|---|
| `A11ySettings` | Drawer Sheet 4 préfs RGAA N2 + toast onboarding + lien `/accessibilite` | ✅ |
| `AppShell` | Coquille app : sidebar desktop/Sheet mobile + TopBar sticky + main scrollable | ✅ |
| `Sidebar` | Nav principale navy gradient : logo + new conv + Ressources (RDV/Calendrier) + Récents + footer profile | ✅ — badge calendrier `7` hardcodé |
| `SidebarMobile` | Sheet wrapper de Sidebar pour viewport <md | ✅ |
| `TopBar` | Sticky h-14 : burger + breadcrumb (conv title) + AudiencePills + Settings mobile | ✅ |
| `AudiencePills` | 3 pills `role="radio"` Lycéen/Étudiant/Salarié → met à jour `profile.audience` | ✅ |
| `Conversation` | `role="log" aria-live="polite"` wrapper messages + ThinkingLoader + erreur retry | ✅ |
| `Message` | Bulle user (primary) / assistant (avatar O + markdown + sources + faithfulness + TTS) | ✅ — heading shift h1→h3 |
| `MessageInput` | Composer Zod-live + SpeechRecognition fr-FR + counter + shortcut + modes impact/sticky | ✅ |
| `EmptyState` | Hero (Bonjour {firstName}) + grid PromptCard 2×2 par audience | ✅ |
| `PromptCard` | Card prompt suggérée + icône Lucide + animation cascade entrée | ✅ |
| `SourceTag` | Tag source corpus avec labels institutionnels (8 reconnus : RNCP, CTI, etc.) | ✅ |
| `TTSButton` | Bouton lecture Web Speech API (play/pause/stop) sur réponse assistant | ✅ |
| `ThinkingLoader` | Loader 3 dots animés pendant `status === "loading"` | ✅ |
| `FaithfulnessWarning` | Banner score `0-1` + verdict FIDELE/INFIDELE depuis judge backend | ✅ |
| `ConversationItem` | Item liste historique (titre + délai + delete + rename) | ✅ |
| `ConversationList` | Liste scrollable conversations Sidebar | ✅ |
| `OnboardingGate` | Effet redirect `/onboarding` si pas profile (gate routing invisible) | ✅ |
| `DocLayout` + `DocSection` | Layout doc/legal éditorial avec numéro + catégorie + intro | ⚠️ **1 seul consumer** (/accessibilite) |
| `BookingStepper` | Stepper 5 étapes horizontal avec progression visuelle | ✅ |
| `CounselorCard` | Card conseiller + avatar + tone + flexbox horizontal scroll | ✅ |
| `Avatar` | Avatar initials + tone color (warm/cool/neutral) | ✅ |
| `DateStrip` | Strip horizontal 14 jours sélection date | ✅ |
| `TimeChips` | Chips horaires créneaux disponibles | ✅ |
| `TopicChips` | Chips topics conversation contexte | ✅ |
| `ConversationContextPicker` | Picker freeform OU conversation existante (résumé Mistral) | ✅ |
| `BookingRecap` | Recap sticky droite + submit `demoMode` désactivé + fallback contact | ✅ — PR #25 |
| `BookingConfirmation` | Page confirmation post-submit (jamais atteinte en demoMode) | ✅ (dormant) |
| `LyceenCalendar` | Frise 9 mois calendrier Parcoursup vue lycéen | ✅ |
| `EtudiantCalendar` | Frise calendrier vue étudiant (MonMaster/DSE) | ✅ |
| `SalarieStub` | Stub calendrier salarié (vue allégée) | ✅ |
| `EtudiantSubSelector` | Sub-selector parcours étudiant (L1/L2/L3/M1/M2) | ✅ |
| `EditorialHero` | Hero éditorial calendrier (typo signature Instrument Serif) | ✅ |
| `CalendarTimeline` | Frise verticale échéances cliquable | ✅ |
| `EventCard` | Card démarche calendrier (Parcoursup, CVEC, etc.) + check completion | ✅ |
| `CompletedEventCard` | Card variante "fait" (style atténué) | ✅ |
| `EventGlyph` | Pictogramme démarche (icône typée) | ✅ |
| `MonthRibbon` | Ribbon mois (frise cliquable mois) | ✅ |
| `SectionEyebrow` | Eyebrow titre section avec icône | ✅ |
| `ui/*` (10 primitives shadcn `base-nova`) | badge / button / card / input / scroll-area / separator / sheet / sonner / textarea / tooltip | ✅ |

---

## 3. Phase B — Opportunités structurelles (complémentaire audit matin)

**Carry-over P0 H3 /rendez-vous (badge Démo + désactiver submit)** : ⚠️ **DÉJÀ RÉSOLU sur main** (PR #25 `feat(rendez-vous): DemoBanner explaining /rendez-vous is a démo non réservable`). `BookingRecap` reçoit `demoMode`, bouton submit `disabled={!ready || demoMode}` + `aria-disabled` + label "Démonstration — non réservable" + texte explicatif "volontairement désactivé". `handleSubmit` du form parent = `event.preventDefault()` noop. **Donc on peut retirer cet item du carry-over.**

### 🔴 HIGH (4)

**#1 — Drift CLAUDE.md projet vs réalité livrée** (effort 15-30 min)
Le CLAUDE.md projet (`OrientAI_Platform/CLAUDE.md`) spécifie :
- Palette "Bleu Marine + Vert Sauge + Corail" → réalité = **"Direction A — Officiel chaleureux"** (Papier crème + Bleu institutionnel + Corail, pas de Vert Sauge)
- Typo "Marianne self-hosted via `next/font/local`" → réalité = **Inter + Instrument Serif + Geist Mono via `next/font/google`** (déclaré honnêtement dans `/accessibilite`)
- shadcn style "neutral" → réalité = **`base-nova`** (`components.json`)
**Pourquoi HIGH** : le CLAUDE.md est la source de vérité que les agents (Frontia, Claudette) consomment au boot. Drift = injection d'instructions fausses qui peuvent guider un agent vers un refacto qui détruit la palette réelle livrée. Critical pour la cohérence multi-agent. **Décision Matteo : on aligne le CLAUDE.md sur la palette livrée (Direction A) ou on rebascule sur la spec initiale ?**

**#2 — `next.config.ts` complètement vide** (effort 30-60 min)
Aucune optimisation Next 16 :
- Pas de `images.remotePatterns` (si on charge des images externes plus tard, blocker)
- Pas de `headers()` (CSP, HSTS, X-Content-Type-Options, Permissions-Policy) — sensible pour un service institutionnel
- Pas de `experimental.optimizePackageImports` (réduit bundle pour Lucide notamment qui exporte beaucoup)
- Pas de `compress` (déjà gzip par défaut Vercel, mais explicit)
- Pas de `turbo` config (build perf)
**Pourquoi HIGH** : un service qui vise INRIA institutional doit avoir CSP/HSTS minimal. Quick win sécurité + perf.

**#3 — Streaming SSE prêt mais non branché** (effort 1-2h)
`src/lib/orientia-stream-client.ts` (252 lignes, async generator, mock + real, tests présents) **existe** et matche le contrat `StreamEventSchema` (token/sources/faithfulness/done/error). MAIS `home-chat.tsx` utilise toujours `fetch /api/v1/ask` non-streaming → utilisateur attend 5-15s **sans feedback intermédiaire** avant la réponse complète. Branchement streaming = perception ~10× plus rapide (token-par-token via async iterator). Coordination Claudette nécessaire pour l'endpoint backend `/answer/stream` (Sprint 12 Axe 2 cité dans le code).
**Pourquoi HIGH** : aligné avec la branche `feature/sprint12-S1-init-scaffolding-stream-tts` (vide actuellement). C'est le chantier prioritaire UX qui manque.

**#4 — Audit axe-core `reports/axe.json` non régen depuis PRs récentes** (effort 5 min)
`reports/axe.json` existe mais `pnpm test:a11y` (script disponible) **n'a probablement pas été relancé** depuis les merges PR #23 (12 starter questions), #24 (history schema), #25 (DemoBanner), #26 (cleanup pages). Risque de régression silencieuse sur les composants modifiés. Pattern Audit Cross-Check #4 internalisé : valide en relisant le code direct + relance le test.
**Pourquoi HIGH** : 5 min de coût pour éliminer un risque a11y pré-démo.

### 🟡 MEDIUM (4)

**#5 — Cleanup branches stale** (effort 10 min)
3 branches locales vides (0 commits ahead) à supprimer : `fix/h3-rendez-vous-badge-demo`, `feature/sprint12-S1-init-scaffolding-stream-tts`, `feature/calendrier-page`. 1 branche déjà mergée à supprimer : `feature/calendrier-redesign-editorial` (via PR #14). 1 branche à arbitrer : `feature/a11y-batch-ab` (1 commit, peut être déjà reflété dans main).
**Pourquoi MEDIUM** : pollution visuelle git, mais sans bloquant fonctionnel.

**#6 — `DocLayout` mono-consumer** (effort 20-30 min décision)
`DocLayout` + `DocSection` ne sont consommés que par `/accessibilite`. Ancienne ambition multi-page docs (`/methodologie`, `/sources`, `/inria`, `/demo`, `/donnees`, `/llm` — toutes supprimées). 2 options : (a) **inline** DocLayout dans `accessibilite/page.tsx` (1 consumer = pas besoin d'abstraction), (b) **garder** le composant pour réintroduire facilement des pages docs post-INRIA si besoin (CGU, mentions légales, etc.).
**Pourquoi MEDIUM** : dette technique vs flexibilité future, choix Matteo.

**#7 — Badge `7` hardcodé Sidebar calendrier** (effort 30-45 min)
Le badge `{ badge: 7 }` dans `RESOURCES` (Sidebar.tsx) est hardcodé. Commentaire explicite : "Badge `7` reste hardcodé en MVP — branchement dynamique (count par persona + bucketize today) prévu Sprint 12+". `CompletionsContext` est déjà en place et expose `completions`. Easy win : compter les démarches `non completed` à venir dans les 30 prochains jours, par audience courante.
**Pourquoi MEDIUM** : visuel honnête mais mensonger (montre 7 même si user a tout coché), petit refacto.

**#8 — Migration `useSyncExternalStore` pour les 3 contextes** (effort 1-2h)
2 commentaires explicites (`profile-context.tsx`, `conversations-context.tsx`) mentionnent : "Migration `useSyncExternalStore` = PR future" (pattern recommandé React 19 pour les sources externes type localStorage). Le pattern actuel `setState + useEffect` fonctionne mais est moins clean et requiert le `// eslint-disable-next-line react-hooks/set-state-in-effect` (déjà tagué dans 3 endroits). `CompletionsContext` ajoute un 3e candidat.
**Pourquoi MEDIUM** : amélioration DX + alignement React 19 best practices, pas un blocker.

### 🟢 LOW (3)

**#9 — Artefact backup oublié** (effort 1 min)
`public/logo_OrientAI.opaque.bak.png` (83KB, ancien fichier backup). Pas de référence dans le code. Suppression immédiate. **Le seul logo utilisé** : `public/logo-orientai.png` (69KB).

**#10 — Google Fonts vs RGAA fine 156 critères** (effort 1-2h)
La déclaration `/accessibilite` mentionne **honnêtement** que `Inter`, `Instrument Serif`, `Geist Mono` sont chargées via Google Fonts ("fournis par des tiers"). Pour un audit RGAA fine 156 critères par organisme certifié (mentionné comme "non réalisé"), le self-hosting est plus défensif (privacy + indépendance Google + perf). À considérer si la plateforme cherche une certification post-INRIA.

**#11 — Tests E2E Playwright coverage à auditer** (effort 30 min)
Structure `tests/e2e/` + `tests/fixtures/` existe (script `test:e2e` configuré + Playwright install chromium). Contenu non lu dans cette passe. Audit recommandé pour savoir quels flows critiques sont couverts vs lacunaires (en particulier le flow streaming si branché Phase B #3).

---

## 4. Décisions ouvertes Matteo (à arbitrer ce soir)

1. **CLAUDE.md projet** — aligner sur Direction A livrée (Papier crème + Bleu institutionnel + Inter + Instrument Serif) OU rebascule plateforme vers la spec initiale (Marianne + Vert Sauge) ?
2. **`next.config.ts`** — quel niveau de durcissement CSP/HSTS pour pré-démo INRIA ?
3. **Streaming SSE** — on prioritise le branchement ou on attend Sprint 12+ ? (besoin coordination Claudette)
4. **DocLayout** — inline `/accessibilite` ou garder le composant ?
5. **Branches stale** — green light pour cleanup ?
6. **PR audit matin** (`feat/docs-audit-design-2026-05-13`) — on merge dans `docs/` ou archive ?

---

## 5. Récap rapide pour dispatcher des fix

| Fix à dispatcher | Fichier(s) | Composant(s) | Complexité |
|---|---|---|---|
| Couleur / contraste | `src/app/globals.css` | tous | instant |
| Espacement / typo | `globals.css` + composant ciblé | ciblé | instant-5min |
| Sidebar (logo, nav, badge) | `src/components/app-shell/Sidebar.tsx` | Sidebar | 5-15min |
| TopBar (breadcrumb, persona, settings) | `src/components/app-shell/TopBar.tsx` + `AudiencePills.tsx` | TopBar | 5-15min |
| Empty state hero / prompts | `src/components/chat/EmptyState.tsx` + `PromptCard.tsx` + `src/lib/prompts.ts` | EmptyState | 5-15min |
| Message bulle (markdown, sources, faithfulness) | `src/components/chat/Message.tsx` | Message | 15-30min |
| MessageInput (validation, vocal, shortcuts) | `src/components/chat/MessageInput.tsx` + `src/lib/api/schemas.ts` | MessageInput | 15-30min |
| Conversation (scroll, retry, aria-live) | `src/components/chat/Conversation.tsx` | Conversation | 15-30min |
| A11y prefs (4 toggles + classes html) | `src/components/a11y/A11ySettings.tsx` + `src/hooks/use-a11y-prefs.ts` + `globals.css` | A11ySettings | 15-30min |
| Onboarding (firstName + audience) | `src/app/onboarding/onboarding-client.tsx` + `src/contexts/profile-context.tsx` | OnboardingClient | 15-30min |
| Booking démo (sections, recap, demoMode) | `src/app/rendez-vous/booking-client.tsx` + `src/components/booking/BookingRecap.tsx` | BookingClient + BookingRecap | 30-60min |
| Calendrier (frise, démarches, complétion) | `src/app/calendrier/calendar-client.tsx` + `src/components/calendar/*` (11 composants) | CalendarClient | 30-60min |
| API bridge (ask / falc / summarize) | `src/app/api/[[...route]]/route.ts` + `src/lib/orientia-client.ts` + `src/lib/api/schemas.ts` | Hono catchall | 30-60min |
| Branchement streaming | `src/app/home-chat.tsx` + `src/lib/orientia-stream-client.ts` + `src/hooks/use-typewriter.ts` | HomeChat | 1-2h |
| State (Profile / Conversations / Completions) | `src/contexts/*` + `src/lib/storage/conversations.ts` + `src/lib/calendar/completions.ts` | Providers | 1-2h |

---

*Livré le 2026-05-13 22h par Frontia. Read-only audit, branche `feat/docs-connaissance-plateforme-2026-05-13`. Prochain pas : arbitrage Matteo sur les opportunités HIGH/MEDIUM avant dispatch des fix.*
