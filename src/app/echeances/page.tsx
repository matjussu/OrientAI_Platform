import type { Metadata } from "next"

import { Echeances } from "@/components/clairiere/echeances/Echeances"
import { versionMaquette } from "@/lib/clairiere/maquette"

export const metadata: Metadata = {
  title: "Échéances - Clairière",
  description: "Les dates de Parcoursup, de la bourse et du logement, et de la rentrée, mois par mois.",
}

/**
 * Maquette (ordre 2026-11-06-1603, D) : ?style=recent3 porte l'écran au style de l'accueil retenu, et ?classe= y force la
 * classe de l'élève (« terminale », « licence2 »...) sans session ni base, comme ?compte= sur l'accueil. Sans
 * ?style=recent3, l'écran de main, inchangé, et ?classe= est ignoré.
 */
export default async function EcheancesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams
  const version = versionMaquette(q)
  return <Echeances version={version} classe={version && typeof q.classe === "string" ? q.classe : undefined} />
}
