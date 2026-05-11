# OrientAI Platform

> A web platform that helps high school and university students explore their post-secondary academic and career options through a conversational AI grounded in verified official sources — Parcoursup, ONISEP, RNCP, APEC, Métiers.

🌐 **Live**: [orientai-platform.fr](https://orientai-platform.fr)

---

## Why this project

This project is our submission to the **INRIA AI Grand Challenge 2026**, a competition organised by [INRIA](https://www.inria.fr/) (French National Institute for Research in Digital Science and Technology). Final delivery: May 25, 2026.

The starting observation: general-purpose AI tools (ChatGPT, Mistral chat, etc.) **frequently hallucinate when it comes to French academic and career guidance**. They confuse BUT and DUT degrees, cite long-closed schools as active, fabricate RNCP codes, and invent Parcoursup statistics. For a student discovering the French higher-education system, those errors are not harmless.

Our answer: a **RAG anti-hallucination pipeline** backed by **55,606 official records** (Parcoursup + ONISEP + RNCP + APEC + Métiers), with source citations visible to the user, and a "graceful fallback" mechanism — when the model is not confident, it says so rather than making things up.

## What the platform does

- **Guidance conversation** — ask your questions ("what is a BUT degree?", "difference between *classes préparatoires* and law school?", "which careers are accessible with a STMG track?") and get an answer tailored to the request (short reply, comparison, detailed fact sheet).
- **Visible sources** — every answer cites its source records, with direct links to Parcoursup, ONISEP, or other official providers. When the AI does not know, it says so and offers a human alternative.
- **Parcoursup calendar** — key procedures and deadlines of the academic year, presented as an editorial timeline.
- **Counsellor appointment booking** — inline booking with a summary of the AI conversation forwarded to the counsellor (only with explicit user consent, anonymised).
- **Native accessibility** — RGAA 4.1 / WCAG 2.2 AA compliant, axe-core a11y gate on every CI pull request. FALC (Easy-to-Read), text-to-speech, and dyslexia mode on the roadmap.

## Vision

|  |  |
|---|---|
| **Target audience** | High school and university students in academic transition (75% mobile-first) |
| **Differentiation** | Anti-hallucination through RAG · visible sources · supportive, non-paternalistic tone |
| **Privacy** | Strict GDPR compliance · no tracking of minors · minimal conversation retention |
| **Accessibility** | RGAA 4.1 mandatory · roadmap: FALC, text-to-speech, OpenDyslexic font option |

**Tagline**: *"Humans at the center, technology as a compass."*

## Architecture

```
[Student · 75% mobile traffic]
      ↓
[Next.js 16 App Router platform]   ← shadcn/ui · Tailwind v4 · Marianne typeface
      ↓ Type-safe Hono bridge (Zod validation)
[FastAPI OrientIA backend]         ← RAG pipeline · Mistral · anti-hallucination judge
      ↓
[55,606 records: Parcoursup · ONISEP · RNCP · APEC · Métiers]
```

## Project status

🟡 **Beta** — INRIA submission on May 25, 2026, with progressive public rollout afterwards.

Small team (two students), strong emphasis on transparency: the methodological rigour expected by the INRIA AI Grand Challenge (anti-hallucination, traceability, accessibility) is the angle we defend — more than a race for features. We document our limitations before our promises.

## Documentation

- [`docs/vision-design-ux.md`](./docs/vision-design-ux.md) — visual identity and UX principles
- [`docs/integration/`](./docs/integration/) — state of the art, HTTP contract, FastAPI spec, integration plan, production-readiness audit
- [`docs/ux-audits/`](./docs/ux-audits/) — internal heuristic UX audits
- [`docs/accessibility-plan-2026-05-04.md`](./docs/accessibility-plan-2026-05-04.md) — detailed RGAA 4.1 plan

## Stack

Next.js 16 · React 19 · TypeScript strict · Tailwind CSS v4 · shadcn/ui · Hono · Zod · Vitest + Playwright + axe-core · Vercel · self-hosted Marianne typeface (French government).

## Contact

[matteolepietre@gmail.com](mailto:matteolepietre@gmail.com)
