# État de l'art — Cartographie des deux repos

> Cartographie détaillée de l'état actuel des deux repos au 2026-05-08, structurée en **4 couches** (inférence, interface, état, gouvernance) pour rendre le gap visible et le pont concevable.

## Sommaire

1. [OrientIA — le moteur RAG](#orientia--le-moteur-rag)
2. [OrientAI_Platform — la plateforme client](#orientai_platform--la-plateforme-client)
3. [Synthèse cross-repo : où est le gap ?](#synthèse-cross-repo--où-est-le-gap-)

---

## OrientIA — le moteur RAG

**Repo** : `~/projets/OrientIA/`
**Stack** : Python 3.12, Mistral API, FAISS, FastAPI (skeleton vide), pytest
**Tests** : 2596 collectés, 231+ verts au 2026-04-16
**Statut** : Production-grade côté RAG, **pas exposé en HTTP**

### 1. Inférence — le modèle

| Élément | Détail | Référence |
|---|---|---|
| **LLM principal** | `mistral-medium-latest` (génération + embeddings 1024d via Mistral Embed) | `src/rag/factory.py`, `.env.example` |
| **LLM optionnel** | `mistral-small` (scope classifier, ~$0.0005/q) | `src/rag/scope_classifier.py` |
| **Judges (eval only)** | Claude Sonnet 4.5, GPT-4o, Claude Haiku 4.5 — **pas en prod** | `src/eval/judge*.py` |
| **Self-hosted ?** | Non. 100% Mistral API hosted, paid tier | `.env` (gitignored) |
| **Index FAISS** | `IndexFlatL2`, 192 MB, dual-index (33k main + 13k annexes lazy) | `data/embeddings/formations.index` |
| **BM25** | `bm25_index.py`, lazy-built en mémoire (~100ms), fusion RRF k=60 | `src/rag/bm25_index.py` |
| **Reranker** | Label-aware (SecNumEdu ×1.5, CTI ×1.3, public ×1.1) | `src/rag/reranker.py` |
| **MMR** | λ adaptatif selon intent (8 classes regex) | `src/rag/mmr.py`, `src/rag/intent.py` |
| **Metadata filter** | Opt-in : région / niveau / alternance / budget / secteur | `src/rag/metadata_filter.py` |
| **Validator** | Rules + corpus_check + presence (heuristique, non-LLM par défaut) | `src/validator/__init__.py` |
| **Validator LLM** | Layer3 = Mistral Small judge, opt-in | `src/validator/layer3.py` |
| **Prompts** | v4.1 strict (FactCard JSON + 250 mots max) actif depuis 2026-05-06 | `src/prompt/system_v4_strict.py` |
| **Latency** | ~7-12s wall-clock par question (non-streaming) | mesuré spot-check Phase C.5 |
| **Coût/question** | ~$0.003 Medium + ~$0.0005 Small (si scope) ≈ **$0.0035/q** | budget plan |

### 2. Interface — entry points

#### Entry actuel : module Python

```python
# Source de vérité
from src.rag.factory import make_production_pipeline

pipeline = make_production_pipeline(
    client, fiches,
    enable_validator=True,
    enable_scope_classifier=True,
    enable_strict_v4=True,
    enable_golden_qa=True,
    enable_post_process=True,
)
pipeline.load_index_from("data/embeddings/formations.index")

answer_text, sources_list = pipeline.answer(
    "Je suis en terminale...",
    history=[],                  # opt-in multi-tour, Sprint 11 P0 Item 2
    criteria=FilterCriteria(...) # opt-in metadata filter
)
```

**Signature retour** : `tuple[str, list[dict]]`
- `str` = réponse Markdown structurée (R1-R6, ≤250 mots v4.1)
- `list[dict]` = sources brutes du corpus (cf §3 plus bas)

#### Endpoint HTTP : **inexistant**

`src/api/` ne contient qu'un `__init__.py` vide. Aucune route, aucun serveur. C'est ici qu'il faut câbler FastAPI.

#### Streaming

**Non supporté** côté pipeline. Mistral API non-streaming dans le code actuel. Pour exposer du SSE côté wrapper, il faudra soit :
- Migrer `Generator` vers `client.chat.stream(...)` (Mistral SDK supporte le streaming token-by-token)
- Soit faire du « faux streaming » côté wrapper FastAPI (chunker la réponse complète en pseudo-tokens)

#### Schémas I/O

**Pas de Pydantic strict** côté pipeline — les fiches sont des `dict` typés implicitement. Quelques dataclasses :

```python
# src/validator/validator.py:16-23
@dataclass
class ValidatorResult:
    honesty_score: float  # 0.0 (pire) .. 1.0 (parfait) — CONTINU
    rule_violations: list[Violation] = field(default_factory=list)
    corpus_warnings: list[CorpusWarning] = field(default_factory=list)
    layer3_warnings: list[Layer3Warning] = field(default_factory=list)
    presence_warnings: list[PresenceWarning] = field(default_factory=list)
    flagged: bool = False  # True si ≥ 1 violation BLOCKING ou corpus_warning

# src/rag/scope_classifier.py
@dataclass
class ScopeResult:
    label: str  # "in_scope" | "out_of_scope" | "urgent"
    confidence: float  # [0, 1]
    reason: str
```

#### Format réel d'une fiche source (dict brut)

Échantillon réel extrait de `data/processed/formations.json` (47 193 fiches) :

```json
{
  "source": "inserjeunes_cfa",
  "phase": "reorientation",
  "nom": "3IS Institut International de l'Image et du Son",
  "etablissement": "3IS Institut International de l'Image et du Son",
  "ville": "",
  "region": "Île-de-France",
  "uai": "0783676X",
  "annee": "cumul 2021-2022",
  "niveau": null,
  "domaine": "apprentissage",
  "statut": "CFA Apprentissage",
  "type_diplome": "Apprentissage (agrégé CFA)",
  "insertion_pro": { "source": "inserjeunes_cfa", "annee": "...", "taux_emploi_6m": null, ... },
  "match_method": "inserjeunes_cfa_only",
  "labels": [],
  "debouches": [],
  "provenance": "...",
  "collected_at": "...",
  "merge_confidence": "..."
}
```

**Note critique pour le mapping** : pas de champ `id`, `fiche_id`, ou `score` natif dans les fiches. Le score de pertinence est calculé runtime par le reranker et n'est **pas attaché à la source retournée**. Il faut soit le propager explicitement dans le wrapper, soit le re-extraire depuis `pipeline.last_*` après l'appel.

### 3. État — persistence

**Aucune persistence côté OrientIA.**

| Quoi | Où | Persistant ? |
|---|---|---|
| Conversations | nulle part | ❌ — responsabilité plateforme |
| Profils utilisateurs | nulle part | ❌ — responsabilité plateforme |
| Index FAISS | `data/embeddings/*.index` | ✅ read-only au runtime, rebuild manuel via scripts |
| Cache LLM | aucun | ❌ |
| Logs exécution | `logs/` (~20 KB committed) | ✅ mais petit volume, pas de prod APM |
| `pipeline.last_*` | en mémoire process | ❌ — perdu au restart |

**Implication pont** : la plateforme **doit** gérer conversations + profils côté navigateur (déjà fait en localStorage) et réinjecter le `history` à chaque appel.

### 4. Gouvernance

| Aspect | État |
|---|---|
| **Logging** | Python `logging` standard, niveau info, pas de prod APM |
| **Tests** | 2596 tests, structure miroir `src/`, TDD encouragé |
| **CI** | `.github/workflows/` skeleton, à vérifier l'état (probablement non actif post-pivot) |
| **Secrets** | `.env` gitignoré, MISTRAL_API_KEY obligatoire |
| **Rate limit** | Mistral 12 RPM (tier-1), tracked dans `src/eval/rate_limit.py` |
| **PII** | Aucun traitement natif, questions anonymes, pas de tracking |
| **CORS** | À configurer côté wrapper FastAPI (la plateforme parle depuis un autre origine en dev) |

### 5. État d'avancement (chronologie)

| Date | Phase | Event |
|---|---|---|
| 2026-03-10+ | A-D | RAG baseline (Mistral, FAISS, labels, reranker) ✅ |
| 2026-04-13 | F | Benchmark 100q × 7 systèmes × 3 judges ✅ |
| 2026-04-29 | 2.5 | Audit honnêteté Layer3, 37 hallucinations repérées |
| **2026-05-06** | **Pivot** | Refonte produit niveau 2 → v4 strict FactCard |
| 2026-05-08 | C.5 | Spot-check v5 corpus annexes, 11/13 domain match ✅ |

Le repo a un dossier `_archive_rewrite_phase3v2_pre_pivot/` qui contient une tentative de refonte corpus annexes abandonnée mi-mai (jugée trop lourde pour la deadline INRIA). À ignorer pour le pont.

---

## OrientAI_Platform — la plateforme client

**Repo** : `~/projets/OrientAI_Platform/`
**Stack** : Next.js 16.2.4, React 19.2.4, TypeScript 5.x strict, Tailwind v4, shadcn/ui, Hono, Zod, Vitest
**Tests** : 10 suites Vitest, 34+ tests, 4 suites axe-core a11y
**Statut** : Bridge HTTP **complet et type-safe**, en attente du backend OrientIA

### 1. Architecture front

| Élément | Détail | Référence |
|---|---|---|
| **Framework** | Next.js 16.2.4 App Router (Turbopack actif) | `package.json`, `next.config.ts` |
| **React** | 19.2.4 (Server Components par défaut, `"use client"` explicite) | `package.json` |
| **UI** | shadcn/ui style `base-nova`, baseColor `neutral`, CSS vars | `components.json` |
| **Tailwind** | v4 via PostCSS plugin | `postcss.config.mjs` |
| **Typo** | Marianne (police État français) self-hosted woff2 | `src/app/layout.tsx:6-15` |
| **Icons** | lucide-react v1.14 | `package.json` |
| **State client** | Context API (Conversations, Profile, A11y prefs) — pas de Zustand global encore | `src/contexts/`, `src/hooks/` |
| **State serveur** | TanStack Query mentionné dans CLAUDE.md mais pas encore en usage | — |
| **Storage** | localStorage versionné `orientai_*_v1` | `src/lib/storage/conversations.ts` |

### 2. Architecture backend (bridge)

#### Routes Hono déjà câblées

| Route | Méthode | Fichier | Rôle |
|---|---|---|---|
| `/api/health` | GET | `src/app/api/[[...route]]/route.ts:17` | Health check |
| `/api/v1/ask` | POST | `src/app/api/[[...route]]/route.ts:21-143` | Bridge synchrone vers OrientIA |

#### Pipeline d'appel `POST /api/v1/ask`

```
1. Reception POST                              [route.ts:21]
2. Validation Zod input                        [route.ts:23-38]
   ├─ ✅ → continue
   └─ ❌ → 400 VALIDATION_ERROR
3. Lecture ENV ORIENTIA_API_URL                [route.ts:42]
   ├─ Présent → continue
   └─ Absent → 500 INTERNAL
4. Appel askOrientia(input, { apiUrl, apiKey }) [route.ts:62, lib/orientia-client.ts]
   ├─ fetch ${apiUrl}/answer POST              [orientia-client.ts:65]
   ├─ Bearer auth si ORIENTIA_API_KEY          [orientia-client.ts:69]
   ├─ Retry exponential ×3 sur 5xx             [orientia-client.ts:78-80]
   ├─ Timeout 30s via AbortController          [orientia-client.ts:59-62]
   └─ Validation Zod output (auto-fill latency_ms si absent) [orientia-client.ts:88-94]
5. Logging JSON structuré (request_id, latency_ms, faithfulness_score, sources_count) [route.ts:67-76]
6. Mapping erreurs → codes HTTP propres
   ├─ OrientiaTimeoutError      → 504 ORIENTIA_TIMEOUT
   ├─ OrientiaContractDriftError → 422 CONTRACT_DRIFT
   ├─ OrientiaUnavailableError   → 502 ORIENTIA_UNAVAILABLE
   └─ Inconnu                    → 500 INTERNAL
```

#### Streaming SSE (scaffolding pré-câblé)

`src/lib/orientia-stream-client.ts` (251 lignes) implémente déjà :
- `mockStream()` — génère SSE depuis seeds locaux (mode démo `/demo`)
- `realSSEStream()` — consume `${apiUrl}/answer/stream` réel
- `askOrientiaStream()` — routing automatique mock vs real

**Le frontend sait déjà parler SSE.** Côté front, le passage non-streaming → streaming sera trivial (un swap de fonction). Côté OrientIA, c'est la vraie charge de travail (cf `02-http-contract.md` et `03-orientia-fastapi-spec.md`).

### 3. Données & auth

#### Database
**Aucune** — tout est localStorage côté navigateur. Pas de Prisma, pas de Drizzle, pas de Supabase. Choix MVP guest-mode pour la démo INRIA.

#### Auth
**Aucune côté plateforme.** Onboarding capture firstName + audience (lyceen / etudiant / salarie) en localStorage. Pas d'identifiant serveur.

**Vers le backend OrientIA** : Bearer token optionnel via `ORIENTIA_API_KEY` (forwardé dans le header `Authorization`).

#### Variables d'environnement (`.env.local.example`)

```bash
# OrientIA backend (FastAPI)
ORIENTIA_API_URL=http://localhost:8000
# ORIENTIA_API_KEY=  # optionnel, Bearer si auth prod
```

### 4. Intégration LLM (état actuel)

| Aspect | Statut |
|---|---|
| **Client LLM tiers** | Aucun (`openai`, `@anthropic-ai/sdk`, `ai` package : non installés). Plateforme dédiée à OrientIA. |
| **Bridge synchrone** | ✅ Complet, type-safe, 148 lignes route handler |
| **Bridge streaming SSE** | ✅ Côté consumer, en attente d'endpoint backend |
| **Mock failover** | ✅ 4 questions seedées (Sprint 11 P1.1 v5b), mode démo `/demo` |
| **Logging** | ✅ JSON structuré, request_id, latency, faithfulness_score, sources_count |
| **Rate limit** | ❌ Pas implémenté (à prévoir si trafic démo INRIA significatif) |

#### Schémas Zod canoniques (source unique côté front)

`src/lib/api/schemas.ts` :

```ts
QuestionInputSchema = {
  question: string (3-500 chars),
  history?: { role: "user"|"assistant", content: string (1-2000) }[] (max 20)
}

SourceSchema = {
  fiche_id: string,
  fiche_nom: string,
  score: number (0-1)
}

AnswerOutputSchema = {
  answer: string,
  sources: Source[],
  faithfulness_score?: number (0-1),
  faithfulness_verdict?: "FIDELE" | "INFIDELE",
  latency_ms: number (≥0)
}
```

> **⚠ Discrepancy détectée** : `home-chat.tsx:49-92` envoie un champ `audience` (lyceen | etudiant | salarie) dans le POST, mais `QuestionInputSchema` ne le déclare pas. Zod en mode strict ne le strippera pas (les champs inconnus passent), mais le contrat n'est pas explicite. **À ajouter dans le schema** quand on aura tranché côté OrientIA si le pipeline doit le consommer (cf D2 dans `05-integration-plan.md`).

### 5. État d'avancement (git log)

```
a55522d feat(sprint12-s1): mode démo seeded /demo route                    2026-05-08
9598178 feat(sprint12-s1): FALC UI Phase 1 visuelle (option B Matteo)
f807a6d feat(sprint12-s1): scaffolding stream OrientAI + A11y N2 TTS
7e720dc feat: refonte UX → app shell chat moderne (10 stories, ~30h) #2 — MERGÉ
e7e7d8f feat: initial Next.js 16 + shadcn/ui + Hono bridge + QuestionInput #1 — MERGÉ
32fb525 chore: initial Claude Code scaffolding for Frontia agent
```

| Route UI | Statut |
|---|---|
| `/` HomePage (chat) | ✅ Fonctionnel |
| `/demo` (seeded) | ✅ Fonctionnel (failover anti-fragilité INRIA) |
| `/inria`, `/sources`, `/methodologie` | ✅ Pages docu |
| `/onboarding` | ✅ Capture firstName + audience |
| `/rendez-vous` | ⚠️ Stub (post-INRIA) |

---

## Synthèse cross-repo : où est le gap ?

### Vue d'ensemble du flux complet (cible)

```
┌─────────────────────────────────────────────────────────────────┐
│  Lycéen (75% mobile, 25% desktop)                              │
└────────────────────────┬────────────────────────────────────────┘
                         │ navigateur
┌────────────────────────▼────────────────────────────────────────┐
│  OrientAI_Platform (Next.js 16, React 19)                      │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ src/app/page.tsx → HomeChat                              │  │
│  │   └─ fetch POST /api/v1/ask  ✅ déjà câblé              │  │
│  └─────────────────────┬────────────────────────────────────┘  │
│                        │                                        │
│  ┌─────────────────────▼────────────────────────────────────┐  │
│  │ src/app/api/[[...route]]/route.ts (Hono bridge)  ✅     │  │
│  │   └─ askOrientia() → fetch ${ORIENTIA_API_URL}/answer   │  │
│  └─────────────────────┬────────────────────────────────────┘  │
└────────────────────────┼────────────────────────────────────────┘
                         │  HTTP POST
                         │  ⚠️  ENDPOINT MANQUANT CÔTÉ ORIENTIA  ⚠️
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  OrientIA — FastAPI wrapper À CRÉER                            │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ src/api/server.py — POST /answer  ❌ N'EXISTE PAS       │  │
│  │   ├─ Validate input (Pydantic, mirror Zod)               │  │
│  │   ├─ Map → pipeline.answer(question, history)            │  │
│  │   ├─ Map sources brutes → SourceSchema {fiche_id, ...}   │  │
│  │   ├─ Extract faithfulness depuis pipeline.last_validation│  │
│  │   └─ Return JSON conforme AnswerOutputSchema             │  │
│  └─────────────────────┬────────────────────────────────────┘  │
│                        │ Python import                          │
│  ┌─────────────────────▼────────────────────────────────────┐  │
│  │ src/rag/factory.py + src/rag/pipeline.py  ✅ MATURE     │  │
│  │   OrientIAPipeline.answer(question, history?, criteria?)│  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### Tableau de mismatch

| Aspect | Côté Platform attend | Côté OrientIA fournit | Action requise |
|---|---|---|---|
| **Endpoint HTTP** | `POST /answer` (JSON in/out) | ❌ Inexistant | **Créer** wrapper FastAPI |
| **Schéma input** | `{ question, history?, audience? }` | `pipeline.answer(question, history?)` ; `audience` ignoré aujourd'hui | Mapper / décider du sort de `audience` |
| **Schéma source** | `{ fiche_id, fiche_nom, score }` | `{ source, nom, etablissement, ville, region, uai, niveau, ... }` | **Mapper** : `fiche_id` ← `uai` ou hash composite ; `fiche_nom` ← `nom` (+ `ville` si dispo) ; `score` ← reranker score à propager |
| **`faithfulness_score`** | `number 0-1` (optional) | `ValidatorResult.honesty_score: float` | **Mapping direct** : `score = float(vr.honesty_score)`. Continu, déjà ∈ [0,1] |
| **`faithfulness_verdict`** | `"FIDELE" \| "INFIDELE"` (optional) | `ValidatorResult.flagged: bool` | `verdict = "INFIDELE" if vr.flagged else "FIDELE"` |
| **`latency_ms`** | `number ≥ 0` (required) | Pas mesuré dans pipeline | Mesurer côté wrapper avec `time.perf_counter_ns()` |
| **Streaming SSE** | Consumer prêt sur `/answer/stream` | Pas supporté côté pipeline | Phase 1 : migrer `Generator` vers `client.chat.stream(...)` |
| **CORS** | Origin local / Vercel prod | Pas configuré | Ajouter `CORSMiddleware` dans FastAPI |
| **Auth** | Bearer token via `ORIENTIA_API_KEY` (optionnel) | Pas géré | Optionnel : `Depends()` simple Bearer check |

### Volume de travail estimé

| Côté | Tâche | Effort |
|---|---|---|
| **OrientIA** (Claudette) | `src/api/server.py` FastAPI minimal — 1 endpoint `POST /answer` synchrone | ~150 lignes, **2-3h** |
| **OrientIA** (Claudette) | Schémas Pydantic `AnswerRequest`, `AnswerResponse`, `Source` | ~50 lignes, **30 min** |
| **OrientIA** (Claudette) | Mapping fiche brute → `Source` + score reranker propagation | ~80 lignes, **1-2h** (le score reranker n'est pas trivialement exposé) |
| **OrientIA** (Claudette) | Tests pytest API (au moins happy path + 1 erreur) | ~60 lignes, **1h** |
| **OrientIA** (Claudette) | Script de lancement `uvicorn src.api.server:app --port 8000` + doc | trivial |
| **OrientIA** (Claudette) | Streaming SSE Phase 1 (post-MVP) | ~150 lignes, **3-4h** |
| **Platform** (Frontia) | Ajouter `audience` dans `QuestionInputSchema` (si décision D2 le confirme) | ~10 lignes, **15 min** |
| **Platform** (Frontia) | Test d'intégration mock-server | ~80 lignes, **1h** (optionnel mais recommandé) |
| **DevOps** (Matteo + Jarvis) | Décision déploiement OrientIA prod (Railway / Fly / ngrok) | variable |

**Total côté OrientIA pour MVP synchrone : ~5h de dev + 1h de tests = demi-journée.**

---

*Cartographie au 2026-05-08. Pour le contrat HTTP exact à respecter de part et d'autre : `02-http-contract.md`. Pour la spec FastAPI à implémenter côté OrientIA : `03-orientia-fastapi-spec.md`.*
