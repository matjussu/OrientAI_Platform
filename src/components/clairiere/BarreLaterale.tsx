"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useRef, useState } from "react"

import { useConversations } from "@/contexts/conversations-context"
import { usePossibilites } from "@/contexts/possibilites-context"
import { useDroits } from "@/contexts/droits-context"
import { useProfile } from "@/contexts/profile-context"
import { grouperHistorique } from "@/lib/clairiere/historique"
import { prenomAffiche } from "@/lib/clairiere/prenom"

import { AvatarPaysage } from "./AvatarPaysage"
import { useCoquille } from "./Coquille"
import { Grain } from "./Decor"
import { IcoCalendrier, IcoLoupe, IcoPersonne, IcoPlus, IcoReglages, IcoReplier, IcoSignet } from "./icones"
import { RechercheBarre } from "./RechercheHistorique"
import { SigneHistorique, useSigne } from "./SigneReponse"
import { useDebordement } from "./use-debordement"

/**
 * Barre latérale de l'ordinateur (atelier : écrans 1.1 Dir-1-matiere pour la première visite,
 * 1.5 Home-2-retour-ordi pour le retour, 1.7 Home-4-recherche-ordi pour la recherche ; actif : 5.1 et 2.2). Classes reprises
 * par scripts/refonte-clairiere/vers-jsx.mjs. Dessin « Calme » en vert et avatar Paysage (choix de Matteo, Telegram
 * 15054, ordre 2026-11-10-2320) : les couleurs sont dans src/styles/clairiere/barre-v3.css, plus aucune en ligne.
 */

