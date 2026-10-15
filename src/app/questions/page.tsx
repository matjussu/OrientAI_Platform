import type { Metadata } from "next"

import { Coquille } from "@/components/clairiere/Coquille"
import { PageQuestions } from "@/components/clairiere/RechercheHistorique"

import { RenvoiAccueil } from "./renvoi-accueil"

export const metadata: Metadata = {
  title: "Vos questions - Clairière",
  description: "Retrouvez vos questions et cherchez dans leurs titres et leur texte.",
}

/**
 * Page « Vos questions » du téléphone (écran 1.7, ouverte par « Tout voir » du menu). À l'ordinateur, la recherche vit
 * dans la barre latérale (même écran) : l'adresse renvoie à l'accueil.
 */
export default function QuestionsPage() {
  return (
    <Coquille
      ordi={<RenvoiAccueil />}
      tel={<PageQuestions />}
      styleTel={{ position: "relative", overflow: "hidden", background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", gap: "8px" }}
    />
  )
}
