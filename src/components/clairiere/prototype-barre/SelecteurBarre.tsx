"use client"

/**
 * PROTOTYPE, à ne jamais fusionner (branche maquette/barre-laterale, ordres Jarvis 2026-11-10-2100 et 2145).
 * Sélecteur du skill `prototype` (~/.claude/skills/prototype/PICKER.md, copié tel quel), trois tours :
 *   - tour 1 (?tour=1, ordre 2100) : trois variantes de style de la barre latérale, une feuille de style chacune, active
 *     sous html[data-proto-barre="<nom>"] ; le JSX de la barre n'est pas touché ;
 *   - tour 3 (?tour=3, ordre 2145, précision 2) : essais de couleur de Calme, sous html[data-proto-teinte] ;
 *   - tour 2 (par défaut, ordre 2145) : Calme retenue, six pistes d'avatar du compte (AvatarProto.tsx), sous
 *     html[data-proto-avatar="<piste>"].
 * Le choix tient au rechargement par ?tour= et ?v=, et d'une page à l'autre par sessionStorage (Next retire les
 * paramètres à la navigation). Monté par src/app/layout.tsx hors production seulement.
 */
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"

import "./picker.css"
import "./variante-calme.css"
import "./variante-relief.css"
import "./variante-affirmee.css"

type Variante = { nom: string; cle: string | null; avatar?: string; teinte?: string }
const TOURS: Record<1 | 2 | 3, readonly Variante[]> = {
  1: [
    { nom: "Actuelle", cle: null },
    { nom: "Calme", cle: "calme" },
    { nom: "Relief", cle: "relief" },
    { nom: "Affirmée", cle: "affirmee" },
  ],
  2: [
    { nom: "Calme", cle: "calme" },
    { nom: "Arbre", cle: "calme", avatar: "arbre" },
    { nom: "Soleil", cle: "calme", avatar: "soleil" },
    { nom: "Initiale", cle: "calme", avatar: "initiale" },
    { nom: "Paysage", cle: "calme", avatar: "paysage" },
    { nom: "Trait", cle: "calme", avatar: "trait" },
    { nom: "Galet", cle: "calme", avatar: "galet" },
  ],
  // Tour 3 (ordre 2145, précision 2) : essais de couleur de Calme, avatar de main.
  3: [
    { nom: "Calme", cle: "calme" },
    { nom: "Calme vert", cle: "calme", teinte: "vert" },
    { nom: "Calme blanc", cle: "calme", teinte: "blanc" },
    { nom: "Calme noir", cle: "calme", teinte: "noir" },
  ],
}

function lireDepart(): { tour: 1 | 2 | 3; i: number } {
  const q = new URLSearchParams(window.location.search)
  const lu = q.get("tour") ?? sessionStorage.getItem("proto_barre_tour")
  const tour = lu === "1" ? 1 : lu === "3" ? 3 : 2
  const liste = TOURS[tour]
  const n = Number.parseInt(q.get("v") ?? "", 10)
  if (n >= 1 && n <= liste.length) return { tour, i: n - 1 }
  const s = Number.parseInt(sessionStorage.getItem(`proto_barre_v${tour}`) ?? "", 10)
  return { tour, i: s >= 1 && s <= liste.length ? s - 1 : 0 }
}

export function SelecteurBarre() {
  const [tour, setTour] = useState<1 | 2 | 3>(2)
  const [courant, setCourant] = useState<number | null>(null)
  const [pret, setPret] = useState(false)
  const refItems = useRef<(HTMLButtonElement | null)[]>([])
  const refSurbrillance = useRef<HTMLSpanElement>(null)
  const pathname = usePathname()
  const liste = TOURS[tour]

  useEffect(() => {
    const d = lireDepart()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture de l'adresse au montage, côté client seulement
    setTour(d.tour)
    setCourant(d.i)
  }, [])

  // Variante posée sur html, adresse et session tenues à jour, à chaque choix et après chaque navigation.
  useEffect(() => {
    if (courant === null) return
    const { cle, avatar, teinte } = liste[courant]
    const html = document.documentElement
    if (cle) html.dataset.protoBarre = cle
    else delete html.dataset.protoBarre
    if (avatar) html.dataset.protoAvatar = avatar
    else delete html.dataset.protoAvatar
    if (teinte) html.dataset.protoTeinte = teinte
    else delete html.dataset.protoTeinte
    sessionStorage.setItem("proto_barre_tour", String(tour))
    sessionStorage.setItem(`proto_barre_v${tour}`, String(courant + 1))
    const url = new URL(window.location.href)
    url.searchParams.set("tour", String(tour))
    url.searchParams.set("v", String(courant + 1))
    window.history.replaceState(window.history.state, "", url)
  }, [courant, tour, liste, pathname])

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
    const n = liste.length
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
  }, [placer, liste])

  if (courant === null) return null
  return (
    <nav className="proto-picker" aria-label="Prototype variants" data-ready={pret || undefined} data-proto-selecteur="">
      <span ref={refSurbrillance} className="proto-picker-highlight" aria-hidden="true" />
      {liste.map((v, i) => (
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
