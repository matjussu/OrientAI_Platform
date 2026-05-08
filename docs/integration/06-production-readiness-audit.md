# Audit production-readiness — OrientAI Platform & API

> Audit réalisé le **2026-05-08** après déploiement E2E complet (Vercel + Railway + bridge fonctionnel). Cible visée : recevoir ~100 utilisateurs sur les semaines à venir, jury INRIA inclus.
>
> Verdict global : **Solide pour 100 utilisateurs étalés (≈14/jour).** Risque sur pic concurrent simultané (jury INRIA en live, démo broadcastée). Recommandations P0/P1/P2 ci-dessous.

## Sommaire

1. [Score global](#score-global)
2. [Sécurité](#sécurité)
3. [Déploiement & infra](#déploiement--infra)
4. [Branchement LLM & robustesse](#branchement-llm--robustesse)
5. [Capacité 100 utilisateurs](#capacité-100-utilisateurs)
6. [Plan d'action](#plan-daction)

---

## Score global

| Axe | Note | Verdict 1 ligne |
|---|---|---|
| **Sécurité** | 8/10 | Bearer + CORS strict + rate-limit + sanitization + no-PII logs. Manque : rotation procedure, monitoring intrusion |
| **Déploiement** | 7/10 | Reproductible via PR sur main, mais le tarball minimal `--path-as-root` reste manuel. Pas de CI/CD automatique |
| **Branchement LLM** | 9/10 | Schema Zod défensif, passthrough format brut, faithfulness continu, mode `/demo` failover anti-fragile |
| **Scaling 100 users** | 6/10 | OK étalé, faible en pic concurrent. Single worker = file d'attente sérialisée |

---

## Sécurité

### Côté wrapper FastAPI (Railway prod)

| Mesure | État | Détail |
|---|---|---|
| **Bearer token** | ✅ | `ORIENTIA_API_KEY` 64 chars (généré via `openssl rand -hex 32`), comparaison `hmac.compare_digest` (timing-safe) |
| **CORS strict** | ✅ | `ENV=prod` → `allow_origins=[PLATFORM_ORIGIN]` uniquement (`https://orientai-platform.vercel.app`). Aucun wildcard. Testé : un `Origin: https://evil.example.com` est rejeté |
| **Rate limit** | ✅ | Inline 10 req/60s par IP, fenêtre glissante deque. Validé : 10 reqs OK + 11ᵉ → 429 `RATE_LIMITED` |
| **Sanitization input** | ✅ | Refus regex prompt-injection grossier (`ignore previous instructions`, etc.) → 400 `INVALID_QUESTION`. Strip control tokens Mistral (`[INST]`, `<s>`, `<<SYS>>`) |
| **History capé à 6** | ✅ | Pydantic `max_length=6` (vs 20 côté plateforme — surface réduite contre injection multi-tour) |
| **Pydantic `extra="ignore"`** | ✅ | Tolère silencieusement des champs futurs (ex: `audience`) sans crash |
| **Logs JSON sans PII** | ✅ | Jamais la `question` ni `history` loggée. Loggue uniquement `question_len`, `history_len`, `latency_ms`, `sources_count`, `honesty_score`, `flagged`, `request_id` |
| **Single worker** | ✅ | `--workers 1` imposé pour éviter race-condition sur `_pipeline.last_validation` global |

### Côté plateforme (Vercel prod)

| Mesure | État | Détail |
|---|---|---|
| **`ORIENTIA_API_KEY` server-side** | ✅ | Lu uniquement dans le route handler Hono (`route.ts:64`). Jamais exposé au client navigateur |
| **HTTPS forced** | ✅ | Vercel impose HTTPS sur le domaine `*.vercel.app` |
| **Erreurs user-friendly** | ✅ | `OrientiaUnavailableError` / `Timeout` / `ContractDrift` → messages français propres, jamais de stacktrace |
| **Mode `/demo` failover** | ✅ | Page démo seedée fonctionne même si Railway tombe (anti-fragile pour jury INRIA) |
| **HSTS / cookies sécurité** | ⚠️ | Vercel applique HSTS par défaut. Pas de cookies sensibles côté plateforme (guest mode). OK MVP |

### Gaps & risques résiduels

| Gap | Sévérité | Pourquoi ça compte |
|---|---|---|
| **Pas de monitoring intrusion** | P1 | Si la clé `ORIENTIA_API_KEY` fuite, on ne le saura qu'avec un pic facturation Mistral. Sentry / Datadog manquant |
| **Pas de procédure rotation token** | P1 | Si fuite : il faut savoir tourner la clé en < 5 min sans interruption (set Railway env → set Vercel env → redeploy Vercel). Pas testé |
| **Rate limit in-memory** | P2 | Reset au restart container. Pour multi-instance Railway prod : besoin Redis (Upstash gratuit) |
| **`provenance` URL non whitelistée** | P2 | Le SourceTag affiche un lien `target="_blank"` sur l'URL retournée par OrientIA. Si une fiche corpus est polluée avec une URL malveillante (peu probable, corpus FR officiels), le lien clickable pourrait être un risque XSS. `rel="noopener noreferrer"` mitige déjà |
| **DDoS L7 sur `/api/v1/ask`** | P2 | Vercel n'a pas de WAF activé. Une attaque coordonnée peut saturer Mistral RPM (12/min) → degraded mode pour les vrais users. Mitigation : Vercel Firewall + Cloudflare en amont (post-INRIA) |

---

## Déploiement & infra

### Architecture actuelle

```
                ┌──────────────────────────────────────────────┐
                │  Lycéen (75% mobile, 25% desktop)            │
                └────────────────────┬─────────────────────────┘
                                     │ HTTPS
                                     ▼
       ┌─────────────────────────────────────────────────────┐
       │  Vercel — orientai-platform.vercel.app              │
       │  - Next.js 16 (Turbopack)                            │
       │  - Hono route handler /api/v1/ask                    │
       │  - GitHub auto-deploy on push to main                │
       │  - Env: ORIENTIA_API_URL + ORIENTIA_API_KEY (encrypted)│
       │  - HTTPS, HSTS, CDN edge auto                        │
       └────────────────────┬────────────────────────────────┘
                            │ HTTPS POST + Bearer
                            ▼
       ┌─────────────────────────────────────────────────────┐
       │  Railway — orientia-api-production.up.railway.app   │
       │  - FastAPI wrapper (Python 3.12, uvicorn --workers 1)│
       │  - Persistent volume `/app/data/embeddings/` (1 GB)  │
       │    └─ formations.index (185 MB) bootstrappé via SSH  │
       │  - Image Docker ~600 MB (formations.json embarqué)   │
       │  - 12 env vars (Mistral + Anthropic + ONISEP + etc.) │
       │  - DEGRADED mode si index manquant (pas de crash-loop)│
       └────────────────────┬────────────────────────────────┘
                            │ HTTPS
                            ▼
       ┌─────────────────────────────────────────────────────┐
       │  Mistral API (api.mistral.ai)                        │
       │  - mistral-medium-latest (génération)                │
       │  - mistral-embed-1024 (retrieval queries)            │
       │  - Tier-1 : 12 RPM (rate-limit Cluster-wide)         │
       └─────────────────────────────────────────────────────┘
```

### Reproductibilité

| Aspect | État | Notes |
|---|---|---|
| **OrientAI_Platform** | ✅ Auto | Push sur `main` → Vercel auto-deploy via GitHub integration. PRs reviewables via PR Vercel preview |
| **OrientIA wrapper** | ⚠️ Manuel | Le `railway up` se fait depuis local (avec ou sans `--path-as-root <tmpdir>`). Pas d'auto-deploy GitHub → Railway configuré |
| **Bootstrap volume** | ⚠️ One-shot manuel | `cat formations.index \| railway ssh ... 'cat > ...'` à refaire si volume supprimé |
| **Rollback Railway** | ✅ Disponible | Dashboard Railway garde N déploiements, rollback en 30s. À tester avant J-1 |
| **Rollback Vercel** | ✅ Auto | Bouton "Rollback" sur le dashboard Vercel par deployment |
| **Secrets** | ✅ | `.env` gitignored ; tokens Railway/Vercel persistés dans `.env` machine-local uniquement |
| **CI/CD tests** | ⚠️ Manquant | Pas de GitHub Action qui lance pytest/vitest sur PR. Risque de régression silencieuse |

### Gaps & risques résiduels

| Gap | Sévérité | Mitigation |
|---|---|---|
| **Pas de GitHub Action CI** | P1 | Risque : un PR avec tests rouges peut être mergé sans s'en rendre compte. Action : ajouter `.github/workflows/test.yml` qui lance `pnpm test` + `pytest tests/api/` sur chaque PR |
| **Volume bootstrap manuel** | P1 | Si Railway supprime le volume (rare mais arrive sur changement de plan), faut refaire le SSH upload. Action : script `scripts/bootstrap_railway_volume.sh` qui automatise le pipe |
| **Pas de UptimeRobot** | P0 (avant démo INRIA) | Sans warmup : 1ère hit après 30 min idle = cold start lifespan ~10-15s. UptimeRobot gratuit pingue `/health` toutes les 5 min pour garder le worker chaud |
| **Pas de Sentry** | P2 | Erreurs runtime côté Vercel/Railway visibles uniquement via logs. Pour 100 users/semaine : nice to have |
| **Pas de domaine custom** | P2 | URL Vercel `*.vercel.app` est OK pour MVP/INRIA. Domaine `orientai.fr` à acheter post-INRIA si product-market fit confirmé |

---

## Branchement LLM & robustesse

### Pipeline RAG (côté OrientIA)

| Couche | État | Notes |
|---|---|---|
| **Mistral Medium génération** | ✅ Live | Latence p50 ~5s, p95 ~7s sur question solo |
| **FAISS index 47k fiches** | ✅ Volume Railway | 185 MB, mmap au boot |
| **Reranker label-aware** | ✅ Defaults stables | SecNumEdu ×1.5, CTI ×1.3, etc. |
| **BM25 lexical fusion** | ✅ Warmup au lifespan | Ajout Matteo : `pipeline._retrieve_with_bm25("orientation", k=1)` au boot |
| **MMR diversification** | ✅ λ adaptatif selon intent (8 classes regex) |
| **ScopeClassifier** | ✅ Hors-scope court-circuite à 901 ms |
| **Validator (honesty_score continu)** | ✅ `[0, 1]` exposé, pas binaire |
| **v4.1 strict ≤250 mots** | ✅ Active par défaut |

### Contrat HTTP (résilience)

- **Schema Zod défensif** : seul `source.source` strict, tout le reste polymorphe (`unknown` + passthrough). Le pipeline OrientIA peut **ajouter / changer N'IMPORTE QUEL champ** sans casser la plateforme. Plus de risque de CONTRACT_DRIFT.
- **Faithfulness `null` toléré** : cas hors-scope où `last_validation = None` → le composant `FaithfulnessWarning` ne s'affiche simplement pas (pas de crash).
- **Latence p95 6.7s** sur 5 questions canon (preflight INRIA), sous SLO 15s.

### Robustesse contre les variations corpus

| Variation observée | Impact | Mitigation |
|---|---|---|
| `nom` absent (corpora `mesri_parcours_*`, `inserjeunes_lycee_pro`) | Affichage chip vide | `getSourceDisplayName` fallback sur `intitule` → `libelle_formation` → libellé corpus humain (`"Stat MESRI — Parcours licence"`) |
| `annee` parfois `number` (rncp_blocs : 2024) | Zod fail | Schema défensif `unknown` |
| `provenance` parfois objet `{date, source}` | Zod fail + lien cassé | Schema défensif + `typeof === "string"` guard avant `new URL()` |
| `debouches[]` items objets vs strings | Affichage cassé | Normalisation `obj.metier ?? obj.label ?? obj.nom ?? obj.intitule` |
| `niveau` parfois `null` (CFA) | OK | Géré dès le départ via `.nullable().optional()` |
| Champs futurs ajoutés par OrientIA | OK silencieux | `passthrough()` Zod + `extra="allow"` Pydantic |

---

## Capacité 100 utilisateurs

### Tests réalisés

**Test 1 — Solo 5 questions canon** (preflight INRIA) :
```
p50 = 5.1s
p95 = 6.7s     ← sous SLO 15s ✅
```

**Test 2 — Concurrent 5 questions parallèles** :
```
1ère question:  13.8s
2ᵉ:             18.4s
3ᵉ:             21.4s
4ᵉ:             26.2s
5ᵉ:             timeout 30s
                ↑ single worker = file d'attente sérialisée
```

**Test 3 — Rate limit** :
```
Reqs 1-10 :  HTTP 200 ✅
Req 11-12 :  HTTP 429 RATE_LIMITED ✅ (protection Mistral key)
```

### Verdict scaling

#### ✅ OK pour 100 utilisateurs **étalés**
- 100 personnes / 7 jours ≈ **14 questions/jour** ≈ **0,6 question/heure**
- Latence individuelle ressentie ≈ 5-7s ✅
- Mistral 12 RPM jamais saturé
- Rate limit 10/60s jamais déclenché
- **Mode actuel = solide pour utilisation organique**

#### ⚠️ Limite : pic concurrent simultané (jury INRIA en live, démo broadcast)
- Si 5+ jurés posent des questions exactement en même temps :
  - Single worker uvicorn → file d'attente sérialisée
  - 5ᵉ question = timeout 30s côté Vercel `OrientiaTimeoutError`
- Si 12+ utilisateurs/min → rate limit Mistral cluster-wide → 429s

### Recommandations scaling (P0 → P2)

| Priorité | Action | Effort | Bénéfice |
|---|---|---|---|
| **P0** | UptimeRobot `/health` toutes les 5 min | 5 min setup gratuit | Pas de cold start jour J INRIA |
| **P0** | Warm-up manuel 1 min avant démo INRIA | 1 commande curl | 1ère réponse jury en 5s pas 15s |
| **P1** | Garder `/demo` mode visible si Railway down | déjà fait | Anti-fragile, démo continue |
| **P1** | Augmenter Mistral à tier-2 (RPM 60+) | upgrade compte Mistral | Encaisse pic concurrent |
| **P2** | Multi-worker via Redis state shared | 3-4h refacto | Encaisse 5+ users simul. Inutile si trafic étalé |
| **P2** | Cache LRU sur questions canon (réponses identiques re-served) | 1h | Réduit Mistral burn pour questions FAQ |
| **P2** | Vercel Firewall + Cloudflare en amont | setup + DNS | Anti-DDoS L7 |

---

## Plan d'action

### Avant la démo INRIA (J-1)

- [ ] **UptimeRobot** : créer un compte gratuit, configurer ping `/health` 5 min interval (pas seulement Railway URL, aussi `/api/v1/ask` health côté Vercel)
- [ ] **Warm-up cron** : alternative à UptimeRobot, un cron Vercel ou Railway cron qui pingue `/health` toutes les 5 min
- [ ] **Tester rollback Vercel + Railway** une fois pour vérifier la procédure (~5 min, à faire en preview)
- [ ] **Vidéo backup 30s** de la démo qui marche, hébergée localement → si wifi INRIA pète le jour J, on projette la vidéo + commentaire
- [ ] **5 questions de démo répétées** en répét au moins 2× (latence connue, pas de surprise)

### Court terme (semaines après INRIA)

- [ ] **GitHub Action CI** : `.github/workflows/test.yml` qui lance pytest + vitest sur chaque PR. Empêche régression silencieuse
- [ ] **Sentry** sur les deux projets (gratuit jusqu'à 5k events/mois)
- [ ] **Procédure rotation `ORIENTIA_API_KEY`** documentée dans `docs/integration/` + testée 1×
- [ ] **Script `scripts/bootstrap_railway_volume.sh`** pour ré-uploader `formations.index` automatiquement si volume Railway perdu

### Si traffic > 30 questions/jour soutenu

- [ ] **Mistral tier-2** (60 RPM) → ~$50-100/mois selon volume
- [ ] **Multi-worker uvicorn** + Redis (Upstash gratuit) pour state partagé
- [ ] **Domain custom** `orientai.fr` ou similaire (~$15/an)
- [ ] **Cloudflare WAF** en amont (DDoS L7 + cache statique)

---

*Audit production-readiness 2026-05-08 par Claudette en mode SOLO_INTEGRATOR. Ce doc est un instantané — re-runner les tests de charge et le preflight avant chaque évolution majeure de capacité.*
