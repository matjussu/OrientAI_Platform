import { expect } from "vitest"
import * as matchers from "vitest-axe/matchers"

expect.extend(matchers)

declare module "vitest" {
  interface Assertion<T> extends matchers.AxeMatchers {
    toHaveNoViolations(): T
  }
  interface AsymmetricMatchersContaining extends matchers.AxeMatchers {
    toHaveNoViolations(): unknown
  }
}
