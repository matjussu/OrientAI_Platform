"use client"

import { useRouter } from "next/navigation"

import { AccueilOrdi, AccueilTel } from "@/components/clairiere/Accueil"
import { Coquille } from "@/components/clairiere/Coquille"
import { mettreEnAttente } from "@/components/clairiere/conversation/use-tour"
import { useConversations } from "@/contexts/conversations-context"

/**
 * Accueil (écrans 1.1 à 1.7). Une question posée ici ouvre TOUJOURS une nouvelle conversation, sur sa page
 * (/conversation/<id>, lot 1b) ; c'est cette page qui joue le tour avec le moteur (use-tour.ts). Avant le lot 1b, la
 * conversation de fb1ca08 s'ouvrait sur l'accueil même.
 */
export function HomeChat() {
  const router = useRouter()
  const { startNewConversation, appendUserMessage } = useConversations()

  const poser = (question: string) => {
    startNewConversation()
    const { conversationId } = appendUserMessage(question)
    mettreEnAttente(conversationId, question)
    router.push(`/conversation/${conversationId}`)
  }

  return <Coquille ordi={<AccueilOrdi onSubmit={poser} />} tel={<AccueilTel onSubmit={poser} />} />
}
