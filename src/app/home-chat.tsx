"use client"

import { useRouter } from "next/navigation"

import { avecStyleV3 } from "@/lib/clairiere/maquette"

import { AccueilOrdi, AccueilTel } from "@/components/clairiere/Accueil"
import { type ChiffresCompte, ChiffresCompteContext, droitsMaquette } from "@/components/clairiere/accueil-recent/AccueilRecent"
import { Coquille } from "@/components/clairiere/Coquille"
import { mettreEnAttente } from "@/components/clairiere/conversation/use-tour"
import { useConversations } from "@/contexts/conversations-context"
import { DroitsForces } from "@/contexts/droits-context"

/**
 * Accueil (écrans 1.1 à 1.7). Une question posée ici ouvre TOUJOURS une nouvelle conversation, sur sa page
 * (/conversation/<id>, lot 1b) ; c'est cette page qui joue le tour avec le moteur (use-tour.ts). Avant le lot 1b, la
 * conversation de fb1ca08 s'ouvrait sur l'accueil même.
 *
 * Maquette (ordre 2026-11-05-1950 et son avenant) : `version` habille le même accueil au style récent (1, 2 ou 3) ; `compte` force l'état du compte,
 * sans session ni base. Le téléphone reste celui de main. `chiffres` : ceux du compteur, lus par la page dans reglages().
 */
export function HomeChat({ version, fond, compte, chiffres }: { version?: 1 | 2 | 3; fond?: number; compte?: "oui" | "non"; chiffres: ChiffresCompte }) {
  const router = useRouter()
  const { startNewConversation, appendUserMessage } = useConversations()

  const poser = (question: string) => {
    startNewConversation()
    const { conversationId } = appendUserMessage(question)
    mettreEnAttente(conversationId, question)
    // Maquette V3 : la conversation s'ouvre au même style (vague 1 de l'ordre 2026-11-06-1603).
    router.push(version === 3 ? avecStyleV3(`/conversation/${conversationId}`) : `/conversation/${conversationId}`)
  }

  const page = <Coquille version={version} fond={fond} ordi={<AccueilOrdi onSubmit={poser} />} tel={<AccueilTel onSubmit={poser} />} />
  return (
    <ChiffresCompteContext.Provider value={chiffres}>
      {compte ? <DroitsForces moi={droitsMaquette(compte === "oui")}>{page}</DroitsForces> : page}
    </ChiffresCompteContext.Provider>
  )
}
