"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

/**
 * Ordinateur : la recherche est dans la barre latérale (écran 1.7), cette adresse renvoie à l'accueil. Le <main id="main">
 * vide garde une cible au lien d'évitement de la mise en page (axe, règle region, 15/10) le temps du renvoi.
 */
export function RenvoiAccueil() {
  const router = useRouter()
  useEffect(() => {
    // Même seuil que la coquille (768 px, coquille.css) : seul l'ordinateur est renvoyé.
    if (window.matchMedia("(min-width: 768px)").matches) router.replace("/")
  }, [router])
  return <main id="main" tabIndex={-1} aria-label="Vos questions" style={{ outline: "none", flex: "1" }} />
}
