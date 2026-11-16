"use client"

import { useParams, useRouter } from "next/navigation"
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"

import { Coquille } from "@/components/clairiere/Coquille"
import { LignePanne, type GenrePanne } from "@/components/clairiere/conversation/LignePanne"
import { ReponseClaire, type Variante } from "@/components/clairiere/conversation/Reponse"
import { ConfirmationSignalement, FenetreSignaler, type EtatEnvoi } from "@/components/clairiere/conversation/Signaler"
import { SymboleVoyageur } from "@/components/clairiere/conversation/SymboleVoyageur"
import { ChampConversation, Etapes, VueConversationOrdi, VueConversationTel, type EtapeAffichee } from "@/components/clairiere/conversation/VueConversation"
import { SousLaReponse } from "@/components/clairiere/conversation/SousLaReponse"
import { prendreEnAttente, useTour } from "@/components/clairiere/conversation/use-tour"
import { useConversations } from "@/contexts/conversations-context"
import { useDroits } from "@/contexts/droits-context"
import { ETAPE_REPRISE } from "@/lib/clairiere/attente-tour"
import { espacesFines } from "@/lib/clairiere/corps"
import { modeleReponse } from "@/lib/clairiere/reponse"
import { corpsSignalement, envoyerSignalement, type Motif } from "@/lib/clairiere/signalement"
import { arriveeEnCours, DUREE_SCENE } from "@/lib/clairiere/scene"
import { donneesDone, estNeutre, TITRE_NEUTRE, titreAJour } from "@/lib/clairiere/titre-conversation"
import type { StoredMessage } from "@/lib/storage/conversations"
import { repriseOuverte } from "@/lib/reprise/interrupteur"
// Style V3 de la conversation (ordinateur : ordre 2026-11-06-1603 ; téléphone : ordre 2026-11-07-2016), sous
// :is(.cq-ordi, .cq-tel)[data-version="3"][data-ecran="conversation"], que la coquille pose sur ses deux arbres.
import "@/styles/clairiere/v3-conversation.css"

/** Durée de la confirmation « Merci, c'est transmis. » (4.6). Choisie, l'atelier n'en donne pas. */
const CONFIRMATION_MS = 5000

/**
 * Étape de la page, montrée dès la fin de la scène tant que le moteur n'a envoyé aucune étape : sans elle, le fil ne
 * montrait que la question pendant 4 à 16 s (premier événement du moteur, mesures du 16/10 en prod ; retour de Matteo
 * du 16/10 : « écran blanc, on ne sait pas ce qu'il se passe »), et le symbole, sans étape où se poser, restait effacé
 * (SymboleVoyageur : opacité 0 sans cible). Le prototype pose sa première étape et le symbole dès reflechir()
 * (prototype-clairiere.html, l. 1394-1397). La première étape du moteur la remplace à la même place.
 */
const LECTURE: EtapeAffichee = { n: 0, texte: "Claire lit votre question", fin: null }
/** À sa place tant que le tour précédent, arrêté par l'élève, finit côté moteur (B365, attente-tour.ts). */
const REPRISE: EtapeAffichee = { n: 0, texte: ETAPE_REPRISE, fin: null }

/** La question d'une réponse : le dernier message de l'élève avant elle. */
function questionDe(messages: StoredMessage[], reponseId: string): string | null {
  const i = messages.findIndex((m) => m.id === reponseId)
  for (let j = i - 1; j >= 0; j--) if (messages[j].role === "user") return messages[j].content
  return null
}

/**
 * Page d'une conversation (route nouvelle, conversations locales ; CARTE.md, écrans 2.1 à 2.3, 3.x, 4.x et 6.x). Le
 * titre neutre « Conversation » vient du modèle de la réponse (crise, ou repli des contrats) ; sinon le titre enregistré.
 */
