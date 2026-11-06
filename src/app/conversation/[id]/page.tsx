import type { Metadata } from "next"

import { versionMaquette } from "@/lib/clairiere/maquette"

import { PageConversation } from "./page-conversation"

export const metadata: Metadata = {
  title: "Conversation - Clairière",
  description: "Votre conversation avec Claire, gardée sur cet appareil.",
}

/** Maquette (ordre 2026-11-06-1603, vague 1) : ?style=recent3 porte la conversation au style de l'accueil retenu. Sans
 * ce paramètre, l'écran de main, inchangé. */
export default async function ConversationPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <PageConversation version={versionMaquette(await searchParams)} />
}
