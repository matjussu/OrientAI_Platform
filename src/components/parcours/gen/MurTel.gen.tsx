/* eslint-disable */
// @ts-nocheck
// Généré par scripts/refonte-clairiere/parcours-vers-jsx.mjs depuis l'atelier (I10-1-tel). Ne pas modifier à la main.
export function CarteAccueil({ v }: { v: any }) {
  return (
    <>
      <article className="of-esc mu-carte" role="dialog" aria-label={v.mur_titre} onClick={v.souffle} onKeyDown={v.touche_mur} style={{ "--k": "0", "--h": "66px", "--r": "22px", "--puce": "#F6C445", height: "236px" }}>
        <div className="mu-corps" style={{ position: "relative", boxSizing: "border-box", height: "100%", padding: "18px 18px", display: "flex", flexDirection: "column", gap: "8px" }}>
          <h2 style={{ "--i": "0", margin: "0", fontSize: "25px", fontWeight: "700", letterSpacing: "-.03em", lineHeight: "1.1", color: "#FFFEFA" }}>
            {v.mur_titre}
          </h2>
          <p style={{ "--i": "1", margin: "0", fontSize: "15px", fontWeight: "500", lineHeight: "1.32" }}>
            {v.mur_txt}
          </p>
          <div style={{ "--i": "2", display: "flex", alignItems: "center", gap: "6px", marginTop: "auto" }}>
            {v.mur_offres ? (
              <>
                <button type="button" className="of-b mu-offres" onClick={v.voir_offres} style={{ background: "#FFFEFA", color: "#127A49", width: "auto", flex: "1", height: "46px" }}>
                  {"Voir les offres"}
                </button>
                <button type="button" className="mu-plus" onClick={v.fermer_mur}>
                  {"Plus tard"}
                </button>
              </>
            ) : null}
            {v.mur_pause ? (
              <>
                <button type="button" className="of-b mu-offres" onClick={v.fermer_mur} style={{ background: "#FFFEFA", color: "#127A49", width: "auto", flex: "1", height: "46px" }}>
                  {"Compris"}
                </button>
              </>
            ) : null}
          </div>
        </div>
      </article>
    </>
  )
}

export function CarteConversation({ v }: { v: any }) {
  return (
    <>
      <article className="of-esc mu-carte" role="dialog" aria-label={v.mur_titre} onClick={v.souffle} onKeyDown={v.touche_mur} style={{ "--k": "0", "--h": "66px", "--r": "22px", "--puce": "#F6C445", height: "236px" }}>
        <div className="mu-corps" style={{ position: "relative", boxSizing: "border-box", height: "100%", padding: "18px 18px", display: "flex", flexDirection: "column", gap: "8px" }}>
          <h2 style={{ "--i": "0", margin: "0", fontSize: "25px", fontWeight: "700", letterSpacing: "-.03em", lineHeight: "1.1", color: "#FFFEFA" }}>
            {v.mur_titre}
          </h2>
          <p style={{ "--i": "1", margin: "0", fontSize: "15px", fontWeight: "500", lineHeight: "1.32" }}>
            {v.mur_txt}
          </p>
          <div style={{ "--i": "2", display: "flex", alignItems: "center", gap: "6px", marginTop: "auto" }}>
            {v.mur_offres ? (
              <>
                <button type="button" className="of-b mu-offres" onClick={v.voir_offres} style={{ background: "#FFFEFA", color: "#127A49", width: "auto", flex: "1", height: "46px" }}>
                  {"Voir les offres"}
                </button>
                <button type="button" className="mu-plus" onClick={v.fermer_mur}>
                  {"Plus tard"}
                </button>
              </>
            ) : null}
            {v.mur_pause ? (
              <>
                <button type="button" className="of-b mu-offres" onClick={v.fermer_mur} style={{ background: "#FFFEFA", color: "#127A49", width: "auto", flex: "1", height: "46px" }}>
                  {"Compris"}
                </button>
              </>
            ) : null}
          </div>
        </div>
      </article>
    </>
  )
}

