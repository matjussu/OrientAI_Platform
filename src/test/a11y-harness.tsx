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

/**
 * Gardes de focus de Base UI : sous Safari, la bibliothèque leur donne role="button" sans nom, pour VoiceOver ;
 * ailleurs, aria-hidden (node_modules/@base-ui/react/esm/utils/FocusGuard.js, v1.4.1). jsdom se déclare Safari
 * (navigator.vendor = « Apple Computer, Inc. », relevé le 02/10/2026). On les remet dans l'état non-Safari, celui
 * de Chromium, et elles seules, avant axe ; le verify-kit rejoue axe dans un vrai Chromium, sans retouche.
 * Rend le nombre de gardes touchées : un test qui ouvre un dialogue doit en trouver au moins une.
 */
export function gardesBaseUIHorsSafari(): number {
  const gardes = document.querySelectorAll("[data-base-ui-focus-guard]")
  gardes.forEach((g) => {
    g.removeAttribute("role")
    g.setAttribute("aria-hidden", "true")
  })
  return gardes.length
}
