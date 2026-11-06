import type { Metadata } from "next"

import { RendezVous } from "@/components/clairiere/rendez-vous/RendezVous"
import { RendezVousBientot } from "@/components/parcours/RendezVousBientot"
import { comptesOuverts } from "@/lib/comptes/interrupteur"
import { versionMaquette } from "@/lib/clairiere/maquette"

export const metadata: Metadata = {
  title: "Rendez-vous - Clairière",
  description: comptesOuverts() ? "Bientôt : vingt minutes en visio avec l'équipe de Clairière." : "Vingt minutes en visio avec l'équipe de Clairière.",
}

/**
 * Maquette (ordre 2026-11-06-1826, vague 2, c) : ?style=recent3 porte l'écran au style de l'accueil retenu. Sans ce
 * paramètre, l'écran de main, inchangé.
 */
export default async function RendezVousPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const version = versionMaquette(await searchParams)
  return comptesOuverts() ? <RendezVousBientot version={version} /> : <RendezVous version={version} />
}
