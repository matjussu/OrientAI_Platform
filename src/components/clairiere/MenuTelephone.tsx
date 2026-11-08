"use client"

import "@/styles/clairiere/v3-menu.css"

import Link from "next/link"
import { useEffect, useRef, type CSSProperties } from "react"

import { useConversations } from "@/contexts/conversations-context"
import { usePossibilites } from "@/contexts/possibilites-context"
import { useDroits } from "@/contexts/droits-context"
import { useProfile } from "@/contexts/profile-context"
import { libelleJour } from "@/lib/clairiere/historique"
import { prenomAffiche } from "@/lib/clairiere/prenom"

import { useCoquille } from "./Coquille"
import { useGlisser } from "./use-glisser"
import { useGlisserFeuille, useMouvementFeuille } from "./use-mouvement-menu"
import { Grain } from "./Decor"
import { IcoCalendrier, IcoFlecheDroite, IcoHorloge, IcoPersonne, IcoPlus, IcoReglages, IcoSignet } from "./icones"

/**
 * Menu du téléphone : feuille du bas verte (atelier : écran 1.4 Home-1d-menu-tel-feuille-verte pour la
 * première visite, 1.5 Home-2-menu-tel-retour pour le retour). Styles en ligne repris par
 * scripts/refonte-clairiere/vers-jsx.mjs.
 */
const TUILE: CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center", gap: "9px", padding: "16px 6px 13px", borderRadius: "18px", background: "rgba(244,241,232,.07)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.08)", color: "#F4F1E8", textDecoration: "none", fontSize: "13.5px", fontWeight: "700", textAlign: "center" }
const PASTILLE: CSSProperties = { width: "40px", height: "40px", borderRadius: "99px", color: "#1F3D2B", display: "inline-flex", alignItems: "center", justifyContent: "center" }
const SOUS_TITRE: CSSProperties = { fontSize: "12px", fontWeight: "600", color: "#CFDCC6" }
const CARTE_QUESTION: CSSProperties = { flex: "none", width: "214px", minHeight: "108px", display: "flex", flexDirection: "column", gap: "6px", padding: "14px 14px 12px", borderRadius: "18px", background: "rgba(244,241,232,.07)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.08)", color: "#F4F1E8", textDecoration: "none" }

