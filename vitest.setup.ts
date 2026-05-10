import { expect, vi } from "vitest"
import * as matchers from "vitest-axe/matchers"

expect.extend(matchers)

// jsdom n'implémente pas matchMedia → motion/react bénéficie de
// prefers-reduced-motion = true (animations rendues à leur état final
// instantanément, hydration prévisible pour les tests).
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) => ({
    matches: query.includes("prefers-reduced-motion: reduce"),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }) as MediaQueryList
}

// jsdom n'implémente pas scrollIntoView (utilisé par Conversation pour
// auto-scroller en bas après un nouveau message). Stub silencieux.
if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = vi.fn()
}

declare module "vitest" {
  interface Assertion<T> extends matchers.AxeMatchers {
    toHaveNoViolations(): T
  }
  interface AsymmetricMatchersContaining extends matchers.AxeMatchers {
    toHaveNoViolations(): unknown
  }
}
