"use client"

/**
 * PROTOTYPE, à ne jamais fusionner (branche maquette/reglages-compte, ordre Jarvis 2026-11-11-0050).
 * Sélecteur du skill `prototype` d'Emil Kowalski (~/.claude/skills/prototype/PICKER.md, copié tel quel) : l'état actuel et
 * trois variantes de style des pages Réglages et Mon compte, pensées ensemble. Une feuille de style par variante, active
 * sous html[data-proto-rc="<nom>"] ; aucun JSX de Réglages ni de Mon compte n'est touché (même structure, règle 14455).
 * Le choix tient au rechargement par ?v= et d'une page à l'autre par sessionStorage (Next retire les paramètres à la
 * navigation). Monté par src/app/layout.tsx hors production seulement.
 */
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"

import "./picker.css"
import "./variante-colonne.css"
import "./variante-panneaux.css"
import "./variante-sections.css"

const VARIANTES: readonly { nom: string; cle: string | null }[] = [
  { nom: "Actuelle", cle: null },
  { nom: "Colonne", cle: "colonne" },
  { nom: "Panneaux", cle: "panneaux" },
  { nom: "Sections", cle: "sections" },
]
const CLE = "proto_rc_v"

function lireDepart(): number {
  const n = Number.parseInt(new URLSearchParams(window.location.search).get("v") ?? "", 10)
  if (n >= 1 && n <= VARIANTES.length) return n - 1
  const s = Number.parseInt(sessionStorage.getItem(CLE) ?? "", 10)
  return s >= 1 && s <= VARIANTES.length ? s - 1 : 0
}

export function SelecteurRC() {
  const [courant, setCourant] = useState<number | null>(null)
  const [pret, setPret] = useState(false)
  const refItems = useRef<(HTMLButtonElement | null)[]>([])
  const refSurbrillance = useRef<HTMLSpanElement>(null)
  const pathname = usePathname()

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture de l'adresse au montage, côté client seulement
    setCourant(lireDepart())
  }, [])

  // Variante posée sur html, adresse et session tenues à jour, à chaque choix et après chaque navigation.
  useEffect(() => {
    if (courant === null) return
    const { cle } = VARIANTES[courant]
    const html = document.documentElement
    if (cle) html.dataset.protoRc = cle
    else delete html.dataset.protoRc
    sessionStorage.setItem(CLE, String(courant + 1))
    const url = new URL(window.location.href)
    url.searchParams.set("v", String(courant + 1))
    window.history.replaceState(window.history.state, "", url)
  }, [courant, pathname])

  const placer = useCallback(() => {
    if (courant === null) return
    const el = refItems.current[courant]
    const s = refSurbrillance.current
    if (!el || !s) return
    s.style.width = `${el.offsetWidth}px`
    s.style.transform = `translateX(${el.offsetLeft}px)`
  }, [courant])

  useLayoutEffect(() => {
    placer()
  }, [placer])

  useEffect(() => {
    if (courant === null || pret) return
    // Le glissement ne s'active qu'après la première image : le chargement ne s'anime pas.
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setPret(true)))
    return () => cancelAnimationFrame(id)
  }, [courant, pret])

  useEffect(() => {
    window.addEventListener("resize", placer)
    const n = VARIANTES.length
    const auClavier = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = Number.parseInt(e.key, 10)
      if (k >= 1 && k <= n) setCourant(k - 1)
      else if (e.key === "ArrowRight") setCourant((c) => ((c ?? 0) + 1) % n)
      else if (e.key === "ArrowLeft") setCourant((c) => ((c ?? 0) - 1 + n) % n)
    }
    document.addEventListener("keydown", auClavier)
    return () => {
      window.removeEventListener("resize", placer)
      document.removeEventListener("keydown", auClavier)
    }
  }, [placer])

  if (courant === null) return null
  return (
    <nav className="proto-picker" aria-label="Prototype variants" data-ready={pret || undefined} data-proto-selecteur="">
      <span ref={refSurbrillance} className="proto-picker-highlight" aria-hidden="true" />
      {VARIANTES.map((v, i) => (
        <button
          key={v.nom}
          ref={(el) => {
            refItems.current[i] = el
          }}
          type="button"
          className="proto-picker-item"
          data-active={i === courant || undefined}
          aria-current={i === courant ? "true" : undefined}
          onClick={() => setCourant(i)}
        >
          {v.nom}
        </button>
      ))}
    </nav>
  )
}
