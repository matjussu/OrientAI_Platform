# Contrat HTTP — Source de vérité (révisé)

> **Document canonique** du contrat entre `OrientAI_Platform` (consumer) et `OrientIA` (producer).
>
> **Direction du contrat** (révisée 2026-05-08 PM) : c'est **OrientIA qui décide du format de sortie**. La plateforme s'adapte. Le wrapper FastAPI est un **passe-plat pur** — il sérialise ce que `pipeline.answer()` retourne, sans mapping créatif.
>
> Toute modification du format de sortie pipeline déclenche une mise à jour du Zod côté plateforme dans la même fenêtre de release.

## Sommaire

1. [Endpoints](#endpoints)
2. [Schéma requête](#schéma-requête)
3. [Schéma réponse](#schéma-réponse)
4. [Codes erreur](#codes-erreur)
5. [Streaming SSE (Phase 1)](#streaming-sse-phase-1)
6. [Versioning](#versioning)
7. [Exemples curl](#exemples-curl)

---

## Endpoints

| Méthode | Chemin | Statut | Phase |
|---|---|---|---|
| `GET` | `/health` | À créer | **Phase 0** |
| `POST` | `/answer` | À créer | **Phase 0** |
| `POST` | `/answer/stream` | À créer | Phase 1 (post-INRIA) |

**Path appelé par la plateforme** : `${ORIENTIA_API_URL}/answer` — codé en dur dans `src/lib/orientia-client.ts:65` côté plateforme. Pas de préfixe `/api/v1/` côté OrientIA.

### `GET /health`

```http
GET /health
```

**Response 200**
```json
{
  "ok": true,
  "service": "orientia",
  "version": "v4.1",
  "pipeline_loaded": true,
  "index_size": 47193,
  "time": "2026-05-08T14:35:00Z"
}
```

### `POST /answer`

```http
POST /answer
Content-Type: application/json
Authorization: Bearer <ORIENTIA_API_KEY>
```

Body : voir [Schéma requête](#schéma-requête). Réponse : voir [Schéma réponse](#schéma-réponse).

---

## Schéma requête

### Côté plateforme (Zod) — `src/lib/api/schemas.ts`

```ts
export const HistoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(2000),
})

export const QuestionInputSchema = z.object({
  question: z.string().min(3).max(500),
  history: z.array(HistoryMessageSchema).max(20).optional(),
  audience: z.enum(["lyceen", "etudiant", "salarie"]).optional(),
})
```

### Côté OrientIA (Pydantic) — à créer dans `src/api/schemas.py`

```python
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class AnswerRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")  # tolère champs futurs (ex: audience ignoré côté pipeline Phase 0)

    question: str = Field(min_length=3, max_length=500)
    history: list[HistoryMessage] | None = Field(default=None, max_length=20)
```

### Règles de validation

| Champ | Type | Contrainte | Erreur si violée |
|---|---|---|---|
| `question` | string | 3 ≤ len ≤ 500 | 422 (Pydantic) |
| `history` | array | len ≤ 20 | 422 |
| `history[].role` | enum | `"user"` / `"assistant"` | 422 |
| `history[].content` | string | 1 ≤ len ≤ 2000 | 422 |
| `audience` | enum, optionnel | `"lyceen"` / `"etudiant"` / `"salarie"` | 400 (Zod côté plateforme) |

> **Champ `audience`** : optionnel côté plateforme, **ignoré côté OrientIA** Phase 0 (cf D6 dans `05-integration-plan.md`). Le `extra="ignore"` Pydantic le drop silencieusement. Phase 1 si Matteo veut le consommer : passer comme prior au ScopeClassifier ou suffixe au system prompt.

---

## Schéma réponse

### Le format de sortie est **dicté par OrientIA**

Le pipeline retourne `(text: str, sources: list[dict])` où chaque source est un dict avec **~20 clés** correspondant au format natif du corpus de fiches. Le wrapper FastAPI sérialise ce dict tel quel.

### Côté OrientIA (Pydantic)

```python
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal, Any


class AnswerResponse(BaseModel):
    model_config = ConfigDict(extra="allow")  # autorise toute clé future

    answer: str
    sources: list[dict[str, Any]]  # passe-plat pur, schéma fiche brut
    faithfulness_score: float | None = Field(default=None, ge=0.0, le=1.0)
    faithfulness_verdict: Literal["FIDELE", "INFIDELE"] | None = None
    latency_ms: float = Field(ge=0)
```

> **Pourquoi `list[dict[str, Any]]` plutôt qu'un `Source` Pydantic strict** : le format des fiches peut varier selon le corpus d'origine (`parcoursup`, `onisep`, `inserjeunes_cfa`, `monmaster`, annexes…). Imposer un schéma strict obligerait à un mapping créatif côté wrapper, ce qu'on évite par directive (cf `05-integration-plan.md` § Décisions actées D1).

### Côté plateforme (Zod)

```ts
// Format brut OrientIA — toutes les clés sont optional pour tolérer les variations
// entre corpora (parcoursup, onisep, inserjeunes_cfa, monmaster, annexes...).
// Les clés strictement attendues côté UI : nom (toujours présent), source.
export const SourceSchema = z.object({
  // Identifiants & corpus
  source: z.string(),                         // ex: "parcoursup", "onisep", "inserjeunes_cfa"
  uai: z.string().optional(),                  // identifiant État (peut manquer sur annexes)
  annee: z.string().optional(),

  // Affichage
  nom: z.string(),                             // toujours présent — fallback display
  etablissement: z.string().optional(),
  ville: z.string().optional(),
  region: z.string().optional(),

  // Métadonnées formation
  niveau: z.string().nullable().optional(),    // ex: "Bac+2", "Bac+3", null pour CFA
  domaine: z.string().optional(),
  type_diplome: z.string().optional(),         // ex: "BUT", "Licence", "Master", "BTS"
  statut: z.string().optional(),               // ex: "Public", "Privé", "CFA Apprentissage"
  phase: z.string().optional(),                // "initial" | "reorientation" | "master_pro"

  // Données d'insertion (si dispo)
  insertion_pro: z.record(z.string(), z.any()).optional(),
  debouches: z.array(z.string()).optional(),
  labels: z.array(z.string()).optional(),      // ex: ["SecNumEdu", "CTI", "RNCP"]

  // Provenance
  provenance: z.string().optional(),           // URL ou source primaire
  collected_at: z.string().optional(),
  match_method: z.string().optional(),
  merge_confidence: z.string().optional(),
}).passthrough()  // accepte les clés futures non listées sans erreur

export const AnswerOutputSchema = z.object({
  answer: z.string(),
  sources: z.array(SourceSchema),
  faithfulness_score: z.number().min(0).max(1).optional(),
  faithfulness_verdict: z.enum(["FIDELE", "INFIDELE"]).optional(),
  latency_ms: z.number().nonnegative(),
})
```

> **`.passthrough()` est important** : si le pipeline OrientIA ajoute une clé demain (par ex. `niveau_specialisation`, `tags_metiers`, etc.), le Zod ne déclenchera pas de `CONTRACT_DRIFT`. La nouvelle clé sera juste disponible dans `Source` côté UI sans déploiement coordonné.

### Règles métier — comment le wrapper remplit la réponse

| Champ | Source côté pipeline | Notes |
|---|---|---|
| `answer` | `pipeline.answer(...)[0]` | Markdown structuré R1-R6, ≤ 250 mots v4.1 |
| `sources` | `pipeline.answer(...)[1]` | Dict brut tel quel, **aucune transformation** |
| `faithfulness_score` | `float(pipeline.last_validation.honesty_score)` (continu ∈ [0,1]) | D2 actée : continu, pas binaire — `honesty_score` est déjà dans le `ValidatorResult` |
| `faithfulness_verdict` | `"INFIDELE" if pipeline.last_validation.flagged else "FIDELE"` | `flagged: bool` — True si ≥ 1 violation BLOCKING ou corpus warning |
| `latency_ms` | `(time.perf_counter_ns() - t0) / 1e6` | Mesuré côté wrapper |

---

## Codes erreur

### Mapping côté wrapper FastAPI → côté plateforme

| Statut HTTP wrapper | Code Zod plateforme | Cause | Comportement plateforme |
|---|---|---|---|
| **200 OK** | — | Succès (y compris hors-scope, urgent : pipeline gère) | Affichage normal |
| **401 Unauthorized** | `ORIENTIA_UNAVAILABLE` (502) | Auth Bearer manquante / invalide | User : « OrientIA temporairement indisponible » |
| **422 Unprocessable** | `CONTRACT_DRIFT` (422) | Pydantic refuse l'input | User : « Réponse OrientIA inattendue » (rare) |
| **500 Internal** | retry ×3 → `ORIENTIA_UNAVAILABLE` (502) | Crash pipeline (Mistral down, FAISS corrompu) | User : retry, puis message d'erreur |
| **502/503/504** | retry ×3 → `ORIENTIA_UNAVAILABLE` (502) | Mistral upstream | Idem |
| Timeout > 30s | `ORIENTIA_TIMEOUT` (504) | Pipeline bloqué, AbortController déclenché | User : « OrientIA a mis trop de temps » |

### Format des erreurs côté OrientIA

```json
{
  "error": "Pipeline error: Mistral API rate limit exceeded",
  "code": "INTERNAL",
  "request_id": "req_abc123"
}
```

### Cas spécial : ScopeClassifier `out_of_scope` ou `urgent`

Le pipeline gère nativement et retourne un `answer` de redirection (CIO, ligne d'écoute) avec `sources: []`. **200 OK** dans tous les cas — pas d'erreur HTTP. Le `faithfulness_score` peut être `1.0` (le pipeline a fait son job correctement même si le contenu redirige).

---

## Streaming SSE (Phase 1)

> Pas Phase 0. Documenté pour anticipation.

### Endpoint

```
POST /answer/stream
Accept: text/event-stream
```

Body identique à `/answer`. Réponse en `text/event-stream` (SSE).

### Format des événements

Côté plateforme déjà câblé dans `src/lib/api/schemas.ts:50-73` :

```ts
StreamEventSchema = z.discriminatedUnion("type", [
  { type: "token",        content: string }
  { type: "sources",      sources: Source[] }      // mêmes Source que sync
  { type: "faithfulness", score: number, verdict?: ... }
  { type: "done",         latency_ms: number }
  { type: "error",        error: string, code: string }
])
```

### Ordre garanti

```
sources  →  token (× n)  →  faithfulness  →  done
                                          ↘
                                            error
```

Refacto pipeline requis (~3-4h) : exposer `retrieve()` et `generate_stream()` séparément, migrer `Generator` vers `client.chat.stream(...)` Mistral SDK.

---

## Versioning

### Stratégie MVP : pas de versioning

Un seul consommateur (la plateforme), un seul producteur (OrientIA). Pas de path `/v1/`, pas de header `Accept-Version`. Si on doit faire évoluer le contrat → Pydantic `extra="allow"` côté wrapper et Zod `.passthrough()` côté plateforme rendent la chose graceful.

### Stratégie post-MVP (si tiers consommateurs un jour)

Introduire `/v1/answer`, `/v2/answer`. Le `/v1/ask` côté plateforme est déjà versionné — on alignera côté OrientIA à ce moment.

### Compat backward

- **Côté wrapper** : `extra="allow"` sur `AnswerResponse` → autorise des champs supplémentaires sans casser
- **Côté plateforme** : `.passthrough()` sur `SourceSchema` → idem
- **Suppression d'un champ** : ne le faire QUE si confirmé non utilisé côté UI (chercher l'usage dans `SourceTag.tsx`, `Message.tsx`, etc.)

---

## Exemples curl

### Health check

```bash
curl -s http://localhost:8000/health | jq
```

```json
{
  "ok": true,
  "service": "orientia",
  "version": "v4.1",
  "pipeline_loaded": true,
  "index_size": 47193,
  "time": "2026-05-08T14:35:00Z"
}
```

### Question simple

```bash
curl -s -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ORIENTIA_API_KEY" \
  -d '{
    "question": "Je suis en terminale ES à Lyon, j'\''hésite entre une licence éco-gestion et un BUT GEA. Quelles différences ?"
  }' | jq
```

```json
{
  "answer": "Tu me dis que tu hésites entre une licence éco-gestion et un BUT GEA, c'est une question pertinente vu que ces deux voies mènent souvent à des métiers proches mais avec des approches différentes...\n\n**Pistes à explorer** :\n- A. **Licence éco-gestion** — universitaire, large, théorique\n- B. **BUT GEA** — IUT, professionnalisant\n\nÀ Lyon, la **licence éco-gestion à Lyon 2** affiche un taux de réussite en L1 de 62% [source S1], le **BUT GEA Lyon 1 (IUT Lumière)** un taux d'insertion 6 mois de 78% [source S2].\n\nQuelle dimension compte le plus pour toi : la spécialisation rapide ou garder un pied dans le théorique pour viser un master plus tard ?",
  "sources": [
    {
      "source": "parcoursup",
      "phase": "initial",
      "nom": "Licence Économie-Gestion",
      "etablissement": "Université Lumière Lyon 2",
      "ville": "Lyon",
      "region": "Auvergne-Rhône-Alpes",
      "uai": "0691775E",
      "annee": "2024",
      "niveau": "Bac+3",
      "domaine": "Économie / Gestion",
      "statut": "Public",
      "type_diplome": "Licence",
      "labels": [],
      "debouches": ["Banque", "Comptabilité", "Marketing"],
      "insertion_pro": { "taux_reussite_l1": 0.62 },
      "provenance": "https://www.parcoursup.gouv.fr/Web/public/recherche-formations/...",
      "collected_at": "2024-09-15"
    },
    {
      "source": "parcoursup",
      "phase": "initial",
      "nom": "BUT Gestion des Entreprises et des Administrations",
      "etablissement": "IUT Lumière Lyon 2",
      "ville": "Lyon",
      "region": "Auvergne-Rhône-Alpes",
      "uai": "0692401M",
      "annee": "2024",
      "niveau": "Bac+3",
      "domaine": "Gestion / Management",
      "statut": "Public",
      "type_diplome": "BUT",
      "labels": [],
      "debouches": ["Comptabilité", "RH", "Gestion PME"],
      "insertion_pro": { "taux_insertion_6m": 0.78 },
      "provenance": "https://www.parcoursup.gouv.fr/...",
      "collected_at": "2024-09-15"
    }
  ],
  "faithfulness_score": 1.0,
  "faithfulness_verdict": "FIDELE",
  "latency_ms": 8742.3
}
```

> Le tableau est riche : la plateforme peut afficher `nom + ville` dans le chip, ouvrir un popover avec `etablissement + niveau + statut + debouches`, mettre un badge si `labels` contient `SecNumEdu` ou `CTI`, lier vers `provenance` si présent. **C'est exactement ce qui est gagné en gardant le format brut.**

### Question avec history (multi-tour)

```bash
curl -s -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ORIENTIA_API_KEY" \
  -d '{
    "question": "OK, et le BUT GEA en alternance, c'\''est possible directement en première année ?",
    "history": [
      {"role": "user", "content": "Je suis en terminale ES à Lyon..."},
      {"role": "assistant", "content": "Tu me dis que tu hésites..."}
    ]
  }' | jq
```

### Question hors scope

```bash
curl -s -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ORIENTIA_API_KEY" \
  -d '{"question": "Quelle est la capitale du Burkina Faso ?"}' | jq
```

```json
{
  "answer": "Cette question sort du périmètre d'OrientAI. Je suis là pour t'aider sur ton orientation post-bac. Si tu veux explorer une formation, un métier, ou une voie, je suis preneur !",
  "sources": [],
  "faithfulness_score": 1.0,
  "faithfulness_verdict": "FIDELE",
  "latency_ms": 412.0
}
```

### Erreur auth

```bash
curl -s -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{"question": "Test"}' \
  -w "\nHTTP %{http_code}\n"
```

```
{ "error": "Missing Bearer token", "code": "UNAUTHORIZED" }
HTTP 401
```

---

*Contrat HTTP révisé. Direction : OrientIA décide, plateforme s'adapte. Pour l'impl côté wrapper : `03-orientia-fastapi-spec.md`. Pour les ajustements côté Platform : `04-platform-side-status.md`.*
