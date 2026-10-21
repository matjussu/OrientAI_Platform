import { useEffect, type RefObject } from "react"

/**
 * Fait glisser au doigt ou à la souris une rangée en overflow: hidden, en réglant scrollLeft.
 *
 * Pourquoi pas overflow-x: auto : mesuré le 15/10 sur l'écran 1.5 (menu ouvert), la rangée devenue
 * conteneur défilant est peinte autrement (bords des cartes et lissage du texte) et s'écarte de l'atelier
 * de plusieurs milliers de pixels ; en overflow: hidden comme l'atelier, l'écart disparaît. Un conteneur
 * masqué reste défilable par programme, et le focus clavier d'une carte la ramène à l'écran.
 *
 * `seulementSouris` : pour une rangée qui défile nativement au doigt (la rangée « Vos questions » du menu, 21/10), le
 * glissé ne sert plus qu'à la souris ; au doigt, il se battrait avec le défilement natif.
 */
export function useGlisser(ref: RefObject<HTMLElement | null>, { seulementSouris = false }: { seulementSouris?: boolean } = {}) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let depart: { x: number; y: number; gauche: number; id: number } | null = null
    let glisse = false
    const bas = (e: PointerEvent) => {
      if (seulementSouris && e.pointerType !== "mouse") return
      depart = { x: e.clientX, y: e.clientY, gauche: el.scrollLeft, id: e.pointerId }
      glisse = false
    }
    // Glisser un lien lance le glisser-déposer natif, qui annule les événements de pointeur (mesuré le 15/10 :
    // la rangée ne bougeait que de 35 px).
    const pasDeDepot = (e: DragEvent) => e.preventDefault()
    const bouge = (e: PointerEvent) => {
      if (!depart || e.pointerId !== depart.id) return
      const dx = e.clientX - depart.x
      // Geste d'abord vertical : c'est la feuille qu'on range (useGlisserFeuille), la rangée ne bouge pas.
      if (!glisse && Math.abs(e.clientY - depart.y) > Math.abs(dx)) {
        if (Math.abs(e.clientY - depart.y) > 6) depart = null
        return
      }
      if (Math.abs(dx) > 6) glisse = true
      if (glisse) el.scrollLeft = depart.gauche - dx
    }
    const haut = () => {
      depart = null
    }
    // Un glissement ne doit pas ouvrir la carte sous le doigt.
    const clic = (e: MouseEvent) => {
      if (glisse) {
        e.preventDefault()
        e.stopPropagation()
        glisse = false
      }
    }
    el.addEventListener("pointerdown", bas)
    el.addEventListener("pointermove", bouge)
    el.addEventListener("pointerup", haut)
    el.addEventListener("pointercancel", haut)
    el.addEventListener("click", clic, true)
    el.addEventListener("dragstart", pasDeDepot)
    return () => {
      el.removeEventListener("dragstart", pasDeDepot)
      el.removeEventListener("pointerdown", bas)
      el.removeEventListener("pointermove", bouge)
      el.removeEventListener("pointerup", haut)
      el.removeEventListener("pointercancel", haut)
      el.removeEventListener("click", clic, true)
    }
  }, [ref, seulementSouris])
}
