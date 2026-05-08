# Intégration OrientAI_Platform ↔ OrientIA

> **Audit & contrat d'intégration** — analyse cross-repo entre la plateforme web (ce repo, Next.js / Hono) et le moteur RAG OrientIA (`~/projets/OrientIA/`, Python).
> Rédigé par Claudette le 2026-05-08, **révisé le 2026-05-08 PM** suite à la directive Matteo : « le LLM décide du format, on se plie. Pas de modif d'OrientIA hors connexion. Recherche du meilleur déploiement, idéalement avec MCP. »

## Statut en une phrase

> La plateforme **est prête à appeler** un endpoint `POST /answer` qu'**OrientIA n'expose pas encore**. Le pipeline RAG existe, mature et testé (2596 tests, 47 193 fiches indexées, validator + scope classifier en prod). Il manque un **wrapper FastAPI passe-plat ~80 lignes** côté OrientIA + une **adaptation Zod/UI côté plateforme** pour consommer le format brut natif du pipeline + un **déploiement Railway** (choisi pour son MCP server officiel `mcp.railway.com`).

## Documents

| Fichier | À qui | Rôle |
|---|---|---|
| [`README.md`](./README.md) | Tous | Index + statut + cartographie haute |
| [`01-state-of-the-art.md`](./01-state-of-the-art.md) | Frontia + Claudette + Jarvis | Cartographie détaillée des deux repos (4 couches × 2 repos) |
| [`02-http-contract.md`](./02-http-contract.md) | **Source de vérité** pour les deux côtés | Contrat HTTP canonique (révisé) : format brut OrientIA → Zod plateforme s'adapte, codes erreur, exemples curl |
| [`03-orientia-fastapi-spec.md`](./03-orientia-fastapi-spec.md) | **Claudette** (côté OrientIA) | Spec wrapper passe-plat FastAPI ~80 lignes, code complet à copier, Dockerfile Railway, tests pytest |
| [`04-platform-side-status.md`](./04-platform-side-status.md) | **Frontia** (côté plateforme) | Adaptations Zod + UI : nouveau `SourceSchema` brut, `SourceTag` enrichi (nom + ville + niveau + badges labels), seeds à mettre à jour |
| [`05-integration-plan.md`](./05-integration-plan.md) | Matteo + Jarvis | **Plan d'action phasé J-17** : Railway + MCP, ordres à dispatcher, décisions actées, risques résiduels |

## Cartographie en deux phrases

**OrientIA** = pipeline RAG production-grade (Mistral Medium + FAISS hybride dense+BM25 + reranker labels + validator + scope classifier + v4.1 strict). Stateless, sans persistence, sans HTTP. Entry point unique : `OrientIAPipeline.answer(question, history?)`.

**OrientAI_Platform** = client conversationnel Next.js 16 (App Router, RSC, shadcn/ui, Marianne, RGAA niveau 1 natif). Bridge Hono + Zod déjà câblé sur `POST /api/v1/ask` qui forward vers `${ORIENTIA_API_URL}/answer` avec retry × 3 + timeout 30s + validation contractuelle. Mock failover seedé prêt si backend down (mode démo INRIA).

## Le gap, en trois lignes (révisé)

1. **Pas d'API HTTP côté OrientIA** : `src/api/__init__.py` existe (vide). → Créer `src/api/server.py` (FastAPI passe-plat ~80 lignes, **aucun mapping créatif**).
2. **Schéma `Source` côté plateforme à réécrire** : aujourd'hui `{ fiche_id, fiche_nom, score }`, à remplacer par le **format brut natif d'OrientIA** (`source`, `nom`, `etablissement`, `ville`, `region`, `uai`, `niveau`, `type_diplome`, `labels`, `debouches`, `provenance`, etc.). Meilleur rendu UX, zéro perte d'info, zéro maintenance de mapping.
3. **`faithfulness_score` continu MVP** : dérivé directement de `pipeline.last_validation.honesty_score` (float ∈ [0,1]) + `flagged: bool` pour le verdict FIDELE/INFIDELE. Le champ `is_valid` mentionné par erreur dans une version antérieure de cette doc n'existe pas — `ValidatorResult` expose `honesty_score` et `flagged` uniquement.

## Décisions actées (toutes tranchées dans `05-integration-plan.md`)

- **D1** ❌ Annulée — pas d'identifiant fiche synthétique, on garde le format brut natif
- **D2** ✅ Faithfulness **continu MVP** via `honesty_score` (∈ [0,1]) + `flagged` → verdict (Layer3 Phase 1 si on veut une 2e source de vérité)
- **D3** ✅ Streaming SSE en Phase 1 post-INRIA
- **D4** ✅ **Déploiement Railway** — MCP server officiel `mcp.railway.com`, $5/mois Hobby
- **D5** ✅ Auth Bearer activée via `ORIENTIA_API_KEY`
- **D6** ✅ Champ `audience` optional côté Zod, ignoré côté pipeline Phase 0

## Conventions de ce dossier

- **Tous les schémas** sont exprimés en Zod (côté plateforme) **et** en Pydantic (côté OrientIA), avec une table de correspondance.
- **Tous les chemins de code** cités sont au format `file:line` quand pertinent.
- **Aucune décision Matteo n'est prise dans cette doc** — uniquement les options et leurs trade-offs.
- **Doc append-only sur la partie « décisions actées »** : si une décision change, on ajoute un nouveau bloc, on ne réécrit pas l'ancien (traçabilité ADR).

---

*Index de la documentation d'intégration. Pour démarrer : lire `01-state-of-the-art.md` puis `02-http-contract.md`.*
