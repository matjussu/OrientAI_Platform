"use client"

import { useEffect, useSyncExternalStore } from "react"

/**
 * Avis de Clairière : le toast d'Échéances (classes .toast et .annuler-t de l'atelier, 8 s, une action au plus), pour
 * tout le parcours, à la place de sonner (Matteo 12838, 16/10). Un seul avis à la fois : le suivant remplace le précédent.
 * L'hôte (AvisClairiere) est posé une fois, par le fournisseur des possibilités.
 */

export const DUREE_AVIS_MS = 8000

export interface Avis {
  texte: string
  /** « fait » (défaut) : coche, comme Échéances ; « info » : un avis qui n'annonce rien de fait (micro bloqué…). */
  ton?: "fait" | "info"
  action?: { libelle: string; faire: () => void }
}

let courant: { avis: Avis; n: number } | null = null
let compteur = 0
const abonnes = new Set<() => void>()
const prevenir = () => abonnes.forEach((a) => a())

export function annoncer(avis: Avis) {
  courant = { avis, n: ++compteur }
  prevenir()
}

export function fermerAvis() {
  courant = null
  prevenir()
}

const abonner = (a: () => void) => {
  abonnes.add(a)
  return () => abonnes.delete(a)
}

/** Hôte fixe, au-dessus du champ de question de la conversation (bas de 22 px et 64 px de haut à l'ordinateur). */
export function AvisClairiere() {
  const c = useSyncExternalStore(abonner, () => courant, () => null)
  useEffect(() => {
    if (!c) return
    const t = setTimeout(() => courant?.n === c.n && fermerAvis(), DUREE_AVIS_MS)
    return () => clearTimeout(t)
  }, [c])
  return (
    <div role="status" style={{ position: "fixed", left: "8px", right: "8px", bottom: "104px", display: "flex", justifyContent: "center", zIndex: "50", pointerEvents: c ? "auto" : "none" }}>
      {c && (
        <p className="toast" style={{ margin: "0" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {c.avis.ton === "info" ? (
              <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5M12 8h.01" />
              </>
            ) : (
              <path d="M5 12l5 5 9-10" />
            )}
          </svg>
          {c.avis.texte}
          {c.avis.action && (
            <button
              className="annuler-t"
              type="button"
              onClick={() => {
                c.avis.action!.faire()
                fermerAvis()
              }}
            >
              {c.avis.action.libelle}
            </button>
          )}
        </p>
      )}
    </div>
  )
}