export function MenuTelephone() {
  const { profile } = useProfile()
  const { moi, ouvrirInvitation } = useDroits()
  const { conversations, setActiveId, startNewConversation } = useConversations()
  const possibilites = usePossibilites()
  const { fermerMenu, menuSortie, finSortieMenu, aujourdhui } = useCoquille()
  const nav = useRef<HTMLElement>(null)
  const voile = useRef<HTMLButtonElement>(null)
  useMouvementFeuille(nav, voile, menuSortie, finSortieMenu, 2)
  useGlisserFeuille(nav, voile, fermerMenu)
  const rangee = useRef<HTMLDivElement>(null)
  useGlisser(rangee, { seulementSouris: true })

  const nbPossibilites = possibilites?.pret ? possibilites.donnees.items.length : 0
  // Retour : au moins une question, ou un prénom (écran 1.5). Première visite sinon (écran 1.4).
  const retour = conversations.length > 0 || profile !== null

  useEffect(() => {
    // Sans défilement : la feuille entre par le bas (use-mouvement-menu), et focus() ferait défiler le conteneur pour la
    // montrer tout de suite, annulant la montée (mesure du 15/10 : .cq-tel défilé de 373 px, feuille immobile).
    nav.current?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true })
    // Feuille modale : Tab tourne dans la nav (le voile, cible de toucher, reste hors cycle), comme la fiche, Réglages et
    // Signaler. Sans ce piège, le focus sortait vers le lien d'évitement, hors de la page inerte (16/10 : 4 sur 28).
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermerMenu()
      if (e.key !== "Tab" || !nav.current) return
      const f = [...nav.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")]
      const i = f.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey && i <= 0) {
        e.preventDefault()
        f.at(-1)?.focus({ preventScroll: true })
      } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) {
        e.preventDefault()
        f[0]?.focus({ preventScroll: true })
      }
    }
    window.addEventListener("keydown", touche)
    return () => window.removeEventListener("keydown", touche)
  }, [fermerMenu])



  // Sous-titre absent (sous = null) : l'atelier n'a pas d'écran pour ce cas (retour sans formation sauvegardée),
  // la tuile garde alors son titre seul comme à la première visite plutôt qu'un texte inventé.
  const tuile = (href: string, couleur: string, icone: React.ReactNode, titre: string, sous: string | null, relatif: boolean) => (
    <Link className="mt-tuile" href={href} onClick={fermerMenu} style={relatif && retour ? { ...TUILE, position: "relative" } : TUILE}>
      <span className="mt-pastille" style={{ ...PASTILLE, background: couleur }}>{icone}</span>
      {retour && sous ? (
        <span style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          {titre}
          <small className="mt-sous" style={SOUS_TITRE}>{sous}</small>
        </span>
      ) : (
        titre
      )}
    </Link>
  )

  return (
    <>
      <button ref={voile} className="mt-voile" type="button" aria-label="Fermer le menu" onClick={fermerMenu} style={{ position: "absolute", inset: "0", border: "0", padding: "0", background: "rgba(15,31,22,.42)", cursor: "pointer" }} />
      {/* touchAction pan-x : le glissé vertical est à la feuille (useGlisserFeuille), le navigateur ne le prend pas pour un
          défilement ; l'horizontal reste permis pour que la rangée « Vos questions » défile nativement (pan-x dans pan-x,
          quelle que soit la façon dont le navigateur croise les touch-action des ancêtres). */}
      <nav ref={nav} className="mt-feuille" aria-label="Menu" style={{ touchAction: "pan-x", position: "absolute", left: "8px", right: "8px", bottom: "8px", borderRadius: "30px", overflow: "hidden", padding: "10px 16px 16px", display: "flex", flexDirection: "column", gap: "14px", background: "linear-gradient(165deg, #2F5440 0%, #224331 45%, #1A3424 100%)", color: "#F4F1E8", boxShadow: "inset 0 1px 0 rgba(255,255,255,.14), 0 -16px 50px rgba(5,14,9,.45)" }}>
        <Grain style={{ opacity: ".14" }} />
        <div aria-hidden="true" className="mt-poignee" style={{ alignSelf: "center", width: "38px", height: "5px", borderRadius: "9px", background: "rgba(244,241,232,.28)", position: "relative" }} />

        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: "12px" }}>
          {/* Même logique que la carte de la barre latérale : Mon compte s'ouvre ici au téléphone. Droits inconnus ou panne : la ligne d'avant. */}
          {moi?.connecte ? (
            <Link className="mt-compte" href="/compte" onClick={fermerMenu} style={{ flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "12px", color: "#F4F1E8", textDecoration: "none", minHeight: "48px" }}>
              <span className="mt-avatar" style={{ width: "42px", height: "42px", flex: "none", borderRadius: "13px", background: "#5E8A5A", color: "#F4F1E8", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: "700", fontSize: "17px" }}>
                {(moi.prenom ?? "V").charAt(0).toUpperCase()}
              </span>
              <span style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
                <b style={{ fontSize: "16px" }}>{moi.prenom ? prenomAffiche(moi.prenom) : "Vous"}</b>
                <small className="mt-sous" style={{ fontSize: "13px", color: "#CFDCC6" }}>Mon compte</small>
              </span>
            </Link>
          ) : moi ? (
            <button className="mt-compte" type="button" onClick={() => { fermerMenu(); ouvrirInvitation() }} style={{ flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "12px", color: "#F4F1E8", background: "none", border: "0", padding: "0", font: "inherit", textAlign: "left", cursor: "pointer", minHeight: "48px" }}>
              <span className="mt-avatar" style={{ width: "42px", height: "42px", flex: "none", borderRadius: "13px", background: "#5E8A5A", color: "#F4F1E8", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                <IcoPersonne taille={20} />
              </span>
              <span style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
                <b style={{ fontSize: "16px" }}>Se connecter</b>
                <small className="mt-sous" style={{ fontSize: "13px", color: "#CFDCC6" }}>Ou créer un compte</small>
              </span>
            </button>
          ) : (
          <Link
            className="mt-compte"
            href="/reglages"
            onClick={fermerMenu}
            style={{ flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "12px", color: "#F4F1E8", textDecoration: "none", minHeight: "48px" }}
          >
            {profile ? (
              <span className="mt-avatar" style={{ width: "42px", height: "42px", flex: "none", borderRadius: "13px", background: "#5E8A5A", color: "#F4F1E8", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "17px", fontWeight: "700" }}>
                {profile.firstName.charAt(0).toUpperCase()}
              </span>
            ) : (
              <span className="mt-avatar" style={{ width: "42px", height: "42px", flex: "none", borderRadius: "13px", background: "#5E8A5A", color: "#F4F1E8", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                <IcoPersonne taille={20} />
              </span>
            )}
            <span style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
              <b style={{ fontSize: "16px" }}>{profile ? prenomAffiche(profile.firstName) : "Ajouter votre prénom"}</b>
              {profile && <small className="mt-sous" style={{ fontSize: "13px", color: "#CFDCC6" }}>Votre profil</small>}
            </span>
          </Link>
          )}
          <Link
            href="/reglages"
            aria-label="Réglages"
            className="mt-reglages"
            onClick={fermerMenu}
            style={{ width: "44px", height: "44px", flex: "none", borderRadius: "99px", background: "rgba(244,241,232,.08)", border: "1px solid rgba(244,241,232,.14)", color: "#F4F1E8", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
          >
            <IcoReglages taille={20} />
          </Link>
        </div>

        <Link
          className="mt-nouvelle"
          href="/"
          onClick={() => {
            startNewConversation()
            fermerMenu()
          }}
          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", minHeight: "50px", borderRadius: "16px", background: "#F4F1E8", color: "#1F3D2B", fontSize: "15.5px", fontWeight: "700", textDecoration: "none", position: "relative", boxShadow: "0 8px 20px -10px rgba(0,0,0,.5)" }}
        >
          <IcoPlus taille={17} />
          Nouvelle question
        </Link>

        <div style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px" }}>
          {tuile("/mes-possibilites", "#CFDCC6", <IcoSignet taille={18} />, "Mes possibilités", nbPossibilites > 0 ? `${nbPossibilites} sauvegardée${nbPossibilites > 1 ? "s" : ""}` : null, true)}
          {tuile("/echeances", "#E8B04B", <IcoCalendrier taille={18} />, "Échéances", "Vos dates", true)}
          {tuile("/rendez-vous", "#F4F1E8", <IcoPersonne taille={18} />, "Rendez-vous", "Conseiller", false)}
        </div>

        {conversations.length === 0 ? (
          <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: "8px" }}>
            <p className="mt-lib" style={{ margin: "0", padding: "0 4px", fontSize: "12.5px", fontWeight: "700", letterSpacing: ".04em", color: "#CFDCC6" }}>VOS QUESTIONS</p>
            <p className="mt-vide" style={{ margin: "0", display: "flex", alignItems: "center", gap: "10px", padding: "12px 14px", borderRadius: "14px", border: "1.5px dashed rgba(244,241,232,.18)", fontSize: "14px", color: "#CFDCC6" }}>
              <IcoHorloge taille={18} style={{ flex: "none" }} />
              Elles s&apos;afficheront ici.
            </p>
          </div>
        ) : (
          <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 4px" }}>
              <p className="mt-lib" style={{ margin: "0", fontSize: "12.5px", fontWeight: "700", letterSpacing: ".04em", color: "#CFDCC6" }}>VOS QUESTIONS</p>
              {/* Page « Vos questions » (écran 1.7). */}
              <Link className="mt-tout" href="/questions" onClick={fermerMenu} style={{ fontSize: "13.5px", fontWeight: "700", color: "#F4F1E8", textDecoration: "none", minHeight: "32px", display: "inline-flex", alignItems: "center" }}>
                Tout voir
              </Link>
            </div>
            {/* Défilement natif au doigt, avec son élan (retour de Matteo du 21/10 : « peu fluide » quand la rangée suivait
                le pointeur en overflow: hidden) ; la souris garde le glissé (useGlisser). La rangée va d'un bord du menu
                à l'autre (Matteo : « qu'elles défilent jusqu'au bord du menu »), sa marge intérieure garde la première
                carte à sa place au repos, et la dernière à 16 px du bord en fin de course (lot1.css, .cq-rangee). */}
            <div
              ref={rangee}
              role="list"
              aria-label="Vos questions récentes"
              className="cq-rangee"
              style={{ display: "flex", gap: "8px", overflowX: "auto", overflowY: "hidden", margin: "0 -16px", paddingLeft: "16px", scrollPaddingInline: "16px", overscrollBehaviorX: "contain", touchAction: "pan-x" }}
            >
              {/* L'atelier met les liens directement dans role="list" ; chaque lien est ici dans un élément de
                  liste sans boîte (display: contents), pour l'accessibilité sans changer la mise en page. */}
              {conversations.map((c) => (
                <div key={c.id} role="listitem" style={{ display: "contents" }}>
                <Link
                  href={`/conversation/${c.id}`}
                  onClick={() => {
                    setActiveId(c.id)
                    fermerMenu()
                  }}
                  className="mt-question"
                  style={CARTE_QUESTION}
                >
                  <span className="mt-q-jour" style={{ fontSize: "12px", fontWeight: "700", letterSpacing: ".03em", color: "#9DB497" }}>{libelleJour(c.updatedAt, aujourdhui)}</span>
                  <span style={{ fontSize: "15.5px", fontWeight: "700", lineHeight: "1.3" }}>{c.title}</span>
                  <span className="mt-q-suite" style={{ marginTop: "auto", display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "13px", color: "#CFDCC6" }}>
                    Reprendre
                    <IcoFlecheDroite taille={14} />
                  </span>
                </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </nav>
    </>
  )
}
