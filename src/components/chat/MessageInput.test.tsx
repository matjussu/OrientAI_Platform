import { useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "vitest-axe"

import { MessageInput } from "./MessageInput"

function ControlledHarness({
  initial = "",
  onSubmit = vi.fn(),
  isLoading = false,
}: {
  initial?: string
  onSubmit?: (value: string) => void
  isLoading?: boolean
}) {
  const [value, setValue] = useState(initial)
  return (
    <MessageInput
      value={value}
      onValueChange={setValue}
      onSubmit={onSubmit}
      isLoading={isLoading}
    />
  )
}

describe("MessageInput", () => {
  it("shows mic and submit buttons; submit is disabled when input is empty", () => {
    render(<ControlledHarness />)
    const buttons = screen.getAllByRole("button")
    const labels = buttons
      .map((b) => b.getAttribute("aria-label"))
      .filter(Boolean) as string[]
    expect(labels.some((l) => /voix|dictée|micro/i.test(l))).toBe(true)
    const submit = buttons.find((b) =>
      /^Envoyer/.test(b.getAttribute("aria-label") ?? ""),
    ) as HTMLButtonElement | undefined
    expect(submit).toBeDefined()
    expect(submit!.disabled).toBe(true)
  })

  it("calls onSubmit with trimmed value on submit click", async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(
      <ControlledHarness initial="  PASS raté kiné encore possible ?  " onSubmit={onSubmit} />,
    )
    await user.click(screen.getByRole("button", { name: /envoyer/i }))
    expect(onSubmit).toHaveBeenCalledWith("PASS raté kiné encore possible ?")
  })

  it("submits via Cmd/Ctrl+Enter shortcut", async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<ControlledHarness initial="Comment financer mes études ?" onSubmit={onSubmit} />)
    const textarea = screen.getByRole("textbox")
    textarea.focus()
    await user.keyboard("{Control>}{Enter}{/Control}")
    expect(onSubmit).toHaveBeenCalledWith("Comment financer mes études ?")
  })

  it("disables submit while loading", () => {
    render(<ControlledHarness initial="Question valide pour test" isLoading />)
    const button = screen.getByRole("button", {
      name: /orientai réfléchit/i,
    }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it("flags invalid state via aria-invalid when partial input", () => {
    render(<ControlledHarness initial="ab" />)
    const textarea = screen.getByRole("textbox")
    expect(textarea.getAttribute("aria-invalid")).toBe("true")
  })

  it("has no a11y violations (idle)", async () => {
    const { container } = render(<ControlledHarness />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it("has no a11y violations (loading + value)", async () => {
    const { container } = render(
      <ControlledHarness initial="Quelle filière après PASS raté ?" isLoading />,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
