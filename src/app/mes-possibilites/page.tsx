import type { Metadata } from "next"

import { MesPossibilites } from "@/components/clairiere/possibilites/MesPossibilites"
import { versionMaquette } from "@/lib/clairiere/maquette"

export const metadata: Metadata = {
  title: "Mes possibilités - Clairière",
  description: "Les formations que vous avez sauvegardées pendant la conversation, rangées par année d'études.",
}

/** Maquette (ordre 2026-11-06-1603, D) : ?style=recent3 porte l'écran au style de l'accueil retenu. Sans ce paramètre,
 * l'écran de main, inchangé. */
export default async function MesPossibilitesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <MesPossibilites version={versionMaquette(await searchParams)} />
}
