import { describe, expect, it } from "vitest"

import { RythmeEtapes } from "./rythme-etapes"

/** Horloge et minuteries à la main : `avancer(ms)` déclenche, dans l'ordre, ce qui tombe dans la fenêtre. */
function horloge() {
  let t = 0
  let file: { a: number; f: () => void; id: number }[] = []
  let id = 0
  return {
    maintenant: () => t,
    minuterie: (f: () => void, ms: number) => {
      file.push({ a: t + ms, f, id: ++id })
      return id
    },
    annuler: (x: unknown) => {
      file = file.filter((m) => m.id !== x)
    },
    avancer(ms: number) {
      const fin = t + ms
      for (;;) {
        file.sort((a, b) => a.a - b.a)
        const m = file[0]
        if (!m || m.a > fin) break
        file.shift()
        t = m.a
        m.f()
      }
      t = fin
    },
  }
}

const etape = (n: number, fin: string | null = null) => ({ n, texte: `étape ${n}`, fin })

function monter() {
  const h = horloge()
  const vues: number[] = []
  const r = new RythmeEtapes<ReturnType<typeof etape>>({ pas: 1500, pasPresse: 240, poser: (n) => vues.push(n), ...h })
  return { h, vues, r }
}

describe("rythme des étapes", () => {
  it("montre une rafale une étape par pas, la première après la ligne de lecture", () => {
    const { h, vues, r } = monter()
    h.avancer(3000)
    r.ajouter(etape(1, "10 formations"))
    r.ajouter(etape(2, "1 fiche"))
    expect(r.visibles.map((e) => e.n)).toEqual([1])
    h.avancer(1499)
    expect(r.visibles).toHaveLength(1)
    h.avancer(1)
    expect(r.visibles.map((e) => e.n)).toEqual([1, 2])
    expect(vues).toEqual([1, 2])
  })

  it("attend la fin du pas de la ligne de lecture quand la première étape arrive tôt", () => {
    const { h, r } = monter()
    h.avancer(200)
    r.ajouter(etape(1))
    expect(r.visibles).toHaveLength(0)
    h.avancer(1300)
    expect(r.visibles).toHaveLength(1)
  })

  it("une fin reçue avant l'étape arrive avec elle ; après, elle est posée tout de suite", () => {
    const { h, vues, r } = monter()
    h.avancer(2000)
    r.ajouter(etape(1))
    r.ajouter(etape(2))
    r.finir(1, "10 formations")
    r.finir(2, "1 fiche")
    expect(vues).toEqual([1, 1])
    expect(r.visibles[0].fin).toBe("10 formations")
    h.avancer(1500)
    expect(r.visibles[1].fin).toBe("1 fiche")
  })

  it("vider : se résout tout de suite si la dernière étape est à l'écran depuis plus d'un pas pressé", async () => {
    const { h, r } = monter()
    h.avancer(2000)
    r.ajouter(etape(1))
    h.avancer(600)
    let fait = false
    const p = r.vider().then(() => (fait = true))
    await Promise.resolve()
    expect(fait).toBe(true)
    await p
  })

  it("vider : presse le pas pour ce qui reste, puis attend que la dernière ait été vue", async () => {
    const { h, r } = monter()
    h.avancer(2000)
    for (const n of [1, 2, 3]) r.ajouter(etape(n))
    let fait = false
    void r.vider().then(() => (fait = true))
    h.avancer(240)
    expect(r.visibles).toHaveLength(2)
    h.avancer(240)
    expect(r.visibles).toHaveLength(3)
    await Promise.resolve()
    expect(fait).toBe(false)
    h.avancer(240)
    await Promise.resolve()
    expect(fait).toBe(true)
  })

  it("arreter montre tout d'un coup et résout l'attente", async () => {
    const { h, r } = monter()
    h.avancer(2000)
    for (const n of [1, 2, 3]) r.ajouter(etape(n))
    let fait = false
    void r.vider().then(() => (fait = true))
    r.arreter()
    expect(r.visibles).toHaveLength(3)
    await Promise.resolve()
    expect(fait).toBe(true)
  })
})
