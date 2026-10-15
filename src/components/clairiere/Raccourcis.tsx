import Link from "next/link"

/**
 * Calendrier vide de l'ordinateur (atelier : écran 1.3 Home-1c-calendrier-vide-ordi) : trois cartes vers Mes
 * possibilités, Échéances et Rendez-vous, à la place de la frise quand aucune date n'est à venir. Balisage, textes et
 * tracés recopiés par scripts/refonte-clairiere/vers-jsx.mjs ; seuls les liens « # » sont remplacés par les routes.
 */
export function Raccourcis() {
  return (
    <nav className="raccourcis" aria-label="Pour commencer" style={{ height: "196px", flex: "none" }}>
      {" "}
      <Link className="raccourci" href="/mes-possibilites" style={{ background: "linear-gradient(155deg, #FBF9F3 55%, rgba(207,220,198,.55))" }}>
        {" "}
        <span className="raccourci-ico" style={{ background: "#CFDCC6", color: "#1F3D2B" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 4h12v16l-6-4-6 4z" />
          </svg>
        </span>
        {" "}
        <span className="raccourci-titre">
          {"Mes possibilités"}
        </span>
        {" "}
        <span className="raccourci-texte">
          {"Sauvegardez les formations qui vous intéressent pour les retrouver ici."}
        </span>
        {" "}
        <span className="raccourci-lien">
          {"Ajouter mes formations "}
          <span aria-hidden="true">
            {"→"}
          </span>
        </span>
        {" "}
      </Link>
      {" "}
      <Link className="raccourci" href="/calendrier" style={{ background: "linear-gradient(155deg, #FBF9F3 55%, rgba(246,227,184,.65))" }}>
        {" "}
        <span className="raccourci-ico" style={{ background: "#E8B04B", color: "#1F3D2B" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </svg>
        </span>
        {" "}
        <span className="raccourci-titre">
          {"Échéances"}
        </span>
        {" "}
        <span className="raccourci-texte">
          {"Aucune date à venir pour l'instant. Les dates clés de votre année s'afficheront ici."}
        </span>
        {" "}
        <span className="raccourci-lien">
          {"Voir mes échéances "}
          <span aria-hidden="true">
            {"→"}
          </span>
        </span>
        {" "}
      </Link>
      {" "}
      <Link className="raccourci" href="/rendez-vous" style={{ background: "linear-gradient(155deg, #FBF9F3 55%, rgba(127,161,118,.30))" }}>
        {" "}
        <span className="raccourci-ico" style={{ background: "#1F3D2B", color: "#F4F1E8" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
        </span>
        {" "}
        <span className="raccourci-titre">
          {"Rendez-vous"}
        </span>
        {" "}
        <span className="raccourci-texte">
          {/* Décision Matteo 12697 (15/10) : texte de l'équipe, la prod n'a que la version équipe de Rendez-vous ; écart
            déclaré dans verify/clairiere/ecarts-acceptes-lot1.json. */}
        {"Échangez 20\u00a0minutes en visio avec l'équipe de Clairière."}
        </span>
        {" "}
        <span className="raccourci-lien">
          {"Prendre rendez-vous "}
          <span aria-hidden="true">
            {"→"}
          </span>
        </span>
        {" "}
      </Link>
      {" "}
    </nav>
  )
}