export function Invitation({ v }: { v: any }) {
  return (
    <>
      <div className="vi-fond" data-ouvert={v.invit_ouverte} onClick={v.fond_invit} onKeyDown={v.touche_invit}>
        <div className="vi-carte" role="dialog" aria-modal="true" aria-labelledby="vi-t" data-tel="oui">
          <img src="/clairiere/parcours/bande-tel.svg" alt="" style={{ height: "210px" }} />
          <div style={{ padding: "24px 22px 18px", gap: "12px", display: "flex", flexDirection: "column" }}>
            <h2 id="vi-t" style={{ margin: "0", fontSize: "42px", lineHeight: "1.02", fontWeight: "700", letterSpacing: "-.038em", color: "#14352A", textAlign: "center" }}>
              {v.invit_titre}
            </h2>
            <p style={{ margin: "0", fontSize: "16.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
              {v.invit_txt}
            </p>
            <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <button type="button" className="vi-creer" onClick={v.vers_creer}>
                {v.invit_action}
              </button>
              {v.invit_cnx ? (
                <>
                  <p style={{ margin: "0", textAlign: "center", fontSize: "14.5px", color: "#4A5C50" }}>
                    {"Déjà un compte ? "}
                    <button type="button" className="vi-l" onClick={v.vers_cnx} style={{ height: "auto", fontSize: "14.5px" }}>
                      {"Se connecter"}
                    </button>
                  </p>
                </>
              ) : null}
            </div>
            <button type="button" className="vi-plus" onClick={v.ferme_invit}>
              {"Plus tard"}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

export function Pastilles({ v }: { v: any }) {
  return (
    <>
      {v.etat_inscrire ? (
        <>
          <button type="button" className="mu-etat" data-tel="oui" onClick={v.voir_invit} style={{ background: "#14352A", color: "#FFFEFA" }}>
            <i aria-hidden="true">
              <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" dangerouslySetInnerHTML={{ __html: "<defs></defs><circle class=\"of-sol\" cx=\"25.919999999999998\" cy=\"12.959999999999999\" r=\"8.64\" fill=\"#F6C445\"></circle><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M2.5 36.0 C2.9 33.3 3.1 30.5 3.1 30.5 L4.0 30.5 C4.1 30.5 4.3 33.3 4.7 36.0Z\" fill=\"#0A4A2C\"></path><path d=\"M3.6 8.6 C11.7 16.5 10.8 28.6 3.6 31.9 C-3.6 28.6 -4.5 16.5 3.6 8.6Z\" fill=\"#0B5733\"></path><path d=\"M3.6 8.6 C11.7 16.5 10.8 28.6 3.6 31.9Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M3.6 31.9 L3.6 10.9\"></path><path d=\"M3.6 27.8 Q1.3 26.6 -0.6 25.1\"></path><path d=\"M3.6 27.8 Q5.9 26.6 7.8 25.1\"></path><path d=\"M3.6 21.9 Q0.8 20.7 -1.5 19.2\"></path><path d=\"M3.6 21.9 Q6.4 20.7 8.7 19.2\"></path><path d=\"M3.6 16.0 Q1.7 14.8 0.2 13.3\"></path><path d=\"M3.6 16.0 Q5.5 14.8 7.0 13.3\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M31.0 36.0 C31.4 34.4 31.6 32.9 31.7 32.9 L32.7 32.9 C32.8 32.9 33.0 34.4 33.4 36.0Z\" fill=\"#0A4A2C\"></path><path d=\"M32.2 23.8 L37.2 35.5 Q32.2 36.7 27.3 35.5Z\" fill=\"#0B5733\"></path><path d=\"M32.2 23.8 L27.3 35.5 Q29.7 36.1 32.2 36.1Z\" fill=\"#0E6A3E\"></path><path d=\"M32.2 19.8 L36.1 29.9 Q32.2 30.9 28.4 29.9Z\" fill=\"#0B5733\"></path><path d=\"M32.2 19.8 L28.4 29.9 Q30.3 30.4 32.2 30.4Z\" fill=\"#0E6A3E\"></path><path d=\"M32.2 15.8 L35.0 24.3 Q32.2 25.0 29.5 24.3Z\" fill=\"#0B5733\"></path><path d=\"M32.2 15.8 L29.5 24.3 Q30.8 24.7 32.2 24.7Z\" fill=\"#0E6A3E\"></path><path d=\"M32.2 11.8 L33.8 18.7 Q32.2 19.2 30.6 18.7Z\" fill=\"#0B5733\"></path><path d=\"M32.2 11.8 L30.6 18.7 Q31.4 19.0 32.2 19.0Z\" fill=\"#0E6A3E\"></path></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M16.7 36.0 C17.1 34.1 17.3 32.2 17.4 32.2 L18.3 32.2 C18.4 32.2 18.6 34.1 18.9 36.0Z\" fill=\"#0A4A2C\"></path><path d=\"M17.8 17.1 C21.6 22.6 21.2 30.9 17.8 33.2 C14.5 30.9 14.1 22.6 17.8 17.1Z\" fill=\"#0B5733\"></path><path d=\"M17.8 17.1 C21.6 22.6 21.2 30.9 17.8 33.2Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M17.8 33.2 L17.8 18.7\"></path><path d=\"M17.8 30.3 Q16.8 29.5 15.9 28.5\"></path><path d=\"M17.8 30.3 Q18.9 29.5 19.8 28.5\"></path><path d=\"M17.8 26.3 Q16.5 25.5 15.5 24.4\"></path><path d=\"M17.8 26.3 Q19.2 25.5 20.2 24.4\"></path><path d=\"M17.8 22.2 Q17.0 21.4 16.3 20.4\"></path><path d=\"M17.8 22.2 Q18.7 21.4 19.4 20.4\"></path></g></g></g>" }} />
            </i>
            <span>
              {"S'inscrire"}
            </span>
          </button>
        </>
      ) : null}
      {v.etat_offres ? (
        <>
          <button type="button" className="mu-etat" data-tel="oui" onClick={v.voir_offres} style={{ background: "#F6C445", color: "#14352A" }}>
            <i aria-hidden="true">
              <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"et22tc1\"><ellipse cx=\"31.7\" cy=\"16.0\" rx=\"10.2\" ry=\"10.8\"></ellipse></clipPath><clipPath id=\"et22tc2\"><ellipse cx=\"18.8\" cy=\"21.0\" rx=\"7.6\" ry=\"8.1\"></ellipse></clipPath><clipPath id=\"et22tc3\"><ellipse cx=\"9.3\" cy=\"24.6\" rx=\"5.8\" ry=\"6.1\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M30.5 36.0 C31.0 28.9 31.1 21.9 31.2 21.9 L32.2 21.9 C32.3 21.9 32.5 28.9 32.9 36.0Z\" fill=\"#14352A\"></path><ellipse cx=\"31.7\" cy=\"16.0\" rx=\"10.2\" ry=\"10.8\" fill=\"#1F5A3F\"></ellipse><g clip-path=\"url(#et22tc1)\"><ellipse cx=\"28.7\" cy=\"14.2\" rx=\"10.2\" ry=\"10.8\" fill=\"#2F7A56\"></ellipse></g><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M31.7 26.7 L31.7 9.7\"></path><path d=\"M31.7 23.3 Q34.9 22.4 38.0 19.6\"></path><path d=\"M31.7 20.5 Q28.2 19.6 24.6 16.8\"></path><path d=\"M31.7 18.3 Q34.8 17.5 37.8 14.7\"></path><path d=\"M31.7 16.2 Q28.9 15.3 26.0 12.5\"></path><path d=\"M31.7 13.8 Q33.6 12.9 35.4 10.1\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M17.6 36.0 C18.0 30.7 18.2 25.4 18.3 25.4 L19.3 25.4 C19.4 25.4 19.6 30.7 20.0 36.0Z\" fill=\"#14352A\"></path><ellipse cx=\"18.8\" cy=\"21.0\" rx=\"7.6\" ry=\"8.1\" fill=\"#1F5A3F\"></ellipse><g clip-path=\"url(#et22tc2)\"><ellipse cx=\"16.5\" cy=\"19.7\" rx=\"7.6\" ry=\"8.1\" fill=\"#2F7A56\"></ellipse></g><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M18.8 29.1 L18.8 16.3\"></path><path d=\"M18.8 26.5 Q21.2 25.9 23.5 23.8\"></path><path d=\"M18.8 24.4 Q16.2 23.8 13.5 21.7\"></path><path d=\"M18.8 22.8 Q21.1 22.1 23.4 20.0\"></path><path d=\"M18.8 21.2 Q16.7 20.5 14.6 18.4\"></path><path d=\"M18.8 19.4 Q20.2 18.8 21.6 16.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M8.1 36.0 C8.5 32.0 8.7 28.0 8.8 28.0 L9.8 28.0 C9.9 28.0 10.1 32.0 10.5 36.0Z\" fill=\"#14352A\"></path><ellipse cx=\"9.3\" cy=\"24.6\" rx=\"5.8\" ry=\"6.1\" fill=\"#1F5A3F\"></ellipse><g clip-path=\"url(#et22tc3)\"><ellipse cx=\"11.0\" cy=\"23.6\" rx=\"5.8\" ry=\"6.1\" fill=\"#2F7A56\"></ellipse></g><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M9.3 30.7 L9.3 21.0\"></path><path d=\"M9.3 28.8 Q11.1 28.3 12.9 26.7\"></path><path d=\"M9.3 27.2 Q7.3 26.7 5.3 25.1\"></path><path d=\"M9.3 26.0 Q11.0 25.5 12.8 23.9\"></path><path d=\"M9.3 24.7 Q7.7 24.2 6.1 22.6\"></path><path d=\"M9.3 23.4 Q10.3 22.9 11.4 21.3\"></path></g></g></g>" }} />
            </i>
            <span>
              {"Voir les offres"}
            </span>
          </button>
        </>
      ) : null}
      {v.etat_premium ? (
        <>
          <button type="button" className="mu-etat" data-tel="oui" onClick={v.voir_compte} style={{ background: "#127A49", color: "#FFFEFA" }}>
            <i aria-hidden="true">
              <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"et23tc1\"><ellipse cx=\"9.1\" cy=\"15.1\" rx=\"10.6\" ry=\"11.2\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M7.9 36.0 C8.3 28.7 8.5 21.3 8.6 21.3 L9.5 21.3 C9.6 21.3 9.8 28.7 10.3 36.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"9.1\" cy=\"15.1\" rx=\"10.6\" ry=\"11.2\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#et23tc1)\"><ellipse cx=\"12.2\" cy=\"13.3\" rx=\"10.6\" ry=\"11.2\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M9.1 26.4 L9.1 8.6\"></path><path d=\"M9.1 22.8 Q12.3 21.9 15.6 19.0\"></path><path d=\"M9.1 19.9 Q5.4 19.0 1.6 16.0\"></path><path d=\"M9.1 17.6 Q12.2 16.7 15.4 13.8\"></path><path d=\"M9.1 15.4 Q6.1 14.5 3.1 11.6\"></path><path d=\"M9.1 12.9 Q11.0 12.0 12.9 9.1\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M13.4 36.0 C13.8 33.9 14.0 31.9 14.1 31.9 L15.0 31.9 C15.1 31.9 15.2 33.9 15.6 36.0Z\" fill=\"#0A4A2C\"></path><path d=\"M14.5 15.5 C18.6 21.4 18.2 30.5 14.5 32.9 C10.9 30.5 10.4 21.4 14.5 15.5Z\" fill=\"#0B5733\"></path><path d=\"M14.5 15.5 C18.6 21.4 18.2 30.5 14.5 32.9Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M14.5 32.9 L14.5 17.2\"></path><path d=\"M14.5 29.8 Q13.4 29.0 12.4 27.8\"></path><path d=\"M14.5 29.8 Q15.7 29.0 16.6 27.8\"></path><path d=\"M14.5 25.4 Q13.1 24.5 12.0 23.4\"></path><path d=\"M14.5 25.4 Q15.9 24.5 17.1 23.4\"></path><path d=\"M14.5 21.0 Q13.6 20.1 12.8 19.0\"></path><path d=\"M14.5 21.0 Q15.5 20.1 16.2 19.0\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M29.0 36.0 C29.4 34.9 29.6 33.7 29.7 33.7 L30.7 33.7 C30.8 33.7 31.0 34.9 31.4 36.0Z\" fill=\"#0A4A2C\"></path><path d=\"M30.2 27.3 L33.8 35.6 Q30.2 36.5 26.7 35.6Z\" fill=\"#0B5733\"></path><path d=\"M30.2 27.3 L26.7 35.6 Q28.4 36.1 30.2 36.1Z\" fill=\"#0E6A3E\"></path><path d=\"M30.2 24.4 L33.0 31.6 Q30.2 32.3 27.5 31.6Z\" fill=\"#0B5733\"></path><path d=\"M30.2 24.4 L27.5 31.6 Q28.8 32.0 30.2 32.0Z\" fill=\"#0E6A3E\"></path><path d=\"M30.2 21.5 L32.2 27.6 Q30.2 28.1 28.3 27.6Z\" fill=\"#0B5733\"></path><path d=\"M30.2 21.5 L28.3 27.6 Q29.2 27.9 30.2 27.9Z\" fill=\"#0E6A3E\"></path><path d=\"M30.2 18.7 L31.4 23.6 Q30.2 23.9 29.1 23.6Z\" fill=\"#0B5733\"></path><path d=\"M30.2 18.7 L29.1 23.6 Q29.6 23.8 30.2 23.8Z\" fill=\"#0E6A3E\"></path></g></g>" }} />
            </i>
            <span>
              {"Premium"}
            </span>
          </button>
        </>
      ) : null}
      {v.etat_sup ? (
        <>
          <button type="button" className="mu-etat" data-tel="oui" onClick={v.voir_compte} style={{ background: "#DF3A17", color: "#FFFEFA" }}>
            <i aria-hidden="true">
              <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M6.3 36.0 C6.8 34.0 7.0 32.1 7.0 32.1 L8.0 32.1 C8.1 32.1 8.3 34.0 8.7 36.0Z\" fill=\"#8F1E07\"></path><path d=\"M7.5 20.8 L13.7 35.3 Q7.5 36.9 1.4 35.3Z\" fill=\"#A92409\"></path><path d=\"M7.5 20.8 L13.7 35.3 Q10.6 36.1 7.5 36.1Z\" fill=\"#C22E10\"></path><path d=\"M7.5 15.9 L12.3 28.4 Q7.5 29.6 2.7 28.4Z\" fill=\"#A92409\"></path><path d=\"M7.5 15.9 L12.3 28.4 Q9.9 29.0 7.5 29.0Z\" fill=\"#C22E10\"></path><path d=\"M7.5 10.9 L10.9 21.5 Q7.5 22.4 4.1 21.5Z\" fill=\"#A92409\"></path><path d=\"M7.5 10.9 L10.9 21.5 Q9.2 21.9 7.5 21.9Z\" fill=\"#C22E10\"></path><path d=\"M7.5 5.9 L9.5 14.5 Q7.5 15.1 5.5 14.5Z\" fill=\"#A92409\"></path><path d=\"M7.5 5.9 L9.5 14.5 Q8.5 14.8 7.5 14.8Z\" fill=\"#C22E10\"></path></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M14.8 36.0 C15.2 34.8 15.4 33.7 15.5 33.7 L16.5 33.7 C16.5 33.7 16.7 34.8 17.2 36.0Z\" fill=\"#8F1E07\"></path><path d=\"M16.0 26.9 L19.7 35.6 Q16.0 36.6 12.3 35.6Z\" fill=\"#A92409\"></path><path d=\"M16.0 26.9 L19.7 35.6 Q17.8 36.1 16.0 36.1Z\" fill=\"#C22E10\"></path><path d=\"M16.0 24.0 L18.8 31.5 Q16.0 32.2 13.1 31.5Z\" fill=\"#A92409\"></path><path d=\"M16.0 24.0 L18.8 31.5 Q17.4 31.8 16.0 31.8Z\" fill=\"#C22E10\"></path><path d=\"M16.0 21.0 L18.0 27.3 Q16.0 27.8 13.9 27.3Z\" fill=\"#A92409\"></path><path d=\"M16.0 21.0 L18.0 27.3 Q17.0 27.6 16.0 27.6Z\" fill=\"#C22E10\"></path><path d=\"M16.0 18.0 L17.2 23.2 Q16.0 23.5 14.8 23.2Z\" fill=\"#A92409\"></path><path d=\"M16.0 18.0 L17.2 23.2 Q16.6 23.3 16.0 23.3Z\" fill=\"#C22E10\"></path></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M30.0 36.0 C30.5 34.9 30.7 33.8 30.8 33.8 L31.7 33.8 C31.8 33.8 32.0 34.9 32.4 36.0Z\" fill=\"#8F1E07\"></path><path d=\"M31.2 27.6 L34.6 35.6 Q31.2 36.5 27.8 35.6Z\" fill=\"#A92409\"></path><path d=\"M31.2 27.6 L27.8 35.6 Q29.5 36.1 31.2 36.1Z\" fill=\"#C22E10\"></path><path d=\"M31.2 24.9 L33.9 31.8 Q31.2 32.5 28.6 31.8Z\" fill=\"#A92409\"></path><path d=\"M31.2 24.9 L28.6 31.8 Q29.9 32.1 31.2 32.1Z\" fill=\"#C22E10\"></path><path d=\"M31.2 22.1 L33.1 28.0 Q31.2 28.5 29.4 28.0Z\" fill=\"#A92409\"></path><path d=\"M31.2 22.1 L29.4 28.0 Q30.3 28.2 31.2 28.2Z\" fill=\"#C22E10\"></path><path d=\"M31.2 19.3 L32.3 24.1 Q31.2 24.4 30.1 24.1Z\" fill=\"#A92409\"></path><path d=\"M31.2 19.3 L30.1 24.1 Q30.7 24.3 31.2 24.3Z\" fill=\"#C22E10\"></path></g></g>" }} />
            </i>
            <span>
              {"Pack Parcoursup"}
            </span>
          </button>
        </>
      ) : null}
      {v.etat_mas ? (
        <>
          <button type="button" className="mu-etat" data-tel="oui" onClick={v.voir_compte} style={{ background: "#5A37D6", color: "#FFFEFA" }}>
            <i aria-hidden="true">
              <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"et25tc1\"><ellipse cx=\"5.1\" cy=\"15.4\" rx=\"10.5\" ry=\"11.1\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M25.6 36.0 C26.0 32.8 26.2 29.6 26.3 29.6 L27.1 29.6 C27.2 29.6 27.4 32.8 27.8 36.0Z\" fill=\"#321A80\"></path><path d=\"M26.7 3.8 C36.2 13.1 35.2 27.4 26.7 31.2 C18.2 27.4 17.2 13.1 26.7 3.8Z\" fill=\"#3D2098\"></path><path d=\"M26.7 3.8 C17.2 13.1 18.2 27.4 26.7 31.2Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M26.7 31.2 L26.7 6.6\"></path><path d=\"M26.7 26.3 Q24.0 25.0 21.8 23.2\"></path><path d=\"M26.7 26.3 Q29.4 25.0 31.6 23.2\"></path><path d=\"M26.7 19.4 Q23.4 18.1 20.8 16.3\"></path><path d=\"M26.7 19.4 Q30.0 18.1 32.7 16.3\"></path><path d=\"M26.7 12.5 Q24.5 11.1 22.7 9.4\"></path><path d=\"M26.7 12.5 Q28.9 11.1 30.7 9.4\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M3.9 36.0 C4.3 28.7 4.5 21.5 4.6 21.5 L5.6 21.5 C5.7 21.5 5.9 28.7 6.3 36.0Z\" fill=\"#321A80\"></path><ellipse cx=\"5.1\" cy=\"15.4\" rx=\"10.5\" ry=\"11.1\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#et25tc1)\"><ellipse cx=\"8.3\" cy=\"13.6\" rx=\"10.5\" ry=\"11.1\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M5.1 26.5 L5.1 9.0\"></path><path d=\"M5.1 22.9 Q8.4 22.0 11.6 19.2\"></path><path d=\"M5.1 20.1 Q1.5 19.2 -2.2 16.3\"></path><path d=\"M5.1 17.8 Q8.3 17.0 11.4 14.1\"></path><path d=\"M5.1 15.6 Q2.2 14.7 -0.7 11.9\"></path><path d=\"M5.1 13.2 Q7.0 12.3 8.9 9.4\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M14.8 36.0 C15.2 32.9 15.4 29.9 15.5 29.9 L16.4 29.9 C16.5 29.9 16.6 32.9 17.0 36.0Z\" fill=\"#321A80\"></path><path d=\"M15.9 5.3 C22.1 14.2 21.4 27.7 15.9 31.4 C10.5 27.7 9.8 14.2 15.9 5.3Z\" fill=\"#3D2098\"></path><path d=\"M15.9 5.3 C22.1 14.2 21.4 27.7 15.9 31.4Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M15.9 31.4 L15.9 7.9\"></path><path d=\"M15.9 26.8 Q14.2 25.5 12.8 23.8\"></path><path d=\"M15.9 26.8 Q17.7 25.5 19.1 23.8\"></path><path d=\"M15.9 20.2 Q13.8 18.9 12.1 17.2\"></path><path d=\"M15.9 20.2 Q18.1 18.9 19.8 17.2\"></path><path d=\"M15.9 13.6 Q14.5 12.3 13.4 10.6\"></path><path d=\"M15.9 13.6 Q17.4 12.3 18.5 10.6\"></path></g></g></g>" }} />
            </i>
            <span>
              {"Pack Mon Master"}
            </span>
          </button>
        </>
      ) : null}
    </>
  )
}
