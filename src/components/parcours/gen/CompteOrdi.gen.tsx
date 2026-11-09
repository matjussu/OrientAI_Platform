/* eslint-disable */
// @ts-nocheck
// Généré par scripts/refonte-clairiere/parcours-vers-jsx.mjs depuis l'atelier (Compte-2-ordi). Ne pas modifier à la main.
export default function CompteOrdi({ v }: { v: any }) {
  return (
    <>
      <section className="lecture" aria-label="Mon compte">
        <div className="co-page">
          {v.compte_la ? (
            <>
              <div className="co-grille" style={{ display: "grid", gridTemplateColumns: "420px 1fr", gap: "24px", alignItems: "start", padding: "24px 28px 34px" }}>
                <div className="co-gauche" style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
                  <h1 style={{ margin: "0", fontSize: "34px", fontWeight: "700", letterSpacing: "-.03em", lineHeight: "1.1" }}>
                    {"Mon compte"}
                  </h1>
                  <article className="co-carte of-esc" data-plan={v.plan_c} onClick={v.souffle} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "0", "--rot": "0deg", "--puce": "#F6C445", boxSizing: "border-box", height: "386px", borderRadius: "26px" }}>
                    <div className="of-bois" style={{ position: "absolute", left: "0", right: "0", bottom: "0", height: "190px" }}>
                      <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 190" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"copc1\"><ellipse cx=\"155.4\" cy=\"85.3\" rx=\"53.2\" ry=\"56.3\"></ellipse></clipPath><clipPath id=\"copc2\"><ellipse cx=\"34.4\" cy=\"94.6\" rx=\"48.4\" ry=\"51.3\"></ellipse></clipPath><clipPath id=\"copc3\"><ellipse cx=\"271.6\" cy=\"104.4\" rx=\"43.4\" ry=\"46.1\"></ellipse></clipPath></defs><circle class=\"of-sol\" cx=\"330\" cy=\"66\" r=\"44\" fill=\"#F6C445\"></circle><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M151.3 190.0 C152.8 153.1 153.4 116.3 153.8 116.3 L157.0 116.3 C157.3 116.3 157.9 153.1 159.4 190.0Z\" fill=\"rgba(0,0,0,.28)\"></path><ellipse cx=\"155.4\" cy=\"85.3\" rx=\"53.2\" ry=\"56.3\" fill=\"rgba(0,0,0,.22)\"></ellipse><g clip-path=\"url(#copc1)\"><ellipse cx=\"171.3\" cy=\"76.2\" rx=\"53.2\" ry=\"56.3\" fill=\"rgba(0,0,0,.14)\"></ellipse></g><g stroke=\"rgba(255,255,255,.34)\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M155.4 141.6 L155.4 52.6\"></path><path d=\"M155.4 123.6 Q171.8 119.1 188.3 104.4\"></path><path d=\"M155.4 108.9 Q136.8 104.4 118.2 89.8\"></path><path d=\"M155.4 97.7 Q171.3 93.2 187.3 78.5\"></path><path d=\"M155.4 86.4 Q140.5 81.9 125.6 67.2\"></path><path d=\"M155.4 74.0 Q164.9 69.5 174.5 54.8\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M202.1 190.0 C203.3 174.2 203.8 158.4 204.1 158.4 L206.7 158.4 C207.0 158.4 207.5 174.2 208.7 190.0Z\" fill=\"rgba(0,0,0,.28)\"></path><path d=\"M205.4 31.8 C236.9 77.5 233.6 147.5 205.4 166.3 C177.2 147.5 173.8 77.5 205.4 31.8Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M205.4 31.8 C236.9 77.5 233.6 147.5 205.4 166.3Z\" fill=\"rgba(0,0,0,.14)\"></path><g stroke=\"rgba(255,255,255,.34)\" stroke-width=\"1.3\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M205.4 166.3 L205.4 45.3\"></path><path d=\"M205.4 147.9 Q197.3 141.2 190.6 132.4\"></path><path d=\"M205.4 147.9 Q213.5 141.2 220.2 132.4\"></path><path d=\"M205.4 121.6 Q194.6 114.9 185.7 106.1\"></path><path d=\"M205.4 121.6 Q216.2 114.9 225.0 106.1\"></path><path d=\"M205.4 95.3 Q195.2 88.6 186.9 79.9\"></path><path d=\"M205.4 95.3 Q215.6 88.6 223.9 79.9\"></path><path d=\"M205.4 69.1 Q199.2 62.3 194.1 53.6\"></path><path d=\"M205.4 69.1 Q211.6 62.3 216.7 53.6\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M99.1 190.0 C100.2 180.3 100.7 170.5 101.0 170.5 L103.5 170.5 C103.8 170.5 104.3 180.3 105.4 190.0Z\" fill=\"rgba(0,0,0,.28)\"></path><path d=\"M102.3 114.6 L133.0 186.6 Q102.3 194.6 71.5 186.6Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M102.3 114.6 L133.0 186.6 Q117.6 190.6 102.3 190.6Z\" fill=\"rgba(0,0,0,.14)\"></path><path d=\"M102.3 89.8 L126.1 152.2 Q102.3 158.4 78.4 152.2Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M102.3 89.8 L126.1 152.2 Q114.2 155.3 102.3 155.3Z\" fill=\"rgba(0,0,0,.14)\"></path><path d=\"M102.3 65.0 L119.2 117.7 Q102.3 122.1 85.3 117.7Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M102.3 65.0 L119.2 117.7 Q110.7 119.9 102.3 119.9Z\" fill=\"rgba(0,0,0,.14)\"></path><path d=\"M102.3 40.2 L112.3 83.2 Q102.3 85.8 92.2 83.2Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M102.3 40.2 L112.3 83.2 Q107.3 84.5 102.3 84.5Z\" fill=\"rgba(0,0,0,.14)\"></path></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M401.9 190.0 C403.0 180.3 403.5 170.6 403.7 170.6 L406.2 170.6 C406.5 170.6 407.0 180.3 408.1 190.0Z\" fill=\"rgba(0,0,0,.28)\"></path><path d=\"M405.0 115.1 L435.5 186.6 Q405.0 194.6 374.5 186.6Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M405.0 115.1 L374.5 186.6 Q389.7 190.6 405.0 190.6Z\" fill=\"rgba(0,0,0,.14)\"></path><path d=\"M405.0 90.4 L428.7 152.4 Q405.0 158.6 381.3 152.4Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M405.0 90.4 L381.3 152.4 Q393.2 155.5 405.0 155.5Z\" fill=\"rgba(0,0,0,.14)\"></path><path d=\"M405.0 65.7 L421.8 118.1 Q405.0 122.5 388.2 118.1Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M405.0 65.7 L388.2 118.1 Q396.6 120.3 405.0 120.3Z\" fill=\"rgba(0,0,0,.14)\"></path><path d=\"M405.0 41.1 L414.9 83.9 Q405.0 86.5 395.0 83.9Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M405.0 41.1 L395.0 83.9 Q400.0 85.2 405.0 85.2Z\" fill=\"rgba(0,0,0,.14)\"></path></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M30.8 190.0 C32.1 156.4 32.7 122.8 33.0 122.8 L35.9 122.8 C36.2 122.8 36.8 156.4 38.1 190.0Z\" fill=\"rgba(0,0,0,.28)\"></path><ellipse cx=\"34.4\" cy=\"94.6\" rx=\"48.4\" ry=\"51.3\" fill=\"rgba(0,0,0,.22)\"></ellipse><g clip-path=\"url(#copc2)\"><ellipse cx=\"49.0\" cy=\"86.4\" rx=\"48.4\" ry=\"51.3\" fill=\"rgba(0,0,0,.14)\"></ellipse></g><g stroke=\"rgba(255,255,255,.34)\" stroke-width=\"1.2\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M34.4 145.9 L34.4 64.8\"></path><path d=\"M34.4 129.5 Q49.4 125.4 64.5 112.0\"></path><path d=\"M34.4 116.1 Q17.5 112.0 0.5 98.7\"></path><path d=\"M34.4 105.9 Q49.0 101.8 63.5 88.4\"></path><path d=\"M34.4 95.6 Q20.9 91.5 7.3 78.1\"></path><path d=\"M34.4 84.3 Q43.1 80.2 51.9 66.9\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 5\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.2s; animation-delay: -3.5s\"><path d=\"M268.3 190.0 C269.5 159.9 270.0 129.7 270.3 129.7 L272.9 129.7 C273.2 129.7 273.7 159.9 274.9 190.0Z\" fill=\"rgba(0,0,0,.28)\"></path><ellipse cx=\"271.6\" cy=\"104.4\" rx=\"43.4\" ry=\"46.1\" fill=\"rgba(0,0,0,.22)\"></ellipse><g clip-path=\"url(#copc3)\"><ellipse cx=\"258.5\" cy=\"97.0\" rx=\"43.4\" ry=\"46.1\" fill=\"rgba(0,0,0,.14)\"></ellipse></g><g stroke=\"rgba(255,255,255,.34)\" stroke-width=\"1.1\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M271.6 150.5 L271.6 77.7\"></path><path d=\"M271.6 135.7 Q285.0 132.0 298.5 120.1\"></path><path d=\"M271.6 123.7 Q256.4 120.1 241.2 108.1\"></path><path d=\"M271.6 114.5 Q284.6 110.8 297.6 98.9\"></path><path d=\"M271.6 105.3 Q259.4 101.6 247.2 89.7\"></path><path d=\"M271.6 95.2 Q279.4 91.5 287.2 79.5\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 6\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 3.6s; animation-delay: -4.2s\"><path d=\"M335.9 190.0 C336.8 182.4 337.1 174.8 337.3 174.8 L339.3 174.8 C339.5 174.8 339.9 182.4 340.8 190.0Z\" fill=\"rgba(0,0,0,.28)\"></path><path d=\"M338.3 131.3 L362.3 187.4 Q338.3 193.6 314.4 187.4Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M338.3 131.3 L314.4 187.4 Q326.4 190.5 338.3 190.5Z\" fill=\"rgba(0,0,0,.14)\"></path><path d=\"M338.3 111.9 L356.9 160.5 Q338.3 165.3 319.8 160.5Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M338.3 111.9 L319.8 160.5 Q329.0 162.9 338.3 162.9Z\" fill=\"rgba(0,0,0,.14)\"></path><path d=\"M338.3 92.6 L351.5 133.7 Q338.3 137.1 325.1 133.7Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M338.3 92.6 L325.1 133.7 Q331.7 135.4 338.3 135.4Z\" fill=\"rgba(0,0,0,.14)\"></path><path d=\"M338.3 73.3 L346.1 106.8 Q338.3 108.9 330.5 106.8Z\" fill=\"rgba(0,0,0,.22)\"></path><path d=\"M338.3 73.3 L330.5 106.8 Q334.4 107.8 338.3 107.8Z\" fill=\"rgba(0,0,0,.14)\"></path></g></g>" }} />
                    </div>
                    <span className="of-vol" aria-hidden="true" style={{ "--j": "0", "--h": "30" }}>
                      <svg viewBox="0 0 24 24" width="14" height="14" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                    </span>
                    <span className="of-vol" aria-hidden="true" style={{ "--j": "1", "--h": "52" }}>
                      <svg viewBox="0 0 24 24" width="16" height="16" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                    </span>
                    <span className="of-vol" aria-hidden="true" style={{ "--j": "2", "--h": "18" }}>
                      <svg viewBox="0 0 24 24" width="18" height="18" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                    </span>
                    <span className="of-vol" aria-hidden="true" style={{ "--j": "3", "--h": "66" }}>
                      <svg viewBox="0 0 24 24" width="20" height="20" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                    </span>
                    <div style={{ position: "relative", boxSizing: "border-box", height: "100%", padding: "24px 26px", display: "flex", flexDirection: "column", gap: "4px" }}>
                      {v.est_gratuit ? (
                        <>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--encre)" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "10px", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                              {"Gratuit"}
                            </span>
                            <span style={{ marginLeft: "auto", fontSize: "17px", fontWeight: "700", whiteSpace: "nowrap" }}>
                              {"0 €"}
                            </span>
                          </div>
                          <div style={{ fontSize: "66px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.05em", marginTop: "6px" }}>
                            {"5 questions"}
                            <br />
                            {"par semaine"}
                          </div>
                          <div style={{ marginTop: "auto", paddingTop: "12px" }}>
                            <a className="co-b" href={v.lien_conversation} style={{ background: "#14352A", color: "#FFFEFA", height: "50px" }}>
                              {"Voir les offres"}
                            </a>
                          </div>
                        </>
                      ) : null}
                      {v.est_mois ? (
                        <>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--encre)" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "10px", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                              {"Premium"}
                            </span>
                            <span style={{ marginLeft: "auto", fontSize: "17px", fontWeight: "700", whiteSpace: "nowrap" }}>
                              {v.mois_prix}
                            </span>
                          </div>
                          <div style={{ fontSize: "66px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.05em", marginTop: "6px" }}>
                            {"AUCUNE"}
                          </div>
                          <p style={{ margin: "0", fontSize: "17px", fontWeight: "600", lineHeight: "1.28" }}>
                            {"limite de questions par semaine. "}
                            {v.mois_note}
                          </p>
                        </>
                      ) : null}
                      {v.est_resilie ? (
                        <>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--encre)" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "10px", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                              {"Premium"}
                            </span>
                            <span style={{ marginLeft: "auto", fontSize: "17px", fontWeight: "700", whiteSpace: "nowrap" }}>
                              {"résilié"}
                            </span>
                          </div>
                          <div style={{ fontSize: "66px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.05em", fontSize: "50px", marginTop: "8px" }}>
                            {v.txt_jusquau ?? "Jusqu'au [date]"}
                          </div>
                          <p style={{ margin: "0", fontSize: "17px", fontWeight: "600", lineHeight: "1.28" }}>
                            {"Rien ne sera plus débité. Ensuite, vous repassez en gratuit sans rien perdre."}
                          </p>
                          <div style={{ marginTop: "auto", paddingTop: "12px" }}>
                            <button type="button" className="co-b" onClick={v.reprendre} style={{ background: "#F6C445", color: "#14352A", height: "50px" }}>
                              {"Reprendre Premium"}
                            </button>
                          </div>
                        </>
                      ) : null}
                      {v.est_pack ? (
                        <>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--encre)" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "10px", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                              {v.nom_pack}
                            </span>
                            <span style={{ marginLeft: "auto", fontSize: "17px", fontWeight: "700", whiteSpace: "nowrap" }}>
                              {"payé"}
                            </span>
                          </div>
                          <div style={{ fontSize: "66px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.05em", marginTop: "6px" }}>
                            {"24h/24"}
                          </div>
                          <p style={{ margin: "0", fontSize: "17px", fontWeight: "600", lineHeight: "1.28" }}>
                            {"Claire disponible à tout moment, jusqu'au "}
                            {v.date_pack}
                            {". Rien à résilier, le pack ne se renouvelle pas."}
                          </p>
                        </>
                      ) : null}
                    </div>
                  </article>
                  <button type="button" className="co-b" onClick={v.ouvre_out} style={{ background: "transparent", color: "#14352A", boxShadow: "inset 0 0 0 1.5px #14352A" }}>
                    {"Se déconnecter"}
                  </button>
                </div>
                <div className="co-droite" style={{ display: "flex", flexDirection: "column", gap: "22px", paddingTop: "12px" }}>
                  {v.av_attente ? (
                    <>
                      <div className="co-avis" role="status" style={{ background: "#FBEFC9", color: "#14352A" }}>
                        <b>
                          {"En attente de votre parent"}
                        </b>
                        <span>
                          {"Le lien est parti à parent@exemple.fr. Il reste valable 7 jours. En attendant, votre accès gratuit continue."}
                        </span>
                        <div className="co-avis-a">
                          <button type="button" className="co-l">
                            {"Renvoyer"}
                          </button>
                          <button type="button" className="co-l">
                            {"Changer d'adresse"}
                          </button>
                          <button type="button" className="co-l" onClick={v.fermer_avis}>
                            {"Annuler la demande"}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : null}
                  {v.av_parentok ? (
                    <>
                      <div className="co-avis" role="status" style={{ background: "#DDEEDD", color: "#14352A" }}>
                        <b>
                          {"Votre parent a activé Premium"}
                        </b>
                        <span>
                          {"Vous n'avez plus de limite de questions par semaine."}
                        </span>
                        <div className="co-avis-a">
                          <button type="button" className="co-l" onClick={v.fermer_avis}>
                            {"Compris"}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : null}
                  {v.av_refuse ? (
                    <>
                      <div className="co-avis" role="status" style={{ background: "#FBE0D8", color: "#7A1B06" }}>
                        <b>
                          {"Votre paiement n'est pas passé"}
                        </b>
                        <span>
                          {v.txt_refus ?? "La banque a refusé le paiement du [date]. Premium reste actif pendant que nous réessayons. Sans nouvelle carte, il s'arrête le [date]."}
                        </span>
                        <div className="co-avis-a">
                          <button type="button" className="co-l">
                            {"Modifier la carte"}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : null}
                  {v.av_fin ? (
                    <>
                      <div className="co-avis" role="status" style={{ background: "#EDEBDF", color: "#14352A" }}>
                        <b>
                          {v.txt_termine ?? "Votre accès Premium s'est terminé le [date]"}
                        </b>
                        <span>
                          {"Vous repassez en gratuit. Vous n'avez rien perdu : vos questions et vos formations sont toujours là."}
                        </span>
                        <div className="co-avis-a">
                          <button type="button" className="co-l" onClick={v.fermer_avis}>
                            {"Compris"}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : null}
                  {v.av_offert ? (
                    <>
                      <div className="co-avis" role="status" style={{ background: "#DDEEDD", color: "#14352A" }}>
                        <b>
                          {"Votre code est activé"}
                        </b>
                        <span>
                          {v.txt_offert ?? "Premium est offert jusqu'au [date]. Rien ne sera débité."}
                        </span>
                        <div className="co-avis-a">
                          <button type="button" className="co-l" onClick={v.fermer_avis}>
                            {"Compris"}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : null}
                  <section className="regl-bloc" aria-labelledby="g-vous">
                    <h2 id="g-vous">
                      {"VOUS "}
                      {v.note ? (
                        <>
                          <span className="co-enregistre" style={{ marginLeft: "8px" }}>
                            {v.note}
                          </span>
                        </>
                      ) : null}
                    </h2>
                    <div className="regl-carte">
                      <div className="regl-ligne">
                        <span>
                          <b>
                            {"Prénom"}
                          </b>
                        </span>
                        <input className="co-f" style={{ width: "220px" }} type="text" value={v.prenom} onChange={v.s_prenom} onBlur={v.b_prenom} aria-label="Prénom" autoComplete="off" />
                      </div>
                      <div className="regl-ligne">
                        <span>
                          <b>
                            {"E-mail"}
                          </b>
                        </span>
                        {v.mail_fixe ? (
                          <>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "12px", fontSize: "15.5px", whiteSpace: "nowrap" }}>
                              <div>
                                {v.mail}
                              </div>
                              <button type="button" className="co-l" onClick={v.edite_mail}>
                                {"Changer"}
                              </button>
                            </div>
                          </>
                        ) : null}
                        {v.avec_mail_lien ? (
                          <>
                            <div className="co-avis-l">
                              <span>
                                <b>
                                  {"Vérifiez votre nouvelle adresse"}
                                </b>
                                <small>
                                  {"Un code vient de partir à "}
                                  {v.mail_lien}
                                  {". Votre adresse change quand vous le saisissez ici. Sans code, rien ne change."}
                                </small>
                              </span>
                              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <input className="co-f" style={{ width: "150px" }} type="text" inputMode="numeric" autoComplete="one-time-code" aria-label="Code à 6 chiffres" value={v.mail_code} onChange={v.s_mail_code} />
                                <button type="button" className="co-l" onClick={v.confirme_mail} style={{ fontSize: "15px" }}>
                                  {"Confirmer"}
                                </button>
                              </div>
                              <small role="status">
                                {v.mail_err}
                              </small>
                              <button type="button" className="co-l" onClick={v.annule_lien} style={{ alignSelf: "flex-start", fontSize: "15px" }}>
                                {"Annuler ce changement"}
                              </button>
                            </div>
                          </>
                        ) : null}
                        {v.mail_edit ? (
                          <>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              <input className="co-f" style={{ width: "220px" }} type="email" value={v.mail_neuf} onChange={v.s_mail} placeholder="Nouvelle adresse" aria-label="Nouvelle adresse e-mail" autoComplete="off" />
                              <button type="button" className="co-l" onClick={v.valide_mail}>
                                {"Valider"}
                              </button>
                              <button type="button" className="co-l" onClick={v.annule_mail}>
                                {"Annuler"}
                              </button>
                            </div>
                          </>
                        ) : null}
                      </div>
                      <div className="regl-ligne">
                        <span>
                          <b>
                            {"Niveau d'étude"}
                          </b>
                        </span>
                        <select className="co-f co-sel" style={{ width: "220px" }} aria-label="Niveau d'étude" value={v.classe} onChange={v.s_classe}>
                          <option>
                            {"Seconde"}
                          </option>
                          <option>
                            {"Première"}
                          </option>
                          <option>
                            {"Terminale"}
                          </option>
                          <option>
                            {"BTS"}
                          </option>
                          <option>
                            {"BUT"}
                          </option>
                          <option>
                            {"Prépa"}
                          </option>
                          <option>
                            {"Licence 1"}
                          </option>
                          <option>
                            {"Licence 2"}
                          </option>
                          <option>
                            {"Licence 3"}
                          </option>
                          <option>
                            {"Master 1"}
                          </option>
                          <option>
                            {"Master 2"}
                          </option>
                          <option>
                            {"Autre"}
                          </option>
                        </select>
                      </div>
                    </div>
                  </section>
                  {v.avec_paiement ? (
                    <>
                      <section className="regl-bloc" aria-labelledby="g-paie">
                        <h2 id="g-paie">
                          {"PAIEMENT"}
                        </h2>
                        <div className="regl-carte">
                          {v.avec_carte ? (
                            <>
                              <div className="regl-ligne">
                                <span>
                                  <b>
                                    {"Carte"}
                                  </b>
                                  <small>
                                    {v.txt_carte ?? "Visa se terminant par 4242"}
                                  </small>
                                </span>
                                <button type="button" className="co-l" style={{ fontSize: "15px" }} onClick={v.portail}>
                                  {"Modifier"}
                                </button>
                              </div>
                            </>
                          ) : null}
                          {v.parent_paie ? (
                            <>
                              <div className="regl-ligne">
                                <span>
                                  <b>
                                    {"Payé par un parent"}
                                  </b>
                                  <small>
                                    {v.txt_parent_paie ?? "Prochain paiement le [date]. Votre parent a sa carte et ses reçus."}
                                  </small>
                                </span>
                              </div>
                            </>
                          ) : null}
                          {v.avec_recus ? (
                            <>
                              <div className="regl-ligne pile">
                                <span>
                                  <b>
                                    {"Reçus"}
                                  </b>
                                </span>
                                <div style={{ alignSelf: "stretch" }}>
                                  <div className="co-recu">
                                    <span>
                                      {v.txt_recu_date ?? "[date]"}
                                    </span>
                                    <span>
                                      {v.txt_recu_prix ?? "[Prix]"}
                                    </span>
                                    <button type="button" className="co-l" onClick={v.portail}>
                                      {"Télécharger"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </>
                          ) : null}
                          {v.majeur_resilie ? (
                            <>
                              <div className="regl-ligne">
                                <span>
                                  <b>
                                    {"Résilier Premium"}
                                  </b>
                                  <small>
                                    {"Vous gardez l'accès jusqu'à la fin du mois payé."}
                                  </small>
                                </span>
                                <button type="button" className="co-l" onClick={v.ouvre_res} style={{ fontSize: "15px" }}>
                                  {"Résilier"}
                                </button>
                              </div>
                            </>
                          ) : null}
                          {v.parent_resilie ? (
                            <>
                              <div className="regl-ligne">
                                <span>
                                  <b>
                                    {"Résilier Premium"}
                                  </b>
                                  <small>
                                    {"Vous gardez l'accès jusqu'à la fin du mois payé. Votre parent a aussi reçu un lien pour résilier."}
                                  </small>
                                </span>
                                <button type="button" className="co-l" onClick={v.ouvre_res} style={{ fontSize: "15px" }}>
                                  {"Résilier"}
                                </button>
                              </div>
                            </>
                          ) : null}
                          {v.peut_renoncer ? (
                            <>
                              <div className="regl-ligne">
                                <span>
                                  <b>
                                    {"Changer d'avis"}
                                  </b>
                                  <small>
                                    {v.txt_renoncer}
                                  </small>
                                </span>
                                <button type="button" className="co-l" onClick={v.ouvre_renoncer} style={{ fontSize: "15px" }}>
                                  {"Renoncer au contrat ici"}
                                </button>
                              </div>
                            </>
                          ) : null}
                        </div>
                      </section>
                    </>
                  ) : null}
                  <section className="regl-bloc" aria-labelledby="g-code">
                    <h2 id="g-code">
                      {"CODE"}
                    </h2>
                    <div className="regl-carte">
                      <div className="regl-ligne">
                        <span>
                          <b>
                            {"Vous avez un code ?"}
                          </b>
                          <small>
                            {"Il active votre accès, sans paiement."}
                          </small>
                        </span>
                        <button type="button" className="co-l" onClick={v.ouvre_code} style={{ fontSize: "15px" }}>
                          {"Saisir"}
                        </button>
                      </div>
                    </div>
                  </section>
                  <section className="regl-bloc" aria-labelledby="g-notif">
                    <h2 id="g-notif">
                      {"NOTIFICATIONS"}
                    </h2>
                    <div className="regl-carte">
                      <div className="regl-ligne">
                        <span>
                          <b>
                            {"Notifications par e-mail"}
                          </b>
                        </span>
                        <button className="inter-r" type="button" role="switch" aria-checked={v.notif_txt} onClick={v.bascule_notif} aria-label="Notifications par e-mail" />
                      </div>
                    </div>
                  </section>
                  <section className="regl-bloc" aria-labelledby="g-don">
                    <h2 id="g-don">
                      {"VOS DONNÉES"}
                    </h2>
                    <div className="regl-carte">
                      {v.est_majeur ? (
                        <>
                          <div className="regl-ligne">
                            <span>
                              <b>
                                {"Aider à améliorer Claire"}
                              </b>
                              <small>
                                {"Une relecture de questions anonymisées. Jamais pour entraîner un modèle."}
                              </small>
                            </span>
                            <button className="inter-r" type="button" role="switch" aria-checked={v.relecture_txt} onClick={v.bascule_relecture} aria-label="Aider à améliorer Claire" />
                          </div>
                        </>
                      ) : null}
                      {v.est_mineur ? (
                        <>
                          <div className="regl-ligne">
                            <span>
                              <b>
                                {"Vos questions ne sont jamais relues"}
                              </b>
                              <small>
                                {"Avant 18 ans, aucune question n'est relue par notre équipe."}
                              </small>
                            </span>
                          </div>
                        </>
                      ) : null}
                      {v.hist_la ? (
                        <>
                          <div className="regl-ligne">
                            <span>
                              <b>
                                {"Effacer l'historique des questions"}
                              </b>
                              <small>
                                {"Vos formations et vos réglages restent."}
                              </small>
                            </span>
                            <button type="button" className="co-l" onClick={v.ouvre_hist} style={{ fontSize: "15px" }}>
                              {"Effacer"}
                            </button>
                          </div>
                        </>
                      ) : null}
                      {v.hist_vide ? (
                        <>
                          <div className="regl-ligne">
                            <span>
                              <b>
                                {"Historique effacé"}
                              </b>
                              <small>
                                {"Vos formations et vos réglages restent."}
                              </small>
                            </span>
                          </div>
                        </>
                      ) : null}
                      <div className="regl-ligne">
                        <span>
                          <b>
                            {"Télécharger mes données"}
                          </b>
                        </span>
                        <button type="button" className="co-l" style={{ fontSize: "15px" }} onClick={v.portail}>
                          {"Télécharger"}
                        </button>
                      </div>
                      <div className="regl-ligne">
                        <span>
                          <b>
                            {"Supprimer mon compte"}
                          </b>
                        </span>
                        <button type="button" className="co-l co-danger" onClick={v.ouvre_sup} style={{ fontSize: "15px" }}>
                          {"Supprimer"}
                        </button>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            </>
          ) : null}
          {v.hors_ligne ? (
            <>
              <div className="co-ok" style={{ display: "flex", flexDirection: "column", gap: "14px", maxWidth: "460px", margin: "90px auto", textAlign: "center" }}>
                <h1 style={{ margin: "0", fontSize: "40px", fontWeight: "700", letterSpacing: "-.035em", lineHeight: "1.05" }}>
                  {"À bientôt"}
                </h1>
                <p style={{ margin: "0", fontSize: "16.5px", lineHeight: "1.4", color: "#4A5C50" }}>
                  {"Cet appareil ne garde plus rien. Revenez quand vous voulez avec votre e-mail."}
                </p>
              </div>
            </>
          ) : null}
          {v.efface ? (
            <>
              <div className="co-ok" style={{ display: "flex", flexDirection: "column", gap: "14px", maxWidth: "460px", margin: "90px auto", textAlign: "center" }}>
                <h1 style={{ margin: "0", fontSize: "40px", fontWeight: "700", letterSpacing: "-.035em", lineHeight: "1.05" }}>
                  {"Votre compte est supprimé"}
                </h1>
                <p style={{ margin: "0", fontSize: "16.5px", lineHeight: "1.4", color: "#4A5C50" }}>
                  {"Tout est effacé."}
                </p>
              </div>
            </>
          ) : null}
        </div>
      </section>
      {v.avec_feuille ? (
        <>
          <div className="co-feuille">
            {v.feuille_res ? (
              <>
                <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "460px", padding: "28px", borderRadius: "26px", display: "flex", flexDirection: "column", gap: "10px" }}>
                  <h2 style={{ margin: "0", fontSize: "26px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
                    {"Résilier Premium"}
                  </h2>
                  <p style={{ margin: "0 0 8px", fontSize: "15.5px", lineHeight: "1.4", color: "#4A5C50" }}>
                    {v.txt_garde ?? "Vous gardez Premium jusqu'au [date]. Rien ne sera plus débité. Ensuite vous repassez en gratuit, sans rien perdre."}
                  </p>
                  <button type="button" className="co-b" onClick={v.resilier} style={{ background: "#14352A", color: "#FFFEFA" }}>
                    {"Résilier"}
                  </button>
                  <button type="button" className="co-b" onClick={v.ferme} style={{ background: "transparent", color: "#14352A" }}>
                    {"Annuler"}
                  </button>
                </div>
              </>
            ) : null}
            {v.feuille_sup ? (
              <>
                {v.sup_libre ? (
                  <>
                    <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "460px", padding: "28px", borderRadius: "26px", display: "flex", flexDirection: "column", gap: "10px" }}>
                      <h2 style={{ margin: "0", fontSize: "26px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
                        {"Supprimer mon compte"}
                      </h2>
                      <p style={{ margin: "0 0 8px", fontSize: "15.5px", lineHeight: "1.4", color: "#4A5C50" }}>
                        {"Vos questions, vos formations et vos réglages sont effacés tout de suite. Cela ne se retrouve pas ensuite."}
                      </p>
                      <button type="button" className="co-b" onClick={v.supprimer} style={{ background: "#A92409", color: "#FFFEFA" }}>
                        {"Tout supprimer"}
                      </button>
                      <button type="button" className="co-b" onClick={v.ferme} style={{ background: "transparent", color: "#14352A" }}>
                        {"Annuler"}
                      </button>
                    </div>
                  </>
                ) : null}
                {v.sup_paye ? (
                  <>
                    <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "460px", padding: "28px", borderRadius: "26px", display: "flex", flexDirection: "column", gap: "10px" }}>
                      <h2 style={{ margin: "0", fontSize: "26px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
                        {"Supprimer mon compte"}
                      </h2>
                      <p style={{ margin: "0 0 8px", fontSize: "15.5px", lineHeight: "1.4", color: "#4A5C50" }}>
                        {v.txt_sup}
                      </p>
                      <button type="button" className="co-b" onClick={v.supprimer} style={{ background: "#A92409", color: "#FFFEFA" }}>
                        {"Tout supprimer"}
                      </button>
                      <button type="button" className="co-b" onClick={v.ferme} style={{ background: "transparent", color: "#14352A" }}>
                        {"Annuler"}
                      </button>
                    </div>
                  </>
                ) : null}
              </>
            ) : null}
            {v.feuille_code ? (
              <>
                <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "460px", padding: "28px", borderRadius: "26px", display: "flex", flexDirection: "column", gap: "10px" }}>
                  <h2 style={{ margin: "0", fontSize: "26px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
                    {"Saisir votre code"}
                  </h2>
                  <input className="co-f" type="text" value={v.code} onChange={v.s_code} aria-label="Votre code" autoComplete="off" spellCheck="false" style={{ height: "52px", fontSize: "18px", fontWeight: "600", letterSpacing: ".06em", textAlign: "center" }} />
                  <p role="status" style={{ margin: "0", minHeight: "20px", fontSize: "14.5px", fontWeight: "600", color: "#A92409" }}>
                    {v.code_err}
                  </p>
                  <button type="button" className="co-b" onClick={v.valide_code} style={{ background: "#14352A", color: "#FFFEFA" }}>
                    {"Activer"}
                  </button>
                  <button type="button" className="co-b" onClick={v.ferme} style={{ background: "transparent", color: "#14352A" }}>
                    {"Annuler"}
                  </button>
                </div>
              </>
            ) : null}
            {v.feuille_hist ? (
              <>
                <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "460px", padding: "28px", borderRadius: "26px", display: "flex", flexDirection: "column", gap: "10px" }}>
                  <h2 style={{ margin: "0", fontSize: "26px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
                    {"Effacer l'historique"}
                  </h2>
                  <p style={{ margin: "0 0 8px", fontSize: "15.5px", lineHeight: "1.4", color: "#4A5C50" }}>
                    {"Vos questions et les réponses de Claire sont effacées. Vos formations et vos réglages restent. Cela ne se retrouve pas ensuite."}
                  </p>
                  <button type="button" className="co-b" onClick={v.effacer_hist} style={{ background: "#A92409", color: "#FFFEFA" }}>
                    {"Effacer"}
                  </button>
                  <button type="button" className="co-b" onClick={v.ferme} style={{ background: "transparent", color: "#14352A" }}>
                    {"Annuler"}
                  </button>
                </div>
              </>
            ) : null}
            {v.feuille_out ? (
              <>
                <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "460px", padding: "28px", borderRadius: "26px", display: "flex", flexDirection: "column", gap: "10px" }}>
                  <h2 style={{ margin: "0", fontSize: "26px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
                    {"Se déconnecter"}
                  </h2>
                  <p style={{ margin: "0 0 8px", fontSize: "15.5px", lineHeight: "1.4", color: "#4A5C50" }}>
                    {"Vos questions sont effacées de cet appareil."}
                  </p>
                  <button type="button" className="co-b" onClick={v.deconnecter} style={{ background: "#14352A", color: "#FFFEFA" }}>
                    {"Se déconnecter"}
                  </button>
                  <button type="button" className="co-b" onClick={v.ferme} style={{ background: "transparent", color: "#14352A" }}>
                    {"Annuler"}
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </>
      ) : null}
    </>
  )
}
