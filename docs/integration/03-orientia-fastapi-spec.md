# Spec FastAPI — Wrapper passe-plat OrientIA (révisée)

> **Audience** : Claudette (l'agent qui dev OrientIA dans `~/projets/OrientIA/`).
>
> **Directive Matteo (2026-05-08 PM)** : « Tu ne modifies rien d'OrientIA à part ce qui est nécessaire pour la connexion avec la plateforme. »
>
> Le wrapper FastAPI est un **passe-plat pur** : il sérialise ce que `pipeline.answer()` retourne, **sans aucun mapping créatif**. Pas de `mapping.py`, pas de `fiche_id` synthétique, pas de transformation de score. La plateforme s'adapte au format brut.

## Sommaire

1. [Vue d'ensemble](#vue-densemble)
2. [Modules à créer](#modules-à-créer)
3. [Code complet — `src/api/schemas.py`](#code-complet--srcapischemaspy)
4. [Code complet — `src/api/server.py`](#code-complet--srcapiserverpy)
5. [Tests pytest](#tests-pytest)
6. [Dockerfile + lancement local](#dockerfile--lancement-local)
7. [Checklist de validation](#checklist-de-validation)

---

## Vue d'ensemble

### Ce qui existe déjà côté OrientIA (à NE PAS toucher)

| Élément | Référence |
|---|---|
| Pipeline RAG complet | `src/rag/factory.py`, `src/rag/pipeline.py` |
| Validator | `src/validator/__init__.py` |
| ScopeClassifier | `src/rag/scope_classifier.py` |
| Configuration env | `src/config.py` |
| FastAPI installé | `requirements.lock` (`fastapi==0.135.3`) |
| Skeleton `src/api/` | vide (`__init__.py` seul) |

### Ce qu'il faut créer (et UNIQUEMENT ça)

```
src/api/
├── __init__.py              (déjà existe)
├── schemas.py               ◀ NOUVEAU : 2 BaseModel d'input + healthcheck
└── server.py                ◀ NOUVEAU : app FastAPI passe-plat ~80 lignes

tests/api/
├── __init__.py              ◀ NOUVEAU
├── conftest.py              ◀ NOUVEAU : fixture pipeline mocké + TestClient
└── test_endpoint.py         ◀ NOUVEAU : 4-5 tests

scripts/
└── run_api.sh               ◀ NOUVEAU : uvicorn local

Dockerfile                   ◀ NOUVEAU à la racine d'OrientIA
.dockerignore                ◀ NOUVEAU
```

**Total : ~150 lignes de code (y compris tests + Dockerfile + script).** ~3h30 de dev pour Claudette.

### Ce qu'on n'a PAS le droit de créer

- ❌ `src/api/mapping.py` — pas de mapping, le wrapper est passe-plat
- ❌ `src/api/deps.py` séparé — l'auth Bearer tient en 8 lignes dans `server.py`
- ❌ Modèle Pydantic strict pour `Source` — `dict[str, Any]` ou `BaseModel(extra="allow")`
- ❌ Modification de `src/rag/`, `src/validator/`, `src/prompt/` — interdit par directive
- ❌ Refacto pour exposer un score reranker propre — Phase 1 si nécessaire

---

## Modules à créer

### `src/api/schemas.py`

```python
"""HTTP schemas for OrientIA FastAPI wrapper.

Contract source of truth: OrientAI_Platform/docs/integration/02-http-contract.md
The wrapper is a pure passthrough — sources are returned as raw dicts from the
pipeline, without any mapping or transformation. The platform side adapts.
"""

from __future__ import annotations
from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, Field


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class AnswerRequest(BaseModel):
    # extra="ignore" : tolère le champ `audience` envoyé par la plateforme
    # qui n'est pas consommé par le pipeline en Phase 0.
    model_config = ConfigDict(extra="ignore")

    question: str = Field(min_length=3, max_length=500)
    history: list[HistoryMessage] | None = Field(default=None, max_length=20)


class AnswerResponse(BaseModel):
    # extra="allow" : autorise l'ajout futur de clés sans casser le contrat.
    model_config = ConfigDict(extra="allow")

    answer: str
    sources: list[dict[str, Any]]  # passthrough pur — format natif pipeline
    faithfulness_score: float | None = Field(default=None, ge=0.0, le=1.0)
    faithfulness_verdict: Literal["FIDELE", "INFIDELE"] | None = None
    latency_ms: float = Field(ge=0)


class HealthResponse(BaseModel):
    ok: bool
    service: str = "orientia"
    version: str
    pipeline_loaded: bool
    index_size: int | None = None
    time: str  # ISO 8601


class ErrorResponse(BaseModel):
    error: str
    code: str
    request_id: str | None = None
```

### `src/api/server.py`

```python
"""OrientIA FastAPI HTTP wrapper — pure passthrough bridge.

Contract: ~/projets/OrientAI_Platform/docs/integration/02-http-contract.md
Run locally: ./scripts/run_api.sh
Deploy: Dockerfile → Railway
"""

from __future__ import annotations
import json
import logging
import os
import time
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from mistralai import Mistral

from src.api.schemas import (
    AnswerRequest,
    AnswerResponse,
    ErrorResponse,
    HealthResponse,
)
from src.config import load_config
from src.rag.factory import make_production_pipeline

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

_pipeline = None
_index_size: int | None = None
_VERSION = "v4.1"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load pipeline + index ONCE at startup, share across requests."""
    global _pipeline, _index_size

    logger.info("Loading OrientIA pipeline...")
    cfg = load_config()
    client = Mistral(api_key=cfg.mistral_api_key)

    fiches_path = Path("data/processed/formations.json")
    fiches = json.loads(fiches_path.read_text())
    _index_size = len(fiches)

    pipeline = make_production_pipeline(
        client, fiches,
        enable_validator=True,
        enable_scope_classifier=True,
        enable_strict_v4=True,
        enable_golden_qa=True,
        enable_post_process=True,
    )
    pipeline.load_index_from("data/embeddings/formations.index")

    _pipeline = pipeline
    logger.info(f"Pipeline ready, {_index_size} fiches indexed")
    yield
    logger.info("Shutting down")
    _pipeline = None


app = FastAPI(title="OrientIA API", version=_VERSION, lifespan=lifespan)

# CORS — local dev + prod platform domain
_cors_origins = [
    "http://localhost:3000",
]
if (prod_origin := os.environ.get("PLATFORM_ORIGIN")):
    _cors_origins.append(prod_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


async def verify_bearer(authorization: str | None = Header(default=None)):
    """Bearer auth, optional (active only if ORIENTIA_API_KEY env is set)."""
    expected = os.environ.get("ORIENTIA_API_KEY")
    if not expected:
        return  # auth disabled (dev local)
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer token")
    if authorization.removeprefix("Bearer ") != expected:
        raise HTTPException(status_code=401, detail="Invalid Bearer token")


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorResponse(
            error=str(exc.detail),
            code=getattr(exc, "code", "INTERNAL"),
            request_id=getattr(request.state, "request_id", None),
        ).model_dump(),
    )


@app.get("/health", response_model=HealthResponse)
async def health():
    return HealthResponse(
        ok=_pipeline is not None,
        version=_VERSION,
        pipeline_loaded=_pipeline is not None,
        index_size=_index_size,
        time=datetime.now(timezone.utc).isoformat(),
    )


@app.post(
    "/answer",
    response_model=AnswerResponse,
    dependencies=[Depends(verify_bearer)],
    responses={401: {"model": ErrorResponse}, 422: {"model": ErrorResponse},
               500: {"model": ErrorResponse}, 503: {"model": ErrorResponse}},
)
async def answer(request: AnswerRequest, http_request: Request):
    """Synchronous Q→A endpoint. Pure passthrough wrapper."""
    if _pipeline is None:
        raise HTTPException(status_code=503, detail="Pipeline not loaded")

    request_id = str(uuid.uuid4())
    http_request.state.request_id = request_id

    t0 = time.perf_counter_ns()

    try:
        history_dicts = (
            [m.model_dump() for m in request.history] if request.history else None
        )
        answer_text, sources_raw = _pipeline.answer(
            request.question, history=history_dicts
        )
    except Exception as exc:
        logger.exception(f"Pipeline crash for request {request_id}")
        raise HTTPException(status_code=500, detail=f"Pipeline error: {exc}") from exc

    latency_ms = (time.perf_counter_ns() - t0) / 1_000_000.0

    # Faithfulness : continuous mapping from Validator (D2 actée).
    # ValidatorResult exposes honesty_score (float ∈ [0,1]) + flagged (bool).
    # Note: last_validation is None when ScopeClassifier short-circuits (out_of_scope, urgent).
    score, verdict = None, None
    last_validation = getattr(_pipeline, "last_validation", None)
    if last_validation is not None:
        score = float(last_validation.honesty_score)
        verdict = "INFIDELE" if last_validation.flagged else "FIDELE"

    response = AnswerResponse(
        answer=answer_text,
        sources=sources_raw,  # ← passthrough pur, dict brut tel quel
        faithfulness_score=score,
        faithfulness_verdict=verdict,
        latency_ms=latency_ms,
    )

    logger.info(json.dumps({
        "level": "info",
        "request_id": request_id,
        "route": "/answer",
        "latency_ms": latency_ms,
        "sources_count": len(sources_raw),
        "faithfulness_score": score,
        "question_len": len(request.question),
    }))

    return response
```

**~80 lignes de logique réelle.** C'est tout ce qu'il faut.

---

## Tests pytest

### `tests/api/conftest.py`

```python
"""Shared fixtures for API tests."""

import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock


@pytest.fixture
def mock_pipeline():
    """Pipeline mock with deterministic raw-dict sources."""
    p = MagicMock()
    p.answer.return_value = (
        "Réponse mock pour test.",
        [
            {
                "source": "parcoursup",
                "phase": "initial",
                "nom": "Licence Test",
                "etablissement": "Université Test",
                "ville": "Lyon",
                "region": "Auvergne-Rhône-Alpes",
                "uai": "0691775E",
                "annee": "2024",
                "niveau": "Bac+3",
                "type_diplome": "Licence",
                "statut": "Public",
                "labels": [],
            },
            {
                "source": "onisep",
                "nom": "BUT Test",
                "uai": "0123456X",
                "type_diplome": "BUT",
                "labels": ["SecNumEdu"],
            },
        ],
    )
    validation = MagicMock()
    validation.honesty_score = 0.92
    validation.flagged = False
    p.last_validation = validation
    return p


@pytest.fixture
def client(mock_pipeline, monkeypatch):
    from src.api import server
    monkeypatch.setattr(server, "_pipeline", mock_pipeline)
    monkeypatch.setattr(server, "_index_size", 47193)
    monkeypatch.delenv("ORIENTIA_API_KEY", raising=False)  # disable auth in tests
    return TestClient(server.app)
```

### `tests/api/test_endpoint.py`

```python
"""Tests for POST /answer wrapper."""


def test_health_responds_ok(client):
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["ok"] is True
    assert body["pipeline_loaded"] is True
    assert body["index_size"] == 47193


def test_answer_passes_through_raw_sources(client):
    """The wrapper MUST NOT mutate the source dicts. Plateforme adapts."""
    r = client.post("/answer", json={"question": "Je suis en terminale."})
    assert r.status_code == 200
    body = r.json()

    assert body["answer"] == "Réponse mock pour test."
    assert body["faithfulness_verdict"] == "FIDELE"
    assert body["faithfulness_score"] == 1.0
    assert body["latency_ms"] >= 0

    # Critical: raw dict format, no fiche_id/fiche_nom synthesis
    assert len(body["sources"]) == 2
    s0 = body["sources"][0]
    assert s0["nom"] == "Licence Test"
    assert s0["ville"] == "Lyon"
    assert s0["uai"] == "0691775E"
    assert s0["type_diplome"] == "Licence"
    # No invented fields
    assert "fiche_id" not in s0
    assert "fiche_nom" not in s0
    assert "score" not in s0


def test_answer_with_history(client, mock_pipeline):
    r = client.post("/answer", json={
        "question": "Tour 2",
        "history": [
            {"role": "user", "content": "Tour 1"},
            {"role": "assistant", "content": "Réponse 1"},
        ],
    })
    assert r.status_code == 200
    args, kwargs = mock_pipeline.answer.call_args
    assert kwargs["history"] == [
        {"role": "user", "content": "Tour 1"},
        {"role": "assistant", "content": "Réponse 1"},
    ]


def test_answer_rejects_short_question(client):
    r = client.post("/answer", json={"question": "ok"})
    assert r.status_code == 422


def test_answer_rejects_long_question(client):
    r = client.post("/answer", json={"question": "x" * 501})
    assert r.status_code == 422


def test_answer_ignores_audience_field(client):
    """audience is sent by platform but ignored Phase 0 (extra='ignore')."""
    r = client.post("/answer", json={
        "question": "Test audience",
        "audience": "lyceen",
    })
    assert r.status_code == 200


def test_answer_pipeline_crash_returns_500(client, mock_pipeline):
    mock_pipeline.answer.side_effect = RuntimeError("boom")
    r = client.post("/answer", json={"question": "Test crash"})
    assert r.status_code == 500


def test_auth_bearer_required_when_env_set(client, monkeypatch):
    monkeypatch.setenv("ORIENTIA_API_KEY", "secret-test")

    r = client.post("/answer", json={"question": "Test"})
    assert r.status_code == 401

    r2 = client.post(
        "/answer",
        json={"question": "Test"},
        headers={"Authorization": "Bearer secret-test"},
    )
    assert r2.status_code == 200
```

---

## Dockerfile + lancement local

### `Dockerfile` (racine OrientIA)

```dockerfile
# Python 3.12 slim — léger, suffit pour CPU-only FAISS
FROM python:3.12-slim

WORKDIR /app

# Install OS deps for FAISS / numpy / pandas
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Python deps
COPY requirements.lock .
RUN pip install --no-cache-dir -r requirements.lock

# App code
COPY src/ ./src/
COPY data/processed/formations.json ./data/processed/formations.json
# Note: data/embeddings/ is mounted from a Railway persistent volume at runtime
# Don't COPY it into the image (192 MB → bloated image, slow CI)

# Railway provides $PORT
EXPOSE 8000
ENV PYTHONPATH=/app

CMD ["sh", "-c", "uvicorn src.api.server:app --host 0.0.0.0 --port ${PORT:-8000}"]
```

### `.dockerignore`

```
.venv/
.git/
__pycache__/
*.pyc
.pytest_cache/
data/raw/
data/embeddings/
results/
experiments/
logs/
.env
*.md
docs/
_archive_rewrite_phase3v2_pre_pivot/
```

### `scripts/run_api.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
source .venv/bin/activate

[ -f .env ] && export $(grep -v '^#' .env | xargs)

PORT="${PORT:-8000}"

echo "Starting OrientIA API on port $PORT (auth $([ -n "${ORIENTIA_API_KEY:-}" ] && echo 'enabled' || echo 'disabled'))"
exec uvicorn src.api.server:app --host 0.0.0.0 --port "$PORT" --reload
```

```bash
chmod +x scripts/run_api.sh
```

### Lancement

```bash
cd ~/projets/OrientIA
source .venv/bin/activate

# Test local
./scripts/run_api.sh

# Dans un autre terminal :
curl http://localhost:8000/health
curl -X POST http://localhost:8000/answer \
    -H "Content-Type: application/json" \
    -d '{"question": "Je suis en terminale ES à Lyon..."}'
```

---

## Checklist de validation

Pour Claudette à cocher dans l'ordre :

### Local

- [ ] `src/api/schemas.py` créé, mirror minimaliste
- [ ] `src/api/server.py` créé, ~80 lignes de logique réelle
- [ ] `pytest tests/api/ -v` ≥ 8 tests verts
- [ ] `./scripts/run_api.sh` lance le serveur, logs montrent « Pipeline ready, 47193 fiches indexed »
- [ ] `curl http://localhost:8000/health` → `{"ok": true, ...}`
- [ ] `curl http://localhost:8000/answer` avec une question simple → JSON conforme
- [ ] Vérifier que `sources[0]` contient bien le format brut (pas de `fiche_id`)
- [ ] Tester multi-tour : `history` bien transmis au pipeline
- [ ] Tester rejet 422 sur question 2 chars
- [ ] Tester rejet 401 quand `ORIENTIA_API_KEY` set sans Bearer

### Docker

- [ ] `docker build -t orientia-api .` réussit
- [ ] `docker run -p 8000:8000 -e MISTRAL_API_KEY=$MISTRAL_API_KEY ...` démarre OK
- [ ] `/health` répond depuis le container
- [ ] L'image fait < 1.5 GB (sinon vérifier `.dockerignore`)

### Railway (après merge PR — Ordre 3)

- [ ] Service créé, déployé
- [ ] Persistent volume `/app/data/embeddings/` monté avec `formations.index` uploadé
- [ ] Env vars set : `MISTRAL_API_KEY`, `ORIENTIA_API_KEY`, `PLATFORM_ORIGIN=https://<vercel>`
- [ ] Public URL accessible : `https://orientia-api-production-XXXX.up.railway.app/health` → 200
- [ ] Cron health check actif (Railway native ou Uptime Robot)
- [ ] Latence p50 < 12s sur 5 questions test depuis le wrapper prod

### Critère de done global

> Un curl depuis n'importe où sur internet vers `https://<railway-url>/answer` avec le bon Bearer token retourne une réponse JSON conforme au contrat en moins de 15s p95, et la plateforme Vercel branchée affiche correctement le résultat.

---

*Spec révisée 2026-05-08. Direction du contrat : OrientIA décide. Wrapper : passe-plat. Pour le contrat : `02-http-contract.md`. Pour le plan complet : `05-integration-plan.md`.*
