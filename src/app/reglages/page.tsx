import type { Metadata } from "next"

import { Reglages } from "@/components/clairiere/reglages/Reglages"
import { versionMaquette } from "@/lib/clairiere/maquette"

export const metadata: Metadata = {
  title: "Réglages - Clairière",
  description: "Votre prénom, la taille du texte, la police adaptée à la dyslexie et vos données.",
}

/** Maquette (ordre 2026-11-06-1826, b) : ?style=recent3 porte Réglages au style de l'accueil retenu, avec l'aspect d'avant #148. Sans lui, l'écran de main. */
export default async function ReglagesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Reglages version={versionMaquette(await searchParams)} />
}
