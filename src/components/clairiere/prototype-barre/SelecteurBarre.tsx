"use client"

/**
 * PROTOTYPE, à ne jamais fusionner (branche maquette/barre-laterale, ordre Jarvis 2026-11-10-2100).
 * Trois variantes de style de la barre latérale de l'ordinateur, derrière le sélecteur du skill `prototype`
 * (~/.claude/skills/prototype/PICKER.md, copié tel quel). Le JSX de BarreLaterale n'est pas touché : chaque variante est
 * une feuille de style, active sous html[data-proto-barre="<nom>"]. La structure (éléments, ordre, destinations, libellés)
 * est donc celle de main par construction (règle de Matteo 14455).
 *
 * ?v=1 est la barre actuelle (aucun attribut posé). Le choix tient au rechargement par ?v= et d'une page à l'autre par
 * sessionStorage (Next retire le paramètre à la navigation). Monté par src/app/layout.tsx hors production seulement.
 */
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"

import "./picker.css"
import "./variante-calme.css"
import "./variante-relief.css"
import "./variante-affirmee.css"

const VARIANTES = [
  { nom: "Actuelle", cle: null },
  { nom: "Calme", cle: "calme" },
  { nom: "Relief", cle: "relief" },
  { nom: "Affirmée", cle: "affirmee" },
] as const
const CLE_SESSION = "proto_barre_v"

function lireDepart(): number {
  const n = Number.parseInt(new URLSearchParams(window.location.search).get("v") ?? "", 10)
  if (n >= 1 && n <= VARIANTES.length) return n - 1
  const s = Number.parseInt(sessionStorage.getItem(CLE_SESSION) ?? "", 10)
  return s >= 1 && s <= VARIANTES.length ? s - 1 : 0
}

export function SelecteurBarre() {
  const [courant, setCourant] = useState<number | null>(null)
  const [pret, setPret] = useState(false)
  const refItems = useRef<(HTMLButtonElement | null)[]>([])
  const refSurbrillance = useRef<HTMLSpanElement>(null)
  const pathname = usePathname()

  // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture de l'adresse au montage, côté client seulement
  useEffect(() => setCourant(lireDepart()), [])

  // Variante posée sur html, adresse et session tenues à jour, à chaque choix et après chaque navigation.
  useEffect(() => {
    if (courant === null) return
    const cle = VARIANTES[courant].cle
    if (cle) document.documentElement.dataset.protoBarre = cle
    else delete document.documentElement.dataset.protoBarre
    sessionStorage.setItem(CLE_SESSION, String(courant + 1))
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
    const auClavier = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const n = Number.parseInt(e.key, 10)
      if (n >= 1 && n <= VARIANTES.length) setCourant(n - 1)
      else if (e.key === "ArrowRight") setCourant((c) => ((c ?? 0) + 1) % VARIANTES.length)
      else if (e.key === "ArrowLeft") setCourant((c) => ((c ?? 0) - 1 + VARIANTES.length) % VARIANTES.length)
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