export function BarreLaterale({ classe }: { classe?: string } = {}) {
  const { profile } = useProfile()
  const { moi, ouvrirInvitation } = useDroits()
  const { conversations, setActiveId, startNewConversation } = useConversations()
  const possibilites = usePossibilites()
  const { basculerRepli, aujourdhui, version } = useCoquille()
  const pathname = usePathname()
  const router = useRouter()
  const [recherche, setRecherche] = useState(false)
  const refHist = useRef<HTMLUListElement>(null)

  const nbPossibilites = possibilites?.pret ? possibilites.donnees.items.length : 0
  const groupes = grouperHistorique(
    conversations.map((c) => ({ id: c.id, titre: c.title, quand: c.updatedAt })),
    aujourdhui,
  )
  // La liste n'existe pas pendant la recherche : la clé change aussi à sa réapparition.
  const defile = useDebordement(refHist, `${conversations.length}-${recherche}`)
  const actif = (href: string) => (pathname === href ? { className: "actif", "aria-current": "page" as const } : {})

  const nouvelle = () => {
    startNewConversation()
    router.push("/")
  }


  return (
    <nav className={classe ? `side ${classe}` : "side"} aria-label="Navigation principale" style={{ position: "relative", overflow: "hidden" }}>
      <Grain style={{ opacity: ".14" }} />
      <div className="side-haut" style={{ position: "relative" }}>
        <Link href="/" aria-label="Clairière, accueil" style={{ display: "flex" }} onClick={nouvelle}>
          {/* eslint-disable-next-line @next/next/no-img-element -- logo officiel servi tel quel, tailles de l'atelier */}
          <img src={version === 3 ? "/clairiere/v3/lockup-sombre.svg" : "/clairiere/lockup-sombre.svg"} alt="" style={{ height: "27px", width: "117px" }} />
        </Link>
        <button className="ico" type="button" aria-label="Replier le menu" onClick={basculerRepli}>
          <IcoReplier />
        </button>
      </div>
      <Link className="btn-nouvelle" href="/" onClick={nouvelle} style={{ position: "relative" }}>
        <IcoPlus />
        Nouvelle question
      </Link>
      <div className="nav" style={{ position: "relative" }}>
        <Link href="/mes-possibilites" {...actif("/mes-possibilites")}>
          <i>
            <IcoSignet />
          </i>
          Mes possibilités
          {nbPossibilites > 0 && (
            <span className="compte">
              {nbPossibilites}
            </span>
          )}
        </Link>
        <Link href="/echeances" {...actif("/echeances")}>
          <i>
            <IcoCalendrier />
          </i>
          Échéances
        </Link>
        <Link href="/rendez-vous" {...actif("/rendez-vous")}>
          <i>
            <IcoPersonne />
          </i>
          Rendez-vous
        </Link>
      </div>
      <div className="side-sep" aria-hidden="true" style={{ position: "relative" }} />
      {recherche ? (
        <RechercheBarre fermer={() => setRecherche(false)} />
      ) : groupes.length === 0 ? (
        <>
          <p className="side-lib" style={{ position: "relative" }}>
            Vos questions
          </p>
          <p className="side-vide" style={{ position: "relative" }}>
            Elles s&apos;afficheront ici.
          </p>
        </>
      ) : (
        <>
          <div className="hist-tete" style={{ position: "relative" }}>
            <p className="side-lib" style={{ padding: "0" }}>
              Vos questions
            </p>
            <button className="ico" type="button" aria-label="Rechercher dans vos questions" onClick={() => setRecherche(true)}>
              <IcoLoupe />
            </button>
          </div>
          <ul ref={refHist} className={defile ? "hist defile" : "hist"} style={{ position: "relative" }}>
            {groupes.map((g) => [
              <li key={g.libelle} className="hist-groupe" aria-hidden="true">
                {g.libelle}
              </li>,
              ...g.entrees.map((e) => (
                <li key={e.id}>
                  <LienHistorique id={e.id} titre={e.titre} actif={pathname === `/conversation/${e.id}`} onClick={() => setActiveId(e.id)} />
                </li>
              )),
            ])}
          </ul>
        </>
      )}
      <div className="carte-compte" style={{ position: "relative" }}>
        {/* Le compte se lit au serveur (19, 17.x) ; droits inconnus ou panne : l'ancienne carte, sans rien promettre. */}
        {moi?.connecte ? (
          <Link href="/compte" style={{ flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "9px", color: "inherit", textDecoration: "none" }}>
            <AvatarPaysage prenom={moi.prenom} className="avatar" />
            <span>
              <b>{moi.prenom ? prenomAffiche(moi.prenom) : "Vous"}</b>
              <small>Mon compte</small>
            </span>
          </Link>
        ) : moi ? (
          <button type="button" onClick={() => ouvrirInvitation()} style={{ flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "9px", border: "0", background: "none", color: "inherit", font: "inherit", textAlign: "left", cursor: "pointer" }}>
            <AvatarPaysage prenom={null} className="avatar" />
            <span>
              <b>Se connecter</b>
              <small>Ou créer un compte</small>
            </span>
          </button>
        ) : (
        <Link href="/reglages" style={{ flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "9px", color: "inherit", textDecoration: "none" }}>
          {profile ? (
            <>
              <AvatarPaysage prenom={profile.firstName} className="avatar" />
              <span>
                <b>{prenomAffiche(profile.firstName)}</b>
                <small>Votre profil</small>
              </span>
            </>
          ) : (
            <>
              <AvatarPaysage prenom={null} className="avatar" />
              <span>
                <b>Ajouter votre prénom</b>
              </span>
            </>
          )}
        </Link>
        )}
        {/* Sur la page Réglages, la roue est active (atelier, écran 9.1 : Reg-1-page-ordi). */}
        <Link
          className="ico"
          href="/reglages"
          aria-label="Réglages"
          {...(pathname === "/reglages" ? { "aria-current": "page" as const } : {})}
        >
          <IcoReglages />
        </Link>
      </div>
    </nav>
  )
}

/** Une conversation de « Vos questions », avec le signe d'une réponse en cours ou arrivée ailleurs (SigneReponse.tsx, lot S3 de la reprise). */
function LienHistorique({ id, titre, actif, onClick }: { id: string; titre: string; actif: boolean; onClick: () => void }) {
  const signe = useSigne(id)
  return (
    <Link href={`/conversation/${id}`} {...(actif ? { className: "actif", "aria-current": "page" as const } : {})} data-signe={signe ?? undefined} onClick={onClick}>
      {/* Deux lignes au plus (décision D4) : la coupe est sur ce span sans marge, pas sur le lien, dont la
          marge basse laissait voir le haut de la troisième ligne (rejeu break-ui du 11/11). */}
      <span className="hist-t">{titre}</span>
      <SigneHistorique signe={signe} />
    </Link>
  )
}
