import { beforeAll, describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import { axe } from "vitest-axe"

import { TooltipProvider } from "@/components/ui/tooltip"

import { TTSButton } from "./TTSButton"

// jsdom n'expose pas window.speechSynthesis ; on stub minimal pour que
// useTextToSpeech retourne supported=true et rende le bouton.
beforeAll(() => {
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      speak: () => {},
      pause: () => {},
      resume: () => {},
      cancel: () => {},
      getVoices: () => [],
      addEventListener: () => {},
      removeEventListener: () => {},
    },
  })
})

describe("TTSButton a11y", () => {
  it("has no a11y violations (idle)", async () => {
    const { container } = render(
      <TooltipProvider delay={0}>
        <TTSButton text="Réponse OrientAI sur les filières kiné après PASS." />
      </TooltipProvider>,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
