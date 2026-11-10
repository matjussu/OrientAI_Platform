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

import { useCoquille } from "./Coquille"
// PROTOTYPE (ordre 2026-11-10-2145) : pistes d'avatar, hors production seulement ; sans piste, l'avatar de main tel quel.
import { AvatarProto } from "./prototype-barre/AvatarProto"
import { Grain } from "./Decor"
import { IcoCalendrier, IcoLoupe, IcoPersonne, IcoPlus, IcoReglages, IcoReplier, IcoSignet } from "./icones"
import { RechercheBarre } from "./RechercheHistorique"
import { useDebordement } from "./use-debordement"

/**
 * Barre latérale de l'ordinateur (atelier : écrans 1.1 Dir-1-matiere pour la première visite,
 * 1.5 Home-2-retour-ordi pour le retour, 1.7 Home-4-recherche-ordi pour la recherche ; actif : 5.1 et 2.2). Classes et styles en ligne repris
 * par scripts/refonte-clairiere/vers-jsx.mjs.
 */
const STYLE_ICONE_NAV = { background: "rgba(244,241,232,.08)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.08)" }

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
    <nav className={classe ? `side ${classe}` : "side"} aria-label="Navigation principale" style={{ position: "relative", overflow: "hidden", background: "linear-gradient(165deg, #2A4C37 0%, #1F3D2B 42%, #182F21 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.09), 0 1px 2px rgba(31,61,43,.18), 0 18px 40px -18px rgba(31,61,43,.45)" }}>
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
      <Link className="btn-nouvelle" href="/" onClick={nouvelle} style={{ position: "relative", boxShadow: "inset 0 -1px 0 rgba(31,61,43,.12), 0 6px 16px -8px rgba(0,0,0,.5)" }}>
        <IcoPlus />
        Nouvelle question
      </Link>
      <div className="nav" style={{ position: "relative" }}>
        <Link href="/mes-possibilites" {...actif("/mes-possibilites")}>
          <i style={STYLE_ICONE_NAV}>
            <IcoSignet />
          </i>
          Mes possibilités
          {nbPossibilites > 0 && (
            <span className="compte" style={{ color: "#CFDCC6" }}>
              {nbPossibilites}
            </span>
          )}
        </Link>
        <Link href="/echeances" {...actif("/echeances")}>
          <i style={STYLE_ICONE_NAV}>
            <IcoCalendrier />
          </i>
          Échéances
        </Link>
        <Link href="/rendez-vous" {...actif("/rendez-vous")}>
          <i style={STYLE_ICONE_NAV}>
            <IcoPersonne />
          </i>
          Rendez-vous
        </Link>
      </div>
      <div className="side-sep" aria-hidden="true" style={{ position: "relative", background: "rgba(244,241,232,.1)" }} />
      {recherche ? (
        <RechercheBarre fermer={() => setRecherche(false)} />
      ) : groupes.length === 0 ? (
        <>
          <p className="side-lib" style={{ position: "relative", color: "#CFDCC6" }}>
            Vos questions
          </p>
          <p className="side-vide" style={{ position: "relative", color: "#CFDCC6" }}>
            Elles s&apos;afficheront ici.
          </p>
        </>
      ) : (
        <>
          <div className="hist-tete" style={{ position: "relative" }}>
            <p className="side-lib" style={{ padding: "0", color: "#CFDCC6" }}>
              Vos questions
            </p>
            <button className="ico" type="button" aria-label="Rechercher dans vos questions" onClick={() => setRecherche(true)}>
              <IcoLoupe />
            </button>
          </div>
          <ul ref={refHist} className={defile ? "hist defile" : "hist"} style={{ position: "relative" }}>
            {groupes.map((g, i) => [
              <li key={g.libelle} className="hist-groupe" aria-hidden="true" style={i > 0 ? { paddingTop: "25px" } : undefined}>
                {g.libelle}
              </li>,
              ...g.entrees.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/conversation/${e.id}`}
                    {...(pathname === `/conversation/${e.id}` ? { className: "actif", "aria-current": "page" as const } : {})}
                    onClick={() => setActiveId(e.id)}
                  >
                    {e.titre}
                  </Link>
                </li>
              )),
            ])}
          </ul>
        </>
      )}
      <div className="carte-compte" style={{ position: "relative", padding: "6px 6px 6px 10px", background: "rgba(244,241,232,.07)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.07)" }}>
        {/* Le compte se lit au serveur (19, 17.x) ; droits inconnus ou panne : l'ancienne carte, sans rien promettre. */}
        {moi?.connecte ? (
          <Link href="/compte" style={{ flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "9px", color: "inherit", textDecoration: "none" }}>
            <AvatarProto prenom={moi.prenom ? prenomAffiche(moi.prenom) : null}>
              <span className="avatar" style={{ background: "#5E8A5A", fontSize: "15px" }}>
                {(moi.prenom ?? "V").charAt(0).toUpperCase()}
              </span>
            </AvatarProto>
            <span>
              <b>{moi.prenom ? prenomAffiche(moi.prenom) : "Vous"}</b>
              <small style={{ color: "#CFDCC6" }}>Mon compte</small>
            </span>
          </Link>
        ) : moi ? (
          <button type="button" onClick={() => ouvrirInvitation()} style={{ flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "9px", padding: "0", border: "0", background: "none", color: "inherit", font: "inherit", textAlign: "left", cursor: "pointer" }}>
            <AvatarProto prenom={null}>
              <span className="avatar" style={{ background: "#5E8A5A", fontSize: "15px" }}>
                <IcoPersonne />
              </span>
            </AvatarProto>
            <span>
              <b>Se connecter</b>
              <small style={{ color: "#CFDCC6" }}>Ou créer un compte</small>
            </span>
          </button>
        ) : (
        <Link href="/reglages" style={{ flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "9px", color: "inherit", textDecoration: "none" }}>
          {profile ? (
            <>
              <AvatarProto prenom={prenomAffiche(profile.firstName)}>
                <span className="avatar" style={{ background: "#5E8A5A", fontSize: "15px" }}>
                  {profile.firstName.charAt(0).toUpperCase()}
                </span>
              </AvatarProto>
              <span>
                <b>{prenomAffiche(profile.firstName)}</b>
                <small style={{ color: "#CFDCC6" }}>Votre profil</small>
              </span>
            </>
          ) : (
            <>
              <AvatarProto prenom={null}>
                <span className="avatar" style={{ background: "#5E8A5A" }}>
                  <IcoPersonne />
                </span>
              </AvatarProto>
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
          style={pathname === "/reglages" ? { color: "#F4F1E8", background: "rgba(244,241,232,.16)" } : { color: "#F4F1E8" }}
        >
          <IcoReglages />
        </Link>
      </div>
    </nav>
  )
}
