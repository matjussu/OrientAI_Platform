# Statut côté plateforme — Frontia (révisé)

> **Audience** : Frontia (l'agent qui dev `OrientAI_Platform`).
>
> **Directive Matteo (2026-05-08 PM)** : « Le LLM décide du format, on se plie et on modifie l'entrée de la plateforme s'il faut. Le but est d'avoir le meilleur rendu. »
>
> Donc : la plateforme **adapte son Zod et ses composants UI** pour consommer le format brut natif du pipeline OrientIA (riche, ~20 clés par fiche). C'est plus de boulot UI mais un meilleur rendu utilisateur final.

## Sommaire

1. [Ce qui reste solide (zéro changement)](#ce-qui-reste-solide-zéro-changement)
2. [Ce qui doit changer (Phase 0)](#ce-qui-doit-changer-phase-0)
3. [Comment afficher le format brut — patterns UX](#comment-afficher-le-format-brut--patterns-ux)
4. [Tests à mettre à jour](#tests-à-mettre-à-jour)
5. [Branchement étape par étape](#branchement-étape-par-étape)

---

## Ce qui reste solide (zéro changement)

### ✅ Bridge Hono synchrone

`src/app/api/[[...route]]/route.ts` (148 lignes) — la logique de routing, retry, timeout, error mapping reste valide. Aucune modification.

### ✅ Client `askOrientia`

`src/lib/orientia-client.ts` (124 lignes) — l'appel `${apiUrl}/answer`, retry exponentiel, timeout 30s, AbortController : aucun changement. Le `safeParse` continuera de fonctionner avec le nouveau Zod schema.

### ✅ Streaming SSE consumer

`src/lib/orientia-stream-client.ts` (251 lignes) — le code consumer SSE est inchangé. Phase 1 réactivé tel quel quand OrientIA exposera `/answer/stream`.

### ✅ Mock failover seedé

`src/lib/api/seed/answers.ts` — mécanique inchangée, mais **le contenu des seeds doit être mis à jour** au nouveau format (cf § Ce qui doit changer).

---

## Ce qui doit changer (Phase 0)

### 🔧 1 — Réécrire `SourceSchema` dans `src/lib/api/schemas.ts`

**Avant** (~`src/lib/api/schemas.ts:16-20`) :
```ts
export const SourceSchema = z.object({
  fiche_id: z.string(),
  fiche_nom: z.string(),
  score: z.number().min(0).max(1),
})
```

**Après** :
```ts
// Format brut natif OrientIA. Toutes les clés sont optional (sauf nom + source)
// pour tolérer les variations entre corpora (parcoursup, onisep, inserjeunes_cfa,
// monmaster, annexes...). passthrough() autorise les clés futures sans casser.
export const SourceSchema = z.object({
  // Identifiants & corpus
  source: z.string(),
  uai: z.string().optional(),
  annee: z.string().optional(),

  // Affichage
  nom: z.string(),
  etablissement: z.string().optional(),
  ville: z.string().optional(),
  region: z.string().optional(),

  // Métadonnées formation
  niveau: z.string().nullable().optional(),
  domaine: z.string().optional(),
  type_diplome: z.string().optional(),
  statut: z.string().optional(),
  phase: z.string().optional(),

  // Données d'insertion (forme variable selon corpus)
  insertion_pro: z.record(z.string(), z.any()).optional(),
  debouches: z.array(z.string()).optional(),
  labels: z.array(z.string()).optional(),

  // Provenance
  provenance: z.string().optional(),
  collected_at: z.string().optional(),
  match_method: z.string().optional(),
  merge_confidence: z.string().optional(),
}).passthrough()

export const AnswerOutputSchema = z.object({
  answer: z.string(),
  sources: z.array(SourceSchema),
  faithfulness_score: z.number().min(0).max(1).optional(),
  faithfulness_verdict: z.enum(["FIDELE", "INFIDELE"]).optional(),
  latency_ms: z.number().nonnegative(),
})
```

### 🔧 2 — Ajouter `audience` à `QuestionInputSchema`

```ts
export const QuestionInputSchema = z.object({
  question: z.string().min(3).max(500),
  history: z.array(HistoryMessageSchema).max(20).optional(),
  audience: z.enum(["lyceen", "etudiant", "salarie"]).optional(),  // NEW
})
```

(Côté backend OrientIA, c'est ignoré Phase 0 via `extra="ignore"` Pydantic — cohérent avec la D6.)

### 🔧 3 — Mettre à jour `src/components/chat/SourceTag.tsx`

Le composant doit maintenant afficher le format riche. Pattern proposé :

```tsx
"use client"

import type { Source } from "@/lib/api/schemas"
import { Badge } from "@/components/ui/badge"

interface Props {
  source: Source
  index: number  // pour la numérotation [source S1], [source S2]
  onClick?: () => void  // ouvre le popover détail (ajustement Sprint 2)
}

export function SourceTag({ source, index, onClick }: Props) {
  const primary = source.nom
  const secondary = [source.ville, source.niveau].filter(Boolean).join(" · ")
  const labelBadge = source.labels?.find(l =>
    ["SecNumEdu", "CTI", "RNCP", "EUR-ACE"].includes(l)
  )

  return (
    <button
      type="button"
      onClick={onClick}
      className="..." // tokens shadcn neutres
      aria-label={`Source ${index + 1} : ${primary}, ${secondary}`}
    >
      <span className="font-medium">[S{index + 1}] {primary}</span>
      {secondary && <span className="text-muted-foreground"> — {secondary}</span>}
      {labelBadge && <Badge variant="outline">{labelBadge}</Badge>}
    </button>
  )
}
```

> Détails à affiner par Frontia selon design system existant. Le principe : **le primary = `nom`, le secondary = `ville + niveau`, badge si label institutionnel reconnu**.

### 🔧 4 — Mettre à jour `src/components/chat/Message.tsx`

Vérifier que le composant passe bien le bon objet `Source` aux `SourceTag`. Si la prop était typée sur l'ancien `{fiche_id, fiche_nom, score}`, mettre à jour le type. Le mapping clé React (pour le `key={...}`) doit utiliser un identifiant stable :

```tsx
// Avant
{sources.map((s) => <SourceTag key={s.fiche_id} source={s} />)}

// Après
{sources.map((s, i) => (
  <SourceTag
    key={`${s.source}::${s.uai ?? s.nom}::${s.annee ?? i}`}
    source={s}
    index={i}
  />
))}
```

### 🔧 5 — Adapter les seeds `src/lib/api/seed/answers.ts`

Si les seeds utilisaient l'ancien format (`fiche_id`, `fiche_nom`, `score`), les réécrire avec le nouveau. Exemple d'un objet seed :

```ts
{
  question: "Je suis en terminale...",
  answer: "Tu me dis que...",
  sources: [
    {
      source: "parcoursup",
      phase: "initial",
      nom: "Licence Économie-Gestion",
      etablissement: "Université Lumière Lyon 2",
      ville: "Lyon",
      region: "Auvergne-Rhône-Alpes",
      uai: "0691775E",
      annee: "2024",
      niveau: "Bac+3",
      type_diplome: "Licence",
      statut: "Public",
      labels: [],
      // ... champs additionnels permis grâce à passthrough()
    },
  ],
  faithfulness_score: 1.0,
  faithfulness_verdict: "FIDELE",
}
```

### 🔧 6 — Polish (Sprint 2 — Phase 0+) : popover fiche complète

Quand l'utilisateur clique sur un `SourceTag`, ouvrir un popover (shadcn Popover ou Dialog) qui affiche :
- `etablissement` complet
- `ville`, `region`, `niveau`, `type_diplome`, `statut`
- `debouches` (liste à puces)
- `labels` (badges)
- Lien externe vers `provenance` si présent et valide
- Stats `insertion_pro` si présentes (ex: « Taux d'insertion 6 mois : 78% »)

Ce polish est **prévu Sprint 2 Phase 0** dans `05-integration-plan.md`. Pas critique pour démo INRIA mais fortement valorisé (rigueur méthodologique = atout INRIA).

---

## Comment afficher le format brut — patterns UX

### Hiérarchie d'info pour la chip

| Niveau | Info | Champ |
|---|---|---|
| **Primaire** (toujours affiché) | Nom de la formation | `nom` |
| **Secondaire** (si dispo) | Ville · Niveau | `ville`, `niveau` |
| **Badge** (si reconnu) | Label institutionnel | `labels[]` |
| **Tertiaire** (popover) | Établissement, débouchés, taux d'insertion, provenance | `etablissement`, `debouches`, `insertion_pro`, `provenance` |

### Cas particuliers

**Annexes** (`source = "dares"`, `source = "crous"`, etc.) — fiches sans `uai`, sans `niveau`, parfois sans `etablissement`.

→ Afficher : `nom` (e.g., "Métier prospective : Ingénieur cybersécurité 2030") + tag corpus (`source` formaté en humain : "DARES Métiers 2030")

**`niveau: null`** (CFA, certaines fiches Inserjeunes) — ne pas afficher de niveau plutôt qu'un placeholder.

**`labels` vides** ou contenant des codes inconnus — n'afficher que les badges institutionnels reconnus (whitelist : SecNumEdu, CTI, RNCP, EUR-ACE, ANSSI, …). Les autres labels sont dans le popover détail.

**Sources `[]`** (cas hors-scope ou urgent) — pas de chip à afficher, l'`answer` text contient déjà la redirection (CIO, ligne d'écoute).

### Exemple visuel cible

```
┌─────────────────────────────────────────────────────────────┐
│ Tu me dis que tu hésites entre une licence éco-gestion...  │
│                                                             │
│ Pistes à explorer :                                         │
│ • A. Licence éco-gestion — universitaire                   │
│ • B. BUT GEA — IUT                                          │
│                                                             │
│ À Lyon, la licence éco-gestion à Lyon 2 affiche un taux    │
│ de réussite en L1 de 62% [S1].                              │
│                                                             │
│ ┌──────────────────────────────────────────┐               │
│ │ [S1] Licence Économie-Gestion             │  ← SourceTag │
│ │      — Lyon · Bac+3                       │               │
│ └──────────────────────────────────────────┘               │
│ ┌──────────────────────────────────────────┐               │
│ │ [S2] BUT GEA                              │               │
│ │      — Lyon · Bac+3   [SecNumEdu]         │  ← badge label│
│ └──────────────────────────────────────────┘               │
│                                                             │
│ ⓘ Verdict de fidélité : FIDÈLE                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Tests à mettre à jour

| Test existant | Action |
|---|---|
| `src/components/chat/Message.test.tsx` | Updater le mock de sources avec le format brut, vérifier que le rendering passe |
| `src/components/chat/EmptyState.test.tsx` | Pas affecté (no source rendering) |
| `src/lib/storage/conversations.test.ts` | Vérifier que la sérialisation localStorage tolère le nouveau format |
| `src/lib/orientia-stream-client.test.ts` | Updater les events SSE seedés avec le nouveau format Source |
| `src/lib/api/seed/answers.test.ts` | Updater les assertions sur la shape des sources |

### Test d'intégration mock-server (recommandé Sprint 1)

Ajouter `src/app/api/__tests__/route.test.ts` avec [msw](https://mswjs.io/) :

```ts
import { describe, it, expect } from "vitest"
import { setupServer } from "msw/node"
import { http, HttpResponse } from "msw"

const server = setupServer(
  http.post("http://orientia.test/answer", () => HttpResponse.json({
    answer: "Test answer",
    sources: [{
      source: "parcoursup",
      nom: "Licence Test",
      ville: "Lyon",
      uai: "0691775E",
      niveau: "Bac+3",
    }],
    faithfulness_score: 1.0,
    faithfulness_verdict: "FIDELE",
    latency_ms: 1234,
  })),
)

describe("POST /api/v1/ask", () => {
  it("forwards a valid question and parses raw-source response", async () => {
    process.env.ORIENTIA_API_URL = "http://orientia.test"
    // ... fetch and assert ...
  })

  it("returns 502 if OrientIA is down", async () => {
    server.use(http.post("http://orientia.test/answer", () => HttpResponse.error()))
    // ...
  })
})
```

**Effort** : ~1h. **Valeur** : confiance que le pont survit aux variations backend.

---

## Branchement étape par étape

Une fois Claudette livre le wrapper et déploie sur Railway :

### A. Vérifier le wrapper local (avant prod)

```bash
# Côté OrientIA — chez Claudette
cd ~/projets/OrientIA && ./scripts/run_api.sh

# Côté Frontia
cd ~/projets/OrientAI_Platform
cp .env.local.example .env.local
# Édite : ORIENTIA_API_URL=http://localhost:8000 (sans clé pour test local)

pnpm dev
# → http://localhost:3000, poser une question
```

### B. Brancher la prod Railway

1. Récupérer l'URL prod auprès de Matteo / Jarvis (ou via MCP Railway)
2. Récupérer le `ORIENTIA_API_KEY` (idem)
3. Mettre les deux dans les env vars Vercel de la plateforme
4. Trigger un redeploy Vercel
5. Tester depuis l'URL prod plateforme

### C. Validation

Cas à valider manuellement :
- ✅ Une question simple reçoit une réponse cohérente en < 15s
- ✅ Les sources s'affichent avec `nom + ville + niveau`
- ✅ Les badges `SecNumEdu` / `CTI` apparaissent quand présents
- ✅ Le `FaithfulnessWarning` s'affiche quand `verdict === "INFIDELE"`
- ✅ Une question multi-tour respecte le contexte
- ✅ Une question 2 chars affiche le message Zod côté front (pas d'aller-retour réseau)
- ✅ Coupe Railway et vérifie la 502 user-friendly + retry

### D. Rapport à Jarvis

```
[Frontia → Jarvis] order-progress: branchement OrientIA Railway validé

Latence p50 sur 10 questions : ~9s
Latence p95 : ~14s (sous le SLO 15s)
Taux d'erreur : 0/10
SourceTag enrichi : ✅ ville + niveau + badges OK
FaithfulnessWarning : testé sur question artificielle, OK
Mode /demo : fonctionne toujours ✅
```

---

## Cohérence avec le `CLAUDE.md` Frontia

Le CLAUDE.md stipule :
> **Tu ne fais PAS** : Pipeline RAG OrientIA, modifications du backend OrientIA / FastAPI cœur (zone Claudette).

✅ Conforme : Frontia ajuste UNIQUEMENT le Zod, les composants UI, les seeds, les tests côté plateforme. Aucune édition côté `~/projets/OrientIA/`.

> **Mobile-first non-négociable**

À ne pas oublier : tester `SourceTag` enrichi sur viewport 375x667. Si le secondary `ville · niveau` déborde, prévoir un truncate ou un wrap propre.

> **A11y RGAA niveau 1 natif**

- Le `aria-label` du SourceTag doit énoncer la source en complet (numéro + nom + ville + niveau + label si présent)
- Les badges (SecNumEdu, etc.) doivent avoir un texte alternatif explicatif, pas juste un acronyme
- Le popover détail doit gérer le focus (focus-trap quand ouvert, retour au déclencheur à la fermeture)

---

*Spec Platform révisée. Direction : OrientIA décide, plateforme s'adapte. Pour le contrat : `02-http-contract.md`. Pour le plan complet : `05-integration-plan.md`.*
