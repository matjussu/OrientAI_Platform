import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "vitest-axe"

import { QuestionInput } from "./QuestionInput"

describe("QuestionInput", () => {
  it("disables submit when input is too short", () => {
    render(<QuestionInput onSubmit={vi.fn()} />)
    const button = screen.getByRole("button", { name: /poser ma question/i }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it("submits trimmed valid question", async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<QuestionInput onSubmit={onSubmit} />)

    const textarea = screen.getByLabelText(/question d'orientation/i)
    await user.type(textarea, "  PASS raté, kiné encore possible ?  ")
    await user.click(screen.getByRole("button", { name: /poser ma question/i }))

    expect(onSubmit).toHaveBeenCalledWith("PASS raté, kiné encore possible ?")
  })

  it("disables submit while loading", () => {
    render(<QuestionInput onSubmit={vi.fn()} isLoading initialValue="Question valide pour test" />)
    const button = screen.getByRole("button", { name: /orientia réfléchit/i }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it("flags invalid state via aria-invalid when partial input", async () => {
    const user = userEvent.setup()
    render(<QuestionInput onSubmit={vi.fn()} />)
    const textarea = screen.getByLabelText(/question d'orientation/i) as HTMLTextAreaElement
    await user.type(textarea, "ab")
    expect(textarea.getAttribute("aria-invalid")).toBe("true")
  })

  it("has no a11y violations (idle state)", async () => {
    const { container } = render(<QuestionInput onSubmit={vi.fn()} />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it("has no a11y violations (loading state with valid content)", async () => {
    const { container } = render(
      <QuestionInput
        onSubmit={vi.fn()}
        isLoading
        initialValue="Comment choisir entre PASS et L.AS ?"
      />,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
