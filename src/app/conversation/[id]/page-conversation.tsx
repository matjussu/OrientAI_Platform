"use client"

import { useParams, useRouter } from "next/navigation"
import { Fragment, useEffect, useRef } from "react"

import { Coquille } from "@/components/clairiere/Coquille"
import { ReponseClaire, type Variante } from "@/components/clairiere/conversation/Reponse"
import { SymboleVoyageur } from "@/components/clairiere/conversation/SymboleVoyageur"
import { ChampConversation, Etapes, VueConversationOrdi, VueConversationTel } from "@/components/clairiere/conversation/VueConversation"
import { prendreEnAttente, useTour } from "@/components/clairiere/conversation/use-tour"
import { useConversations } from "@/contexts/conversations-context"
import { modeleReponse } from "@/lib/clairiere/reponse"
import { donneesDone, estNeutre, TITRE_NEUTRE, titreAJour } from "@/lib/clairiere/titre-conversation"

/**
 * Page d'une conversation (route nouvelle, conversations locales ; CARTE.md, écrans 2.1 à 2.3 et 6.x). Le titre neutre
 * « Conversation » vient du modèle de la réponse (crise, ou repli des contrats) ; sinon le titre enregistré.
 */
export function PageConversation() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { conversations, hydrated, activeId, setActiveId, renameConversation } = useConversations()
  const conversation = conversations.find((c) => c.id === id) ?? null
  const existe = conversation !== null
  const tour = useTour(id)
  const lance = useRef(false)

  // Dépend de l'existence de la conversation, pas de son objet : setActiveId annule le tour en cours
  // (conversations-context), et l'objet change à chaque message ajouté. Avant, chaque question posée dans la
  // conversation était annulée dès son ajout (trouvé au 1c le 15/10 ; conversation-suite.verif.mjs).
  useEffect(() => {
    if (!hydrated) return
    if (!existe) {
      router.replace("/")
      return
    }
    if (activeId !== id) setActiveId(id)
  }, [hydrated, existe, id, activeId, router, setActiveId])

  // Question posée depuis l'accueil : déjà ajoutée à la conversation, lancée ici une seule fois.
  useEffect(() => {
    if (!hydrated || !conversation || lance.current) return
    const q = prendreEnAttente(id)
    if (q) {
      lance.current = true
      void tour.lancer(q, true)
    }
  }, [hydrated, conversation, id, tour])

  // Titre posé à la fin du tour (titre-conversation.ts) ; neutre avant, et pour toujours après une crise.
  useEffect(() => {
    // Pendant le tour ou la demande de titre, use-tour pose le titre lui-même ; ce garde-ci ne rattrape que les
    // conversations restées neutres (titre perdu, rechargement) et neutralise les crises.
    if (!conversation || tour.enCours || tour.titreEnAttente) return
    const nouveau = titreAJour(conversation)
    if (nouveau !== null) renameConversation(conversation.id, nouveau)
  }, [conversation, renameConversation, tour.enCours, tour.titreEnAttente])
  const titre = !conversation || estNeutre(conversation) ? TITRE_NEUTRE : conversation.title

  // Dernière réponse du tour joué en direct : cachée pendant le repli des étapes, puis montrée en cascade.
  const derniere = tour.arrivee ? conversation?.messages.findLast((m) => m.role === "assistant")?.id : undefined
  const fil = (variante: Variante) => (
    <>
      {(conversation?.messages ?? []).map((m) =>
        m.id === derniere && tour.arrivee === "repli" ? null : m.role === "user" ? (
          <p key={m.id} className="bulle-moi" style={variante === "tel" ? { margin: "0", maxWidth: "88%", fontSize: "15.5px" } : { margin: "0" }}>
            {m.content}
          </p>
        ) : (
          <Fragment key={m.id}>
            <ReponseClaire modele={modeleReponse(m.content, donneesDone(m))} texte={m.content} variante={variante} ouvrirVerifie={Boolean(m.verification?.ouvrir)} formations={m.formations} montre={m.id === derniere && tour.arrivee === "montre"} />
          </Fragment>
        ),
      )}
      {(tour.enCours || tour.arrivee === "repli") && (
        <div className="claire" aria-live="polite">
          <Etapes etapes={tour.etapes} enCours={tour.enCours} plie={tour.arrivee === "repli"} />
        </div>
      )}
    </>
  )

  const tours = conversation?.messages.filter((m) => m.role === "user").length ?? 0
  const symbole = <SymboleVoyageur key={tours} enCours={tour.enCours} arrivee={tour.arrivee} />
  const champ = (variante: Variante) => <ChampConversation variante={variante} enCours={tour.enCours} onEnvoyer={(q) => void tour.lancer(q)} onArreter={tour.arreter} />

  return (
    <Coquille
      ordi={<VueConversationOrdi titre={titre} fil={fil("ordi")} champ={champ("ordi")} symbole={symbole} />}
      tel={<VueConversationTel titre={titre} fil={fil("tel")} champ={champ("tel")} symbole={symbole} />}
      styleTel={{ background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", gap: "8px" }}
    />
  )
}