export function PageConversation() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { conversations, hydrated, activeId, setActiveId, renameConversation, marquerSignale } = useConversations()
  const conversation = conversations.find((c) => c.id === id) ?? null
  const existe = conversation !== null
  const tour = useTour(id)
  const droits = useDroits()
  const { deleteConversation } = useConversations()
  const versAccueil = useRef(false)
  // COMPTE_REQUIS : l'invitation (17.2). Mur sur une conversation restée vide, donc parti de l'accueil : retour à l'accueil, la carte s'y
  // ouvre avec le texte dans la barre (19.5). La détresse n'arrive jamais ici : le moteur la sert avant tout refus (contrat, 3.3).
  useEffect(() => {
    const mur = tour.mur
    if (!mur) return
    const vide = !conversations.find((c) => c.id === id)?.messages.length
    if (vide) {
      versAccueil.current = true
      deleteConversation(id)
      router.replace(`/?question=${encodeURIComponent(mur.question ?? "")}&mur=${mur.code}${mur.motif ? `&motif=${mur.motif}` : ""}`)
      return
    }
    if (mur.code === "COMPTE_REQUIS") droits.ouvrirInvitation({ retour: `/conversation/${id}` })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une fois par mur ouvert
  }, [tour.mur])
  const lance = useRef(false)
  // Vrai une fois décidé s'il y a une question de l'accueil à lancer : avant, une question sans réponse est peut-être
  // celle qui va partir, et sa ligne de panne ne doit pas apparaître le temps d'une image.
  const [pret, setPret] = useState(false)
  // Question posée à l'accueil (scene.ts) : la première bulle porte un nom de transition le temps du passage, pour
  // voler depuis le champ. Lu au rendu, sans état ni minuterie ; scene.ts le retire de l'élément à la fin de la
  // transition, et les rendus d'après la fenêtre de l'arrivée ne le reposent pas.
  const bulleNommee = arriveeEnCours()?.repli === false
  // Scène du passage depuis l'accueil (charte du prototype : reflechir() lancé à la fin de --d-scene, l. 1371) : la
  // question part tout de suite, mais rien de Claire (étapes, symbole, panne, réponse) ne s'affiche avant la fin de la
  // scène ; sinon la bulle qui monte croise la première étape (planches du 16/10, mouvement/README.md).
  const [scene, setScene] = useState(() => arriveeEnCours() !== null)
  useEffect(() => {
    if (!scene) return
    const t = setTimeout(() => setScene(false), DUREE_SCENE)
    return () => clearTimeout(t)
  }, [scene])
  // Navigateur sans l'API, après une question : la conversation apparaît en fondu (lot1.css, html[data-repli]).
  // Attribut posé avant la première image et retiré une fois le fondu joué : il ne change plus rien au repos.
  useLayoutEffect(() => {
    if (!arriveeEnCours()?.repli) return
    document.documentElement.dataset.repli = ""
    const t = setTimeout(() => delete document.documentElement.dataset.repli, 400)
    return () => {
      clearTimeout(t)
      delete document.documentElement.dataset.repli
    }
  }, [])

  // Dépend de l'existence de la conversation, pas de son objet : setActiveId annule le tour en cours
  // (conversations-context), et l'objet change à chaque message ajouté. Avant (1b), chaque question posée dans la
  // conversation était annulée dès son ajout et finissait en « Vous avez arrêté la réponse » (trouvé au 1c, écran 4.4).
  useEffect(() => {
    if (!hydrated) return
    if (!existe) {
      // Conversation retirée pour un mur parti de l'accueil : son adresse de retour est déjà posée, et elle porte le texte.
      if (!versAccueil.current) router.replace("/")
      return
    }
    if (activeId !== id) setActiveId(id)
  }, [hydrated, existe, id, activeId, router, setActiveId])

  // Question posée depuis l'accueil : déjà ajoutée à la conversation, lancée ici une seule fois.
  useEffect(() => {
    if (!hydrated || !conversation || lance.current) return
    lance.current = true
    const q = prendreEnAttente(id)
    if (q) void tour.lancer(q, true)
    setPret(true)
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

  const messages = conversation?.messages ?? []
  const derniereMsg = messages.at(-1)?.role === "user" ? messages.at(-1)! : null
  const derniereQuestion = derniereMsg?.content ?? null
  // Ligne de panne : celle du tour en échec ; sinon, une question restée sans réponse. Son issue rangée dit laquelle (contrat de reprise,
  // 7.1) ; reprise ouverte, une question qui porte encore sa clé attend sa réponse (la reprise part à l'ouverture de la page) : pas de
  // ligne. Sans clé ni reprise (question d'avant le lot, reprise fermée), la ligne de 4.2 : la question est sauvegardée.
  const ISSUES: Record<NonNullable<StoredMessage["issue"]>, GenrePanne> = { arretee: "arretee", introuvable: "introuvable", echec: "indisponible" }
  const panneRangee: { genre: GenrePanne; question: string } | null =
    pret && derniereMsg && derniereQuestion !== null
      ? derniereMsg.issue
        ? { genre: ISSUES[derniereMsg.issue], question: derniereQuestion }
        : repriseOuverte() && derniereMsg.tour_cle
          ? null
          : { genre: "reseau", question: derniereQuestion }
      : null
  const panne: { genre: GenrePanne; question: string } | null = tour.enCours ? null : (tour.panne ?? panneRangee)

  // ───── Signaler (4.5, 4.6) ─────
  const [signal, setSignal] = useState<{ messageId: string; etat: EtatEnvoi } | null>(null)
  const [confirme, setConfirme] = useState(false)
  const minuterie = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (minuterie.current) clearTimeout(minuterie.current)
  }, [])
  // Fin de la sortie de la fenêtre : après un envoi réussi, la confirmation (4.6) ; sinon rien.
  // Les deux mises en page sont montées : chaque fenêtre appelle sa fin, la seconde ne change plus rien.
  const finSignal = useCallback(() => {
    const envoye = signal?.etat === "envoye"
    setSignal(null)
    if (!envoye) return
    setConfirme(true)
    if (minuterie.current) clearTimeout(minuterie.current)
    minuterie.current = setTimeout(() => setConfirme(false), CONFIRMATION_MS)
  }, [signal])
  const envoyer = useCallback(
    async (motif: Motif, detail: string) => {
      if (!signal || !conversation) return
      const m = conversation.messages.find((x) => x.id === signal.messageId)
      const done = m ? donneesDone(m) : null
      const question = m ? questionDe(conversation.messages, m.id) : null
      if (!m || !done?.tour_id || !question) return
      setSignal({ ...signal, etat: "envoi" })
      const ok = await envoyerSignalement(corpsSignalement({
        conversation_id: conversation.id,
        tour_id: done.tour_id,
        motif,
        detail,
        question,
        reponse: m.content,
        version: typeof done.version === "string" ? done.version : "inconnue",
      }, done as { crise?: unknown; aide?: unknown; sensible?: unknown }))
      if (!ok) {
        setSignal({ messageId: m.id, etat: "echec" })
        return
      }
      marquerSignale(conversation.id, m.id)
      setSignal({ messageId: m.id, etat: "envoye" })
    },
    [signal, conversation, marquerSignale],
  )

  // Dernière réponse du tour joué en direct : cachée pendant la respiration et le repli des étapes, puis montrée en
  // cascade (use-tour.ts, Arrivee).
  const derniere = tour.arrivee ? messages.findLast((m) => m.role === "assistant")?.id : undefined
  const reponseCachee = tour.arrivee === "pause" || tour.arrivee === "repli"
  const tours = messages.filter((m) => m.role === "user").length
  const ancreBas = tours >= 2
  const fil = (variante: Variante) => (
    <>
      {messages.map((m, i) =>
        (m.id === derniere && reponseCachee) || (scene && m.role !== "user") ? null : m.role === "user" ? (
          // Article atomique comme la question de fb1ca08 (Message.tsx:110-112), par le rôle : la balise reste le <p> de
          // l'atelier (decalage.mjs:31 apparie les éléments par balise). « Votre message » et non « Votre question » :
          // getByLabel cherche par sous-chaîne, et le champ s'appelle déjà « Votre question » (etats-lot1.mjs).
          <p
            key={m.id}
            className="bulle-moi"
            role="article"
            aria-label="Votre message"
            aria-atomic="true"
            data-vt={bulleNommee && i === 0 ? `bulle-${variante}` : undefined}
            // Fil ancré en bas au téléphone : la marge du premier élément (VueConversation.tsx, `ancreBas`).
            style={{
              ...(variante === "tel" ? { margin: "0", maxWidth: "88%", fontSize: "15.5px", ...(ancreBas && i === 0 ? { marginTop: "auto" } : {}) } : { margin: "0" }),
              ...(bulleNommee && i === 0 ? { viewTransitionName: `bulle-${variante}`, viewTransitionClass: "vt-bulle" } : {}),
            }}
          >
            {espacesFines(m.content)}
          </p>
        ) : (
          <Fragment key={m.id}>
            <ReponseClaire
              modele={modeleReponse(m.content, donneesDone(m))}
              texte={m.content}
              variante={variante}
              ouvrirVerifie={Boolean(m.verification?.ouvrir)}
              formations={m.formations}
              montre={m.id === derniere && tour.arrivee === "montre"}
              signale={Boolean(m.signale)}
              onSignaler={() => setSignal({ messageId: m.id, etat: "saisie" })}
              onReprendre={() => {
                const q = questionDe(messages, m.id)
                if (q && !tour.enCours) void tour.lancer(q)
              }}
            />
            {/* Sous la dernière réponse seulement (lot 6 de la mémoire) : propositions, « Claire a ajouté », jamais rangé (S1). */}
            {i === messages.length - 1 && tour.memoireTour && donneesDone(m).tour_id === tour.memoireTour.tourId && !reponseCachee ? (
              <SousLaReponse conversationId={id} tourId={tour.memoireTour.tourId} memoire={tour.memoireTour.memoire} formations={m.formations} />
            ) : null}
          </Fragment>
        ),
      )}
      {!scene && (tour.enCours || reponseCachee) && (
        <div className="claire" aria-live="polite">
          <Etapes etapes={tour.enCours && tour.etapes.length === 0 ? [tour.reprise ? REPRISE : LECTURE] : tour.etapes} enCours={tour.enCours} plie={tour.arrivee === "repli"} />
          {/* Hors de la liste des étapes : leur balisage reste celui de l'atelier, et cette phrase ne paraît qu'après un silence. */}
          {tour.phrase && (
            <p key={tour.phrase} className="attente-claire">
              {tour.phrase}
            </p>
          )}
        </div>
      )}
      {/* Filtre en panne à quota vide : personne ne peut dire s'il s'agit d'une détresse (contrat, 3.3). Texte de Matteo 12358, AIDE_DOUX du moteur. */}
      {tour.mur?.aide && <p className="doux">Si c&apos;est lourd en ce moment, tu peux en parler au psy de ton lycée ou de ta fac, ou à une personne de confiance.</p>}
      {!scene && panne && <LignePanne genre={panne.genre} onReessayer={() => tour.reessayer(panne.question)} />}
    </>
  )

  const suivi = { enCours: tour.enCours, arrivee: tour.arrivee }
  const symbole = scene ? null : <SymboleVoyageur key={tours} enCours={tour.enCours} arrivee={tour.arrivee} />
  const derniereReponse = messages.findLast((m) => m.role === "assistant")
  const apresCrise = Boolean(derniereReponse && messages.at(-1) === derniereReponse && donneesDone(derniereReponse).crise)
  const champ = (variante: Variante) => (
    <ChampConversation variante={variante} enCours={tour.enCours} apresCrise={apresCrise} onEnvoyer={(q) => void tour.lancer(q)} onArreter={tour.arreter} mur={tour.mur} onFermerMur={tour.fermerMur} retour={`/conversation/${id}`} />
  )
  const calque = (variante: Variante) =>
    signal ? <FenetreSignaler key={signal.messageId} variante={variante} etat={signal.etat} onFini={finSignal} onEnvoyer={(motif, detail) => void envoyer(motif, detail)} /> : undefined
  const confirmation = (variante: Variante) => <ConfirmationSignalement visible={confirme} variante={variante} />

  return (
    <Coquille
      ecran="conversation"
      ordi={<VueConversationOrdi titre={titre} fil={fil("ordi")} champ={champ("ordi")} symbole={symbole} confirmation={confirmation("ordi")} calque={calque("ordi")} ancreBas={ancreBas} suivi={suivi} />}
      tel={<VueConversationTel titre={titre} fil={fil("tel")} champ={champ("tel")} symbole={symbole} confirmation={confirmation("tel")} calque={calque("tel")} confirmationVisible={confirme} suivi={suivi} />}
      styleTel={{ background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", gap: "8px" }}
    />
  )
}
