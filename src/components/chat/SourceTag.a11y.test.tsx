import { describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import { axe } from "vitest-axe"

import { TooltipProvider } from "@/components/ui/tooltip"
import type { Source } from "@/lib/api/schemas"

import { SourceTag } from "./SourceTag"

const source: Source = {
  source: "parcoursup",
  nom: "PASS",
  etablissement: "Université Paris Cité",
  ville: "Paris",
  region: "Île-de-France",
  uai: "0751723M",
  niveau: "Bac+1",
  type_diplome: "PASS",
  statut: "Public",
  labels: [],
}

describe("SourceTag a11y", () => {
  it("has no a11y violations", async () => {
    const { container } = render(
      <TooltipProvider delay={0}>
        <SourceTag source={source} index={0} />
      </TooltipProvider>,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
