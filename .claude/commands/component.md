---
description: Génère un composant React Server Component (ou Client si interactif) avec types Zod, Tailwind v4, shadcn/ui base si pertinent, test unitaire Vitest + axe-core a11y check
---

# /component — Génération composant frontend

Usage : `/component <NomComposant> <description-court>`

Ex : `/component QuestionInput "input pour poser une question à OrientIA, avec validation Zod et indicateur loading"`

## Process

### 1. Décide Server vs Client Component

- **Server Component** si pas d'interactivité, pas de hook, pas de state, pas de event handler
- **Client Component** si onClick, useState, useEffect, useTransition, etc. (`"use client"` directive en haut)

### 2. Génère le composant dans `src/components/<categorie>/<NomComposant>.tsx`

Structure :
- JSDoc en haut avec snippet d'usage
- Props typées via Zod schema (export pour réutilisation)
- Tailwind v4 classes (mobile-first responsive)
- Si shadcn/ui base existe (`Button`, `Input`, `Dialog`, `Select`, `Card`) → l'étendre via composition
- Sémantique HTML correcte (`<button>` pas `<div onClick>`)
- A11y attributes (rôle, label, focus management)

### 3. Génère le test dans `src/components/<categorie>/<NomComposant>.test.tsx`

- Vitest + Testing Library + `vitest-axe`
- Render basique
- User interactions si Client Component
- axe-core a11y check (zéro violation)

### 4. Output snippet d'usage

Dans le commentaire JSDoc en haut du composant.

### 5. Mention deps shadcn/npm ajoutées

Si `pnpm dlx shadcn@latest add ...` ou `pnpm add ...` nécessaire, le mentionner explicitement avec la commande à lancer + justification (utilité + impact bundle size).

## Garde-fous

- Pas de `<div onClick>` (toujours `<button>`)
- Pas de Tailwind className >100 chars sur un seul élément (extraire en variants `cva` ou composant)
- Pas de props drilling >2 niveaux (utiliser composition `children` ou contexte)
- Pas de `useEffect` pour data fetching (Server Components ou TanStack Query)
- Pas d'override shadcn agressif (préférer CSS variables custom dans `app/globals.css`)

## Si la spec est complexe

Invoquer le sub-agent `frontend-builder` pour ne pas charger le contexte principal Frontia inutilement.

## Exemple d'output attendu

Pour `/component QuestionInput "input pour poser une question à OrientIA"` :

```typescript
/**
 * QuestionInput — Input pour poser une question à OrientIA.
 *
 * Validation Zod min 3 / max 500 chars.
 * Disabled pendant loading (FastAPI call en cours).
 *
 * Usage:
 *   <QuestionInput onSubmit={(q) => mutate(q)} isLoading={isPending} />
 */
"use client"

import { useState } from "react"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

export const QuestionSchema = z.string().min(3).max(500)

interface QuestionInputProps {
  onSubmit: (question: string) => void
  isLoading?: boolean
}

export function QuestionInput({ onSubmit, isLoading = false }: QuestionInputProps) {
  const [value, setValue] = useState("")
  const isValid = QuestionSchema.safeParse(value).success

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (isValid) onSubmit(value)
      }}
      className="flex flex-col gap-3"
    >
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Quelle est ta question d'orientation ?"
        aria-label="Ta question d'orientation"
        disabled={isLoading}
        className="min-h-24 resize-none text-base"
        maxLength={500}
      />
      <Button type="submit" disabled={!isValid || isLoading} className="self-end">
        {isLoading ? "Recherche…" : "Poser ma question"}
      </Button>
    </form>
  )
}
```

Test associé :

```typescript
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "vitest-axe"
import { describe, it, expect, vi } from "vitest"
import { QuestionInput } from "./QuestionInput"

describe("QuestionInput", () => {
  it("submits valid question", async () => {
    const onSubmit = vi.fn()
    render(<QuestionInput onSubmit={onSubmit} />)
    const textarea = screen.getByLabelText(/ta question/i)
    await userEvent.type(textarea, "J'ai raté PASS, kiné encore possible ?")
    await userEvent.click(screen.getByRole("button", { name: /poser/i }))
    expect(onSubmit).toHaveBeenCalledWith("J'ai raté PASS, kiné encore possible ?")
  })

  it("disables submit when invalid (too short)", () => {
    render(<QuestionInput onSubmit={vi.fn()} />)
    expect(screen.getByRole("button")).toBeDisabled()
  })

  it("has no a11y violations", async () => {
    const { container } = render(<QuestionInput onSubmit={vi.fn()} />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
```

**Deps requises** : `pnpm dlx shadcn@latest add textarea button` (composants shadcn de base, ~5kb bundle).
