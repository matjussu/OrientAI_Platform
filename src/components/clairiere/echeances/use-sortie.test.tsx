/**
 * useSortie (ordre 2026-11-11-1300). Levier de falsification : CLAIRIERE_SABOTAGE=sortie remplace le hook par une liste
 * qui oublie aussitôt l'élément parti (le comportement de main) ; les tests « reste à sa place » et « même nœud »
 * doivent rougir.
 */
import { act, render, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useSortie as vraiHook, type Present } from "./use-sortie"

const SABOTAGE = process.env.CLAIRIERE_SABOTAGE
const useSortie: typeof vraiHook = SABOTAGE === "sortie" ? <T,>(items: readonly T[]): Present<T>[] => items.map((item) => ({ item, sortant: false })) : vraiHook

const cle = (s: string) => s
const ordre = (s: string) => "abcdef".indexOf(s)

describe("sortie d'une liste", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it("l'élément parti reste à sa place, marqué sortant, puis disparaît après la durée", () => {
    const { result, rerender } = renderHook(({ items }) => useSortie(items, cle, ordre, 400), { initialProps: { items: ["a", "b", "c"] } })
    rerender({ items: ["a", "c"] })
    expect(result.current).toEqual([
      { item: "a", sortant: false },
      { item: "b", sortant: true },
      { item: "c", sortant: false },
    ])
    act(() => vi.advanceTimersByTime(399))
    expect(result.current.map((p) => p.item)).toEqual(["a", "b", "c"])
    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toEqual([
      { item: "a", sortant: false },
      { item: "c", sortant: false },
    ])
  })

  it("revenu avant la fin, il redevient ordinaire et n'est pas retiré ensuite", () => {
    const { result, rerender } = renderHook(({ items }) => useSortie(items, cle, ordre, 400), { initialProps: { items: ["a", "b"] } })
    rerender({ items: ["a"] })
    act(() => vi.advanceTimersByTime(200))
    rerender({ items: ["a", "b"] })
    expect(result.current).toEqual([
      { item: "a", sortant: false },
      { item: "b", sortant: false },
    ])
    act(() => vi.advanceTimersByTime(1000))
    expect(result.current.map((p) => p.item)).toEqual(["a", "b"])
  })

  it("durée nulle (mouvement réduit) : la liste change d'un coup", () => {
    const { result, rerender } = renderHook(({ items }) => useSortie(items, cle, ordre, 0), { initialProps: { items: ["a", "b"] } })
    rerender({ items: ["a"] })
    expect(result.current).toEqual([{ item: "a", sortant: false }])
  })

  it("le nœud du DOM de l'élément parti est le même avant et pendant sa sortie (focus et transitions gardés)", () => {
    function Liste({ items }: { items: string[] }) {
      const p = useSortie(items, cle, ordre, 400)
      return (
        <ul>
          {p.map(({ item, sortant }) => (
            <li key={item} data-sortant={sortant || undefined}>
              <button type="button">{item}</button>
            </li>
          ))}
        </ul>
      )
    }
    const { container, rerender } = render(<Liste items={["a", "b", "c"]} />)
    const bouton = container.querySelectorAll("button")[1]
    bouton.focus()
    rerender(<Liste items={["a", "c"]} />)
    expect(bouton.isConnected).toBe(true)
    expect(document.activeElement).toBe(bouton)
    expect(bouton.parentElement?.hasAttribute("data-sortant")).toBe(true)
  })
})
