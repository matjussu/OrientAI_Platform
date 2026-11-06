import type { Metadata } from "next"

import { lireNiveau } from "@/components/clairiere/base/essais"
import { MaquetteBase } from "@/components/clairiere/base/MaquetteBase"
import { estFamille } from "@/components/clairiere/base/motifs"

export const metadata: Metadata = { title: "Base commune - Clairière", robots: { index: false } }

/** Maquette (ordre 2026-11-06-1603, C) : la base commune V3. Essais : ?cartes=, ?repos=, ?survol= (comme l'accueil). */
export default async function MaquetteBasePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams
  const un = (v: string | string[] | undefined) => (typeof v === "string" ? v : null)
  const c = un(q.cartes)
  return <MaquetteBase famille={estFamille(c) ? c : "arbres"} survol={lireNiveau(un(q.survol))} repos={lireNiveau(un(q.repos))} />
}
