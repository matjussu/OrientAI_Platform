import type { ReactNode } from "react"
import { render, type RenderResult } from "@testing-library/react"

import { TooltipProvider } from "@/components/ui/tooltip"
import { ConversationsProvider } from "@/contexts/conversations-context"
import { ProfileProvider } from "@/contexts/profile-context"

/**
 * Harness commun pour les tests `*.a11y.test.tsx` — encapsule les providers
 * dont la moitié de l'app dépend (profil, conversations, tooltip Base UI).
 * Évite de dupliquer 10 wrappers dans chaque suite a11y.
 *
 * Si un composant n'a besoin d'aucun provider, utilise `render` directement.
 */
export function renderWithProviders(ui: ReactNode): RenderResult {
  return render(
    <ProfileProvider>
      <ConversationsProvider>
        <TooltipProvider delay={0}>{ui}</TooltipProvider>
      </ConversationsProvider>
    </ProfileProvider>,
  )
}
