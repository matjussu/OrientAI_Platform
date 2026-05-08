# Plan d'intégration — Révisé 2026-05-08 (PM)

> **Révision après directive Matteo** : le LLM décide du format, la plateforme s'adapte. OrientIA n'est touché qu'au strict minimum nécessaire pour la connexion. Déploiement choisi : **Railway** (motif principal : MCP server officiel hosté sur `mcp.railway.com`).
>
> Ce plan **annule et remplace** la version précédente du même fichier (qui supposait l'inverse).

## TL;DR

1. **Direction du contrat inversée** : la sortie native du pipeline OrientIA fait foi. La plateforme adapte son Zod et ses composants UI pour consommer le format brut (riche : `nom`, `etablissement`, `ville`, `region`, `niveau`, `type_diplome`, `domaine`, `labels`, etc.). Meilleur rendu utilisateur, zéro perte d'information.
2. **Wrapper FastAPI minimal côté OrientIA** : ~80 lignes de code, **passe-plat pur**, aucun mapping créatif. Pas de `mapping.py`, pas de `fiche_id` synthétique. Le pipeline retourne un dict brut, le wrapper le sérialise tel quel.
3. **Déploiement Railway** avec MCP intégré : Matteo (et Claudette) peuvent piloter le déploiement par natural language depuis Claude Code via `mcp.railway.com`. Persistent volume pour les 192 MB d'index FAISS. Coût ~$5/mois, cold start mitigé par cron `/health`.
4. **Toutes les décisions sont tranchées** dans ce plan (cf § Décisions actées). Plus rien ne bloque l'exécution.

## Sommaire

1. [Pourquoi Railway (et pas Fly / Modal / Render)](#pourquoi-railway-et-pas-fly--modal--render)
2. [Décisions actées](#décisions-actées)
3. [Phase 0 — MVP INRIA (J-17 → J-1)](#phase-0--mvp-inria-j-17--j-1)
4. [Phase 1 — Post-INRIA](#phase-1--post-inria)
5. [Ordres à dispatcher (séquence Jarvis)](#ordres-à-dispatcher-séquence-jarvis)
6. [Critères de succès](#critères-de-succès)
7. [Risques résiduels](#risques-résiduels)

---

## Pourquoi Railway (et pas Fly / Modal / Render)

### Comparaison synthétique

| Critère | **Railway** ✅ | Fly.io | Modal | Render | ngrok local |
|---|---|---|---|---|---|
| **MCP officiel** | ✅ `mcp.railway.com` (Claude/Cursor/Codex/Copilot) | ❌ pas de MCP officiel | ❌ pas de MCP officiel | ❌ pas de MCP officiel | n/a |
| **Deploy git push** | ✅ natif | ✅ natif (`flyctl deploy`) | ⚠️ via SDK Python | ✅ natif | ❌ |
| **Persistent volumes** | ✅ (pour `data/embeddings/*.index`) | ✅ | ⚠️ (object storage) | ✅ | ❌ |
| **Cold start FAISS 192MB** | ~10-15s acceptable | ~5-10s | ~30s+ (serverless) | ~15-20s | 0s (déjà chaud) |
| **Pricing MVP** | $5/mois Hobby | $5/mois free credits | $/seconde compute | $7/mois Starter | gratuit |
| **Setup time** | ~30 min (git push) | ~2-3h (Dockerfile + fly.toml) | ~3-4h (SDK + functions) | ~1h | ~10 min |
| **Logs / observabilité** | UI native + Sentry | UI native + Sentry | Dashboard Modal | UI native + Sentry | terminal local |
| **Risque démo INRIA** | bas | bas | moyen (cold start) | bas | élevé (laptop) |

### Le différenciateur MCP

Le **Railway MCP server** (officiel, hosté à `mcp.railway.com`) permet à n'importe quel agent compatible MCP — Claude Code, Cursor, Codex, GitHub Copilot — de se connecter avec auth navigateur (OAuth Railway) et de gérer projects, services, deployments, env vars **par natural language depuis l'éditeur**.

Concrètement, après config :

```bash
# Dans Claude Code (ou Claude Desktop, Cursor, etc.)
claude mcp add --transport http railway https://mcp.railway.com/mcp
```

Tu peux ensuite dire à Jarvis ou Claudette des choses comme :
- *« Restart le service OrientIA sur Railway »*
- *« Quel est le statut du dernier déploiement ? »*
- *« Mets `MISTRAL_API_KEY` à `sk-...` dans le service OrientIA »*
- *« Montre-moi les logs des 10 dernières minutes »*
- *« Roll back au déploiement précédent »*

Aucune des autres plateformes n'offre ça nativement aujourd'hui (Fly.io a des projets communautaires non officiels, Modal et Render n'ont rien).

### Le compromis cold start

Le pipeline OrientIA charge ~192 MB de FAISS au `lifespan` startup, soit ~10-15s côté Railway. Mitigation :
- **Cron Railway** ou **service externe** ping `/health` toutes les 5 min → garde le worker chaud (gratuit).
- **Warm-up manuel** : avant la démo INRIA, poser une question 30s avant que le jury arrive.
- **Persistent volume** pour `data/embeddings/formations.index` → pas besoin de re-télécharger l'index à chaque deploy, juste de le re-mmap en RAM.

### Pourquoi pas Modal

Modal est excellent pour des workloads GPU (training, inférence locale de modèles). Mais OrientIA n'a **pas** de modèle local — Mistral est hosté chez Mistral, FAISS tourne sur CPU, pas de gain GPU. Modal apporterait : pricing par seconde (potentiellement plus cher si trafic régulier), cold start serverless plus aggressif (~30s+), pas d'avantage MCP.

### Pourquoi pas Fly.io

Bon produit, équivalent technique de Railway. Mais : pas de MCP officiel, setup Dockerfile à écrire (~2-3h vs 30 min sur Railway), pas le différenciateur que tu cherches.

---

## Décisions actées

| Décision | Choix retenu | Justification |
|---|---|---|
| **D1 — Format des sources** | ❌ Annulée. On garde le **dict brut natif** du pipeline (~20 clés : `source`, `nom`, `etablissement`, `ville`, `region`, `uai`, `niveau`, `type_diplome`, `domaine`, `labels`, `debouches`, etc.) | Directive Matteo : « le LLM décide ». Meilleur rendu UX (chips de citation enrichies, lien vers source officielle, badges labels) |
| **D2 — Faithfulness MVP** | **Continu** : `score = float(pipeline.last_validation.honesty_score)`, `verdict = "INFIDELE" if flagged else "FIDELE"` | Le champ `honesty_score` continu existe déjà dans `ValidatorResult`. Zéro coût additionnel. Mention « binaire `is_valid` » dans une version antérieure était erronée — `is_valid` n'existe pas sur `ValidatorResult` |
| **D3 — Streaming SSE** | **Phase 1 post-INRIA** | Risque pipeline non justifié pour MVP démo. Plateforme déjà prête côté consumer (`orientia-stream-client.ts`), il suffira d'exposer `/answer/stream` plus tard |
| **D4 — Déploiement** | **Railway** (Hobby plan $5/mois) | MCP server officiel + setup rapide + persistent volumes + observabilité native |
| **D5 — Auth** | **Bearer token** via `ORIENTIA_API_KEY` (env Railway + env Vercel) | Filet de protection minimal contre le scraping (la clé Mistral est cher). Déjà câblé côté plateforme |
| **D6 — Champ `audience`** | **Optionnel ignoré côté backend** Phase 0. Ajouté au Zod côté plateforme pour explicitation du contrat | Pipeline ne le consomme pas aujourd'hui ; ajouter Phase 1+ si Matteo veut différencier l'expérience par âge |

---

## Phase 0 — MVP INRIA (J-17 → J-1)

### Vue d'ensemble

```
┌────────────────────────────────────────────────────────────────┐
│  Lycéen                                                         │
└────────────────┬────────────────────────────────────────────────┘
                 │ navigateur
                 ▼
┌────────────────────────────────────────────────────────────────┐
│  OrientAI_Platform — Vercel (déjà déployable)                   │
│   ├─ Zod schema adapté au format brut OrientIA  🔧 À METTRE    │
│   ├─ SourceTag enrichi : nom + ville + niveau + label  🔧      │
│   └─ FaithfulnessWarning conditionnel sur score 0/1  ✅ existe  │
└────────────────┬────────────────────────────────────────────────┘
                 │ HTTP POST + Bearer
                 ▼
┌────────────────────────────────────────────────────────────────┐
│  OrientIA — Railway (Hobby $5/mois) avec MCP                    │
│   ├─ src/api/server.py : FastAPI passe-plat (~80 lignes)  🔧   │
│   ├─ /health + /answer + auth Bearer + CORS                    │
│   ├─ Persistent volume mount : /data/embeddings/                │
│   ├─ Cron /health 5 min → keep warm                            │
│   └─ MCP : mcp.railway.com → Claude Code pilote le service     │
└────────────────┬────────────────────────────────────────────────┘
                 │ Python import (pas de modif)
                 ▼
┌────────────────────────────────────────────────────────────────┐
│  Pipeline OrientIA inchangé  ✅                                 │
│  make_production_pipeline().answer(question, history?)          │
└────────────────────────────────────────────────────────────────┘
```

### Sprint 1 — J-17 → J-12 (semaine du 8/05)

#### Côté OrientIA — Claudette

> **Contrainte dure : zéro modification du pipeline. Uniquement `src/api/`.**

| Tâche | Fichiers | Effort |
|---|---|---|
| Créer `src/api/schemas.py` (Pydantic minimaliste, pas de Source schema strict) | nouveau | 20 min |
| Créer `src/api/server.py` (lifespan + /health + /answer + Bearer + CORS) | nouveau | 1h30 |
| Créer `tests/api/test_endpoint.py` (4-5 tests) | nouveau | 1h |
| Créer `scripts/run_api.sh` + doc démarrage local dans README OrientIA | nouveau / Edit | 20 min |
| Créer `Dockerfile` minimal (Python 3.12 slim + uvicorn) pour Railway | nouveau | 30 min |

**Total Phase 0 OrientIA** : **~3h30 de dev**, 1 PR, ~150 lignes de code total y compris tests et Dockerfile.

#### Côté plateforme — Frontia

| Tâche | Fichiers | Effort |
|---|---|---|
| Réécrire `SourceSchema` dans `src/lib/api/schemas.ts` pour matcher le format brut | Edit | 30 min |
| Mettre à jour `src/components/chat/SourceTag.tsx` pour afficher `nom + ville + niveau + type_diplome` + badge label | Edit | 1h |
| Mettre à jour `src/components/chat/Message.tsx` si nécessaire (passage des sources enrichies) | Edit | 30 min |
| Adapter les seeds `src/lib/api/seed/answers.ts` au nouveau format (sinon `/demo` casse) | Edit | 45 min |
| Mettre à jour les tests (Message.test, EmptyState.test, conversations.test) | Edit | 1h |
| Tester le mode `/demo` après changement (failover toujours fonctionnel) | smoke test | 15 min |

**Total Phase 0 Plateforme** : **~4h de dev**, 1 PR.

#### Côté DevOps — Matteo (avec MCP Railway)

| Tâche | Outil | Effort |
|---|---|---|
| Créer un compte Railway si besoin, créer un projet `orientia-api` | dashboard | 5 min |
| Lier le repo `~/projets/OrientIA` à Railway (GitHub) | dashboard | 5 min |
| Configurer un persistent volume `/data/embeddings/` (1 GB) | dashboard | 5 min |
| Ajouter les env vars : `MISTRAL_API_KEY`, `ORIENTIA_API_KEY`, `PORT` | MCP ou dashboard | 5 min |
| Configurer un cron health check (Railway native cron ou Uptime Robot gratuit) | dashboard | 10 min |
| Connecter le MCP Railway à ton Claude Code : `claude mcp add --transport http railway https://mcp.railway.com/mcp` | terminal | 5 min |
| Récupérer l'URL prod (`https://orientia-api-production-XXXX.up.railway.app`) | MCP / dashboard | — |
| Renseigner `ORIENTIA_API_URL` + `ORIENTIA_API_KEY` dans les env Vercel de la plateforme | dashboard Vercel | 5 min |

**Total Phase 0 DevOps** : **~45 min**, hors temps d'attente déploiement.

### Sprint 2 — J-12 → J-7 (semaine du 13/05)

#### Test E2E + bench latence

| Tâche | Effort |
|---|---|
| Brancher la plateforme Vercel sur Railway prod, valider 10 questions diverses (3 phases : initial / réorientation / master + 1 hors-scope + 1 urgent) | 2h |
| Bench latence p50/p95 sur 50 questions (stat plate + variée) | 1h |
| Vérifier que le composant `FaithfulnessWarning` apparaît bien si verdict `INFIDELE` | 30 min |
| Vérifier le comportement en perte réseau (Wi-Fi off pendant call) → bonne UX d'erreur | 30 min |
| Vérifier que `/demo` mode reste fonctionnel comme failover | 15 min |
| Vérifier les sources affichées : badges labels (SecNumEdu / CTI), ville visible, niveau visible | 30 min |

#### Polish UX (Frontia)

| Tâche | Effort |
|---|---|
| Click sur SourceTag → modal/popover avec fiche complète (debouches, insertion_pro, etc.) | 2h |
| Lien externe vers `provenance` URL si présent dans la fiche | 30 min |
| A11y axe-core pass après changement UI (contraste badges labels, role tooltip) | 1h |

### Sprint 3 — J-7 → J-1 (semaine du 19/05)

| Tâche | Effort |
|---|---|
| Réviser le copywriting du `FaithfulnessWarning` (rassurant + transparent) | 30 min |
| Préparer 5 questions de démo INRIA (1 par phase + 1 hors-scope + 1 follow-up multi-tour) | 1h |
| Dry-run complet (Matteo joue le scénario jury) | 2h |
| **Gel prod J-2** (vendredi 22/05) : aucune modif post-J-2 sans justification critique | — |
| Buffer J-1 : plateforme + OrientIA verrouillés, surveillance logs Railway + Vercel | — |

### Effort total Phase 0

| Acteur | Effort | Livrables |
|---|---|---|
| Claudette (OrientIA) | ~3h30 dev + ~1h tests E2E participation | 1 PR FastAPI wrapper + Dockerfile |
| Frontia (Plateforme) | ~4h dev + ~3h polish UX + tests | 1 PR adaptation Zod + UI + seeds |
| Matteo (DevOps) | ~45 min config Railway + MCP | Service prod + URL stable |
| Tous (validation) | ~5h tests E2E + bench + dry-run | Démo INRIA prête |

**Total : ~16h cumulées sur 3 semaines.** Très atteignable, avec marge confortable.

---

## Phase 1 — Post-INRIA

> Mentionnée pour situer. Pas de planning détaillé — Matteo trancher après le 25/05.

### Streaming SSE

| Tâche | Côté | Effort |
|---|---|---|
| Refacto `pipeline` : exposer `retrieve()` + `generate_stream()` séparément | OrientIA | 2-3h |
| Migrer `Generator` vers `client.chat.stream(...)` Mistral SDK | OrientIA | 1h |
| Endpoint `POST /answer/stream` (SSE via `StreamingResponse`) | OrientIA | 2h |
| Swap `home-chat.tsx` pour utiliser `askOrientiaStream()` (déjà prêt côté Platform) | Platform | 30 min |

### Faithfulness Layer3 (continu)

| Tâche | Côté | Effort |
|---|---|---|
| Activer `Layer3` (Mistral Small judge, déjà dans `src/validator/layer3.py`) | OrientIA | 1h |
| Adapter `validation_to_faithfulness()` pour score continu | OrientIA | 30 min |

### Observabilité

| Tâche | Côté | Effort |
|---|---|---|
| Propager `X-Request-Id` plateforme → OrientIA → logs corrélés | Les deux | 30 min |
| Sentry sur Railway et Vercel | DevOps | 1h |
| Dashboard latence + taux erreur + faithfulness < 0.5 (Railway native + custom) | DevOps | 2h |

### Champ `audience` consommé

Si Matteo veut différencier l'expérience par âge : passer `audience` comme prior au ScopeClassifier ou en system prompt suffix. Effort : ~2h côté OrientIA.

---

## Ordres à dispatcher (séquence Jarvis)

> Format suggéré pour les ordres formalisés via skill `/order`. À ajuster selon convention Jarvis.

### Ordre 1 — Claudette (J-17, démarrage immédiat)

**Titre** : `feat(api): wrapper FastAPI passe-plat pour bridge plateforme`

**Contexte** : la plateforme `OrientAI_Platform` (Frontia) attend un endpoint HTTP. La direction du contrat a été inversée : c'est OrientIA qui décide du format de sortie, la plateforme s'adapte. Spec complète dans `~/projets/OrientAI_Platform/docs/integration/03-orientia-fastapi-spec.md` (révisée).

**Livrable** : 1 PR sur le repo OrientIA contenant :
- `src/api/schemas.py` (Pydantic minimaliste)
- `src/api/server.py` (FastAPI passe-plat avec lifespan, /health, /answer, Bearer auth, CORS)
- `tests/api/test_endpoint.py` (≥4 tests : happy path, auth manquante, validation 422, pipeline crash 500)
- `scripts/run_api.sh` (lance uvicorn en local)
- `Dockerfile` (Python 3.12-slim + uvicorn pour Railway)
- README.md OrientIA mis à jour avec section « API HTTP »

**Contraintes dures** :
- ❌ Ne PAS toucher à `src/rag/`, `src/validator/`, `src/prompt/`, ni à aucun fichier existant
- ❌ Ne PAS faire de mapping créatif sur les sources : le wrapper renvoie le dict brut tel que retourné par `pipeline.answer()[1]`
- ❌ Ne PAS introduire de nouveau modèle Pydantic strict pour `Source` : utiliser `dict[str, Any]` ou `BaseModel` avec `extra="allow"`
- ✅ Mesurer `latency_ms` côté wrapper (`time.perf_counter_ns()`)
- ✅ `faithfulness_score = float(pipeline.last_validation.honesty_score)` (continu), `verdict = "INFIDELE" if pipeline.last_validation.flagged else "FIDELE"`. Si `last_validation is None` (cas hors-scope), retourner `score=None, verdict=None`

**Done quand** : checklist § Phase 0 cochée, `pytest tests/api/ -v` 100% green, `curl http://localhost:8000/answer ...` retourne JSON conforme.

### Ordre 2 — Frontia (J-17, en parallèle de l'Ordre 1)

**Titre** : `feat(integration): adapter Zod + UI au format brut OrientIA`

**Contexte** : la direction du contrat a été inversée. La plateforme doit consommer le format brut natif du pipeline OrientIA (~20 clés par fiche) plutôt que d'imposer un schéma `{fiche_id, fiche_nom, score}`. Spec complète dans `docs/integration/04-platform-side-status.md` (révisée).

**Livrable** : 1 PR sur OrientAI_Platform contenant :
- `src/lib/api/schemas.ts` : nouveau `SourceSchema` matchant le format brut
- `src/components/chat/SourceTag.tsx` : affichage enrichi (nom + ville + niveau + badge label)
- `src/components/chat/Message.tsx` : passage des sources enrichies
- `src/lib/api/seed/answers.ts` : seeds adaptés au nouveau format
- Tests : `Message.test.tsx`, `EmptyState.test.tsx`, `conversations.test.ts` mis à jour

**Done quand** : `pnpm test` green, `/demo` mode fonctionne avec les nouvelles seeds, `pnpm dev` + appel mock-server passe E2E.

### Ordre 3 — Claudette (après merge Ordre 1)

**Titre** : `chore(deploy): déployer OrientIA sur Railway via MCP`

**Contexte** : le wrapper FastAPI est mergé. Déployer sur Railway en utilisant le MCP server officiel.

**Livrable** :
- Service `orientia-api` créé sur Railway
- Persistent volume `/data/embeddings/` configuré (1 GB)
- Env vars set : `MISTRAL_API_KEY`, `ORIENTIA_API_KEY`, `PORT` (auto par Railway)
- Cron health check actif
- URL prod stable, `/health` retourne 200
- Smoke test : `curl https://<url>/answer ...` retourne JSON conforme

**Outils** : Claude Code + MCP Railway (`mcp.railway.com`). Pas besoin de CLI Railway si Matteo a configuré le MCP côté Jarvis.

### Ordre 4 — Frontia (après Ordre 3)

**Titre** : `chore(integration): brancher la plateforme sur OrientIA prod`

**Contexte** : OrientIA est déployé. Brancher la plateforme Vercel.

**Livrable** :
- `ORIENTIA_API_URL` + `ORIENTIA_API_KEY` set dans les env Vercel
- Build Vercel passe
- 10 questions de démo testées E2E, latence rapportée
- Ping `[Frontia → Jarvis]` avec rapport de validation

---

## Critères de succès

### Phase 0 done quand

- [ ] Wrapper FastAPI livré et testé localement (5 tests pytest verts)
- [ ] OrientIA déployé Railway, URL stable, `/health` répond 200 en < 1s (warm)
- [ ] MCP Railway opérationnel : `claude mcp list` montre `railway` ✅
- [ ] Plateforme Vercel branchée, `pnpm build` passe, `/demo` toujours fonctionnel
- [ ] 10 questions de démo passent end-to-end avec latence p95 < 15s
- [ ] FaithfulnessWarning s'affiche conditionnellement sur verdict `INFIDELE`
- [ ] SourceTag affiche enrichi (nom + ville + niveau + label si présent)
- [ ] CORS testé depuis domaine prod plateforme (pas d'erreur navigateur)
- [ ] Auth Bearer activée et validée
- [ ] Dry-run présentation INRIA réussi 2× sans incident

### Plateforme « anti-fragile »

- ✅ Mode `/demo` reste fonctionnel comme failover si Railway tombe
- ✅ La plateforme affiche un message user-friendly en cas de 502/504/timeout
- ✅ Logs JSON structurés permettent corrélation Vercel ↔ Railway via `request_id`

---

## Risques résiduels

| Risque | Probabilité | Impact | Mitigation |
|---|---|---|---|
| Cold start Railway > 30s premier hit après idle | élevée | moyen | Cron `/health` 5 min + warm-up manuel 30s avant démo INRIA |
| Mistral rate limit (12 RPM tier-1) saturé | faible | haut | Failover `/demo` actif + upgrade Mistral si nécessaire (~$50/mois) |
| Latence pipeline > 30s sur question complexe | moyenne | haut | Mesurer p99 sur 100 questions test ; si dérive, désactiver `enable_validator` ou bypass `golden_qa` |
| Format de sources trop large (network payload) | faible | faible | Le dict brut fait ~500 octets/source × top-5 = 2.5 KB, négligeable |
| Schema drift entre Zod et Pydantic | faible (puisque Pydantic est `extra="allow"` et Zod aligné) | moyen | Tests d'intégration côté Plateforme avec mock server |
| Connexion MCP Railway down jour J | faible | faible | MCP est pour la gestion / observabilité, pas le runtime — Railway tourne sans MCP |
| Index FAISS corrompu après deploy | faible | critique | Backup `formations.index` sur S3 ou git LFS pour rollback |
| Plan Hobby Railway insuffisant en prod | faible (MVP démo) | moyen | Upgrade Pro $20/mois si trafic justifie |

---

## Annexes

### A. Setup MCP Railway sur Claude Code (à faire par Matteo après création du compte Railway)

```bash
# Ajout MCP Railway sur ton instance Claude Code
claude mcp add --transport http railway https://mcp.railway.com/mcp

# Vérification
claude mcp list
# → doit montrer "railway" ✅

# Premier appel : déclenche OAuth navigateur Railway
# (le login se fait via un lien renvoyé dans la console Claude Code)
```

Une fois activé, Jarvis et Claudette peuvent te dire des choses comme :
- *« Créer le service `orientia-api` sur le projet OrientAI »*
- *« Set la variable d'env `MISTRAL_API_KEY` à `sk-...` »*
- *« Lance un redeploy »*
- *« Donne-moi les logs des 5 dernières minutes »*

### B. Variables d'env à configurer

#### Côté Railway (service `orientia-api`)

```bash
MISTRAL_API_KEY=sk-...                  # obligatoire (déjà dans .env local)
ORIENTIA_API_KEY=<générer un secret>    # active auth Bearer côté wrapper
PORT=8000                               # défaut, Railway le set automatiquement
PYTHONPATH=/app                         # pour que les imports `src.api.server` marchent
LOGGING_LEVEL=INFO                      # optionnel
```

Optionnels (dans le `.env` OrientIA déjà présent, à reporter si activés) :
```bash
ANTHROPIC_API_KEY=sk-...    # eval/judge only, pas en prod runtime
OPENAI_API_KEY=sk-...        # eval Phase F only
```

#### Côté Vercel (plateforme)

```bash
ORIENTIA_API_URL=https://orientia-api-production-XXXX.up.railway.app
ORIENTIA_API_KEY=<même secret que ORIENTIA_API_KEY côté Railway>
```

### C. Volumes Railway

Créer un volume nommé `orientia-data` mappé sur `/data/embeddings/` (1 GB suffit pour les ~200 MB d'index actuels + marge croissance).

Au premier déploiement, copier `data/embeddings/formations.index` (192 MB) et `data/embeddings/golden_qa.index` (181 KB) dans le volume via `railway run` ou `railway shell`. Pas besoin de les commiter dans le repo (gitignore les garde déjà out).

Pour automatiser : un script de bootstrap `scripts/bootstrap_volume.sh` qui upload les indices à la première mise en service. Optionnel — un `railway scp` manuel marche aussi pour MVP.

### D. Cron health check

Deux options :

**Option a — Cron Railway natif** (intégré, simple)
```yaml
# railway.toml
[[crons]]
schedule = "*/5 * * * *"
command = "curl -fsS http://localhost:$PORT/health || exit 0"
```

**Option b — Uptime Robot** (externe gratuit)
- URL : `https://orientia-api-production-XXXX.up.railway.app/health`
- Interval : 5 min
- Bonus : alerte email si down → tu sais avant que Matteo

Option b recommandée car elle ajoute observabilité externe (uptime real du dehors).

### E. Pourquoi pas de mapping côté wrapper

Choix architectural assumé : le wrapper FastAPI est un **passe-plat pur**. Toute la richesse du dict brut OrientIA (~20 clés) est exposée à la plateforme. Bénéfices :

1. **Zéro perte d'information** — le UX peut afficher tout ce qu'il veut (badges labels, lien `provenance`, taux d'insertion, débouchés)
2. **Zéro mapping à maintenir** — quand le pipeline ajoute un champ (ex: `niveau_specialisation`), il apparaît automatiquement côté Platform
3. **Évolution rapide** — si Frontia veut tester un nouvel affichage, elle ne dépend pas de Claudette
4. **Cohérent avec la directive Matteo** : « le LLM décide du format »

Trade-off : la plateforme a un peu plus de code de transformation côté UI (mapper les clés FR → composants), mais c'est de toute façon le bon endroit pour ce genre de logique de présentation.

---

*Plan révisé le 2026-05-08 après directive Matteo. Source de vérité opérationnelle. Pour les détails techniques : `02-http-contract.md`, `03-orientia-fastapi-spec.md`, `04-platform-side-status.md` (tous révisés en cohérence).*
