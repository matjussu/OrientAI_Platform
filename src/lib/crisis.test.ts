import { describe, expect, it } from "vitest"

import { isCrisisMessage, linkifyCrisisPhoneNumbers } from "./crisis"

// Réplique du texte de crise backend (src/rag/scope_classifier.py URGENT_RESPONSE,
// version post-fix 3018 du 2026-07-15).
const URGENT_RESPONSE = `Je perçois dans ton message une **détresse importante**. Avant tout, ta sécurité et ton bien-être passent avant les questions d'orientation.

**Numéros d'écoute gratuits et anonymes** :

- **3114** — Numéro national de **prévention du suicide** (24h/24, gratuit, confidentiel, professionnels formés)
- **3919** — Violences faites aux femmes (24h/24, gratuit, anonyme)
- **119** — Enfance en danger / maltraitance (24h/24)
- **3018** — Harcèlement scolaire et cyberharcèlement (7j/7, 9h-23h)
- **09 72 39 40 50** — SOS Amitié, écoute généraliste (anxiété, isolement, 24h/24)
- **15** — SAMU si urgence vitale immédiate`

// Version encore déployée en prod (avant le fix 3018) : la détection doit
// marcher sur les deux.
const URGENT_RESPONSE_LEGACY = `Je perçois dans ton message une **détresse importante**.

- **3114** — Numéro national de **prévention du suicide**
- **30 18** — SOS Amitié, écoute généraliste (anxiété, isolement)`

describe("isCrisisMessage", () => {
  it("détecte la réponse de crise actuelle", () => {
    expect(isCrisisMessage(URGENT_RESPONSE)).toBe(true)
  })

  it("détecte la réponse de crise legacy (pré-fix 3018)", () => {
    expect(isCrisisMessage(URGENT_RESPONSE_LEGACY)).toBe(true)
  })

  it("ne détecte pas une réponse d'orientation normale", () => {
    expect(
      isCrisisMessage(
        "Pour devenir infirmier, la voie principale est l'IFSI via Parcoursup.",
      ),
    ).toBe(false)
  })

  it("ne détecte pas une réponse qui mentionne 3114 hors contexte détresse", () => {
    expect(isCrisisMessage("La formation coûte 3114 euros par an.")).toBe(false)
  })
})

describe("linkifyCrisisPhoneNumbers", () => {
  it("linkifie les numéros courts nationaux en tel:", () => {
    const out = linkifyCrisisPhoneNumbers(URGENT_RESPONSE)
    expect(out).toContain("[3114](tel:3114)")
    expect(out).toContain("[3919](tel:3919)")
    expect(out).toContain("[119](tel:119)")
    expect(out).toContain("[3018](tel:3018)")
    expect(out).toContain("[15](tel:15)")
  })

  it("linkifie le numéro long SOS Amitié sans les espaces dans le tel:", () => {
    const out = linkifyCrisisPhoneNumbers(URGENT_RESPONSE)
    expect(out).toContain("[09 72 39 40 50](tel:0972394050)")
  })

  it("linkifie le 30 18 legacy avec espace", () => {
    const out = linkifyCrisisPhoneNumbers(URGENT_RESPONSE_LEGACY)
    expect(out).toContain("[30 18](tel:3018)")
  })
})
