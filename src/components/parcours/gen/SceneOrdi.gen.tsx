/* eslint-disable */
// @ts-nocheck
// Généré par scripts/refonte-clairiere/parcours-vers-jsx.mjs depuis l'atelier (I10-1-ordi). Ne pas modifier à la main.
import type { ReactNode } from "react"

export default function SceneOrdi({ v, foret }: { v: any; foret: ReactNode }) {
  return (
    <div className="scene" data-etape={v.numero} data-rafale={v.rafale} data-fin={v.fin_scene} data-conv={v.conv_scene} data-bas={v.bas ? "oui" : "non"} data-ecran={v.ecran} data-offre={v.choix} style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#F4F1E8", fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif" }}>
    {foret}
    <div aria-hidden="true" style={{ position: "absolute", inset: "0", overflow: "hidden", pointerEvents: "none", zIndex: v.bas ? "0" : "4" }}>
      <span className="feuille" style={{ top: "52%", "--i": "0", "--l": "1500" }}>
        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 2C18 7 19 15 12 22C5 15 6 7 12 2Z\" fill=\"#3F8259\"></path>" }} />
      </span>
      <span className="feuille" style={{ top: "38%", "--i": "1", "--l": "1320" }}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 2C18 7 19 15 12 22C5 15 6 7 12 2Z\" fill=\"#6AA675\"></path>" }} />
      </span>
      <span className="feuille" style={{ top: "66%", "--i": "2", "--l": "1420" }}>
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 2C18 7 19 15 12 22C5 15 6 7 12 2Z\" fill=\"#2B6345\"></path>" }} />
      </span>
      <span className="feuille" style={{ top: "47%", "--i": "3", "--l": "1250" }}>
        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 2C18 7 19 15 12 22C5 15 6 7 12 2Z\" fill=\"#3F8259\"></path>" }} />
      </span>
      <span className="feuille" style={{ top: "58%", "--i": "4", "--l": "1380" }}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 2C18 7 19 15 12 22C5 15 6 7 12 2Z\" fill=\"#6AA675\"></path>" }} />
      </span>
      <span className="feuille" style={{ top: "70%", "--i": "5", "--l": "1290" }}>
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 2C18 7 19 15 12 22C5 15 6 7 12 2Z\" fill=\"#2B6345\"></path>" }} />
      </span>
    </div>
    <div className="bas-defile">
      <div className="bas-scene" style={{ position: "relative", ...v.scene }}>
          {" "}
          {" "}
          {" "}
          {v.avec_cartes ? (
            <>
              <div className="of-cartes" data-vue={v.vue} data-choix={v.choix} data-quitte={v.quitte}>
                <div className="of-cartes">
                  <article className="of-esc" data-o="gratuit" onClick={v.souffle} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "0", "--rot": "-0.9deg", "--puce": "#127A49", position: "absolute", left: "56px", bottom: "26px", width: "378px", height: "462px", boxSizing: "border-box", borderRadius: "26px", overflow: "hidden", background: "#F6C445", color: "#14352A" }}>
                    <div className="of-bois" style={{ position: "absolute", left: "0", right: "0", bottom: "0", height: "130px" }}>
                      <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 378 130" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"c0c1\"><ellipse cx=\"368.5\" cy=\"85.2\" rx=\"22.8\" ry=\"24.1\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M313.8 130.0 C314.4 122.8 314.6 115.6 314.8 115.6 L316.0 115.6 C316.1 115.6 316.3 122.8 316.9 130.0Z\" fill=\"#14352A\"></path><path d=\"M315.4 58.2 C336.5 79.0 334.3 110.7 315.4 119.2 C296.4 110.7 294.2 79.0 315.4 58.2Z\" fill=\"#1F5A3F\"></path><path d=\"M315.4 58.2 C294.2 79.0 296.4 110.7 315.4 119.2Z\" fill=\"#2F7A56\"></path><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M315.4 119.2 L315.4 64.3\"></path><path d=\"M315.4 108.4 Q309.4 105.4 304.5 101.4\"></path><path d=\"M315.4 108.4 Q321.4 105.4 326.3 101.4\"></path><path d=\"M315.4 93.0 Q308.1 90.0 302.1 86.0\"></path><path d=\"M315.4 93.0 Q322.7 90.0 328.6 86.0\"></path><path d=\"M315.4 77.6 Q310.5 74.5 306.5 70.6\"></path><path d=\"M315.4 77.6 Q320.3 74.5 324.3 70.6\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M366.8 130.0 C367.4 114.2 367.7 98.4 367.8 98.4 L369.2 98.4 C369.4 98.4 369.6 114.2 370.3 130.0Z\" fill=\"#14352A\"></path><ellipse cx=\"368.5\" cy=\"85.2\" rx=\"22.8\" ry=\"24.1\" fill=\"#1F5A3F\"></ellipse><g clip-path=\"url(#c0c1)\"><ellipse cx=\"361.7\" cy=\"81.3\" rx=\"22.8\" ry=\"24.1\" fill=\"#2F7A56\"></ellipse></g><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M368.5 109.3 L368.5 71.2\"></path><path d=\"M368.5 101.6 Q375.6 99.6 382.6 93.4\"></path><path d=\"M368.5 95.3 Q360.6 93.4 352.6 87.1\"></path><path d=\"M368.5 90.5 Q375.4 88.5 382.2 82.3\"></path><path d=\"M368.5 85.6 Q362.2 83.7 355.8 77.4\"></path><path d=\"M368.5 80.3 Q372.6 78.4 376.7 72.1\"></path></g></g></g>" }} />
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
                    <div style={{ position: "relative", boxSizing: "border-box", height: "100%", padding: "24px 26px", display: "flex", flexDirection: "column", gap: "6px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#14352A" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "10px", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                          {"Gratuit"}
                        </span>
                        <span style={{ marginLeft: "auto", fontSize: "17px", fontWeight: "700", whiteSpace: "nowrap" }}>
                          {"0 €"}
                        </span>
                      </div>
                      <div style={{ marginTop: "6px", fontWeight: "700", lineHeight: ".95" }}>
                        <span style={{ fontSize: "60px", letterSpacing: "-.05em", whiteSpace: "nowrap" }}>
                          <span role="img" aria-label="5" style={{ display: "inline-flex" }}>
                            <span className="of-r">
                              <span className="of-rc" style={{ "--n": "5", animationDelay: "320ms" }}>
                                <span>
                                  {"0"}
                                </span>
                                <span>
                                  {"1"}
                                </span>
                                <span>
                                  {"2"}
                                </span>
                                <span>
                                  {"3"}
                                </span>
                                <span>
                                  {"4"}
                                </span>
                                <span>
                                  {"5"}
                                </span>
                              </span>
                            </span>
                          </span>
                          {" questions"}
                        </span>
                      </div>
                      <p style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", lineHeight: "1.12" }}>
                        {"par semaine"}
                        <br />
                        {"et profitez de :"}
                      </p>
                      <ul className="of-puces" style={{ display: "flex", flexDirection: "column", gap: "3px", fontSize: "15.5px", lineHeight: "1.3" }}>
                        <li style={{ "--j": "0" }}>
                          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                          <span>
                            {"Vos formations préférées enregistrées"}
                          </span>
                        </li>
                        <li style={{ "--j": "1" }}>
                          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                          <span>
                            {"Un calendrier de vos échéances pour mieux vous repérer"}
                          </span>
                        </li>
                        <li style={{ "--j": "2" }}>
                          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                          <span>
                            {v.rappels_txt}
                          </span>
                        </li>
                      </ul>
                      <div style={{ marginTop: "auto" }}>
                        {v.hors_mur ? (
                          <>
                            <a className="of-b" href={v.lien_conversation} style={{ background: "#14352A", color: "#FFFEFA" }}>
                              {"Continuer gratuitement"}
                            </a>
                          </>
                        ) : null}
                        {v.en_mur ? (
                          <>
                            <button type="button" className="of-b" onClick={v.pick_attendre} style={{ background: "#14352A", color: "#FFFEFA" }}>
                              {"Rester en gratuit"}
                            </button>
                            {/* Édité à la main (ordre 2026-12-02-0910, point 4 ; Matteo 16250) : « Attendre samedi » n'était pas compris au test du 01/12. Nombre et jour lus par Machine.tsx (txt_rester_sous). */}
                            <span className="of-sous">{v.txt_rester_sous}</span>
                          </>
                        ) : null}
                        {v.en_visite ? (
                          <>
                            <button type="button" className="of-b" onClick={v.pick_retour} style={{ background: "#14352A", color: "#FFFEFA" }}>
                              {"Continuer gratuitement"}
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </article>
                  <article className="of-esc" data-o="mois" onClick={v.souffle} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "1", "--rot": "0.6deg", "--puce": "#F6C445", position: "absolute", left: "451px", bottom: "26px", width: "378px", height: "530px", boxSizing: "border-box", borderRadius: "26px", overflow: "hidden", background: "#127A49", color: "#FFFEFA" }}>
                    <div className="of-bois" style={{ position: "absolute", left: "0", right: "0", bottom: "0", height: "180px" }}>
                      <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 378 180" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"c1c1\"><ellipse cx=\"163.1\" cy=\"87.6\" rx=\"46.9\" ry=\"49.7\"></ellipse></clipPath><clipPath id=\"c1c2\"><ellipse cx=\"36.1\" cy=\"95.9\" rx=\"42.7\" ry=\"45.2\"></ellipse></clipPath><clipPath id=\"c1c3\"><ellipse cx=\"285.2\" cy=\"104.6\" rx=\"38.3\" ry=\"40.5\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M159.6 180.0 C160.9 147.5 161.4 115.0 161.7 115.0 L164.6 115.0 C164.8 115.0 165.4 147.5 166.7 180.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"163.1\" cy=\"87.6\" rx=\"46.9\" ry=\"49.7\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#c1c1)\"><ellipse cx=\"177.2\" cy=\"79.7\" rx=\"46.9\" ry=\"49.7\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"1.2\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M163.1 137.3 L163.1 58.8\"></path><path d=\"M163.1 121.4 Q177.7 117.4 192.2 104.5\"></path><path d=\"M163.1 108.5 Q146.7 104.5 130.3 91.6\"></path><path d=\"M163.1 98.6 Q177.2 94.6 191.3 81.7\"></path><path d=\"M163.1 88.6 Q150.0 84.6 136.9 71.7\"></path><path d=\"M163.1 77.7 Q171.6 73.7 180.0 60.8\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M212.7 180.0 C213.8 166.1 214.2 152.1 214.5 152.1 L216.8 152.1 C217.1 152.1 217.5 166.1 218.6 180.0Z\" fill=\"#0A4A2C\"></path><path d=\"M215.7 40.5 C243.5 80.8 240.6 142.5 215.7 159.1 C190.8 142.5 187.8 80.8 215.7 40.5Z\" fill=\"#0B5733\"></path><path d=\"M215.7 40.5 C187.8 80.8 190.8 142.5 215.7 159.1Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"1.2\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M215.7 159.1 L215.7 52.4\"></path><path d=\"M215.7 142.9 Q208.5 136.9 202.6 129.2\"></path><path d=\"M215.7 142.9 Q222.8 136.9 228.7 129.2\"></path><path d=\"M215.7 119.7 Q206.1 113.8 198.3 106.1\"></path><path d=\"M215.7 119.7 Q225.2 113.8 233.0 106.1\"></path><path d=\"M215.7 96.5 Q206.7 90.6 199.3 82.9\"></path><path d=\"M215.7 96.5 Q224.6 90.6 232.0 82.9\"></path><path d=\"M215.7 73.3 Q210.2 67.4 205.7 59.7\"></path><path d=\"M215.7 73.3 Q221.1 67.4 225.6 59.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M104.6 180.0 C105.6 171.4 106.0 162.8 106.3 162.8 L108.5 162.8 C108.7 162.8 109.1 171.4 110.1 180.0Z\" fill=\"#0A4A2C\"></path><path d=\"M107.4 113.5 L134.4 177.0 Q107.4 184.1 80.3 177.0Z\" fill=\"#0B5733\"></path><path d=\"M107.4 113.5 L134.4 177.0 Q120.9 180.5 107.4 180.5Z\" fill=\"#0E6A3E\"></path><path d=\"M107.4 91.7 L128.4 146.7 Q107.4 152.1 86.4 146.7Z\" fill=\"#0B5733\"></path><path d=\"M107.4 91.7 L128.4 146.7 Q117.9 149.4 107.4 149.4Z\" fill=\"#0E6A3E\"></path><path d=\"M107.4 69.8 L122.3 116.3 Q107.4 120.1 92.5 116.3Z\" fill=\"#0B5733\"></path><path d=\"M107.4 69.8 L122.3 116.3 Q114.8 118.2 107.4 118.2Z\" fill=\"#0E6A3E\"></path><path d=\"M107.4 47.9 L116.2 85.9 Q107.4 88.2 98.5 85.9Z\" fill=\"#0B5733\"></path><path d=\"M107.4 47.9 L116.2 85.9 Q111.8 87.0 107.4 87.0Z\" fill=\"#0E6A3E\"></path></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M32.9 180.0 C34.1 150.4 34.6 120.8 34.9 120.8 L37.4 120.8 C37.7 120.8 38.2 150.4 39.4 180.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"36.1\" cy=\"95.9\" rx=\"42.7\" ry=\"45.2\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#c1c2)\"><ellipse cx=\"49.0\" cy=\"88.7\" rx=\"42.7\" ry=\"45.2\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"1.1\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M36.1 141.1 L36.1 69.7\"></path><path d=\"M36.1 126.7 Q49.4 123.0 62.6 111.3\"></path><path d=\"M36.1 114.9 Q21.2 111.3 6.3 99.5\"></path><path d=\"M36.1 105.9 Q49.0 102.2 61.8 90.5\"></path><path d=\"M36.1 96.8 Q24.2 93.2 12.2 81.4\"></path><path d=\"M36.1 86.9 Q43.8 83.2 51.5 71.5\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M282.3 180.0 C283.3 153.5 283.8 126.9 284.0 126.9 L286.3 126.9 C286.5 126.9 287.0 153.5 288.1 180.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"285.2\" cy=\"104.6\" rx=\"38.3\" ry=\"40.5\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#c1c3)\"><ellipse cx=\"273.7\" cy=\"98.1\" rx=\"38.3\" ry=\"40.5\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"1.0\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M285.2 145.2 L285.2 81.1\"></path><path d=\"M285.2 132.2 Q297.0 129.0 308.9 118.4\"></path><path d=\"M285.2 121.7 Q271.8 118.4 258.4 107.9\"></path><path d=\"M285.2 113.6 Q296.6 110.3 308.1 99.8\"></path><path d=\"M285.2 105.4 Q274.4 102.2 263.7 91.7\"></path><path d=\"M285.2 96.5 Q292.0 93.3 298.9 82.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 5\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.2s; animation-delay: -3.5s\"><path d=\"M353.1 180.0 C353.9 173.3 354.2 166.7 354.4 166.7 L356.1 166.7 C356.3 166.7 356.6 173.3 357.4 180.0Z\" fill=\"#0A4A2C\"></path><path d=\"M355.2 128.3 L376.3 177.7 Q355.2 183.2 334.2 177.7Z\" fill=\"#0B5733\"></path><path d=\"M355.2 128.3 L334.2 177.7 Q344.7 180.4 355.2 180.4Z\" fill=\"#0E6A3E\"></path><path d=\"M355.2 111.3 L371.6 154.1 Q355.2 158.3 338.9 154.1Z\" fill=\"#0B5733\"></path><path d=\"M355.2 111.3 L338.9 154.1 Q347.1 156.2 355.2 156.2Z\" fill=\"#0E6A3E\"></path><path d=\"M355.2 94.3 L366.8 130.5 Q355.2 133.5 343.7 130.5Z\" fill=\"#0B5733\"></path><path d=\"M355.2 94.3 L343.7 130.5 Q349.4 132.0 355.2 132.0Z\" fill=\"#0E6A3E\"></path><path d=\"M355.2 77.3 L362.1 106.9 Q355.2 108.6 348.4 106.9Z\" fill=\"#0B5733\"></path><path d=\"M355.2 77.3 L348.4 106.9 Q351.8 107.8 355.2 107.8Z\" fill=\"#0E6A3E\"></path></g></g>" }} />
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
                    <div style={{ position: "relative", boxSizing: "border-box", height: "100%", padding: "24px 26px", display: "flex", flexDirection: "column", gap: "6px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#FFFEFA" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "10px", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                          {"Premium"}
                        </span>
                        <span style={{ marginLeft: "auto", fontSize: "17px", fontWeight: "700", whiteSpace: "nowrap" }}>
                          {v.prix_mois}
                        </span>
                      </div>
                      <div style={{ marginTop: "6px", fontWeight: "700", lineHeight: ".95" }}>
                        <span className="of-mot" style={{ fontSize: "84px", letterSpacing: "-.05em" }}>
                          {"AUCUNE"}
                        </span>
                      </div>
                      <p style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", lineHeight: "1.12" }}>
                        {"limite de questions par semaine"}
                        <br />
                        {"et profitez de :"}
                      </p>
                      <ul className="of-puces" style={{ display: "flex", flexDirection: "column", gap: "3px", fontSize: "15.5px", lineHeight: "1.3" }}>
                        <li style={{ "--j": "0" }}>
                          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                          <span>
                            {"Vos formations préférées enregistrées"}
                          </span>
                        </li>
                        <li style={{ "--j": "1" }}>
                          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                          <span>
                            {"Un calendrier de vos échéances pour mieux vous repérer"}
                          </span>
                        </li>
                        <li style={{ "--j": "2" }}>
                          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                          <span>
                            {v.rappels_txt}
                          </span>
                        </li>
                      </ul>
                      <div style={{ marginTop: "auto" }}>
                        <button type="button" className="of-b" onClick={v.pick_mois} style={{ background: "#FFFEFA", color: "#127A49" }}>
                          {"Choisir au mois"}
                        </button>
                      </div>
                    </div>
                  </article>
                  {v.avec_parcoursup ? (
                    <>
                      <article className="of-esc" data-o="pack" onClick={v.souffle} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "2", "--rot": "-.5deg", "--puce": "#F6C445", position: "absolute", left: "846px", bottom: "26px", width: "378px", height: "640px", boxSizing: "border-box", borderRadius: "26px", overflow: "hidden", background: "#DF3A17", color: "#FFFEFA" }}>
                        <div style={{ position: "absolute", left: "0", right: "0", bottom: "0", height: "280px" }}>
                          <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 378 280" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"psc1\"><ellipse cx=\"142.8\" cy=\"136.6\" rx=\"72.8\" ry=\"77.1\"></ellipse></clipPath><clipPath id=\"psc2\"><ellipse cx=\"105.1\" cy=\"139.6\" rx=\"71.3\" ry=\"75.6\"></ellipse></clipPath><clipPath id=\"psc3\"><ellipse cx=\"321.9\" cy=\"179.0\" rx=\"51.2\" ry=\"54.3\"></ellipse></clipPath><clipPath id=\"psc4\"><ellipse cx=\"266.4\" cy=\"200.0\" rx=\"40.6\" ry=\"43.1\"></ellipse></clipPath></defs><circle class=\"of-sol\" cx=\"290\" cy=\"92\" r=\"60\" fill=\"#F6C445\"></circle><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M137.3 280.0 C139.3 229.5 140.2 179.1 140.6 179.1 L145.0 179.1 C145.5 179.1 146.3 229.5 148.3 280.0Z\" fill=\"#8F1E07\"></path><ellipse cx=\"142.8\" cy=\"136.6\" rx=\"72.8\" ry=\"77.1\" fill=\"#A92409\"></ellipse><g clip-path=\"url(#psc1)\"><ellipse cx=\"164.6\" cy=\"124.3\" rx=\"72.8\" ry=\"77.1\" fill=\"#C22E10\"></ellipse></g><g stroke=\"#F0795C\" stroke-width=\"1.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M142.8 213.8 L142.8 91.9\"></path><path d=\"M142.8 189.1 Q165.4 182.9 187.9 162.9\"></path><path d=\"M142.8 169.0 Q117.4 162.9 91.9 142.8\"></path><path d=\"M142.8 153.6 Q164.6 147.4 186.5 127.4\"></path><path d=\"M142.8 138.2 Q122.4 132.0 102.1 112.0\"></path><path d=\"M142.8 121.2 Q155.9 115.0 169.0 95.0\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M99.7 280.0 C101.6 230.6 102.5 181.1 102.9 181.1 L107.2 181.1 C107.7 181.1 108.5 230.6 110.5 280.0Z\" fill=\"#8F1E07\"></path><ellipse cx=\"105.1\" cy=\"139.6\" rx=\"71.3\" ry=\"75.6\" fill=\"#A92409\"></ellipse><g clip-path=\"url(#psc2)\"><ellipse cx=\"126.5\" cy=\"127.5\" rx=\"71.3\" ry=\"75.6\" fill=\"#C22E10\"></ellipse></g><g stroke=\"#F0795C\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M105.1 215.1 L105.1 95.7\"></path><path d=\"M105.1 190.9 Q127.2 184.9 149.3 165.2\"></path><path d=\"M105.1 171.3 Q80.1 165.2 55.2 145.6\"></path><path d=\"M105.1 156.2 Q126.5 150.1 147.8 130.5\"></path><path d=\"M105.1 141.1 Q85.1 135.0 65.2 115.4\"></path><path d=\"M105.1 124.4 Q117.9 118.4 130.7 98.8\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M51.1 280.0 C52.5 261.0 53.2 242.0 53.5 242.0 L56.7 242.0 C57.0 242.0 57.6 261.0 59.1 280.0Z\" fill=\"#8F1E07\"></path><path d=\"M55.1 90.2 C111.0 145.0 105.1 228.9 55.1 251.5 C5.1 228.9 -0.8 145.0 55.1 90.2Z\" fill=\"#A92409\"></path><path d=\"M55.1 90.2 C111.0 145.0 105.1 228.9 55.1 251.5Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"1.6\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M55.1 251.5 L55.1 106.3\"></path><path d=\"M55.1 233.5 Q41.7 225.5 30.8 215.0\"></path><path d=\"M55.1 233.5 Q68.4 225.5 79.4 215.0\"></path><path d=\"M55.1 207.8 Q36.8 199.8 21.9 189.3\"></path><path d=\"M55.1 207.8 Q73.4 199.8 88.3 189.3\"></path><path d=\"M55.1 182.1 Q35.8 174.1 20.0 163.6\"></path><path d=\"M55.1 182.1 Q74.4 174.1 90.2 163.6\"></path><path d=\"M55.1 156.4 Q38.6 148.4 25.2 137.9\"></path><path d=\"M55.1 156.4 Q71.5 148.4 85.0 137.9\"></path><path d=\"M55.1 130.7 Q45.5 122.7 37.6 112.2\"></path><path d=\"M55.1 130.7 Q64.7 122.7 72.6 112.2\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M239.0 280.0 C240.2 269.6 240.8 259.2 241.0 259.2 L243.7 259.2 C244.0 259.2 244.5 269.6 245.7 280.0Z\" fill=\"#8F1E07\"></path><path d=\"M242.4 199.6 L275.1 276.4 Q242.4 284.9 209.6 276.4Z\" fill=\"#A92409\"></path><path d=\"M242.4 199.6 L209.6 276.4 Q226.0 280.7 242.4 280.7Z\" fill=\"#C22E10\"></path><path d=\"M242.4 173.1 L267.8 239.6 Q242.4 246.2 217.0 239.6Z\" fill=\"#A92409\"></path><path d=\"M242.4 173.1 L217.0 239.6 Q229.7 242.9 242.4 242.9Z\" fill=\"#C22E10\"></path><path d=\"M242.4 146.6 L260.4 202.9 Q242.4 207.6 224.3 202.9Z\" fill=\"#A92409\"></path><path d=\"M242.4 146.6 L224.3 202.9 Q233.4 205.2 242.4 205.2Z\" fill=\"#C22E10\"></path><path d=\"M242.4 120.1 L253.1 166.1 Q242.4 168.9 231.7 166.1Z\" fill=\"#A92409\"></path><path d=\"M242.4 120.1 L231.7 166.1 Q237.0 167.5 242.4 167.5Z\" fill=\"#C22E10\"></path></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M318.0 280.0 C319.4 244.5 320.0 208.9 320.4 208.9 L323.5 208.9 C323.8 208.9 324.4 244.5 325.8 280.0Z\" fill=\"#8F1E07\"></path><ellipse cx=\"321.9\" cy=\"179.0\" rx=\"51.2\" ry=\"54.3\" fill=\"#A92409\"></ellipse><g clip-path=\"url(#psc3)\"><ellipse cx=\"306.5\" cy=\"170.4\" rx=\"51.2\" ry=\"54.3\" fill=\"#C22E10\"></ellipse></g><g stroke=\"#F0795C\" stroke-width=\"1.3\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M321.9 233.4 L321.9 147.5\"></path><path d=\"M321.9 216.0 Q337.8 211.6 353.7 197.5\"></path><path d=\"M321.9 201.9 Q304.0 197.5 286.0 183.4\"></path><path d=\"M321.9 191.0 Q337.3 186.6 352.7 172.5\"></path><path d=\"M321.9 180.1 Q307.6 175.8 293.2 161.7\"></path><path d=\"M321.9 168.2 Q331.1 163.8 340.4 149.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 5\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.2s; animation-delay: -3.5s\"><path d=\"M16.8 280.0 C18.0 270.0 18.5 260.0 18.8 260.0 L21.4 260.0 C21.6 260.0 22.1 270.0 23.3 280.0Z\" fill=\"#8F1E07\"></path><path d=\"M20.1 202.5 L51.6 276.5 Q20.1 284.7 -11.5 276.5Z\" fill=\"#A92409\"></path><path d=\"M20.1 202.5 L51.6 276.5 Q35.9 280.6 20.1 280.6Z\" fill=\"#C22E10\"></path><path d=\"M20.1 177.0 L44.6 241.1 Q20.1 247.5 -4.4 241.1Z\" fill=\"#A92409\"></path><path d=\"M20.1 177.0 L44.6 241.1 Q32.3 244.3 20.1 244.3Z\" fill=\"#C22E10\"></path><path d=\"M20.1 151.5 L37.5 205.7 Q20.1 210.2 2.7 205.7Z\" fill=\"#A92409\"></path><path d=\"M20.1 151.5 L37.5 205.7 Q28.8 207.9 20.1 207.9Z\" fill=\"#C22E10\"></path><path d=\"M20.1 125.9 L30.4 170.2 Q20.1 172.9 9.8 170.2Z\" fill=\"#A92409\"></path><path d=\"M20.1 125.9 L30.4 170.2 Q25.2 171.6 20.1 171.6Z\" fill=\"#C22E10\"></path></g></g><g class=\"of-raf\" style=\"--j: 6\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 3.6s; animation-delay: -4.2s\"><path d=\"M364.7 280.0 C365.8 271.3 366.2 262.6 366.4 262.6 L368.7 262.6 C368.9 262.6 369.4 271.3 370.4 280.0Z\" fill=\"#8F1E07\"></path><path d=\"M367.6 212.5 L395.1 277.0 Q367.6 284.1 340.0 277.0Z\" fill=\"#A92409\"></path><path d=\"M367.6 212.5 L340.0 277.0 Q353.8 280.6 367.6 280.6Z\" fill=\"#C22E10\"></path><path d=\"M367.6 190.3 L388.9 246.1 Q367.6 251.7 346.2 246.1Z\" fill=\"#A92409\"></path><path d=\"M367.6 190.3 L346.2 246.1 Q356.9 248.9 367.6 248.9Z\" fill=\"#C22E10\"></path><path d=\"M367.6 168.0 L382.7 215.3 Q367.6 219.2 352.4 215.3Z\" fill=\"#A92409\"></path><path d=\"M367.6 168.0 L352.4 215.3 Q360.0 217.2 367.6 217.2Z\" fill=\"#C22E10\"></path><path d=\"M367.6 145.8 L376.5 184.4 Q367.6 186.7 358.6 184.4Z\" fill=\"#A92409\"></path><path d=\"M367.6 145.8 L358.6 184.4 Q363.1 185.6 367.6 185.6Z\" fill=\"#C22E10\"></path></g></g><g class=\"of-raf\" style=\"--j: 7\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 4.0s; animation-delay: -4.9s\"><path d=\"M192.0 280.0 C193.0 267.0 193.4 254.0 193.7 254.0 L195.8 254.0 C196.1 254.0 196.5 267.0 197.5 280.0Z\" fill=\"#8F1E07\"></path><path d=\"M194.8 150.0 C220.7 187.6 218.0 245.0 194.8 260.5 C171.5 245.0 168.8 187.6 194.8 150.0Z\" fill=\"#A92409\"></path><path d=\"M194.8 150.0 C168.8 187.6 171.5 245.0 194.8 260.5Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"1.1\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M194.8 260.5 L194.8 161.1\"></path><path d=\"M194.8 245.4 Q188.1 239.9 182.6 232.7\"></path><path d=\"M194.8 245.4 Q201.4 239.9 206.9 232.7\"></path><path d=\"M194.8 223.8 Q185.9 218.3 178.6 211.1\"></path><path d=\"M194.8 223.8 Q203.6 218.3 210.9 211.1\"></path><path d=\"M194.8 202.2 Q186.4 196.7 179.6 189.5\"></path><path d=\"M194.8 202.2 Q203.1 196.7 209.9 189.5\"></path><path d=\"M194.8 180.6 Q189.6 175.1 185.5 167.9\"></path><path d=\"M194.8 180.6 Q199.9 175.1 204.0 167.9\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 8\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 2.8s; animation-delay: -5.6s\"><path d=\"M263.3 280.0 C264.4 251.8 264.9 223.6 265.2 223.6 L267.6 223.6 C267.9 223.6 268.4 251.8 269.5 280.0Z\" fill=\"#8F1E07\"></path><ellipse cx=\"266.4\" cy=\"200.0\" rx=\"40.6\" ry=\"43.1\" fill=\"#A92409\"></ellipse><g clip-path=\"url(#psc4)\"><ellipse cx=\"254.2\" cy=\"193.1\" rx=\"40.6\" ry=\"43.1\" fill=\"#C22E10\"></ellipse></g><g stroke=\"#F0795C\" stroke-width=\"1.0\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M266.4 243.0 L266.4 175.0\"></path><path d=\"M266.4 229.2 Q279.0 225.8 291.6 214.6\"></path><path d=\"M266.4 218.0 Q252.2 214.6 238.0 203.4\"></path><path d=\"M266.4 209.4 Q278.6 206.0 290.8 194.8\"></path><path d=\"M266.4 200.8 Q255.0 197.4 243.7 186.2\"></path><path d=\"M266.4 191.4 Q273.7 187.9 281.0 176.7\"></path></g></g></g>" }} />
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
                        <div style={{ position: "relative", boxSizing: "border-box", height: "100%", padding: "24px 26px", display: "flex", flexDirection: "column", gap: "6px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#FFFEFA" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "10px", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                              <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", flex: "none", width: "42px", height: "42px", borderRadius: "11px", background: "#FFFEFA", color: "#DF3A17" }}>
                                <svg viewBox="0 0 24 24" width="26" height="26" dangerouslySetInnerHTML={{ __html: "<path d=\"M7 7.5h10M7 12h10M7 16.5h6\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" fill=\"none\"></path><path d=\"M15.5 16.5l1.8 1.8 3.2-3.8\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path>" }} />
                              </span>
                              {"Pack Parcoursup"}
                            </span>
                            <span style={{ marginLeft: "auto", fontSize: "17px", fontWeight: "700", whiteSpace: "nowrap" }}>
                              {v.prix_parcoursup ?? "[Prix]"}
                            </span>
                          </div>
                          <div style={{ marginTop: "14px", fontSize: "92px", fontWeight: "700", lineHeight: ".95", letterSpacing: "-.055em" }}>
                            <span role="img" aria-label="24h/24" style={{ display: "inline-flex" }}>
                              <span className="of-r">
                                <span className="of-rc" style={{ "--n": "2", animationDelay: "600ms" }}>
                                  <span>
                                    {"0"}
                                  </span>
                                  <span>
                                    {"1"}
                                  </span>
                                  <span>
                                    {"2"}
                                  </span>
                                </span>
                              </span>
                              <span className="of-r">
                                <span className="of-rc" style={{ "--n": "4", animationDelay: "690ms" }}>
                                  <span>
                                    {"0"}
                                  </span>
                                  <span>
                                    {"1"}
                                  </span>
                                  <span>
                                    {"2"}
                                  </span>
                                  <span>
                                    {"3"}
                                  </span>
                                  <span>
                                    {"4"}
                                  </span>
                                </span>
                              </span>
                              <span>
                                {"h"}
                              </span>
                              <span>
                                {"/"}
                              </span>
                              <span className="of-r">
                                <span className="of-rc" style={{ "--n": "2", animationDelay: "960ms" }}>
                                  <span>
                                    {"0"}
                                  </span>
                                  <span>
                                    {"1"}
                                  </span>
                                  <span>
                                    {"2"}
                                  </span>
                                </span>
                              </span>
                              <span className="of-r">
                                <span className="of-rc" style={{ "--n": "14", animationDelay: "1050ms" }}>
                                  <span>
                                    {"0"}
                                  </span>
                                  <span>
                                    {"1"}
                                  </span>
                                  <span>
                                    {"2"}
                                  </span>
                                  <span>
                                    {"3"}
                                  </span>
                                  <span>
                                    {"4"}
                                  </span>
                                  <span>
                                    {"5"}
                                  </span>
                                  <span>
                                    {"6"}
                                  </span>
                                  <span>
                                    {"7"}
                                  </span>
                                  <span>
                                    {"8"}
                                  </span>
                                  <span>
                                    {"9"}
                                  </span>
                                  <span>
                                    {"0"}
                                  </span>
                                  <span>
                                    {"1"}
                                  </span>
                                  <span>
                                    {"2"}
                                  </span>
                                  <span>
                                    {"3"}
                                  </span>
                                  <span>
                                    {"4"}
                                  </span>
                                </span>
                              </span>
                            </span>
                          </div>
                          <p style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", lineHeight: "1.1" }}>
                            {"Claire disponible à tout moment"}
                          </p>
                          <p style={{ margin: "4px 0 0", fontSize: "15.5px", lineHeight: "1.35", fontWeight: "500" }}>
                            {"Ce pack vous donne accès à l'offre premium jusqu'au "}
                            <b>
                              {"9 septembre 2027"}
                            </b>
                            {" pour vous aider pendant toute la période Parcoursup"}
                          </p>
                          <div style={{ marginTop: "auto" }}>
                            <button type="button" className="of-b" onClick={v.pick_pack} style={{ background: "#F6C445", color: "#14352A" }}>
                              {"Choisir le pack"}
                            </button>
                          </div>
                        </div>
                      </article>
                    </>
                  ) : null}
                  {v.avec_master ? (
                    <>
                      <article className="of-esc" data-o="pack" onClick={v.souffle} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "2", "--rot": "-.5deg", "--puce": "#F6C445", position: "absolute", left: "846px", bottom: "26px", width: "378px", height: "640px", boxSizing: "border-box", borderRadius: "26px", overflow: "hidden", background: "#5A37D6", color: "#FFFEFA" }}>
                        <div style={{ position: "absolute", left: "0", right: "0", bottom: "0", height: "280px" }}>
                          <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 378 280" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"pmc1\"><ellipse cx=\"142.8\" cy=\"136.6\" rx=\"72.8\" ry=\"77.1\"></ellipse></clipPath><clipPath id=\"pmc2\"><ellipse cx=\"105.1\" cy=\"139.6\" rx=\"71.3\" ry=\"75.6\"></ellipse></clipPath><clipPath id=\"pmc3\"><ellipse cx=\"321.9\" cy=\"179.0\" rx=\"51.2\" ry=\"54.3\"></ellipse></clipPath><clipPath id=\"pmc4\"><ellipse cx=\"266.4\" cy=\"200.0\" rx=\"40.6\" ry=\"43.1\"></ellipse></clipPath></defs><circle class=\"of-sol\" cx=\"290\" cy=\"92\" r=\"60\" fill=\"#F6C445\"></circle><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M137.3 280.0 C139.3 229.5 140.2 179.1 140.6 179.1 L145.0 179.1 C145.5 179.1 146.3 229.5 148.3 280.0Z\" fill=\"#321A80\"></path><ellipse cx=\"142.8\" cy=\"136.6\" rx=\"72.8\" ry=\"77.1\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#pmc1)\"><ellipse cx=\"164.6\" cy=\"124.3\" rx=\"72.8\" ry=\"77.1\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"1.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M142.8 213.8 L142.8 91.9\"></path><path d=\"M142.8 189.1 Q165.4 182.9 187.9 162.9\"></path><path d=\"M142.8 169.0 Q117.4 162.9 91.9 142.8\"></path><path d=\"M142.8 153.6 Q164.6 147.4 186.5 127.4\"></path><path d=\"M142.8 138.2 Q122.4 132.0 102.1 112.0\"></path><path d=\"M142.8 121.2 Q155.9 115.0 169.0 95.0\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M99.7 280.0 C101.6 230.6 102.5 181.1 102.9 181.1 L107.2 181.1 C107.7 181.1 108.5 230.6 110.5 280.0Z\" fill=\"#321A80\"></path><ellipse cx=\"105.1\" cy=\"139.6\" rx=\"71.3\" ry=\"75.6\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#pmc2)\"><ellipse cx=\"126.5\" cy=\"127.5\" rx=\"71.3\" ry=\"75.6\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M105.1 215.1 L105.1 95.7\"></path><path d=\"M105.1 190.9 Q127.2 184.9 149.3 165.2\"></path><path d=\"M105.1 171.3 Q80.1 165.2 55.2 145.6\"></path><path d=\"M105.1 156.2 Q126.5 150.1 147.8 130.5\"></path><path d=\"M105.1 141.1 Q85.1 135.0 65.2 115.4\"></path><path d=\"M105.1 124.4 Q117.9 118.4 130.7 98.8\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M51.1 280.0 C52.5 261.0 53.2 242.0 53.5 242.0 L56.7 242.0 C57.0 242.0 57.6 261.0 59.1 280.0Z\" fill=\"#321A80\"></path><path d=\"M55.1 90.2 C111.0 145.0 105.1 228.9 55.1 251.5 C5.1 228.9 -0.8 145.0 55.1 90.2Z\" fill=\"#3D2098\"></path><path d=\"M55.1 90.2 C111.0 145.0 105.1 228.9 55.1 251.5Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"1.6\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M55.1 251.5 L55.1 106.3\"></path><path d=\"M55.1 233.5 Q41.7 225.5 30.8 215.0\"></path><path d=\"M55.1 233.5 Q68.4 225.5 79.4 215.0\"></path><path d=\"M55.1 207.8 Q36.8 199.8 21.9 189.3\"></path><path d=\"M55.1 207.8 Q73.4 199.8 88.3 189.3\"></path><path d=\"M55.1 182.1 Q35.8 174.1 20.0 163.6\"></path><path d=\"M55.1 182.1 Q74.4 174.1 90.2 163.6\"></path><path d=\"M55.1 156.4 Q38.6 148.4 25.2 137.9\"></path><path d=\"M55.1 156.4 Q71.5 148.4 85.0 137.9\"></path><path d=\"M55.1 130.7 Q45.5 122.7 37.6 112.2\"></path><path d=\"M55.1 130.7 Q64.7 122.7 72.6 112.2\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M239.0 280.0 C240.2 269.6 240.8 259.2 241.0 259.2 L243.7 259.2 C244.0 259.2 244.5 269.6 245.7 280.0Z\" fill=\"#321A80\"></path><path d=\"M242.4 199.6 L275.1 276.4 Q242.4 284.9 209.6 276.4Z\" fill=\"#3D2098\"></path><path d=\"M242.4 199.6 L209.6 276.4 Q226.0 280.7 242.4 280.7Z\" fill=\"#4A2AB6\"></path><path d=\"M242.4 173.1 L267.8 239.6 Q242.4 246.2 217.0 239.6Z\" fill=\"#3D2098\"></path><path d=\"M242.4 173.1 L217.0 239.6 Q229.7 242.9 242.4 242.9Z\" fill=\"#4A2AB6\"></path><path d=\"M242.4 146.6 L260.4 202.9 Q242.4 207.6 224.3 202.9Z\" fill=\"#3D2098\"></path><path d=\"M242.4 146.6 L224.3 202.9 Q233.4 205.2 242.4 205.2Z\" fill=\"#4A2AB6\"></path><path d=\"M242.4 120.1 L253.1 166.1 Q242.4 168.9 231.7 166.1Z\" fill=\"#3D2098\"></path><path d=\"M242.4 120.1 L231.7 166.1 Q237.0 167.5 242.4 167.5Z\" fill=\"#4A2AB6\"></path></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M318.0 280.0 C319.4 244.5 320.0 208.9 320.4 208.9 L323.5 208.9 C323.8 208.9 324.4 244.5 325.8 280.0Z\" fill=\"#321A80\"></path><ellipse cx=\"321.9\" cy=\"179.0\" rx=\"51.2\" ry=\"54.3\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#pmc3)\"><ellipse cx=\"306.5\" cy=\"170.4\" rx=\"51.2\" ry=\"54.3\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"1.3\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M321.9 233.4 L321.9 147.5\"></path><path d=\"M321.9 216.0 Q337.8 211.6 353.7 197.5\"></path><path d=\"M321.9 201.9 Q304.0 197.5 286.0 183.4\"></path><path d=\"M321.9 191.0 Q337.3 186.6 352.7 172.5\"></path><path d=\"M321.9 180.1 Q307.6 175.8 293.2 161.7\"></path><path d=\"M321.9 168.2 Q331.1 163.8 340.4 149.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 5\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.2s; animation-delay: -3.5s\"><path d=\"M16.8 280.0 C18.0 270.0 18.5 260.0 18.8 260.0 L21.4 260.0 C21.6 260.0 22.1 270.0 23.3 280.0Z\" fill=\"#321A80\"></path><path d=\"M20.1 202.5 L51.6 276.5 Q20.1 284.7 -11.5 276.5Z\" fill=\"#3D2098\"></path><path d=\"M20.1 202.5 L51.6 276.5 Q35.9 280.6 20.1 280.6Z\" fill=\"#4A2AB6\"></path><path d=\"M20.1 177.0 L44.6 241.1 Q20.1 247.5 -4.4 241.1Z\" fill=\"#3D2098\"></path><path d=\"M20.1 177.0 L44.6 241.1 Q32.3 244.3 20.1 244.3Z\" fill=\"#4A2AB6\"></path><path d=\"M20.1 151.5 L37.5 205.7 Q20.1 210.2 2.7 205.7Z\" fill=\"#3D2098\"></path><path d=\"M20.1 151.5 L37.5 205.7 Q28.8 207.9 20.1 207.9Z\" fill=\"#4A2AB6\"></path><path d=\"M20.1 125.9 L30.4 170.2 Q20.1 172.9 9.8 170.2Z\" fill=\"#3D2098\"></path><path d=\"M20.1 125.9 L30.4 170.2 Q25.2 171.6 20.1 171.6Z\" fill=\"#4A2AB6\"></path></g></g><g class=\"of-raf\" style=\"--j: 6\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 3.6s; animation-delay: -4.2s\"><path d=\"M364.7 280.0 C365.8 271.3 366.2 262.6 366.4 262.6 L368.7 262.6 C368.9 262.6 369.4 271.3 370.4 280.0Z\" fill=\"#321A80\"></path><path d=\"M367.6 212.5 L395.1 277.0 Q367.6 284.1 340.0 277.0Z\" fill=\"#3D2098\"></path><path d=\"M367.6 212.5 L340.0 277.0 Q353.8 280.6 367.6 280.6Z\" fill=\"#4A2AB6\"></path><path d=\"M367.6 190.3 L388.9 246.1 Q367.6 251.7 346.2 246.1Z\" fill=\"#3D2098\"></path><path d=\"M367.6 190.3 L346.2 246.1 Q356.9 248.9 367.6 248.9Z\" fill=\"#4A2AB6\"></path><path d=\"M367.6 168.0 L382.7 215.3 Q367.6 219.2 352.4 215.3Z\" fill=\"#3D2098\"></path><path d=\"M367.6 168.0 L352.4 215.3 Q360.0 217.2 367.6 217.2Z\" fill=\"#4A2AB6\"></path><path d=\"M367.6 145.8 L376.5 184.4 Q367.6 186.7 358.6 184.4Z\" fill=\"#3D2098\"></path><path d=\"M367.6 145.8 L358.6 184.4 Q363.1 185.6 367.6 185.6Z\" fill=\"#4A2AB6\"></path></g></g><g class=\"of-raf\" style=\"--j: 7\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 4.0s; animation-delay: -4.9s\"><path d=\"M192.0 280.0 C193.0 267.0 193.4 254.0 193.7 254.0 L195.8 254.0 C196.1 254.0 196.5 267.0 197.5 280.0Z\" fill=\"#321A80\"></path><path d=\"M194.8 150.0 C220.7 187.6 218.0 245.0 194.8 260.5 C171.5 245.0 168.8 187.6 194.8 150.0Z\" fill=\"#3D2098\"></path><path d=\"M194.8 150.0 C168.8 187.6 171.5 245.0 194.8 260.5Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"1.1\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M194.8 260.5 L194.8 161.1\"></path><path d=\"M194.8 245.4 Q188.1 239.9 182.6 232.7\"></path><path d=\"M194.8 245.4 Q201.4 239.9 206.9 232.7\"></path><path d=\"M194.8 223.8 Q185.9 218.3 178.6 211.1\"></path><path d=\"M194.8 223.8 Q203.6 218.3 210.9 211.1\"></path><path d=\"M194.8 202.2 Q186.4 196.7 179.6 189.5\"></path><path d=\"M194.8 202.2 Q203.1 196.7 209.9 189.5\"></path><path d=\"M194.8 180.6 Q189.6 175.1 185.5 167.9\"></path><path d=\"M194.8 180.6 Q199.9 175.1 204.0 167.9\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 8\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 2.8s; animation-delay: -5.6s\"><path d=\"M263.3 280.0 C264.4 251.8 264.9 223.6 265.2 223.6 L267.6 223.6 C267.9 223.6 268.4 251.8 269.5 280.0Z\" fill=\"#321A80\"></path><ellipse cx=\"266.4\" cy=\"200.0\" rx=\"40.6\" ry=\"43.1\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#pmc4)\"><ellipse cx=\"254.2\" cy=\"193.1\" rx=\"40.6\" ry=\"43.1\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"1.0\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M266.4 243.0 L266.4 175.0\"></path><path d=\"M266.4 229.2 Q279.0 225.8 291.6 214.6\"></path><path d=\"M266.4 218.0 Q252.2 214.6 238.0 203.4\"></path><path d=\"M266.4 209.4 Q278.6 206.0 290.8 194.8\"></path><path d=\"M266.4 200.8 Q255.0 197.4 243.7 186.2\"></path><path d=\"M266.4 191.4 Q273.7 187.9 281.0 176.7\"></path></g></g></g>" }} />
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
                        <div style={{ position: "relative", boxSizing: "border-box", height: "100%", padding: "24px 26px", display: "flex", flexDirection: "column", gap: "6px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#FFFEFA" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "10px", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                              <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", flex: "none", width: "42px", height: "42px", borderRadius: "11px", background: "#FFFEFA", color: "#5A37D6" }}>
                                <svg viewBox="0 0 24 24" width="26" height="26" dangerouslySetInnerHTML={{ __html: "<path d=\"M2.5 9.5L12 5l9.5 4.5L12 14z\" fill=\"currentColor\"></path><path d=\"M6.5 12.2v4.3c1.5 1.4 3.4 2 5.5 2s4-.6 5.5-2v-4.3\" stroke=\"currentColor\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"></path>" }} />
                              </span>
                              {"Pack Mon Master"}
                            </span>
                            <span style={{ marginLeft: "auto", fontSize: "17px", fontWeight: "700", whiteSpace: "nowrap" }}>
                              {v.prix_monmaster}
                            </span>
                          </div>
                          <div style={{ marginTop: "14px", fontSize: "92px", fontWeight: "700", lineHeight: ".95", letterSpacing: "-.055em" }}>
                            <span role="img" aria-label="24h/24" style={{ display: "inline-flex" }}>
                              <span className="of-r">
                                <span className="of-rc" style={{ "--n": "2", animationDelay: "600ms" }}>
                                  <span>
                                    {"0"}
                                  </span>
                                  <span>
                                    {"1"}
                                  </span>
                                  <span>
                                    {"2"}
                                  </span>
                                </span>
                              </span>
                              <span className="of-r">
                                <span className="of-rc" style={{ "--n": "4", animationDelay: "690ms" }}>
                                  <span>
                                    {"0"}
                                  </span>
                                  <span>
                                    {"1"}
                                  </span>
                                  <span>
                                    {"2"}
                                  </span>
                                  <span>
                                    {"3"}
                                  </span>
                                  <span>
                                    {"4"}
                                  </span>
                                </span>
                              </span>
                              <span>
                                {"h"}
                              </span>
                              <span>
                                {"/"}
                              </span>
                              <span className="of-r">
                                <span className="of-rc" style={{ "--n": "2", animationDelay: "960ms" }}>
                                  <span>
                                    {"0"}
                                  </span>
                                  <span>
                                    {"1"}
                                  </span>
                                  <span>
                                    {"2"}
                                  </span>
                                </span>
                              </span>
                              <span className="of-r">
                                <span className="of-rc" style={{ "--n": "14", animationDelay: "1050ms" }}>
                                  <span>
                                    {"0"}
                                  </span>
                                  <span>
                                    {"1"}
                                  </span>
                                  <span>
                                    {"2"}
                                  </span>
                                  <span>
                                    {"3"}
                                  </span>
                                  <span>
                                    {"4"}
                                  </span>
                                  <span>
                                    {"5"}
                                  </span>
                                  <span>
                                    {"6"}
                                  </span>
                                  <span>
                                    {"7"}
                                  </span>
                                  <span>
                                    {"8"}
                                  </span>
                                  <span>
                                    {"9"}
                                  </span>
                                  <span>
                                    {"0"}
                                  </span>
                                  <span>
                                    {"1"}
                                  </span>
                                  <span>
                                    {"2"}
                                  </span>
                                  <span>
                                    {"3"}
                                  </span>
                                  <span>
                                    {"4"}
                                  </span>
                                </span>
                              </span>
                            </span>
                          </div>
                          <p style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.02em", lineHeight: "1.1" }}>
                            {"Claire disponible à tout moment"}
                          </p>
                          {/* Édité à la main (ordre 2026-12-02-0910, Matteo 16290 relayé par Jarvis) : pack pas encore en vente, ni prix ni date à trou ; la phrase de la date part, la note reste. */}
                          {v.master_manque ? null : (
                          <p style={{ margin: "4px 0 0", fontSize: "15.5px", lineHeight: "1.35", fontWeight: "500" }}>
                            {"Ce pack vous donne accès à l'offre premium jusqu'au "}
                            <b>
                              {v.date_monmaster ?? "[date]"}
                            </b>
                            {" pour vous aider pendant toute la période Mon Master"}
                          </p>
                          )}
                          {/* Édité à la main (ordre 2026-11-06-1826, b) : la note de ce qui manque, posée par Machine.tsx en V3 seulement ; en main, rien n'est rendu. */}
                          {v.master_manque ? <p className="of-manque" role="note">{v.master_manque}</p> : null}
                          <div style={{ marginTop: "auto" }}>
                            <button type="button" className="of-b" onClick={v.pick_pack} aria-disabled={v.master_manque ? true : undefined} style={{ background: "#F6C445", color: "#14352A" }}>
                              {"Choisir le pack"}
                            </button>
                          </div>
                        </div>
                      </article>
                    </>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
          {" "}
          <img src="/clairiere/lockup-clair.svg" alt="Clairière" style={{ position: "absolute", left: "50%", top: "var(--logo-top, 32px)", height: "32px", width: "139px", marginLeft: "-69px" }} />
          {" "}
          <div className="cale-retour" style={{ position: "absolute", left: "var(--retour-g, 28px)", top: "calc(var(--logo-top, 32px) - 6px)" }}>
            {v.avec_retour ? (
              <>
                <button type="button" className="retour" onClick={v.retour}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M15 5l-7 7 7 7\"></path>" }} />
                  {"Retour"}
                </button>
              </>
            ) : null}
          </div>
          {" "}
          {v.avec_pas ? (
            <>
              <div role="img" aria-label={`Étape ${v.numero} sur 4`} style={{ position: "absolute", left: "50%", top: "var(--pas-top, 84px)", width: "200px", marginLeft: "-100px", display: "flex", gap: "6px" }}>
                <span className="pas" />
                <span className="pas" />
                <span className="pas" />
                <span className="pas" />
              </div>
            </>
          ) : null}
          {" "}
          <main className="ecran" data-sortie={v.sortie} style={{ position: "absolute", left: "50%", top: "var(--main-top, 116px)", width: "760px", marginLeft: "-380px" }}>
            {v.est_activation ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Paiement reçu"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {"Votre accès s'active, cela prend quelques secondes. Vous recevrez un e-mail dès que c'est bon."}
                  </p>
                  <div className="entre" style={{ "--i": "2", display: "flex", justifyContent: "center", marginTop: "10px" }}>
                    <i className="vi-attente" aria-hidden="true" />
                  </div>
                </div>
              </>
            ) : null}
            {v.est_deja ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Vous avez déjà Premium"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {"Aucun nouveau paiement n'a été fait. Votre accès continue comme avant."}
                  </p>
                  <button type="button" className="action entre" onClick={v.pick_retour} style={{ "--i": "2", margin: "8px auto 0", maxWidth: "320px" }}>
                    {"Retour à mon compte"}
                  </button>
                </div>
              </>
            ) : null}
            {v.est_lien_perime ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Ce lien a expiré"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {"Rien n'a été débité. Si vous êtes toujours d'accord, demandez à "}
                    {v.nom_eleve}
                    {" de vous en envoyer un nouveau."}
                  </p>
                </div>
              </>
            ) : null}
            {v.est_lien_utilise ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Ce lien a déjà servi"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {"L'offre de "}
                    {v.nom_eleve}
                    {" est active, il n'y a plus rien à faire. Pour la résilier, utilisez le lien de votre e-mail de confirmation."}
                  </p>
                  {v.parent_peut_annuler ? (
                    <>
                      <a href={v.lien_annuler} className="entre" style={{ "--i": "2", alignSelf: "center", width: "auto", fontSize: "15px", fontWeight: "600", color: "#14352A" }}>
                        {v.txt_parent_annuler}
                      </a>
                    </>
                  ) : null}
                </div>
              </>
            ) : null}
            {v.est_parent_resil ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Résilier Premium"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {v.nom_eleve}
                    {v.txt_parent_garde ?? " garde Premium jusqu'au [date]. Rien ne sera plus débité. Ensuite, retour au gratuit sans rien perdre."}
                  </p>
                  <button type="button" className="action entre" onClick={v.vers_parent_ok} style={{ "--i": "2", margin: "8px auto 0", maxWidth: "320px" }}>
                    {"Résilier"}
                  </button>
                  <a href="#" className="entre" style={{ "--i": "3", alignSelf: "center", width: "auto", fontSize: "15px", fontWeight: "600", color: "#14352A" }}>
                    {"Gérer ma carte et mes reçus"}
                  </a>
                </div>
              </>
            ) : null}
            {v.est_parent_resil_ok ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"C'est fait"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {"Premium ne sera plus débité. "}
                    {v.nom_eleve}
                    {v.txt_parent_fait ?? " garde l'accès jusqu'au [date]. Vous allez recevoir une confirmation par e-mail."}
                  </p>
                </div>
              </>
            ) : null}
            {v.est_courriel ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {v.titre_courriel}
                  </h1>
                  <div style={{ height: "8px" }} />
                  <div className="entre" style={{ "--i": "1", display: "flex", flexDirection: "column", gap: "12px", width: "440px" }}>
                    <div className="lbl">
                      <input id="courriel" type="email" placeholder=" " value={v.courriel} onChange={v.saisie_courriel} onKeyDown={v.touche_courriel} autoComplete="email" autoCapitalize="off" spellCheck="false" />
                      <label htmlFor="courriel">
                        {"Votre e-mail"}
                      </label>
                      <fieldset aria-hidden="true">
                        <legend />
                      </fieldset>
                    </div>
                    <button type="button" className="action" onClick={v.envoyer_code}>
                      {"Recevoir mon code"}
                    </button>
                    <p role="status" style={{ margin: "0", minHeight: "20px", fontSize: "14.5px", fontWeight: "600", color: "#14352A", textAlign: "center" }}>
                      {v.erreur_courriel}
                    </p>
                  </div>
                  <p className="entre" style={{ "--i": "2", margin: "0", fontSize: "13px", lineHeight: "1.45", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {"En continuant, vous acceptez les "}
                    <a href="/conditions-utilisation" target="_blank" rel="noopener">
                      {"conditions"}
                    </a>
                    {" et la "}
                    <a href="/confidentialite" target="_blank" rel="noopener">
                      {"politique de confidentialité"}
                    </a>
                    {"."}
                  </p>
                </div>
              </>
            ) : null}
            {v.est_code ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {v.titre_code}
                  </h1>
                  {v.code_etat_on ? (
                    <>
                      <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                        {v.code_msg}
                      </p>
                      {v.code_renvoi ? (
                        <>
                          <button type="button" className="action entre" onClick={v.code_nouveau} style={{ "--i": "2", margin: "8px auto 0", maxWidth: "320px" }}>
                            {"Recevoir un nouveau code"}
                          </button>
                        </>
                      ) : null}
                    </>
                  ) : null}
                  {v.code_saisie ? (
                    <>
                      <div style={{ height: "8px" }} />
                      <div className="entre" style={{ "--i": "1", display: "flex", justifyContent: "center" }}>
                        <div className="otp" data-phase={v.code_phase} style={{ width: "482px" }}>
                          <div className="otp-goo" aria-hidden="true" style={{ filter: "url(#cod-goo)" }}>
                            <span className="otp-case" style={{ "--x": "0px", "--milieu": "205px", width: "72px" }} />
                            <span className="otp-case" style={{ "--x": "82px", "--milieu": "205px", width: "72px" }} />
                            <span className="otp-case" style={{ "--x": "164px", "--milieu": "205px", width: "72px" }} />
                            <span className="otp-case" style={{ "--x": "246px", "--milieu": "205px", width: "72px" }} />
                            <span className="otp-case" style={{ "--x": "328px", "--milieu": "205px", width: "72px" }} />
                            <span className="otp-case" style={{ "--x": "410px", "--milieu": "205px", width: "72px" }} />
                            <span className="otp-capsule" />
                          </div>
                          <span className="otp-place" style={{ "--x": "0px", width: "72px" }}>
                            {v.c0 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c0}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <span className="otp-place" style={{ "--x": "82px", width: "72px" }}>
                            {v.c1 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c1}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <span className="otp-place" style={{ "--x": "164px", width: "72px" }}>
                            {v.c2 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c2}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <span className="otp-place" style={{ "--x": "246px", width: "72px" }}>
                            {v.c3 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c3}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <span className="otp-place" style={{ "--x": "328px", width: "72px" }}>
                            {v.c4 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c4}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <span className="otp-place" style={{ "--x": "410px", width: "72px" }}>
                            {v.c5 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c5}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <i className="otp-curseur cod-cur" data-pos={v.code_pos} style={{ left: "35px" }} />
                          <span className="otp-ok">
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                            {"Vérifié"}
                          </span>
                          <input className="otp-champ" value={v.code} onChange={v.saisie_code} inputMode="numeric" autoComplete="one-time-code" aria-label="Code à 6 chiffres" spellCheck="false" data-1p-ignore="true" data-lpignore="true" data-bwignore="true" data-form-type="other" />
                          <svg aria-hidden="true" style={{ position: "absolute", width: "0", height: "0", overflow: "hidden" }} dangerouslySetInnerHTML={{ __html: "<defs><filter id=\"cod-goo\" x=\"-20%\" y=\"-50%\" width=\"140%\" height=\"200%\" color-interpolation-filters=\"sRGB\"><feGaussianBlur in=\"SourceGraphic\" stdDeviation=\"4\"></feGaussianBlur><feColorMatrix type=\"matrix\" values=\"1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -12\"></feColorMatrix></filter></defs>" }} />
                        </div>
                      </div>
                      <p role="status" className="entre" style={{ "--i": "2", margin: "0", minHeight: "42px", fontSize: "14.5px", lineHeight: "1.45", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                        {v.code_refuse ? (
                          <>
                            {"Ce code ne marche pas. Vérifiez-le, ou demandez-en un autre."}
                          </>
                        ) : null}
                        {v.code_attente ? (
                          <>
                            {"Envoyé à "}
                            <b>
                              {v.courriel_aff}
                            </b>
                            <br />
                            {"Rien reçu ? Regardez vos indésirables. "}{v.renvoi_attente ? <>{"Renvoyer dans "}<b>{v.renvoi_s}{" s"}</b></> : <button type="button" className="pa-lien" onClick={v.renvoyer} style={{ display: "inline", height: "auto", minHeight: "0", padding: "0", color: "#14352A", fontSize: "inherit" }}>{"Renvoyer"}</button>}
                            <br />
                            {"ou "}
                            <button type="button" className="pa-lien" onClick={v.changer_adresse} style={{ display: "inline", height: "auto", minHeight: "0", padding: "0", color: "#14352A", fontSize: "inherit" }}>
                              {"changer d'adresse"}
                            </button>
                            {"."}
                          </>
                        ) : null}
                      </p>
                    </>
                  ) : null}
                </div>
              </>
            ) : null}
            {v.est_naissance ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Quelle est votre date de naissance ?"}
                  </h1>
                  <div className="entre" style={{ "--i": "2", display: "flex", justifyContent: "center", marginTop: "6px" }}>
                    <div className="otp" data-phase={v.phase}>
                      <div className="otp-goo" aria-hidden="true">
                        <span className="otp-case" style={{ "--x": "0px", "--milieu": "238px" }} />
                        <span className="otp-case" style={{ "--x": "64px", "--milieu": "238px" }} />
                        <span className="otp-case" style={{ "--x": "142px", "--milieu": "238px" }} />
                        <span className="otp-case" style={{ "--x": "206px", "--milieu": "238px" }} />
                        <span className="otp-case" style={{ "--x": "284px", "--milieu": "238px" }} />
                        <span className="otp-case" style={{ "--x": "348px", "--milieu": "238px" }} />
                        <span className="otp-case" style={{ "--x": "412px", "--milieu": "238px" }} />
                        <span className="otp-case" style={{ "--x": "476px", "--milieu": "238px" }} />
                        <span className="otp-capsule" />
                      </div>
                      <span className="otp-place" style={{ "--x": "0px" }}>
                        {v.n0 ? (
                          <>
                            <span className="otp-vide">
                              {"J"}
                            </span>
                          </>
                        ) : null}
                        {v.d0 ? (
                          <>
                            <span className="otp-chiffre">
                              {v.d0}
                            </span>
                          </>
                        ) : null}
                      </span>
                      <span className="otp-place" style={{ "--x": "64px" }}>
                        {v.n1 ? (
                          <>
                            <span className="otp-vide">
                              {"J"}
                            </span>
                          </>
                        ) : null}
                        {v.d1 ? (
                          <>
                            <span className="otp-chiffre">
                              {v.d1}
                            </span>
                          </>
                        ) : null}
                      </span>
                      <span className="otp-place" style={{ "--x": "142px" }}>
                        {v.n2 ? (
                          <>
                            <span className="otp-vide">
                              {"M"}
                            </span>
                          </>
                        ) : null}
                        {v.d2 ? (
                          <>
                            <span className="otp-chiffre">
                              {v.d2}
                            </span>
                          </>
                        ) : null}
                      </span>
                      <span className="otp-place" style={{ "--x": "206px" }}>
                        {v.n3 ? (
                          <>
                            <span className="otp-vide">
                              {"M"}
                            </span>
                          </>
                        ) : null}
                        {v.d3 ? (
                          <>
                            <span className="otp-chiffre">
                              {v.d3}
                            </span>
                          </>
                        ) : null}
                      </span>
                      <span className="otp-place" style={{ "--x": "284px" }}>
                        {v.n4 ? (
                          <>
                            <span className="otp-vide">
                              {"A"}
                            </span>
                          </>
                        ) : null}
                        {v.d4 ? (
                          <>
                            <span className="otp-chiffre">
                              {v.d4}
                            </span>
                          </>
                        ) : null}
                      </span>
                      <span className="otp-place" style={{ "--x": "348px" }}>
                        {v.n5 ? (
                          <>
                            <span className="otp-vide">
                              {"A"}
                            </span>
                          </>
                        ) : null}
                        {v.d5 ? (
                          <>
                            <span className="otp-chiffre">
                              {v.d5}
                            </span>
                          </>
                        ) : null}
                      </span>
                      <span className="otp-place" style={{ "--x": "412px" }}>
                        {v.n6 ? (
                          <>
                            <span className="otp-vide">
                              {"A"}
                            </span>
                          </>
                        ) : null}
                        {v.d6 ? (
                          <>
                            <span className="otp-chiffre">
                              {v.d6}
                            </span>
                          </>
                        ) : null}
                      </span>
                      <span className="otp-place" style={{ "--x": "476px" }}>
                        {v.n7 ? (
                          <>
                            <span className="otp-vide">
                              {"A"}
                            </span>
                          </>
                        ) : null}
                        {v.d7 ? (
                          <>
                            <span className="otp-chiffre">
                              {v.d7}
                            </span>
                          </>
                        ) : null}
                      </span>
                      <i className="otp-curseur" data-pos={v.pos} />
                      <span className="otp-ok">
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                        {"C'est noté"}
                      </span>
                      <input className="otp-champ" value={v.date} onChange={v.saisie} inputMode="numeric" autoComplete="off" aria-label="Date de naissance : jour, mois, année, 8 chiffres" spellCheck="false" data-1p-ignore="true" data-lpignore="true" data-bwignore="true" data-form-type="other" />
                      <svg aria-hidden="true" style={{ position: "absolute", width: "0", height: "0", overflow: "hidden" }} dangerouslySetInnerHTML={{ __html: "<defs><filter id=\"otp-goo\" x=\"-20%\" y=\"-50%\" width=\"140%\" height=\"200%\" color-interpolation-filters=\"sRGB\"><feGaussianBlur in=\"SourceGraphic\" stdDeviation=\"4\"></feGaussianBlur><feColorMatrix type=\"matrix\" values=\"1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -12\"></feColorMatrix></filter></defs>" }} />
                    </div>
                  </div>
                  <p role="status" style={{ margin: "0", minHeight: "21px", fontSize: "14.5px", lineHeight: "1.45", color: "#14352A", textAlign: "center", fontWeight: "600" }}>
                    {v.erreur}
                  </p>
                </div>
              </>
            ) : null}
            {v.est_classe ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Vous êtes en quelle classe ?"}
                  </h1>
                  <div className="ca-tout" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "10px", width: "760px", marginTop: "6px" }}>
                    <button type="button" className="of-esc ca" data-on={v.clo0} onClick={v.cl0} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "0.0", "--rot": "-0.5deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M152.9 96.0 C153.3 92.3 153.5 88.6 153.6 88.6 L154.5 88.6 C154.5 88.6 154.7 92.3 155.1 96.0Z\" fill=\"#14352A\"></path><path d=\"M154.0 58.8 C161.4 69.6 160.7 86.0 154.0 90.4 C147.4 86.0 146.6 69.6 154.0 58.8Z\" fill=\"#1F5A3F\"></path><path d=\"M154.0 58.8 C146.6 69.6 147.4 86.0 154.0 90.4Z\" fill=\"#2F7A56\"></path><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M154.0 90.4 L154.0 62.0\"></path><path d=\"M154.0 84.8 Q151.9 83.2 150.2 81.2\"></path><path d=\"M154.0 84.8 Q156.1 83.2 157.8 81.2\"></path><path d=\"M154.0 76.8 Q151.4 75.2 149.4 73.2\"></path><path d=\"M154.0 76.8 Q156.6 75.2 158.7 73.2\"></path><path d=\"M154.0 68.8 Q152.3 67.2 150.9 65.2\"></path><path d=\"M154.0 68.8 Q155.7 67.2 157.1 65.2\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"Seconde"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo1} onClick={v.cl1} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "0.35", "--rot": "0.4deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M117.7 96.0 C118.1 91.9 118.3 87.8 118.4 87.8 L119.3 87.8 C119.4 87.8 119.5 91.9 119.9 96.0Z\" fill=\"#14352A\"></path><path d=\"M118.8 55.2 C130.8 67.0 129.6 85.0 118.8 89.9 C108.1 85.0 106.8 67.0 118.8 55.2Z\" fill=\"#1F5A3F\"></path><path d=\"M118.8 55.2 C130.8 67.0 129.6 85.0 118.8 89.9Z\" fill=\"#2F7A56\"></path><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M118.8 89.9 L118.8 58.7\"></path><path d=\"M118.8 83.7 Q115.4 82.0 112.6 79.7\"></path><path d=\"M118.8 83.7 Q122.2 82.0 125.0 79.7\"></path><path d=\"M118.8 75.0 Q114.7 73.2 111.3 71.0\"></path><path d=\"M118.8 75.0 Q123.0 73.2 126.4 71.0\"></path><path d=\"M118.8 66.2 Q116.0 64.5 113.8 62.2\"></path><path d=\"M118.8 66.2 Q121.6 64.5 123.9 62.2\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M179.2 96.0 C179.6 93.3 179.8 90.6 179.9 90.6 L180.8 90.6 C180.9 90.6 181.0 93.3 181.4 96.0Z\" fill=\"#14352A\"></path><path d=\"M180.3 68.8 C188.3 76.6 187.5 88.7 180.3 91.9 C173.2 88.7 172.3 76.6 180.3 68.8Z\" fill=\"#1F5A3F\"></path><path d=\"M180.3 68.8 C172.3 76.6 173.2 88.7 180.3 91.9Z\" fill=\"#2F7A56\"></path><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M180.3 91.9 L180.3 71.1\"></path><path d=\"M180.3 87.8 Q178.1 86.7 176.2 85.2\"></path><path d=\"M180.3 87.8 Q182.6 86.7 184.5 85.2\"></path><path d=\"M180.3 82.0 Q177.6 80.8 175.3 79.3\"></path><path d=\"M180.3 82.0 Q183.1 80.8 185.4 79.3\"></path><path d=\"M180.3 76.1 Q178.5 75.0 177.0 73.4\"></path><path d=\"M180.3 76.1 Q182.2 75.0 183.7 73.4\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"Première"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo2} onClick={v.cl2} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "0.7", "--rot": "-0.3deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M107.7 96.0 C108.1 93.2 108.3 90.4 108.4 90.4 L109.4 90.4 C109.5 90.4 109.7 93.2 110.1 96.0Z\" fill=\"#14352A\"></path><path d=\"M108.9 74.3 L117.7 95.0 Q108.9 97.3 100.1 95.0Z\" fill=\"#1F5A3F\"></path><path d=\"M108.9 74.3 L117.7 95.0 Q113.3 96.2 108.9 96.2Z\" fill=\"#2F7A56\"></path><path d=\"M108.9 67.2 L115.7 85.1 Q108.9 86.9 102.0 85.1Z\" fill=\"#1F5A3F\"></path><path d=\"M108.9 67.2 L115.7 85.1 Q112.3 86.0 108.9 86.0Z\" fill=\"#2F7A56\"></path><path d=\"M108.9 60.1 L113.8 75.2 Q108.9 76.5 104.0 75.2Z\" fill=\"#1F5A3F\"></path><path d=\"M108.9 60.1 L113.8 75.2 Q111.3 75.8 108.9 75.8Z\" fill=\"#2F7A56\"></path><path d=\"M108.9 52.9 L111.8 65.3 Q108.9 66.1 106.0 65.3Z\" fill=\"#1F5A3F\"></path><path d=\"M108.9 52.9 L111.8 65.3 Q110.3 65.7 108.9 65.7Z\" fill=\"#2F7A56\"></path></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M202.6 96.0 C203.0 93.2 203.2 90.5 203.3 90.5 L204.3 90.5 C204.4 90.5 204.6 93.2 205.0 96.0Z\" fill=\"#14352A\"></path><path d=\"M203.8 74.5 L212.5 95.0 Q203.8 97.3 195.1 95.0Z\" fill=\"#1F5A3F\"></path><path d=\"M203.8 74.5 L195.1 95.0 Q199.4 96.2 203.8 96.2Z\" fill=\"#2F7A56\"></path><path d=\"M203.8 67.5 L210.6 85.2 Q203.8 87.0 197.0 85.2Z\" fill=\"#1F5A3F\"></path><path d=\"M203.8 67.5 L197.0 85.2 Q200.4 86.1 203.8 86.1Z\" fill=\"#2F7A56\"></path><path d=\"M203.8 60.4 L208.6 75.4 Q203.8 76.7 199.0 75.4Z\" fill=\"#1F5A3F\"></path><path d=\"M203.8 60.4 L199.0 75.4 Q201.4 76.0 203.8 76.0Z\" fill=\"#2F7A56\"></path><path d=\"M203.8 53.3 L206.7 65.6 Q203.8 66.3 201.0 65.6Z\" fill=\"#1F5A3F\"></path><path d=\"M203.8 53.3 L201.0 65.6 Q202.4 66.0 203.8 66.0Z\" fill=\"#2F7A56\"></path></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"Terminale"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo3} onClick={v.cl3} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "1.05", "--rot": "-0.5deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc14c1\"><ellipse cx=\"151.4\" cy=\"73.3\" rx=\"11.5\" ry=\"12.2\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M93.9 96.0 C94.4 93.1 94.5 90.1 94.6 90.1 L95.6 90.1 C95.7 90.1 95.9 93.1 96.3 96.0Z\" fill=\"#0A4A2C\"></path><path d=\"M95.1 73.3 L104.4 95.0 Q95.1 97.4 85.9 95.0Z\" fill=\"#0B5733\"></path><path d=\"M95.1 73.3 L104.4 95.0 Q99.8 96.2 95.1 96.2Z\" fill=\"#0E6A3E\"></path><path d=\"M95.1 65.8 L102.3 84.6 Q95.1 86.5 87.9 84.6Z\" fill=\"#0B5733\"></path><path d=\"M95.1 65.8 L102.3 84.6 Q98.7 85.5 95.1 85.5Z\" fill=\"#0E6A3E\"></path><path d=\"M95.1 58.3 L100.2 74.2 Q95.1 75.5 90.0 74.2Z\" fill=\"#0B5733\"></path><path d=\"M95.1 58.3 L100.2 74.2 Q97.7 74.9 95.1 74.9Z\" fill=\"#0E6A3E\"></path><path d=\"M95.1 50.8 L98.1 63.8 Q95.1 64.6 92.1 63.8Z\" fill=\"#0B5733\"></path><path d=\"M95.1 50.8 L98.1 63.8 Q96.6 64.2 95.1 64.2Z\" fill=\"#0E6A3E\"></path></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M213.4 96.0 C213.8 92.4 213.9 88.8 214.0 88.8 L214.9 88.8 C215.0 88.8 215.2 92.4 215.6 96.0Z\" fill=\"#0A4A2C\"></path><path d=\"M214.5 60.0 C221.6 70.4 220.9 86.3 214.5 90.6 C208.0 86.3 207.3 70.4 214.5 60.0Z\" fill=\"#0B5733\"></path><path d=\"M214.5 60.0 C207.3 70.4 208.0 86.3 214.5 90.6Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M214.5 90.6 L214.5 63.1\"></path><path d=\"M214.5 85.2 Q212.4 83.7 210.8 81.7\"></path><path d=\"M214.5 85.2 Q216.5 83.7 218.2 81.7\"></path><path d=\"M214.5 77.5 Q212.0 75.9 210.0 73.9\"></path><path d=\"M214.5 77.5 Q216.9 75.9 219.0 73.9\"></path><path d=\"M214.5 69.7 Q212.8 68.2 211.4 66.2\"></path><path d=\"M214.5 69.7 Q216.1 68.2 217.5 66.2\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M150.2 96.0 C150.6 88.0 150.8 80.0 150.9 80.0 L151.8 80.0 C151.9 80.0 152.1 88.0 152.6 96.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"151.4\" cy=\"73.3\" rx=\"11.5\" ry=\"12.2\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#cc14c1)\"><ellipse cx=\"147.9\" cy=\"71.4\" rx=\"11.5\" ry=\"12.2\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M151.4 85.5 L151.4 66.2\"></path><path d=\"M151.4 81.6 Q154.9 80.6 158.5 77.5\"></path><path d=\"M151.4 78.4 Q147.3 77.5 143.3 74.3\"></path><path d=\"M151.4 76.0 Q154.8 75.0 158.3 71.9\"></path><path d=\"M151.4 73.6 Q148.1 72.6 144.9 69.4\"></path><path d=\"M151.4 70.9 Q153.4 69.9 155.5 66.7\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"BTS"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo4} onClick={v.cl4} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "1.4", "--rot": "0.4deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc15c1\"><ellipse cx=\"147.9\" cy=\"61.1\" rx=\"17.7\" ry=\"18.8\"></ellipse></clipPath><clipPath id=\"cc15c2\"><ellipse cx=\"121.5\" cy=\"76.3\" rx=\"10.0\" ry=\"10.6\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M146.6 96.0 C147.0 83.7 147.3 71.4 147.4 71.4 L148.4 71.4 C148.5 71.4 148.8 83.7 149.2 96.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"147.9\" cy=\"61.1\" rx=\"17.7\" ry=\"18.8\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#cc15c1)\"><ellipse cx=\"142.6\" cy=\"58.1\" rx=\"17.7\" ry=\"18.8\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M147.9 79.9 L147.9 50.2\"></path><path d=\"M147.9 73.9 Q153.4 72.4 158.9 67.5\"></path><path d=\"M147.9 69.0 Q141.7 67.5 135.5 62.6\"></path><path d=\"M147.9 65.2 Q153.2 63.7 158.5 58.8\"></path><path d=\"M147.9 61.5 Q142.9 60.0 138.0 55.1\"></path><path d=\"M147.9 57.3 Q151.1 55.8 154.3 51.0\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M194.7 96.0 C195.2 92.8 195.4 89.6 195.4 89.6 L196.4 89.6 C196.5 89.6 196.7 92.8 197.1 96.0Z\" fill=\"#0A4A2C\"></path><path d=\"M195.9 71.2 L206.0 94.9 Q195.9 97.5 185.8 94.9Z\" fill=\"#0B5733\"></path><path d=\"M195.9 71.2 L185.8 94.9 Q190.9 96.2 195.9 96.2Z\" fill=\"#0E6A3E\"></path><path d=\"M195.9 63.0 L203.8 83.5 Q195.9 85.6 188.1 83.5Z\" fill=\"#0B5733\"></path><path d=\"M195.9 63.0 L188.1 83.5 Q192.0 84.6 195.9 84.6Z\" fill=\"#0E6A3E\"></path><path d=\"M195.9 54.8 L201.5 72.2 Q195.9 73.7 190.4 72.2Z\" fill=\"#0B5733\"></path><path d=\"M195.9 54.8 L190.4 72.2 Q193.1 72.9 195.9 72.9Z\" fill=\"#0E6A3E\"></path><path d=\"M195.9 46.7 L199.2 60.9 Q195.9 61.7 192.6 60.9Z\" fill=\"#0B5733\"></path><path d=\"M195.9 46.7 L192.6 60.9 Q194.3 61.3 195.9 61.3Z\" fill=\"#0E6A3E\"></path></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M120.3 96.0 C120.7 89.1 120.9 82.1 121.0 82.1 L122.0 82.1 C122.1 82.1 122.3 89.1 122.7 96.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"121.5\" cy=\"76.3\" rx=\"10.0\" ry=\"10.6\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#cc15c2)\"><ellipse cx=\"118.5\" cy=\"74.6\" rx=\"10.0\" ry=\"10.6\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M121.5 86.9 L121.5 70.2\"></path><path d=\"M121.5 83.5 Q124.6 82.7 127.7 79.9\"></path><path d=\"M121.5 80.8 Q118.0 79.9 114.5 77.2\"></path><path d=\"M121.5 78.6 Q124.5 77.8 127.5 75.0\"></path><path d=\"M121.5 76.5 Q118.7 75.7 115.9 72.9\"></path><path d=\"M121.5 74.2 Q123.3 73.3 125.1 70.6\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"BUT"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo5} onClick={v.cl5} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "1.75", "--rot": "-0.3deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M101.8 96.0 C102.2 91.7 102.4 87.4 102.5 87.4 L103.4 87.4 C103.5 87.4 103.6 91.7 104.0 96.0Z\" fill=\"#0A4A2C\"></path><path d=\"M102.9 53.0 C111.5 65.4 110.6 84.4 102.9 89.5 C95.3 84.4 94.4 65.4 102.9 53.0Z\" fill=\"#0B5733\"></path><path d=\"M102.9 53.0 C111.5 65.4 110.6 84.4 102.9 89.5Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M102.9 89.5 L102.9 56.6\"></path><path d=\"M102.9 83.1 Q100.5 81.2 98.5 78.9\"></path><path d=\"M102.9 83.1 Q105.4 81.2 107.4 78.9\"></path><path d=\"M102.9 73.8 Q100.0 72.0 97.6 69.6\"></path><path d=\"M102.9 73.8 Q105.9 72.0 108.3 69.6\"></path><path d=\"M102.9 64.6 Q101.0 62.8 99.3 60.4\"></path><path d=\"M102.9 64.6 Q104.9 62.8 106.6 60.4\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M200.4 96.0 C200.8 92.3 201.0 88.7 201.1 88.7 L202.0 88.7 C202.1 88.7 202.3 92.3 202.6 96.0Z\" fill=\"#0A4A2C\"></path><path d=\"M201.5 59.4 C212.3 70.0 211.2 86.2 201.5 90.5 C191.9 86.2 190.8 70.0 201.5 59.4Z\" fill=\"#0B5733\"></path><path d=\"M201.5 59.4 C190.8 70.0 191.9 86.2 201.5 90.5Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M201.5 90.5 L201.5 62.5\"></path><path d=\"M201.5 85.0 Q198.5 83.5 196.0 81.4\"></path><path d=\"M201.5 85.0 Q204.6 83.5 207.1 81.4\"></path><path d=\"M201.5 77.2 Q197.8 75.6 194.8 73.6\"></path><path d=\"M201.5 77.2 Q205.3 75.6 208.3 73.6\"></path><path d=\"M201.5 69.3 Q199.1 67.7 197.0 65.7\"></path><path d=\"M201.5 69.3 Q204.0 67.7 206.1 65.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M148.9 96.0 C149.3 92.9 149.5 89.8 149.6 89.8 L150.4 89.8 C150.5 89.8 150.7 92.9 151.1 96.0Z\" fill=\"#0A4A2C\"></path><path d=\"M150.0 64.9 C159.2 73.9 158.2 87.6 150.0 91.3 C141.8 87.6 140.8 73.9 150.0 64.9Z\" fill=\"#0B5733\"></path><path d=\"M150.0 64.9 C140.8 73.9 141.8 87.6 150.0 91.3Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M150.0 91.3 L150.0 67.5\"></path><path d=\"M150.0 86.6 Q147.4 85.3 145.3 83.6\"></path><path d=\"M150.0 86.6 Q152.6 85.3 154.7 83.6\"></path><path d=\"M150.0 79.9 Q146.8 78.6 144.2 76.9\"></path><path d=\"M150.0 79.9 Q153.2 78.6 155.8 76.9\"></path><path d=\"M150.0 73.2 Q147.9 71.9 146.1 70.2\"></path><path d=\"M150.0 73.2 Q152.1 71.9 153.9 70.2\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"Prépa"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo6} onClick={v.cl6} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "2.1", "--rot": "-0.5deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M100.2 96.0 C100.6 90.7 100.8 85.4 100.9 85.4 L101.8 85.4 C101.8 85.4 102.0 90.7 102.4 96.0Z\" fill=\"#8F1E07\"></path><path d=\"M101.3 43.0 C116.9 58.3 115.3 81.8 101.3 88.1 C87.3 81.8 85.7 58.3 101.3 43.0Z\" fill=\"#A92409\"></path><path d=\"M101.3 43.0 C116.9 58.3 115.3 81.8 101.3 88.1Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M101.3 88.1 L101.3 47.5\"></path><path d=\"M101.3 80.1 Q96.9 77.8 93.3 74.9\"></path><path d=\"M101.3 80.1 Q105.7 77.8 109.4 74.9\"></path><path d=\"M101.3 68.7 Q95.9 66.4 91.5 63.5\"></path><path d=\"M101.3 68.7 Q106.7 66.4 111.1 63.5\"></path><path d=\"M101.3 57.3 Q97.7 55.1 94.7 52.1\"></path><path d=\"M101.3 57.3 Q104.9 55.1 107.9 52.1\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M133.3 96.0 C133.6 90.8 133.8 85.6 133.9 85.6 L134.8 85.6 C134.9 85.6 135.1 90.8 135.5 96.0Z\" fill=\"#8F1E07\"></path><path d=\"M134.4 44.1 C149.6 59.1 148.0 82.0 134.4 88.2 C120.7 82.0 119.1 59.1 134.4 44.1Z\" fill=\"#A92409\"></path><path d=\"M134.4 44.1 C119.1 59.1 120.7 82.0 134.4 88.2Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M134.4 88.2 L134.4 48.5\"></path><path d=\"M134.4 80.4 Q130.0 78.2 126.5 75.3\"></path><path d=\"M134.4 80.4 Q138.7 78.2 142.2 75.3\"></path><path d=\"M134.4 69.2 Q129.1 67.0 124.7 64.2\"></path><path d=\"M134.4 69.2 Q139.6 67.0 144.0 64.2\"></path><path d=\"M134.4 58.1 Q130.8 55.9 127.9 53.0\"></path><path d=\"M134.4 58.1 Q137.9 55.9 140.8 53.0\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M222.2 96.0 C222.6 91.7 222.7 87.4 222.8 87.4 L223.7 87.4 C223.8 87.4 224.0 91.7 224.4 96.0Z\" fill=\"#8F1E07\"></path><path d=\"M223.3 53.1 C235.9 65.5 234.6 84.5 223.3 89.6 C212.0 84.5 210.6 65.5 223.3 53.1Z\" fill=\"#A92409\"></path><path d=\"M223.3 53.1 C210.6 65.5 212.0 84.5 223.3 89.6Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M223.3 89.6 L223.3 56.7\"></path><path d=\"M223.3 83.1 Q219.7 81.3 216.7 78.9\"></path><path d=\"M223.3 83.1 Q226.8 81.3 229.8 78.9\"></path><path d=\"M223.3 73.9 Q218.9 72.1 215.3 69.7\"></path><path d=\"M223.3 73.9 Q227.6 72.1 231.2 69.7\"></path><path d=\"M223.3 64.7 Q220.3 62.8 217.9 60.5\"></path><path d=\"M223.3 64.7 Q226.2 62.8 228.6 60.5\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M167.5 96.0 C167.9 92.7 168.1 89.5 168.2 89.5 L169.1 89.5 C169.1 89.5 169.3 92.7 169.7 96.0Z\" fill=\"#8F1E07\"></path><path d=\"M168.6 63.3 C175.1 72.8 174.5 87.2 168.6 91.1 C162.8 87.2 162.1 72.8 168.6 63.3Z\" fill=\"#A92409\"></path><path d=\"M168.6 63.3 C162.1 72.8 162.8 87.2 168.6 91.1Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M168.6 91.1 L168.6 66.1\"></path><path d=\"M168.6 86.2 Q166.8 84.8 165.3 83.0\"></path><path d=\"M168.6 86.2 Q170.5 84.8 172.0 83.0\"></path><path d=\"M168.6 79.1 Q166.4 77.8 164.5 75.9\"></path><path d=\"M168.6 79.1 Q170.9 77.8 172.7 75.9\"></path><path d=\"M168.6 72.1 Q167.1 70.7 165.9 68.9\"></path><path d=\"M168.6 72.1 Q170.1 70.7 171.4 68.9\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"Licence 1"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo7} onClick={v.cl7} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "2.45", "--rot": "0.4deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc18c1\"><ellipse cx=\"209.0\" cy=\"58.8\" rx=\"18.9\" ry=\"20.0\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M132.0 96.0 C132.4 90.1 132.6 84.3 132.7 84.3 L133.7 84.3 C133.8 84.3 134.0 90.1 134.4 96.0Z\" fill=\"#8F1E07\"></path><path d=\"M133.2 37.3 C144.9 54.3 143.7 80.2 133.2 87.2 C122.7 80.2 121.5 54.3 133.2 37.3Z\" fill=\"#A92409\"></path><path d=\"M133.2 37.3 C121.5 54.3 122.7 80.2 133.2 87.2Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M133.2 87.2 L133.2 42.3\"></path><path d=\"M133.2 78.4 Q129.9 75.9 127.2 72.6\"></path><path d=\"M133.2 78.4 Q136.5 75.9 139.2 72.6\"></path><path d=\"M133.2 65.7 Q129.2 63.2 125.8 60.0\"></path><path d=\"M133.2 65.7 Q137.2 63.2 140.6 60.0\"></path><path d=\"M133.2 53.1 Q130.5 50.6 128.3 47.4\"></path><path d=\"M133.2 53.1 Q135.9 50.6 138.1 47.4\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M207.6 96.0 C208.1 82.9 208.3 69.8 208.4 69.8 L209.6 69.8 C209.7 69.8 209.9 82.9 210.4 96.0Z\" fill=\"#8F1E07\"></path><ellipse cx=\"209.0\" cy=\"58.8\" rx=\"18.9\" ry=\"20.0\" fill=\"#A92409\"></ellipse><g clip-path=\"url(#cc18c1)\"><ellipse cx=\"203.3\" cy=\"55.6\" rx=\"18.9\" ry=\"20.0\" fill=\"#C22E10\"></ellipse></g><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M209.0 78.8 L209.0 47.1\"></path><path d=\"M209.0 72.4 Q214.9 70.8 220.7 65.6\"></path><path d=\"M209.0 67.2 Q202.4 65.6 195.8 60.4\"></path><path d=\"M209.0 63.2 Q214.7 61.6 220.3 56.4\"></path><path d=\"M209.0 59.2 Q203.7 57.6 198.4 52.3\"></path><path d=\"M209.0 54.7 Q212.4 53.1 215.8 47.9\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M92.4 96.0 C92.8 90.9 92.9 85.8 93.0 85.8 L93.9 85.8 C94.0 85.8 94.2 90.9 94.6 96.0Z\" fill=\"#8F1E07\"></path><path d=\"M93.5 45.1 C108.4 59.8 106.9 82.3 93.5 88.4 C80.1 82.3 78.5 59.8 93.5 45.1Z\" fill=\"#A92409\"></path><path d=\"M93.5 45.1 C108.4 59.8 106.9 82.3 93.5 88.4Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M93.5 88.4 L93.5 49.5\"></path><path d=\"M93.5 80.7 Q89.2 78.6 85.7 75.7\"></path><path d=\"M93.5 80.7 Q97.7 78.6 101.2 75.7\"></path><path d=\"M93.5 69.8 Q88.3 67.6 84.0 64.8\"></path><path d=\"M93.5 69.8 Q98.6 67.6 102.9 64.8\"></path><path d=\"M93.5 58.8 Q90.0 56.7 87.1 53.9\"></path><path d=\"M93.5 58.8 Q96.9 56.7 99.8 53.9\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M169.2 96.0 C169.6 91.9 169.8 87.8 169.9 87.8 L170.7 87.8 C170.8 87.8 171.0 91.9 171.4 96.0Z\" fill=\"#8F1E07\"></path><path d=\"M170.3 55.0 C182.4 66.9 181.1 85.0 170.3 89.9 C159.5 85.0 158.2 66.9 170.3 55.0Z\" fill=\"#A92409\"></path><path d=\"M170.3 55.0 C158.2 66.9 159.5 85.0 170.3 89.9Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M170.3 89.9 L170.3 58.5\"></path><path d=\"M170.3 83.7 Q166.9 81.9 164.1 79.7\"></path><path d=\"M170.3 83.7 Q173.7 81.9 176.5 79.7\"></path><path d=\"M170.3 74.9 Q166.1 73.1 162.7 70.9\"></path><path d=\"M170.3 74.9 Q174.5 73.1 177.9 70.9\"></path><path d=\"M170.3 66.1 Q167.5 64.3 165.2 62.1\"></path><path d=\"M170.3 66.1 Q173.1 64.3 175.4 62.1\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"Licence 2"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo8} onClick={v.cl8} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "2.8", "--rot": "-0.3deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc19c1\"><ellipse cx=\"100.2\" cy=\"59.6\" rx=\"18.5\" ry=\"19.6\"></ellipse></clipPath><clipPath id=\"cc19c2\"><ellipse cx=\"160.0\" cy=\"63.1\" rx=\"16.7\" ry=\"17.7\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M98.8 96.0 C99.3 83.2 99.6 70.4 99.7 70.4 L100.8 70.4 C100.9 70.4 101.1 83.2 101.6 96.0Z\" fill=\"#8F1E07\"></path><ellipse cx=\"100.2\" cy=\"59.6\" rx=\"18.5\" ry=\"19.6\" fill=\"#A92409\"></ellipse><g clip-path=\"url(#cc19c1)\"><ellipse cx=\"105.8\" cy=\"56.5\" rx=\"18.5\" ry=\"19.6\" fill=\"#C22E10\"></ellipse></g><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M100.2 79.2 L100.2 48.2\"></path><path d=\"M100.2 72.9 Q106.0 71.4 111.7 66.3\"></path><path d=\"M100.2 67.8 Q93.8 66.3 87.3 61.2\"></path><path d=\"M100.2 63.9 Q105.8 62.3 111.3 57.3\"></path><path d=\"M100.2 60.0 Q95.1 58.4 89.9 53.3\"></path><path d=\"M100.2 55.7 Q103.5 54.1 106.9 49.0\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M224.8 96.0 C225.3 90.4 225.4 84.9 225.5 84.9 L226.5 84.9 C226.6 84.9 226.8 90.4 227.2 96.0Z\" fill=\"#8F1E07\"></path><path d=\"M226.0 40.3 C242.4 56.4 240.7 81.0 226.0 87.7 C211.3 81.0 209.6 56.4 226.0 40.3Z\" fill=\"#A92409\"></path><path d=\"M226.0 40.3 C209.6 56.4 211.3 81.0 226.0 87.7Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M226.0 87.7 L226.0 45.1\"></path><path d=\"M226.0 79.3 Q221.4 76.9 217.6 73.8\"></path><path d=\"M226.0 79.3 Q230.7 76.9 234.5 73.8\"></path><path d=\"M226.0 67.3 Q220.3 64.9 215.7 61.9\"></path><path d=\"M226.0 67.3 Q231.7 64.9 236.3 61.9\"></path><path d=\"M226.0 55.3 Q222.2 53.0 219.1 49.9\"></path><path d=\"M226.0 55.3 Q229.8 53.0 232.9 49.9\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M158.7 96.0 C159.2 84.4 159.4 72.8 159.5 72.8 L160.5 72.8 C160.6 72.8 160.8 84.4 161.2 96.0Z\" fill=\"#8F1E07\"></path><ellipse cx=\"160.0\" cy=\"63.1\" rx=\"16.7\" ry=\"17.7\" fill=\"#A92409\"></ellipse><g clip-path=\"url(#cc19c2)\"><ellipse cx=\"154.9\" cy=\"60.2\" rx=\"16.7\" ry=\"17.7\" fill=\"#C22E10\"></ellipse></g><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M160.0 80.8 L160.0 52.8\"></path><path d=\"M160.0 75.1 Q165.1 73.7 170.3 69.1\"></path><path d=\"M160.0 70.5 Q154.1 69.1 148.3 64.5\"></path><path d=\"M160.0 67.0 Q165.0 65.5 170.0 60.9\"></path><path d=\"M160.0 63.4 Q155.3 62.0 150.6 57.4\"></path><path d=\"M160.0 59.5 Q163.0 58.1 166.0 53.5\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M126.8 96.0 C127.2 91.5 127.4 87.0 127.5 87.0 L128.3 87.0 C128.4 87.0 128.6 91.5 129.0 96.0Z\" fill=\"#8F1E07\"></path><path d=\"M127.9 51.0 C141.1 64.0 139.8 83.9 127.9 89.2 C116.0 83.9 114.6 64.0 127.9 51.0Z\" fill=\"#A92409\"></path><path d=\"M127.9 51.0 C114.6 64.0 116.0 83.9 127.9 89.2Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M127.9 89.2 L127.9 54.8\"></path><path d=\"M127.9 82.5 Q124.1 80.6 121.1 78.1\"></path><path d=\"M127.9 82.5 Q131.7 80.6 134.7 78.1\"></path><path d=\"M127.9 72.8 Q123.3 70.9 119.6 68.4\"></path><path d=\"M127.9 72.8 Q132.5 70.9 136.2 68.4\"></path><path d=\"M127.9 63.1 Q124.8 61.2 122.3 58.7\"></path><path d=\"M127.9 63.1 Q131.0 61.2 133.5 58.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M183.6 96.0 C184.0 91.7 184.2 87.4 184.3 87.4 L185.1 87.4 C185.2 87.4 185.4 91.7 185.8 96.0Z\" fill=\"#8F1E07\"></path><path d=\"M184.7 52.8 C197.4 65.3 196.1 84.4 184.7 89.5 C173.3 84.4 172.0 65.3 184.7 52.8Z\" fill=\"#A92409\"></path><path d=\"M184.7 52.8 C172.0 65.3 173.3 84.4 184.7 89.5Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M184.7 89.5 L184.7 56.5\"></path><path d=\"M184.7 83.0 Q181.1 81.2 178.1 78.8\"></path><path d=\"M184.7 83.0 Q188.3 81.2 191.3 78.8\"></path><path d=\"M184.7 73.7 Q180.3 71.9 176.7 69.5\"></path><path d=\"M184.7 73.7 Q189.1 71.9 192.7 69.5\"></path><path d=\"M184.7 64.5 Q181.8 62.6 179.4 60.2\"></path><path d=\"M184.7 64.5 Q187.6 62.6 190.1 60.2\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"Licence 3"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo9} onClick={v.cl9} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "3.15", "--rot": "-0.5deg", "--puce": "#FFFEFA", background: "#5A37D6", color: "#FFFEFA", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc20c1\"><ellipse cx=\"123.3\" cy=\"61.3\" rx=\"17.6\" ry=\"18.7\"></ellipse></clipPath><clipPath id=\"cc20c2\"><ellipse cx=\"180.4\" cy=\"65.6\" rx=\"15.4\" ry=\"16.4\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M103.2 96.0 C103.7 92.4 103.9 88.9 104.0 88.9 L104.9 88.9 C105.0 88.9 105.2 92.4 105.6 96.0Z\" fill=\"#321A80\"></path><path d=\"M104.4 68.4 L115.7 94.8 Q104.4 97.7 93.2 94.8Z\" fill=\"#3D2098\"></path><path d=\"M104.4 68.4 L115.7 94.8 Q110.1 96.2 104.4 96.2Z\" fill=\"#4A2AB6\"></path><path d=\"M104.4 59.3 L113.2 82.1 Q104.4 84.4 95.7 82.1Z\" fill=\"#3D2098\"></path><path d=\"M104.4 59.3 L113.2 82.1 Q108.8 83.3 104.4 83.3Z\" fill=\"#4A2AB6\"></path><path d=\"M104.4 50.2 L110.6 69.5 Q104.4 71.1 98.2 69.5Z\" fill=\"#3D2098\"></path><path d=\"M104.4 50.2 L110.6 69.5 Q107.5 70.3 104.4 70.3Z\" fill=\"#4A2AB6\"></path><path d=\"M104.4 41.1 L108.1 56.9 Q104.4 57.8 100.8 56.9Z\" fill=\"#3D2098\"></path><path d=\"M104.4 41.1 L108.1 56.9 Q106.3 57.4 104.4 57.4Z\" fill=\"#4A2AB6\"></path></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M121.9 96.0 C122.4 83.8 122.6 71.5 122.7 71.5 L123.8 71.5 C123.9 71.5 124.1 83.8 124.6 96.0Z\" fill=\"#321A80\"></path><ellipse cx=\"123.3\" cy=\"61.3\" rx=\"17.6\" ry=\"18.7\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#cc20c1)\"><ellipse cx=\"118.0\" cy=\"58.3\" rx=\"17.6\" ry=\"18.7\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M123.3 79.9 L123.3 50.4\"></path><path d=\"M123.3 74.0 Q128.7 72.5 134.2 67.6\"></path><path d=\"M123.3 69.1 Q117.1 67.6 110.9 62.8\"></path><path d=\"M123.3 65.4 Q128.5 63.9 133.8 59.0\"></path><path d=\"M123.3 61.6 Q118.3 60.1 113.4 55.3\"></path><path d=\"M123.3 57.5 Q126.4 56.0 129.6 51.2\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M164.1 96.0 C164.5 92.6 164.7 89.3 164.8 89.3 L165.7 89.3 C165.8 89.3 166.0 92.6 166.5 96.0Z\" fill=\"#321A80\"></path><path d=\"M165.3 70.0 L175.8 94.8 Q165.3 97.6 154.7 94.8Z\" fill=\"#3D2098\"></path><path d=\"M165.3 70.0 L154.7 94.8 Q160.0 96.2 165.3 96.2Z\" fill=\"#4A2AB6\"></path><path d=\"M165.3 61.5 L173.5 83.0 Q165.3 85.1 157.1 83.0Z\" fill=\"#3D2098\"></path><path d=\"M165.3 61.5 L157.1 83.0 Q161.2 84.0 165.3 84.0Z\" fill=\"#4A2AB6\"></path><path d=\"M165.3 52.9 L171.1 71.1 Q165.3 72.6 159.4 71.1Z\" fill=\"#3D2098\"></path><path d=\"M165.3 52.9 L159.4 71.1 Q162.3 71.9 165.3 71.9Z\" fill=\"#4A2AB6\"></path><path d=\"M165.3 44.4 L168.7 59.2 Q165.3 60.1 161.8 59.2Z\" fill=\"#3D2098\"></path><path d=\"M165.3 44.4 L161.8 59.2 Q163.5 59.7 165.3 59.7Z\" fill=\"#4A2AB6\"></path></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M179.2 96.0 C179.6 85.3 179.8 74.6 179.9 74.6 L180.9 74.6 C181.0 74.6 181.2 85.3 181.6 96.0Z\" fill=\"#321A80\"></path><ellipse cx=\"180.4\" cy=\"65.6\" rx=\"15.4\" ry=\"16.4\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#cc20c2)\"><ellipse cx=\"175.8\" cy=\"63.0\" rx=\"15.4\" ry=\"16.4\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M180.4 81.9 L180.4 56.1\"></path><path d=\"M180.4 76.7 Q185.2 75.4 190.0 71.1\"></path><path d=\"M180.4 72.4 Q175.0 71.1 169.6 66.9\"></path><path d=\"M180.4 69.2 Q185.0 67.9 189.7 63.6\"></path><path d=\"M180.4 65.9 Q176.1 64.6 171.8 60.3\"></path><path d=\"M180.4 62.3 Q183.2 61.0 186.0 56.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M211.4 96.0 C211.8 91.6 212.0 87.1 212.1 87.1 L213.0 87.1 C213.1 87.1 213.2 91.6 213.6 96.0Z\" fill=\"#321A80\"></path><path d=\"M212.5 51.7 C221.4 64.5 220.4 84.1 212.5 89.4 C204.6 84.1 203.7 64.5 212.5 51.7Z\" fill=\"#3D2098\"></path><path d=\"M212.5 51.7 C203.7 64.5 204.6 84.1 212.5 89.4Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M212.5 89.4 L212.5 55.5\"></path><path d=\"M212.5 82.7 Q210.0 80.8 208.0 78.4\"></path><path d=\"M212.5 82.7 Q215.0 80.8 217.1 78.4\"></path><path d=\"M212.5 73.2 Q209.5 71.3 207.0 68.9\"></path><path d=\"M212.5 73.2 Q215.6 71.3 218.1 68.9\"></path><path d=\"M212.5 63.7 Q210.5 61.8 208.8 59.3\"></path><path d=\"M212.5 63.7 Q214.6 61.8 216.2 59.3\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"Master 1"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo10} onClick={v.cl10} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "3.5", "--rot": "0.4deg", "--puce": "#FFFEFA", background: "#5A37D6", color: "#FFFEFA", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M188.9 96.0 C189.4 92.1 189.6 88.2 189.7 88.2 L190.7 88.2 C190.8 88.2 191.0 92.1 191.4 96.0Z\" fill=\"#321A80\"></path><path d=\"M190.2 65.9 L202.4 94.7 Q190.2 97.8 177.9 94.7Z\" fill=\"#3D2098\"></path><path d=\"M190.2 65.9 L177.9 94.7 Q184.1 96.2 190.2 96.2Z\" fill=\"#4A2AB6\"></path><path d=\"M190.2 56.0 L199.7 80.9 Q190.2 83.4 180.7 80.9Z\" fill=\"#3D2098\"></path><path d=\"M190.2 56.0 L180.7 80.9 Q185.4 82.1 190.2 82.1Z\" fill=\"#4A2AB6\"></path><path d=\"M190.2 46.1 L196.9 67.1 Q190.2 68.9 183.4 67.1Z\" fill=\"#3D2098\"></path><path d=\"M190.2 46.1 L183.4 67.1 Q186.8 68.0 190.2 68.0Z\" fill=\"#4A2AB6\"></path><path d=\"M190.2 36.2 L194.2 53.4 Q190.2 54.4 186.2 53.4Z\" fill=\"#3D2098\"></path><path d=\"M190.2 36.2 L186.2 53.4 Q188.2 53.9 190.2 53.9Z\" fill=\"#4A2AB6\"></path></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M227.7 96.0 C228.1 90.3 228.3 84.6 228.4 84.6 L229.4 84.6 C229.4 84.6 229.6 90.3 230.1 96.0Z\" fill=\"#321A80\"></path><path d=\"M228.9 39.2 C240.2 55.6 239.0 80.7 228.9 87.5 C218.7 80.7 217.5 55.6 228.9 39.2Z\" fill=\"#3D2098\"></path><path d=\"M228.9 39.2 C217.5 55.6 218.7 80.7 228.9 87.5Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M228.9 87.5 L228.9 44.0\"></path><path d=\"M228.9 78.9 Q225.7 76.5 223.0 73.4\"></path><path d=\"M228.9 78.9 Q232.1 76.5 234.7 73.4\"></path><path d=\"M228.9 66.7 Q225.0 64.3 221.8 61.2\"></path><path d=\"M228.9 66.7 Q232.8 64.3 236.0 61.2\"></path><path d=\"M228.9 54.5 Q226.2 52.1 224.1 48.9\"></path><path d=\"M228.9 54.5 Q231.5 52.1 233.6 48.9\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M88.1 96.0 C88.5 90.3 88.7 84.7 88.8 84.7 L89.7 84.7 C89.8 84.7 90.0 90.3 90.4 96.0Z\" fill=\"#321A80\"></path><path d=\"M89.3 39.3 C105.9 55.7 104.2 80.7 89.3 87.5 C74.3 80.7 72.6 55.7 89.3 39.3Z\" fill=\"#3D2098\"></path><path d=\"M89.3 39.3 C105.9 55.7 104.2 80.7 89.3 87.5Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M89.3 87.5 L89.3 44.1\"></path><path d=\"M89.3 79.0 Q84.5 76.6 80.6 73.4\"></path><path d=\"M89.3 79.0 Q94.0 76.6 97.9 73.4\"></path><path d=\"M89.3 66.8 Q83.5 64.4 78.8 61.2\"></path><path d=\"M89.3 66.8 Q95.0 64.4 99.7 61.2\"></path><path d=\"M89.3 54.6 Q85.4 52.2 82.2 49.0\"></path><path d=\"M89.3 54.6 Q93.1 52.2 96.3 49.0\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M149.1 96.0 C149.6 92.7 149.8 89.3 149.8 89.3 L150.8 89.3 C150.9 89.3 151.1 92.7 151.5 96.0Z\" fill=\"#321A80\"></path><path d=\"M150.3 70.1 L160.9 94.8 Q150.3 97.6 139.8 94.8Z\" fill=\"#3D2098\"></path><path d=\"M150.3 70.1 L139.8 94.8 Q145.1 96.2 150.3 96.2Z\" fill=\"#4A2AB6\"></path><path d=\"M150.3 61.6 L158.5 83.0 Q150.3 85.2 142.2 83.0Z\" fill=\"#3D2098\"></path><path d=\"M150.3 61.6 L142.2 83.0 Q146.2 84.1 150.3 84.1Z\" fill=\"#4A2AB6\"></path><path d=\"M150.3 53.1 L156.1 71.2 Q150.3 72.7 144.5 71.2Z\" fill=\"#3D2098\"></path><path d=\"M150.3 53.1 L144.5 71.2 Q147.4 72.0 150.3 72.0Z\" fill=\"#4A2AB6\"></path><path d=\"M150.3 44.6 L153.8 59.4 Q150.3 60.3 146.9 59.4Z\" fill=\"#3D2098\"></path><path d=\"M150.3 44.6 L146.9 59.4 Q148.6 59.8 150.3 59.8Z\" fill=\"#4A2AB6\"></path></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M118.6 96.0 C119.0 91.8 119.2 87.5 119.2 87.5 L120.1 87.5 C120.2 87.5 120.4 91.8 120.8 96.0Z\" fill=\"#321A80\"></path><path d=\"M119.7 53.5 C128.2 65.8 127.3 84.6 119.7 89.6 C112.1 84.6 111.2 65.8 119.7 53.5Z\" fill=\"#3D2098\"></path><path d=\"M119.7 53.5 C128.2 65.8 127.3 84.6 119.7 89.6Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M119.7 89.6 L119.7 57.1\"></path><path d=\"M119.7 83.2 Q117.3 81.4 115.3 79.1\"></path><path d=\"M119.7 83.2 Q122.1 81.4 124.1 79.1\"></path><path d=\"M119.7 74.1 Q116.8 72.3 114.4 69.9\"></path><path d=\"M119.7 74.1 Q122.6 72.3 125.0 69.9\"></path><path d=\"M119.7 65.0 Q117.7 63.2 116.1 60.8\"></path><path d=\"M119.7 65.0 Q121.6 63.2 123.2 60.8\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 5\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.2s; animation-delay: -3.5s\"><path d=\"M174.5 96.0 C174.9 92.4 175.1 88.7 175.2 88.7 L176.1 88.7 C176.2 88.7 176.3 92.4 176.7 96.0Z\" fill=\"#321A80\"></path><path d=\"M175.6 59.6 C182.9 70.1 182.1 86.2 175.6 90.5 C169.1 86.2 168.4 70.1 175.6 59.6Z\" fill=\"#3D2098\"></path><path d=\"M175.6 59.6 C168.4 70.1 169.1 86.2 175.6 90.5Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M175.6 90.5 L175.6 62.7\"></path><path d=\"M175.6 85.1 Q173.6 83.5 171.9 81.5\"></path><path d=\"M175.6 85.1 Q177.7 83.5 179.4 81.5\"></path><path d=\"M175.6 77.2 Q173.1 75.7 171.1 73.7\"></path><path d=\"M175.6 77.2 Q178.1 75.7 180.2 73.7\"></path><path d=\"M175.6 69.4 Q173.9 67.8 172.6 65.8\"></path><path d=\"M175.6 69.4 Q177.3 67.8 178.7 65.8\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"Master 2"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo11} onClick={v.cl11} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "3.85", "--rot": "-0.3deg", "--puce": "#FFFEFA", background: "#5A37D6", color: "#FFFEFA", height: "122px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "96px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 96" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc22c1\"><ellipse cx=\"217.0\" cy=\"54.2\" rx=\"21.2\" ry=\"22.5\"></ellipse></clipPath><clipPath id=\"cc22c2\"><ellipse cx=\"161.9\" cy=\"62.9\" rx=\"16.8\" ry=\"17.8\"></ellipse></clipPath><clipPath id=\"cc22c3\"><ellipse cx=\"121.3\" cy=\"69.1\" rx=\"13.6\" ry=\"14.5\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M215.4 96.0 C215.9 81.3 216.2 66.6 216.3 66.6 L217.6 66.6 C217.7 66.6 218.0 81.3 218.6 96.0Z\" fill=\"#321A80\"></path><ellipse cx=\"217.0\" cy=\"54.2\" rx=\"21.2\" ry=\"22.5\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#cc22c1)\"><ellipse cx=\"210.6\" cy=\"50.6\" rx=\"21.2\" ry=\"22.5\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M217.0 76.7 L217.0 41.2\"></path><path d=\"M217.0 69.5 Q223.5 67.7 230.1 61.9\"></path><path d=\"M217.0 63.7 Q209.5 61.9 202.1 56.0\"></path><path d=\"M217.0 59.2 Q223.3 57.4 229.7 51.5\"></path><path d=\"M217.0 54.7 Q211.0 52.9 205.1 47.0\"></path><path d=\"M217.0 49.7 Q220.8 47.9 224.6 42.1\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M160.6 96.0 C161.1 84.4 161.3 72.7 161.4 72.7 L162.4 72.7 C162.5 72.7 162.7 84.4 163.1 96.0Z\" fill=\"#321A80\"></path><ellipse cx=\"161.9\" cy=\"62.9\" rx=\"16.8\" ry=\"17.8\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#cc22c2)\"><ellipse cx=\"156.8\" cy=\"60.1\" rx=\"16.8\" ry=\"17.8\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M161.9 80.7 L161.9 52.6\"></path><path d=\"M161.9 75.0 Q167.1 73.6 172.3 69.0\"></path><path d=\"M161.9 70.4 Q156.0 69.0 150.1 64.4\"></path><path d=\"M161.9 66.8 Q166.9 65.4 171.9 60.8\"></path><path d=\"M161.9 63.3 Q157.2 61.9 152.5 57.2\"></path><path d=\"M161.9 59.4 Q164.9 57.9 167.9 53.3\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M120.1 96.0 C120.5 86.5 120.7 77.1 120.8 77.1 L121.8 77.1 C121.9 77.1 122.0 86.5 122.5 96.0Z\" fill=\"#321A80\"></path><ellipse cx=\"121.3\" cy=\"69.1\" rx=\"13.6\" ry=\"14.5\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#cc22c3)\"><ellipse cx=\"117.2\" cy=\"66.8\" rx=\"13.6\" ry=\"14.5\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M121.3 83.6 L121.3 60.7\"></path><path d=\"M121.3 78.9 Q125.5 77.8 129.7 74.0\"></path><path d=\"M121.3 75.2 Q116.5 74.0 111.7 70.3\"></path><path d=\"M121.3 72.3 Q125.4 71.1 129.5 67.4\"></path><path d=\"M121.3 69.4 Q117.5 68.2 113.6 64.5\"></path><path d=\"M121.3 66.2 Q123.7 65.1 126.2 61.3\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "21px" }}>
                        {"Autre"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                  </div>
                </div>
              </>
            ) : null}
            {v.est_filiere ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {v.titre_filiere}
                  </h1>
                  {v.est_lyc ? (
                    <>
                      <div className="ca-tout" style={{ display: "flex", gap: "12px", width: "760px", marginTop: "8px" }}>
                        {v.vx0 ? (
                          <>
                            <button type="button" className="of-esc ca" data-on={v.vo0} onClick={v.vp0} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "0", "--rot": "-0.8deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "340px", flex: "1 1 0", minWidth: "0" }}>
                              <span className="ca-ill" style={{ width: "170px", height: "170px" }}>
                                <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<path d=\"M50 32C40 24 24 22 8 25V82C24 79 40 81 50 90Z\" fill=\"#2F7A56\"></path><path d=\"M50 32C60 24 76 22 92 25V82C76 79 60 81 50 90Z\" fill=\"#FFF3C4\"></path><path d=\"M18 40c8-1 16 1 23 5M18 53c8-1 16 1 23 5M18 66c8-1 16 1 23 5\" fill=\"none\" stroke=\"#FFF3C4\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M59 45c7-4 15-6 23-5M59 58c7-4 15-6 23-5M59 71c7-4 15-6 23-5\" fill=\"none\" stroke=\"#14352A\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>" }} />
                              </span>
                              <span className="ca-nom" style={{ fontSize: "28px" }}>
                                {v.vn0}
                              </span>
                              <span className="ca-coche">
                                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                              </span>
                            </button>
                          </>
                        ) : null}
                        {v.vx1 ? (
                          <>
                            <button type="button" className="of-esc ca" data-on={v.vo1} onClick={v.vp1} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "1", "--rot": "0.4deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "340px", flex: "1 1 0", minWidth: "0" }}>
                              <span className="ca-ill" style={{ width: "170px", height: "170px" }}>
                                <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<path d=\"M72.0 56.0L70.1 66.9L64.1 64.8L59.6 72.5L64.5 76.6L56.0 83.7L52.8 78.2L44.4 81.2L45.6 87.5L34.4 87.5L35.6 81.2L27.2 78.2L24.0 83.7L15.5 76.6L20.4 72.5L15.9 64.8L9.9 66.9L8.0 56.0L14.4 56.0L15.9 47.2L9.9 45.1L15.5 35.4L20.4 39.5L27.2 33.8L24.0 28.3L34.4 24.5L35.6 30.8L44.4 30.8L45.6 24.5L56.0 28.3L52.8 33.8L59.6 39.5L64.5 35.4L70.1 45.1L64.1 47.2L65.6 56.0Z\" fill=\"#0A4A2C\"></path><circle cx=\"40\" cy=\"56\" r=\"11.5\" fill=\"#127A49\"></circle><path d=\"M94.0 30.0L92.0 38.7L88.4 36.9L84.0 42.5L86.5 45.6L78.5 49.5L77.6 45.6L70.4 45.6L69.5 49.5L61.5 45.6L64.0 42.5L59.6 36.9L56.0 38.7L54.0 30.0L58.0 30.0L59.6 23.1L56.0 21.3L61.5 14.4L64.0 17.5L70.4 14.4L69.5 10.5L78.5 10.5L77.6 14.4L84.0 17.5L86.5 14.4L92.0 21.3L88.4 23.1L90.0 30.0Z\" fill=\"#3F9A69\"></path><circle cx=\"74\" cy=\"30\" r=\"7.2\" fill=\"#127A49\"></circle>" }} />
                              </span>
                              <span className="ca-nom" style={{ fontSize: "28px" }}>
                                {v.vn1}
                              </span>
                              <span className="ca-coche">
                                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                              </span>
                            </button>
                          </>
                        ) : null}
                        {v.vx2 ? (
                          <>
                            <button type="button" className="of-esc ca" data-on={v.vo2} onClick={v.vp2} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "2", "--rot": "0.8deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "340px", flex: "1 1 0", minWidth: "0" }}>
                              <span className="ca-ill" style={{ width: "170px", height: "170px" }}>
                                <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<g transform=\"rotate(42 50 50)\"><rect x=\"45\" y=\"20\" width=\"10\" height=\"74\" rx=\"5\" fill=\"#8F1E07\"></rect><rect x=\"28\" y=\"6\" width=\"44\" height=\"22\" rx=\"5\" fill=\"#8F1E07\"></rect></g><g transform=\"rotate(-42 50 50)\"><rect x=\"45\" y=\"30\" width=\"10\" height=\"64\" rx=\"5\" fill=\"#F0795C\"></rect><circle cx=\"50\" cy=\"21\" r=\"17\" fill=\"#F0795C\"></circle><rect x=\"43\" y=\"0\" width=\"14\" height=\"20\" fill=\"#DF3A17\"></rect></g>" }} />
                              </span>
                              <span className="ca-nom" style={{ fontSize: "28px" }}>
                                {v.vn2}
                              </span>
                              <span className="ca-coche">
                                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                              </span>
                            </button>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                  {v.est_sup ? (
                    <>
                      <div className="ca-tout" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "10px", width: "760px", marginTop: "8px" }}>
                        <button type="button" className="of-esc ca" data-on={v.do0} onClick={v.dp0} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "0.0", "--rot": "-0.4deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "170px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "92px", height: "92px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<circle cx=\"50\" cy=\"52\" r=\"10\" fill=\"#F6C445\"></circle><ellipse cx=\"50\" cy=\"52\" rx=\"42\" ry=\"16\" fill=\"none\" stroke=\"#0A4A2C\" stroke-width=\"4.4\" transform=\"rotate(0 50 52)\"></ellipse><ellipse cx=\"50\" cy=\"52\" rx=\"42\" ry=\"16\" fill=\"none\" stroke=\"#3F9A69\" stroke-width=\"4.4\" transform=\"rotate(60 50 52)\"></ellipse><ellipse cx=\"50\" cy=\"52\" rx=\"42\" ry=\"16\" fill=\"none\" stroke=\"#0A4A2C\" stroke-width=\"4.4\" transform=\"rotate(120 50 52)\"></ellipse>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "21px" }}>
                            {"Sciences et techno"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do1} onClick={v.dp1} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "0.5", "--rot": "0.3deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "170px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "92px", height: "92px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<path d=\"M50 90C16 66 6 48 10 32C14 16 38 12 50 32C62 12 86 16 90 32C94 48 84 66 50 90Z\" fill=\"#2F7A56\"></path><rect x=\"43\" y=\"32\" width=\"14\" height=\"36\" rx=\"3\" fill=\"#FFF3C4\"></rect><rect x=\"32\" y=\"43\" width=\"36\" height=\"14\" rx=\"3\" fill=\"#FFF3C4\"></rect>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "21px" }}>
                            {"Santé"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do2} onClick={v.dp2} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "1.0", "--rot": "-0.4deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "170px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "92px", height: "92px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<rect x=\"47\" y=\"14\" width=\"6\" height=\"68\" fill=\"#8F1E07\"></rect><rect x=\"30\" y=\"82\" width=\"40\" height=\"8\" rx=\"3\" fill=\"#8F1E07\"></rect><rect x=\"12\" y=\"20\" width=\"76\" height=\"6\" rx=\"3\" fill=\"#8F1E07\"></rect><circle cx=\"50\" cy=\"16\" r=\"7\" fill=\"#F6C445\"></circle><path d=\"M18 26L6 58M18 26L30 58M82 26L70 58M82 26L94 58\" fill=\"none\" stroke=\"#8F1E07\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M3 58h30a15 15 0 0 1-30 0z\" fill=\"#F0795C\"></path><path d=\"M67 58h30a15 15 0 0 1-30 0z\" fill=\"#F0795C\"></path>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "21px" }}>
                            {"Droit"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do3} onClick={v.dp3} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "1.5", "--rot": "0.3deg", "--puce": "#FFFEFA", background: "#5A37D6", color: "#FFFEFA", height: "170px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "92px", height: "92px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<rect x=\"10\" y=\"60\" width=\"18\" height=\"30\" rx=\"3\" fill=\"#321A80\"></rect><rect x=\"36\" y=\"44\" width=\"18\" height=\"46\" rx=\"3\" fill=\"#8E74EE\"></rect><rect x=\"62\" y=\"30\" width=\"18\" height=\"60\" rx=\"3\" fill=\"#321A80\"></rect><path d=\"M10 40L36 24L54 32L84 8\" fill=\"none\" stroke=\"#F6C445\" stroke-width=\"4.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M70 8H84V22\" fill=\"none\" stroke=\"#F6C445\" stroke-width=\"4.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "21px" }}>
                            {"Économie, gestion"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do4} onClick={v.dp4} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "2.0", "--rot": "-0.4deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "170px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "92px", height: "92px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<path d=\"M6 14H70a6 6 0 0 1 6 6V52a6 6 0 0 1-6 6H32L16 74V58H12a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6Z\" fill=\"#2F7A56\"></path><path d=\"M18 30H64M18 43H50\" fill=\"none\" stroke=\"#FFF3C4\" stroke-width=\"4.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M94 42V72a5 5 0 0 1-5 5H86V90L72 77H48a5 5 0 0 1-5-5V66H74a8 8 0 0 0 8-8V37H89a5 5 0 0 1 5 5Z\" fill=\"#FFF3C4\"></path>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "21px" }}>
                            {"Lettres, langues"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do5} onClick={v.dp5} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "2.5", "--rot": "0.3deg", "--puce": "#FFFEFA", background: "#5A37D6", color: "#FFFEFA", height: "170px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "92px", height: "92px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<circle cx=\"34\" cy=\"34\" r=\"16\" fill=\"#321A80\"></circle><path d=\"M6 90C6 66 18 56 34 56S62 66 62 90Z\" fill=\"#321A80\"></path><circle cx=\"68\" cy=\"42\" r=\"13\" fill=\"#8E74EE\"></circle><path d=\"M46 90C46 72 56 62 68 62S94 72 94 90Z\" fill=\"#8E74EE\"></path>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "21px" }}>
                            {"Sciences humaines"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do6} onClick={v.dp6} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "3.0", "--rot": "-0.4deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "170px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "92px", height: "92px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<path d=\"M50 12C22 12 6 32 6 52C6 72 24 88 44 88C54 88 56 80 52 74C48 66 54 60 62 60H78C88 60 94 52 94 44C94 26 74 12 50 12Z\" fill=\"#0A4A2C\"></path><circle cx=\"30\" cy=\"38\" r=\"8\" fill=\"#F6C445\"></circle><circle cx=\"52\" cy=\"28\" r=\"7\" fill=\"#3F9A69\"></circle><circle cx=\"74\" cy=\"36\" r=\"7\" fill=\"#F6C445\"></circle><circle cx=\"24\" cy=\"60\" r=\"7\" fill=\"#3F9A69\"></circle>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "21px" }}>
                            {"Arts"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do7} onClick={v.dp7} onMouseMove={v.penche} onMouseLeave={v.repos} style={{ "--k": "3.5", "--rot": "0.3deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "170px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "92px", height: "92px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#8F1E07\"></circle><circle cx=\"50\" cy=\"50\" r=\"31\" fill=\"none\" stroke=\"#F0795C\" stroke-width=\"3\"></circle><path d=\"M66 32L56 56L34 68L44 44Z\" fill=\"#F6C445\"></path><circle cx=\"50\" cy=\"50\" r=\"4.5\" fill=\"#8F1E07\"></circle>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "21px" }}>
                            {"Autre"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
              </>
            ) : null}
            {v.est_prenom ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Dernière chose"}
                  </h1>
                  <div style={{ height: "8px" }} />
                  <div className="lbl entre" style={{ "--i": "1" }}>
                    <input id="prenom" type="text" placeholder=" " value={v.prenom} onChange={v.nom} autoComplete="given-name" />
                    <label htmlFor="prenom">
                      {"Votre prénom"}
                    </label>
                    <fieldset aria-hidden="true">
                      <legend />
                    </fieldset>
                  </div>
                  <label className="case entre" style={{ "--i": "2", marginTop: "4px" }}>
                    <input type="checkbox" checked={v.rappels} onChange={v.bascule} />
                    <span>
                      {"J'accepte de recevoir des notifications par e-mail"}
                    </span>
                  </label>
                  <button type="button" className="action entre" onClick={v.fin} style={{ "--i": "3", marginTop: "6px" }}>
                    {"Continuer"}
                  </button>
                </div>
              </>
            ) : null}
            {v.est_bienvenue ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {v.salut}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {v.sous_titre}
                  </p>
                </div>
              </>
            ) : null}
            {v.est_refus ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Il faut avoir 15 ans pour créer un compte"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {"Revenez dès vos 15 ans. En attendant, votre professeur principal peut vous aider, et vous pouvez lire les fiches de l'"}
                    <a href="#">
                      {"Onisep"}
                    </a>
                    {"."}
                  </p>
                  <button type="button" className="action entre" onClick={v.compris} style={{ "--i": "2", margin: "8px auto 0", maxWidth: "240px" }}>
                    {"Compris"}
                  </button>
                </div>
              </>
            ) : null}
            {v.est_paiement ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Votre paiement"}
                  </h1>
                </div>
              </>
            ) : null}
            {v.est_mineur ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"L'accord d'un parent"}
                  </h1>
                </div>
              </>
            ) : null}
            {v.est_merci ? (
              <>
                <div className="pile fin">
                  <div aria-hidden="true" style={{ height: "168px" }} />
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {v.salut_merci}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {v.fin_txt}
                  </p>
                  {v.hors_mur ? (
                    <>
                      <a className="action entre" href={v.lien_conversation} style={{ "--i": "2", margin: "8px auto 0", maxWidth: "300px", color: "#F4F1E8" }}>
                        {"Continuer avec Claire"}
                      </a>
                    </>
                  ) : null}
                  {v.en_mur ? (
                    <>
                      <button type="button" className="action entre" onClick={v.voir_reponse} style={{ "--i": "2", margin: "8px auto 0", maxWidth: "320px" }}>
                        {"Poser ma question"}
                      </button>
                    </>
                  ) : null}
                  {v.en_visite ? (
                    <>
                      <button type="button" className="action entre" onClick={v.pick_retour} style={{ "--i": "2", margin: "8px auto 0", maxWidth: "320px" }}>
                        {"Continuer avec Claire"}
                      </button>
                    </>
                  ) : null}
                </div>
              </>
            ) : null}
            {v.est_envoye ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Lien envoyé"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {v.txt_envoye}
                  </p>
                  {v.hors_mur ? (
                    <>
                      <a className="action entre" href={v.lien_conversation} style={{ "--i": "2", margin: "8px auto 0", maxWidth: "300px", color: "#F4F1E8" }}>
                        {"Continuer gratuitement"}
                      </a>
                    </>
                  ) : null}
                  {v.en_mur ? (
                    <>
                      <button type="button" className="action entre" onClick={v.pick_attendre} style={{ "--i": "2", margin: "8px auto 0", maxWidth: "300px" }}>
                        {"Rester en gratuit"}
                      </button>
                      {/* Édité à la main (ordre 2026-12-02-0910, point 4, alignement accepté par Matteo 16290) : « Attendre samedi » n'était pas compris au test du 01/12. Nombre et jour lus par Machine.tsx (txt_rester_sous). */}
                      <span className="of-sous entre" style={{ "--i": "2" }}>{v.txt_rester_sous}</span>
                    </>
                  ) : null}
                  {v.en_visite ? (
                    <>
                      <button type="button" className="action entre" onClick={v.pick_retour} style={{ "--i": "2", margin: "8px auto 0", maxWidth: "320px" }}>
                        {"Continuer gratuitement"}
                      </button>
                    </>
                  ) : null}
                  <button type="button" className="pa-lien entre" onClick={v.voir_lettre} style={{ "--i": "3", color: "#14352A", fontSize: "15px" }}>
                    {"Voir l'e-mail envoyé"}
                  </button>
                </div>
              </>
            ) : null}
            {v.est_parent ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {v.titre_parent}
                  </h1>
                </div>
              </>
            ) : null}
            {v.est_parent_ok ? (
              <>
                <div className="pile fin">
                  <div aria-hidden="true" style={{ height: "168px" }} />
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Merci"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {v.parent_ok_txt}
                  </p>
                </div>
              </>
            ) : null}
            {v.est_parent_non ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "54px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"C'est noté"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "17.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {"Rien n'a été débité. "}
                    {v.nom_eleve}
                    {" garde l'accès gratuit."}
                  </p>
                </div>
              </>
            ) : null}
          </main>
          {" "}
          <div className="ecran" data-sortie={v.sortie} style={{ position: "absolute", inset: "0", pointerEvents: "none" }}>
            {" "}
            {v.est_paiement ? (
              <>
                <div className="pa-plan">
                  <div className="pa-panneau" data-pay={v.pay} style={{ position: "absolute", left: "557px", bottom: "26px", width: "560px", height: "640px", padding: "26px 30px", borderRadius: "26px", justifyContent: "space-between", gap: "8px" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "12px" }}>
                        <span style={{ fontSize: "18px", fontWeight: "600" }}>
                          {"À payer aujourd'hui"}
                        </span>
                        <span style={{ fontSize: "34px", fontWeight: "700", letterSpacing: "-.03em", lineHeight: "1" }}>
                          {v.prix_du}
                        </span>
                      </div>
                      <p style={{ margin: "5px 0 0", fontSize: "14.5px", lineHeight: "1.3", color: "#4A5C50" }}>
                        {v.conditions}
                      </p>
                    </div>
                    <label className="pa-case pa-accord pa-demarrage" data-alerte={v.alerte_case} style={{ fontSize: "13.5px" }}>
                      <input type="checkbox" checked={v.case_demarrage} onChange={v.bascule_demarrage} />
                      <span>
                        {"J'accepte les "}
                        <a href="/conditions-vente" target="_blank" rel="noopener">
                          {"conditions de vente"}
                        </a>
                        {v.txt_case_suite}
                      </span>
                    </label>
                    {v.stripe ? <div ref={v.stripe.portefeuilles} data-emplacement="portefeuilles" data-vide={v.wallets_vide} className="pa-place-wallets" /> : null}
                    {!v.stripe && v.pa_wallets ? (
                      <>
                        <div className="pa-rang">
                          <button type="button" className="pa-wallet" aria-label="Payer avec Apple Pay" onClick={v.payer_w}>
                            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={{ marginTop: "-3px" }} dangerouslySetInnerHTML={{ __html: "<path fill=\"currentColor\" d=\"M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701\"></path>" }} />
                            {"Pay"}
                          </button>
                          <button type="button" className="pa-wallet" aria-label="Payer avec Google Pay" onClick={v.payer_w}>
                            <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path fill=\"#EA4335\" d=\"M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z\"></path><path fill=\"#4285F4\" d=\"M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z\"></path><path fill=\"#FBBC05\" d=\"M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z\"></path><path fill=\"#34A853\" d=\"M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z\"></path>" }} />
                            {"Pay"}
                          </button>
                        </div>
                        <div className="pa-ou">
                          {"ou par carte"}
                        </div>
                      </>
                    ) : null}
                    {v.stripe ? <div className="pa-champs">{v.stripe_charge ? <div className="pa-charge" role="status" aria-label="Chargement du paiement"><i data-l="num"><span>{"Numéro de carte"}</span></i><div className="pa-rang"><i><span>{"Date d'expiration"}</span></i><i><span>{"Code de sécurité"}</span></i></div><i><span>{"Pays"}</span></i></div> : null}<div ref={v.stripe.champs} data-emplacement="champs" data-pret={v.stripe_charge ? "non" : "oui"} /></div> : null}
                    {!v.stripe && v.pa_champs ? (
                      <>
                        <div className="pa-f pa-num" data-err={v.e_num} data-marque={v.marque}>
                          <input id="pa-num" className="pa-i" type="text" inputMode="numeric" autoComplete="off" spellCheck="false" data-1p-ignore="true" data-lpignore="true" data-bwignore="true" data-form-type="other" onKeyDown={v.touche} maxLength="23" placeholder="1234 1234 1234 1234" onInput={v.s_num} onBlur={v.b_num} aria-invalid={v.e_num === "oui"} />
                          <label htmlFor="pa-num">
                            {"Numéro de carte"}
                          </label>
                          <span className="pa-marques" aria-hidden="true">
                            <svg className="pa-m m-cb" viewBox="0 0 30 20" dangerouslySetInnerHTML={{ __html: "<rect width=\"30\" height=\"20\" rx=\"3\" fill=\"#0F3D7A\"></rect><path d=\"M0 11h30v6a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3z\" fill=\"#1E9A6A\"></path><text x=\"15\" y=\"14\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"700\" fill=\"#FFFEFA\" font-family=\"system-ui, sans-serif\">CB</text>" }} />
                            <svg className="pa-m m-visa" viewBox="0 0 30 20" dangerouslySetInnerHTML={{ __html: "<rect x=\".5\" y=\".5\" width=\"29\" height=\"19\" rx=\"2.5\" fill=\"#FFFEFA\" stroke=\"rgba(20,53,42,.22)\"></rect><text x=\"15\" y=\"14\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"800\" font-style=\"italic\" fill=\"#1A1F71\" font-family=\"system-ui, sans-serif\">VISA</text>" }} />
                            <svg className="pa-m m-mc" viewBox="0 0 30 20" dangerouslySetInnerHTML={{ __html: "<rect x=\".5\" y=\".5\" width=\"29\" height=\"19\" rx=\"2.5\" fill=\"#FFFEFA\" stroke=\"rgba(20,53,42,.22)\"></rect><circle cx=\"11.6\" cy=\"10\" r=\"6\" fill=\"#EB001B\"></circle><circle cx=\"18.4\" cy=\"10\" r=\"6\" fill=\"#F79E1B\"></circle><path d=\"M15 5.05a6 6 0 0 1 0 9.9 6 6 0 0 1 0-9.9z\" fill=\"#FF5F00\"></path>" }} />
                            <svg className="pa-m m-amex" viewBox="0 0 30 20" dangerouslySetInnerHTML={{ __html: "<rect width=\"30\" height=\"20\" rx=\"3\" fill=\"#1F72CD\"></rect><text x=\"15\" y=\"13.4\" text-anchor=\"middle\" font-size=\"7.6\" font-weight=\"800\" fill=\"#FFFEFA\" font-family=\"system-ui, sans-serif\">AMEX</text>" }} />
                          </span>
                        </div>
                        <div className="pa-rang">
                          <div className="pa-f" data-err={v.e_exp}>
                            <input id="pa-exp" className="pa-i" type="text" inputMode="numeric" autoComplete="off" spellCheck="false" data-1p-ignore="true" data-lpignore="true" data-bwignore="true" data-form-type="other" onKeyDown={v.touche} maxLength="7" placeholder="MM / AA" onInput={v.s_exp} onBlur={v.b_exp} aria-invalid={v.e_exp === "oui"} />
                            <label htmlFor="pa-exp">
                              {"Expiration"}
                            </label>
                          </div>
                          <div className="pa-f" data-err={v.e_cvc}>
                            <input id="pa-cvc" className="pa-i" type="text" inputMode="numeric" autoComplete="off" spellCheck="false" data-1p-ignore="true" data-lpignore="true" data-bwignore="true" data-form-type="other" onKeyDown={v.touche} maxLength="4" placeholder={v.cvc_ex} onInput={v.s_cvc} onBlur={v.b_cvc} aria-invalid={v.e_cvc === "oui"} />
                            <label htmlFor="pa-cvc">
                              {"Code de sécurité"}
                            </label>
                            <svg className="pa-dos" viewBox="0 0 30 20" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<rect x=\".5\" y=\".5\" width=\"29\" height=\"19\" rx=\"2.5\" fill=\"#FFFEFA\" stroke=\"rgba(20,53,42,.4)\"></rect><rect y=\"4\" width=\"30\" height=\"4\" fill=\"rgba(20,53,42,.5)\"></rect><rect x=\"17\" y=\"11\" width=\"9\" height=\"5\" rx=\"1.2\" fill=\"none\" stroke=\"rgba(20,53,42,.6)\"></rect>" }} />
                          </div>
                        </div>
                        <div className="pa-f pa-sel">
                          <select id="pa-pays" className="pa-i">
                            <option>
                              {"France"}
                            </option>
                            <option>
                              {"Belgique"}
                            </option>
                            <option>
                              {"Luxembourg"}
                            </option>
                            <option>
                              {"Suisse"}
                            </option>
                            <option>
                              {"Monaco"}
                            </option>
                            <option>
                              {"Autre pays"}
                            </option>
                          </select>
                          <label htmlFor="pa-pays">
                            {"Pays"}
                          </label>
                          <svg className="pa-chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M6 9l6 6 6-6\"></path>" }} />
                        </div>
                      </>
                    ) : null}
                    {v.pa_charge ? (
                      <>
                        <div className="pa-squelette" role="status" aria-label="Chargement du paiement">
                          <i />
                          <i />
                          <i />
                          <i />
                        </div>
                      </>
                    ) : null}
                    {v.pa_echec ? (
                      <>
                        <div className="pa-echec" role="alert">
                          <b>
                            {"Le paiement ne s'affiche pas"}
                          </b>
                          <span>
                            {"Vérifiez votre connexion ou votre bloqueur de publicités, puis réessayez. Rien n'a été débité."}
                          </span>
                          <button type="button" className="pa-lien" onClick={v.pa_reessayer} style={{ padding: "6px 0", fontSize: "15px" }}>
                            {"Réessayer"}
                          </button>
                        </div>
                      </>
                    ) : null}
                    <p className="pa-msg" role="alert">
                      {v.message}
                    </p>
                    <div className="pa-bas">
                      <button type="button" className="pa-pay" data-pay={v.pay} onClick={v.payer}>
                        <span>
                          {v.payer_txt}
                        </span>
                        <i />
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </button>
                      <p className="pa-pied">
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<rect x=\"5\" y=\"11\" width=\"14\" height=\"10\" rx=\"2.5\"></rect><path d=\"M8 11V7.5a4 4 0 0 1 8 0V11\"></path>" }} />
                        {"Paiement sécurisé."}
                      </p>
                    </div>
                    {v.en_banque ? (
                      <>
                        <div className="pa-banque" role="dialog" aria-label="Confirmation de la banque">
                          <p style={{ margin: "0", fontSize: "24px", fontWeight: "700", letterSpacing: "-.02em", lineHeight: "1.15" }}>
                            {"Votre banque demande une confirmation"}
                          </p>
                          <p style={{ margin: "0", fontSize: "14.5px", lineHeight: "1.4", color: "#4A5C50", maxWidth: "360px" }}>
                            {"Dans le vrai parcours, l'écran de votre banque s'ouvre ici : c'est elle qui le dessine, pas nous."}
                          </p>
                          <button type="button" className="of-b" onClick={v.banque_oui} style={{ background: "#14352A", color: "#FFFEFA", maxWidth: "280px", marginTop: "8px" }}>
                            {"Confirmer le paiement"}
                          </button>
                          <button type="button" className="pa-lien" onClick={v.banque_non} style={{ fontSize: "14.5px" }}>
                            {"Refuser"}
                          </button>
                        </div>
                      </>
                    ) : null}
                  </div>
                  {v.stripe ? null : (<div className="pa-note" style={{ left: "1124px", width: "150px", bottom: "26px", padding: "9px 8px", fontSize: "11px" }}>
                    <b>
                      {"Maquette"}
                    </b>
                    {"Rien n'est envoyé. Jamais de vraie carte."}
                    <br />
                    <br />
                    <b>
                      {"Cartes de test"}
                    </b>
                    {"Accepté :"}
                    <br />
                    <span style={{ whiteSpace: "nowrap" }}>
                      {"4242 4242 4242 4242"}
                    </span>
                    <br />
                    {"Refus :"}
                    <br />
                    <span style={{ whiteSpace: "nowrap" }}>
                      {"4000 0000 0000 0002"}
                    </span>
                    <br />
                    {"Banque :"}
                    <br />
                    <span style={{ whiteSpace: "nowrap" }}>
                      {"4000 0000 0000 3220"}
                    </span>
                    <br />
                    <br />
                    {"Date 12/34, code 123"}
                  </div>)}
                </div>
              </>
            ) : null}
            {" "}
            {v.est_parent ? (
              <>
                <div className="pa-plan">
                  <div className="pa-panneau" data-pay={v.pay} style={{ position: "absolute", left: "557px", bottom: "26px", width: "560px", height: "640px", padding: "20px 28px", borderRadius: "26px", justifyContent: "space-between", gap: "6px" }}>
                    <p style={{ margin: "0", fontSize: "15.5px", lineHeight: "1.36", fontWeight: "500" }}>
                      {v.nom_eleve}
                      {" a choisi cette offre sur Clairière, un service d'aide à l'orientation. Rien n'est débité sans votre accord. Si vous ne faites rien, "}
                      {v.nom_min}
                      {" garde l'accès gratuit."}
                    </p>
                    <div>
                      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "12px" }}>
                        <span style={{ fontSize: "18px", fontWeight: "600" }}>
                          {"À payer aujourd'hui"}
                        </span>
                        <span style={{ fontSize: "34px", fontWeight: "700", letterSpacing: "-.03em", lineHeight: "1" }}>
                          {v.prix_du}
                        </span>
                      </div>
                      <p style={{ margin: "5px 0 0", fontSize: "14.5px", lineHeight: "1.3", color: "#4A5C50" }}>
                        {v.conditions}
                      </p>
                    </div>
                    <label className="pa-case pa-accord" data-alerte={v.alerte} style={{ fontSize: "15px" }}>
                      <input type="checkbox" checked={v.consent} onChange={v.bascule_consent} />
                      <span>
                        {"Je suis son parent ou responsable légal et je suis d'accord pour cet achat"}
                      </span>
                    </label>
                    <label className="pa-case pa-accord pa-demarrage" data-alerte={v.alerte_case} style={{ fontSize: "13.5px" }}>
                      <input type="checkbox" checked={v.case_demarrage} onChange={v.bascule_demarrage} />
                      <span>
                        {"J'accepte les "}
                        <a href="/conditions-vente" target="_blank" rel="noopener">
                          {"conditions de vente"}
                        </a>
                        {v.txt_case_suite}
                      </span>
                    </label>
                    {v.stripe ? <div ref={v.stripe.portefeuilles} data-emplacement="portefeuilles" data-vide={v.wallets_vide} className="pa-place-wallets" /> : null}
                    {!v.stripe && v.pa_wallets ? (
                      <>
                        <div className="pa-rang">
                          <button type="button" className="pa-wallet" aria-label="Payer avec Apple Pay" onClick={v.payer_parent_w}>
                            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={{ marginTop: "-3px" }} dangerouslySetInnerHTML={{ __html: "<path fill=\"currentColor\" d=\"M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701\"></path>" }} />
                            {"Pay"}
                          </button>
                          <button type="button" className="pa-wallet" aria-label="Payer avec Google Pay" onClick={v.payer_parent_w}>
                            <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path fill=\"#EA4335\" d=\"M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z\"></path><path fill=\"#4285F4\" d=\"M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z\"></path><path fill=\"#FBBC05\" d=\"M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z\"></path><path fill=\"#34A853\" d=\"M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z\"></path>" }} />
                            {"Pay"}
                          </button>
                        </div>
                        <div className="pa-ou">
                          {"ou par carte"}
                        </div>
                      </>
                    ) : null}
                    {v.stripe ? <div className="pa-champs">{v.stripe_charge ? <div className="pa-charge" role="status" aria-label="Chargement du paiement"><i data-l="num"><span>{"Numéro de carte"}</span></i><div className="pa-rang"><i><span>{"Date d'expiration"}</span></i><i><span>{"Code de sécurité"}</span></i></div><i><span>{"Pays"}</span></i></div> : null}<div ref={v.stripe.champs} data-emplacement="champs" data-pret={v.stripe_charge ? "non" : "oui"} /></div> : null}
                    {!v.stripe && v.pa_champs ? (
                      <>
                        <div className="pa-f pa-num" data-err={v.e_num} data-marque={v.marque}>
                          <input id="pa-num" className="pa-i" type="text" inputMode="numeric" autoComplete="off" spellCheck="false" data-1p-ignore="true" data-lpignore="true" data-bwignore="true" data-form-type="other" onKeyDown={v.touche} maxLength="23" placeholder="1234 1234 1234 1234" onInput={v.s_num} onBlur={v.b_num} aria-invalid={v.e_num === "oui"} />
                          <label htmlFor="pa-num">
                            {"Numéro de carte"}
                          </label>
                          <span className="pa-marques" aria-hidden="true">
                            <svg className="pa-m m-cb" viewBox="0 0 30 20" dangerouslySetInnerHTML={{ __html: "<rect width=\"30\" height=\"20\" rx=\"3\" fill=\"#0F3D7A\"></rect><path d=\"M0 11h30v6a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3z\" fill=\"#1E9A6A\"></path><text x=\"15\" y=\"14\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"700\" fill=\"#FFFEFA\" font-family=\"system-ui, sans-serif\">CB</text>" }} />
                            <svg className="pa-m m-visa" viewBox="0 0 30 20" dangerouslySetInnerHTML={{ __html: "<rect x=\".5\" y=\".5\" width=\"29\" height=\"19\" rx=\"2.5\" fill=\"#FFFEFA\" stroke=\"rgba(20,53,42,.22)\"></rect><text x=\"15\" y=\"14\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"800\" font-style=\"italic\" fill=\"#1A1F71\" font-family=\"system-ui, sans-serif\">VISA</text>" }} />
                            <svg className="pa-m m-mc" viewBox="0 0 30 20" dangerouslySetInnerHTML={{ __html: "<rect x=\".5\" y=\".5\" width=\"29\" height=\"19\" rx=\"2.5\" fill=\"#FFFEFA\" stroke=\"rgba(20,53,42,.22)\"></rect><circle cx=\"11.6\" cy=\"10\" r=\"6\" fill=\"#EB001B\"></circle><circle cx=\"18.4\" cy=\"10\" r=\"6\" fill=\"#F79E1B\"></circle><path d=\"M15 5.05a6 6 0 0 1 0 9.9 6 6 0 0 1 0-9.9z\" fill=\"#FF5F00\"></path>" }} />
                            <svg className="pa-m m-amex" viewBox="0 0 30 20" dangerouslySetInnerHTML={{ __html: "<rect width=\"30\" height=\"20\" rx=\"3\" fill=\"#1F72CD\"></rect><text x=\"15\" y=\"13.4\" text-anchor=\"middle\" font-size=\"7.6\" font-weight=\"800\" fill=\"#FFFEFA\" font-family=\"system-ui, sans-serif\">AMEX</text>" }} />
                          </span>
                        </div>
                        <div className="pa-rang">
                          <div className="pa-f" data-err={v.e_exp}>
                            <input id="pa-exp" className="pa-i" type="text" inputMode="numeric" autoComplete="off" spellCheck="false" data-1p-ignore="true" data-lpignore="true" data-bwignore="true" data-form-type="other" onKeyDown={v.touche} maxLength="7" placeholder="MM / AA" onInput={v.s_exp} onBlur={v.b_exp} aria-invalid={v.e_exp === "oui"} />
                            <label htmlFor="pa-exp">
                              {"Expiration"}
                            </label>
                          </div>
                          <div className="pa-f" data-err={v.e_cvc}>
                            <input id="pa-cvc" className="pa-i" type="text" inputMode="numeric" autoComplete="off" spellCheck="false" data-1p-ignore="true" data-lpignore="true" data-bwignore="true" data-form-type="other" onKeyDown={v.touche} maxLength="4" placeholder={v.cvc_ex} onInput={v.s_cvc} onBlur={v.b_cvc} aria-invalid={v.e_cvc === "oui"} />
                            <label htmlFor="pa-cvc">
                              {"Code de sécurité"}
                            </label>
                            <svg className="pa-dos" viewBox="0 0 30 20" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<rect x=\".5\" y=\".5\" width=\"29\" height=\"19\" rx=\"2.5\" fill=\"#FFFEFA\" stroke=\"rgba(20,53,42,.4)\"></rect><rect y=\"4\" width=\"30\" height=\"4\" fill=\"rgba(20,53,42,.5)\"></rect><rect x=\"17\" y=\"11\" width=\"9\" height=\"5\" rx=\"1.2\" fill=\"none\" stroke=\"rgba(20,53,42,.6)\"></rect>" }} />
                          </div>
                        </div>
                        <div className="pa-f pa-sel">
                          <select id="pa-pays" className="pa-i">
                            <option>
                              {"France"}
                            </option>
                            <option>
                              {"Belgique"}
                            </option>
                            <option>
                              {"Luxembourg"}
                            </option>
                            <option>
                              {"Suisse"}
                            </option>
                            <option>
                              {"Monaco"}
                            </option>
                            <option>
                              {"Autre pays"}
                            </option>
                          </select>
                          <label htmlFor="pa-pays">
                            {"Pays"}
                          </label>
                          <svg className="pa-chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M6 9l6 6 6-6\"></path>" }} />
                        </div>
                      </>
                    ) : null}
                    {v.pa_charge ? (
                      <>
                        <div className="pa-squelette" role="status" aria-label="Chargement du paiement">
                          <i />
                          <i />
                          <i />
                          <i />
                        </div>
                      </>
                    ) : null}
                    {v.pa_echec ? (
                      <>
                        <div className="pa-echec" role="alert">
                          <b>
                            {"Le paiement ne s'affiche pas"}
                          </b>
                          <span>
                            {"Vérifiez votre connexion ou votre bloqueur de publicités, puis réessayez. Rien n'a été débité."}
                          </span>
                          <button type="button" className="pa-lien" onClick={v.pa_reessayer} style={{ padding: "6px 0", fontSize: "15px" }}>
                            {"Réessayer"}
                          </button>
                        </div>
                      </>
                    ) : null}
                    <p className="pa-msg" role="alert">
                      {v.message}
                    </p>
                    <div className="pa-bas">
                      <button type="button" className="pa-pay" data-pay={v.pay} onClick={v.payer_parent}>
                        <span>
                          {v.payer_txt}
                        </span>
                        <i />
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </button>
                      <button type="button" className="pa-lien" onClick={v.non_merci} style={{ display: "block", width: "100%", padding: "2px", fontSize: "14.5px" }}>
                        {"Non merci, garder l'accès gratuit"}
                      </button>
                    </div>
                    {v.en_banque ? (
                      <>
                        <div className="pa-banque" role="dialog" aria-label="Confirmation de la banque">
                          <p style={{ margin: "0", fontSize: "24px", fontWeight: "700", letterSpacing: "-.02em", lineHeight: "1.15" }}>
                            {"Votre banque demande une confirmation"}
                          </p>
                          <p style={{ margin: "0", fontSize: "14.5px", lineHeight: "1.4", color: "#4A5C50", maxWidth: "360px" }}>
                            {"Dans le vrai parcours, l'écran de votre banque s'ouvre ici : c'est elle qui le dessine, pas nous."}
                          </p>
                          <button type="button" className="of-b" onClick={v.banque_oui} style={{ background: "#14352A", color: "#FFFEFA", maxWidth: "280px", marginTop: "8px" }}>
                            {"Confirmer le paiement"}
                          </button>
                          <button type="button" className="pa-lien" onClick={v.banque_non} style={{ fontSize: "14.5px" }}>
                            {"Refuser"}
                          </button>
                        </div>
                      </>
                    ) : null}
                  </div>
                  {v.stripe ? null : (<div className="pa-note" style={{ left: "1124px", width: "150px", bottom: "26px", padding: "9px 8px", fontSize: "11px" }}>
                    <b>
                      {"Maquette"}
                    </b>
                    {"Rien n'est envoyé. Jamais de vraie carte."}
                    <br />
                    <br />
                    <b>
                      {"Cartes de test"}
                    </b>
                    {"Accepté :"}
                    <br />
                    <span style={{ whiteSpace: "nowrap" }}>
                      {"4242 4242 4242 4242"}
                    </span>
                    <br />
                    {"Refus :"}
                    <br />
                    <span style={{ whiteSpace: "nowrap" }}>
                      {"4000 0000 0000 0002"}
                    </span>
                    <br />
                    {"Banque :"}
                    <br />
                    <span style={{ whiteSpace: "nowrap" }}>
                      {"4000 0000 0000 3220"}
                    </span>
                    <br />
                    <br />
                    {"Date 12/34, code 123"}
                  </div>)}
                </div>
              </>
            ) : null}
            {" "}
            {v.est_mineur ? (
              <>
                <div className="pa-plan">
                  <div className="pa-tuile" style={{ position: "absolute", left: "557px", top: "194px", width: "560px", height: "296px", padding: "28px 30px", borderRadius: "26px", background: "#14352A", color: "#FFFEFA", gap: "10px" }}>
                    <h2 style={{ margin: "0", fontSize: "32px", fontWeight: "700", letterSpacing: "-.03em", color: "#FFFEFA" }}>
                      {"Un parent paie"}
                    </h2>
                    <p style={{ margin: "0", fontSize: "17px", lineHeight: "1.35", fontWeight: "500" }}>
                      {"À moins de 18 ans, ce paiement passe par un parent. Nous lui envoyons un lien par e-mail."}
                    </p>
                    <div style={{ display: "flex", gap: "8px", marginTop: "auto" }}>
                      <input className="pa-mail" type="email" value={v.mail} onChange={v.saisie_mail} placeholder="E-mail de votre parent" autoComplete="off" aria-label="E-mail de votre parent" style={{ flex: "1" }} />
                      <button type="button" className="of-b" onClick={v.envoyer} style={{ background: "#F6C445", color: "#14352A", height: "52px", flex: "none", width: "190px" }}>
                        {"Envoyer le lien"}
                      </button>
                    </div>
                    <p role="status" style={{ margin: "0", minHeight: "16px", fontSize: "13px", fontWeight: "600" }}>
                      {v.erreur_mail}
                    </p>
                  </div>
                  <div className="pa-tuile" style={{ position: "absolute", left: "557px", top: "502px", width: "560px", height: "280px", padding: "28px 30px", borderRadius: "26px", background: "#F6C445", color: "#14352A", gap: "10px" }}>
                    <h2 style={{ margin: "0", fontSize: "32px", fontWeight: "700", letterSpacing: "-.03em", color: "#14352A" }}>
                      {"J'ai son accord"}
                    </h2>
                    <p style={{ margin: "0", fontSize: "17px", lineHeight: "1.35", fontWeight: "500" }}>
                      {"Vous payez vous-même, avec l'accord d'un parent."}
                    </p>
                    <label className="pa-case" style={{ marginTop: "auto", fontSize: "17px" }}>
                      <input type="checkbox" checked={v.accord} onChange={v.bascule_accord} />
                      <span>
                        {"Un parent est d'accord pour cet achat"}
                      </span>
                    </label>
                    <button type="button" aria-disabled={v.classe_accord ? "true" : undefined} className={`of-b ${v.classe_accord}`} onClick={v.avec_accord} style={{ background: "#14352A", color: "#FFFEFA", height: "52px" }}>
                      {"Continuer vers le paiement"}
                    </button>
                  </div>
                  {v.hors_mur ? (
                    <>
                      <a className="pa-lien" href={v.lien_conversation} style={{ position: "absolute", left: "557px", width: "560px", top: "790px", boxSizing: "border-box", fontSize: "16px", color: "#14352A" }}>
                        {"Continuer gratuitement"}
                      </a>
                    </>
                  ) : null}
                  {v.en_mur ? (
                    <>
                      <button type="button" className="pa-lien" onClick={v.pick_attendre} style={{ position: "absolute", left: "557px", width: "560px", top: "790px", boxSizing: "border-box", fontSize: "16px", color: "#14352A" }}>
                        {"Rester en gratuit"}
                      </button>
                      {/* Édité à la main (ordre 2026-12-02-0910, point 4, alignement accepté par Matteo 16290) : « Attendre samedi » n'était pas compris au test du 01/12. Nombre et jour lus par Machine.tsx (txt_rester_sous). */}
                      <span className="of-sous" style={{ position: "absolute", left: "557px", width: "560px", top: "calc(790px + 30px)", boxSizing: "border-box", color: "#14352A" }}>{v.txt_rester_sous}</span>
                    </>
                  ) : null}
                  {v.en_visite ? (
                    <>
                      <button type="button" className="pa-lien" onClick={v.pick_retour} style={{ position: "absolute", left: "557px", width: "560px", top: "790px", boxSizing: "border-box", fontSize: "16px", color: "#14352A" }}>
                        {"Continuer gratuitement"}
                      </button>
                    </>
                  ) : null}
                </div>
              </>
            ) : null}
            {" "}
            {v.est_lettre ? (
              <>
                <div className="pa-plan">
                  <article className="pa-lettre" style={{ position: "absolute", left: "340px", top: "150px", width: "600px", padding: "40px", borderRadius: "26px", fontSize: "16.5px", lineHeight: "1.45" }}>
                    <p style={{ margin: "0", fontSize: "13px", color: "#4A5C50" }}>
                      {"De : Clairière"}
                    </p>
                    <p style={{ margin: "2px 0 16px", fontSize: "13px", color: "#4A5C50" }}>
                      {"Objet : "}
                      {v.nom_eleve}
                      {" a choisi une offre sur Clairière"}
                    </p>
                    <p style={{ margin: "0 0 12px" }}>
                      {"Bonjour,"}
                    </p>
                    <p style={{ margin: "0 0 12px" }}>
                      {v.nom_eleve}
                      {" utilise Clairière, un service d'aide à l'orientation, et a choisi "}
                      {v.offre_nom}
                      {" ("}
                      {v.offre_prix}
                      {"). "}
                      {v.conditions}
                    </p>
                    <p style={{ margin: "0 0 18px" }}>
                      {"À partir de 18 ans on paie seul. Avant, ce paiement passe par un parent. Rien n'est débité sans votre décision. Si vous ne faites rien, "}
                      {v.nom_min}
                      {" garde l'accès gratuit."}
                    </p>
                    <button type="button" className="of-b" onClick={v.voir_offre} style={{ background: "#14352A", color: "#FFFEFA" }}>
                      {"Voir l'offre et décider"}
                    </button>
                    <p style={{ margin: "16px 0 0", fontSize: "12.5px", lineHeight: "1.35", color: "#4A5C50" }}>
                      {"Vous recevez cet e-mail parce que "}
                      {v.nom_min}
                      {" a saisi votre adresse. Elle ne sert qu'à cette demande et à son suivi."}
                    </p>
                  </article>
                </div>
              </>
            ) : null}
            {" "}
          </div>
          {" "}
          <div className="sc pa-c" data-c={v.couleur_offre} data-sceau={v.sceau} aria-hidden="true" style={{ position: "absolute", left: "50%", top: "100px", width: "180px", height: "180px", marginLeft: "-90px" }}>
            <svg viewBox="10 10 196 196" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<circle class=\"sc-p sc-ext\" cx=\"90\" cy=\"18\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"108\" cy=\"18\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"126\" cy=\"18\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"36\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"72\" cy=\"36\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"90\" cy=\"36\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"108\" cy=\"36\" r=\"6.86\" style=\"--d: 0.783\"></circle><circle class=\"sc-p sc-ext\" cx=\"126\" cy=\"36\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"144\" cy=\"36\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"36\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"54\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"54\" r=\"7.48\" style=\"--d: 0.830\"></circle><circle class=\"sc-p sc-ext\" cx=\"72\" cy=\"54\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-int\" cx=\"90\" cy=\"54\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-int\" cx=\"108\" cy=\"54\" r=\"4.29\" style=\"--d: 0.587\"></circle><circle class=\"sc-p sc-int\" cx=\"126\" cy=\"54\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-ext\" cx=\"144\" cy=\"54\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"54\" r=\"7.48\" style=\"--d: 0.830\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"54\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"72\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"72\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-int\" cx=\"72\" cy=\"72\" r=\"3.84\" style=\"--d: 0.553\"></circle><circle class=\"sc-p sc-int\" cx=\"90\" cy=\"72\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"108\" cy=\"72\" r=\"1.71\" style=\"--d: 0.391\"></circle><circle class=\"sc-p sc-int\" cx=\"126\" cy=\"72\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"144\" cy=\"72\" r=\"3.84\" style=\"--d: 0.553\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"72\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"72\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"18\" cy=\"90\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"90\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-int\" cx=\"54\" cy=\"90\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-int\" cx=\"72\" cy=\"90\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"144\" cy=\"90\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"162\" cy=\"90\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"90\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"198\" cy=\"90\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"18\" cy=\"108\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"108\" r=\"6.86\" style=\"--d: 0.783\"></circle><circle class=\"sc-p sc-int\" cx=\"54\" cy=\"108\" r=\"4.29\" style=\"--d: 0.587\"></circle><circle class=\"sc-p sc-int\" cx=\"72\" cy=\"108\" r=\"1.71\" style=\"--d: 0.391\"></circle><circle class=\"sc-p sc-int\" cx=\"144\" cy=\"108\" r=\"1.71\" style=\"--d: 0.391\"></circle><circle class=\"sc-p sc-int\" cx=\"162\" cy=\"108\" r=\"4.29\" style=\"--d: 0.587\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"108\" r=\"6.86\" style=\"--d: 0.783\"></circle><circle class=\"sc-p sc-ext\" cx=\"198\" cy=\"108\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"18\" cy=\"126\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"126\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-int\" cx=\"54\" cy=\"126\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-int\" cx=\"72\" cy=\"126\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"144\" cy=\"126\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"162\" cy=\"126\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"126\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"198\" cy=\"126\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"144\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"144\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-int\" cx=\"72\" cy=\"144\" r=\"3.84\" style=\"--d: 0.553\"></circle><circle class=\"sc-p sc-int\" cx=\"90\" cy=\"144\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"108\" cy=\"144\" r=\"1.71\" style=\"--d: 0.391\"></circle><circle class=\"sc-p sc-int\" cx=\"126\" cy=\"144\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"144\" cy=\"144\" r=\"3.84\" style=\"--d: 0.553\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"144\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"144\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"162\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"162\" r=\"7.48\" style=\"--d: 0.830\"></circle><circle class=\"sc-p sc-ext\" cx=\"72\" cy=\"162\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-int\" cx=\"90\" cy=\"162\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-int\" cx=\"108\" cy=\"162\" r=\"4.29\" style=\"--d: 0.587\"></circle><circle class=\"sc-p sc-int\" cx=\"126\" cy=\"162\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-ext\" cx=\"144\" cy=\"162\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"162\" r=\"7.48\" style=\"--d: 0.830\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"162\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"180\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"72\" cy=\"180\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"90\" cy=\"180\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"108\" cy=\"180\" r=\"6.86\" style=\"--d: 0.783\"></circle><circle class=\"sc-p sc-ext\" cx=\"126\" cy=\"180\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"144\" cy=\"180\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"180\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"90\" cy=\"198\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"108\" cy=\"198\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"126\" cy=\"198\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-sol\" cx=\"108\" cy=\"108\" r=\"30\"></circle><path class=\"sc-v\" d=\"M94.5 108.5l9.5 9.5 18.5-20\" pathLength=\"1\"></path>" }} />
          </div>
          {" "}
          {v.avec_conv ? (
            <>
              <div className="conv-couche" data-sortie={v.sortie} data-partir={v.partir} style={{ padding: "12px", gap: "12px" }}>
                <nav className="side" aria-label="Navigation principale" style={{ position: "relative", overflow: "hidden", background: "linear-gradient(165deg, #2A4C37 0%, #1F3D2B 42%, #182F21 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.09), 0 1px 2px rgba(31,61,43,.18), 0 18px 40px -18px rgba(31,61,43,.45)" }}>
                  {" "}
                  <svg className="grain" aria-hidden="true" style={{ opacity: ".14" }} dangerouslySetInnerHTML={{ __html: "<filter id=\"mucs\"><feTurbulence type=\"fractalNoise\" baseFrequency=\".85\" numOctaves=\"2\" stitchTiles=\"stitch\"></feTurbulence><feColorMatrix type=\"saturate\" values=\"0\"></feColorMatrix></filter><rect width=\"100%\" height=\"100%\" filter=\"url(#mucs)\"></rect>" }} />
                  {" "}
                  <div className="side-haut" style={{ position: "relative" }}>
                    {" "}
                    <a href="#" aria-label="Clairière, accueil" style={{ display: "flex" }}>
                      <img src="/clairiere/lockup-sombre.svg" alt="" style={{ height: "27px", width: "117px" }} />
                    </a>
                    {" "}
                    <button className="ico" type="button" aria-label="Replier le menu">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"3\"></rect><path d=\"M9 4v16\"></path>" }} />
                    </button>
                    {" "}
                  </div>
                  {" "}
                  <a className="btn-nouvelle" href="#" style={{ position: "relative", boxShadow: "inset 0 -1px 0 rgba(31,61,43,.12), 0 6px 16px -8px rgba(0,0,0,.5)" }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 5v14M5 12h14\"></path>" }} />
                    {"Nouvelle question"}
                  </a>
                  {" "}
                  <div className="nav" style={{ position: "relative" }}>
                    {" "}
                    <a href="#">
                      <i style={{ background: "rgba(244,241,232,.08)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.08)" }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M6 4h12v16l-6-4-6 4z\"></path>" }} />
                      </i>
                      {"Mes possibilités"}
                      {v.est_avec ? (
                        <>
                          <span className="compte" style={{ color: "#CFDCC6" }}>
                            {"4"}
                          </span>
                        </>
                      ) : null}
                    </a>
                    {" "}
                    <a href="#">
                      <i style={{ background: "rgba(244,241,232,.08)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.08)" }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"></rect><path d=\"M3 10h18M8 3v4M16 3v4\"></path>" }} />
                      </i>
                      {"Échéances"}
                    </a>
                    {" "}
                    <a href="#">
                      <i style={{ background: "rgba(244,241,232,.08)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.08)" }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<circle cx=\"12\" cy=\"8\" r=\"4\"></circle><path d=\"M4 21a8 8 0 0 1 16 0\"></path>" }} />
                      </i>
                      {"Rendez-vous"}
                    </a>
                    {" "}
                  </div>
                  {" "}
                  <div className="side-sep" aria-hidden="true" style={{ position: "relative", background: "rgba(244,241,232,.1)" }} />
                  {" "}
                  <div className="hist-tete" style={{ position: "relative" }}>
                    {" "}
                    <p className="side-lib" style={{ padding: "0", color: "#CFDCC6" }}>
                      {"Vos questions"}
                    </p>
                    {" "}
                    <button className="ico" type="button" aria-label="Rechercher dans vos questions">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<circle cx=\"11\" cy=\"11\" r=\"7\"></circle><path d=\"M20 20l-3.5-3.5\"></path>" }} />
                    </button>
                    {" "}
                  </div>
                  {" "}
                  {v.est_avec ? (
                    <>
                      <ul className="hist" style={{ position: "relative" }}>
                        {" "}
                        <li className="hist-groupe" aria-hidden="true">
                          {"AUJOURD'HUI"}
                        </li>
                        {" "}
                        <li>
                          <a href="#" className="actif" aria-current="page">
                            {v.titre_conv}
                          </a>
                        </li>
                        {" "}
                        <li>
                          <a href="#">
                            {"Licence, BUT ou INSA à Toulouse ?"}
                          </a>
                        </li>
                        {" "}
                        <li>
                          <a href="#">
                            {"Licence ou BUT info à Toulouse ?"}
                          </a>
                        </li>
                        {" "}
                        <li>
                          <a href="#">
                            {"Combien coûte une année à l'INSA ?"}
                          </a>
                        </li>
                        {" "}
                        <li className="hist-groupe" aria-hidden="true" style={{ paddingTop: "25px" }}>
                          {"CETTE SEMAINE"}
                        </li>
                        {" "}
                        <li>
                          <a href="#">
                            {"Devenir kiné : le parcours"}
                          </a>
                        </li>
                        {" "}
                        <li>
                          <a href="#">
                            {"PASS ou LAS à Lille ?"}
                          </a>
                        </li>
                        {" "}
                        <li>
                          <a href="#">
                            {"Prépa MPSI avec 14 de moyenne"}
                          </a>
                        </li>
                        {" "}
                        <li className="hist-groupe" aria-hidden="true" style={{ paddingTop: "25px" }}>
                          {"PLUS ANCIEN"}
                        </li>
                        {" "}
                        <li>
                          <a href="#">
                            {"Bourse Crous : qui y a droit ?"}
                          </a>
                        </li>
                        {" "}
                        <li>
                          <a href="#">
                            {"BUT informatique en alternance"}
                          </a>
                        </li>
                        {" "}
                      </ul>
                    </>
                  ) : null}
                  {v.est_sans ? (
                    <>
                      <ul className="hist" style={{ position: "relative" }}>
                        <li className="hist-groupe" aria-hidden="true">
                          {"AUJOURD'HUI"}
                        </li>
                        <li>
                          <a href="#" className="actif" aria-current="page">
                            {v.titre_conv}
                          </a>
                        </li>
                      </ul>
                    </>
                  ) : null}
                  {" "}
                  <div className="carte-compte" style={{ position: "relative", padding: "6px 6px 6px 10px", background: "rgba(244,241,232,.07)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.07)" }}>
                    {" "}
                    {v.est_avec ? (
                      <>
                        <a href={v.lien_conversation} style={{ flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "9px", color: "inherit", textDecoration: "none" }}>
                          <span className="avatar" style={{ background: "#5E8A5A", fontSize: "15px" }}>
                            {v.init_nav}
                          </span>
                          <span>
                            <b>
                              {v.nom_nav}
                            </b>
                            <small style={{ color: "#CFDCC6" }}>
                              {"Mon compte"}
                            </small>
                          </span>
                        </a>
                      </>
                    ) : null}
                    {v.est_sans ? (
                      <>
                        <button type="button" onClick={v.ouvre_invit} style={{ flex: "1", minWidth: "0", display: "flex", alignItems: "center", gap: "9px", padding: "0", border: "0", background: "none", color: "inherit", font: "inherit", textAlign: "left", cursor: "pointer" }}>
                          <span className="avatar" style={{ background: "#5E8A5A", fontSize: "15px" }}>
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<circle cx=\"12\" cy=\"8\" r=\"4\"></circle><path d=\"M4 21a8 8 0 0 1 16 0\"></path>" }} />
                          </span>
                          <span>
                            <b>
                              {"Se connecter"}
                            </b>
                            <small style={{ color: "#CFDCC6" }}>
                              {"Ou créer un compte"}
                            </small>
                          </span>
                        </button>
                      </>
                    ) : null}
                    {" "}
                    <a className="ico" href="#" aria-label="Réglages" style={{ color: "#F4F1E8" }}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<circle cx=\"12\" cy=\"12\" r=\"3\"></circle><path d=\"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z\"></path>" }} />
                    </a>
                    {" "}
                  </div>
                  {" "}
                </nav>
                <main style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column", gap: "12px" }}>
                  {v.est_accueil ? (
                    <>
                      <section className="heros" data-mur={v.mur_ouvert} style={{ flex: "1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "22px", padding: "40px", background: "linear-gradient(165deg, #2A4C37 0%, #1F3D2B 40%, #182F21 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.09), 0 18px 40px -18px rgba(31,61,43,.45)" }}>
                        <div aria-hidden="true" style={{ position: "absolute", width: "620px", height: "300px", left: "50%", marginLeft: "-310px", bottom: "-40px", borderRadius: "50%", background: "radial-gradient(closest-side, rgba(246,205,120,.5), rgba(232,176,75,.2) 55%, rgba(232,176,75,0))", mixBlendMode: "screen", filter: "blur(30px)" }} />
                        <h1 className="salut" style={{ fontSize: "58px", textAlign: "center", position: "relative" }}>
                          <span>
                            {v.salut_acc}
                          </span>
                          <span style={{ color: "#CFDCC6" }}>
                            {"Quelle est votre question ?"}
                          </span>
                        </h1>
                        <div className="mu-barre" data-mur={v.mur_ouvert} style={{ width: "680px", position: "relative" }}>
                          <div className="champ mu-champ" style={{ position: "relative", padding: "14px 12px 10px 16px", gap: "10px", boxShadow: "0 0 0 1px rgba(255,255,255,.5) inset, 0 0 0 6px rgba(244,241,232,.10), 0 24px 50px -20px rgba(8,20,13,.6)" }}>
                            <label className="vh" htmlFor="q-mur">
                              {"Votre question"}
                            </label>
                            <textarea id="q-mur" value={v.q} onChange={v.saisie_q} onKeyDown={v.touche_q} placeholder="Ex. : quelles licences d'informatique près de Lyon ?" style={{ fontSize: "16px", height: "46px" }} />
                            <div className="champ-pied">
                              <span className="badge-sources" style={{ fontSize: "13px" }}>
                                {"Sources officielles"}
                              </span>
                              <button className="micro" type="button" aria-label="Dicter la question">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<rect x=\"9\" y=\"3\" width=\"6\" height=\"11\" rx=\"3\"></rect><path d=\"M5 11a7 7 0 0 0 14 0M12 18v3\"></path>" }} />
                              </button>
                              <button className="envoyer mu-envoi" type="button" aria-label="Envoyer" onClick={v.envoyer_q} style={{ width: "44px", padding: "0", justifyContent: "center" }}>
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 19V5M5 12l7-7 7 7\"></path>" }} />
                              </button>
                            </div>
                          </div>
                          <article className="of-esc mu-carte" role="dialog" aria-label={v.mur_titre} onClick={v.souffle} onMouseMove={v.penche} onMouseLeave={v.repos} onKeyDown={v.touche_mur} style={{ "--k": "0", "--h": "66px", "--r": "26px", "--puce": "#F6C445", height: "256px" }}>
                            <div className="of-bois" style={{ position: "absolute", right: "0", bottom: "0", width: "352px", height: "230px" }}>
                              <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 230" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"mucc1\"><ellipse cx=\"129.5\" cy=\"119.4\" rx=\"56.1\" ry=\"59.5\"></ellipse></clipPath><clipPath id=\"mucc2\"><ellipse cx=\"28.7\" cy=\"129.8\" rx=\"50.9\" ry=\"53.9\"></ellipse></clipPath><clipPath id=\"mucc3\"><ellipse cx=\"226.3\" cy=\"140.7\" rx=\"45.3\" ry=\"48.1\"></ellipse></clipPath></defs><circle class=\"of-sol\" cx=\"205\" cy=\"74\" r=\"44\" fill=\"#F6C445\"></circle><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M125.2 230.0 C126.7 191.1 127.4 152.1 127.8 152.1 L131.2 152.1 C131.5 152.1 132.2 191.1 133.7 230.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"129.5\" cy=\"119.4\" rx=\"56.1\" ry=\"59.5\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#mucc1)\"><ellipse cx=\"146.3\" cy=\"109.9\" rx=\"56.1\" ry=\"59.5\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M129.5 178.9 L129.5 84.9\"></path><path d=\"M129.5 159.9 Q146.9 155.1 164.3 139.6\"></path><path d=\"M129.5 144.4 Q109.8 139.6 90.2 124.2\"></path><path d=\"M129.5 132.5 Q146.3 127.7 163.1 112.3\"></path><path d=\"M129.5 120.6 Q113.8 115.8 98.0 100.4\"></path><path d=\"M129.5 107.5 Q139.6 102.7 149.7 87.3\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M167.7 230.0 C168.9 213.3 169.5 196.6 169.8 196.6 L172.6 196.6 C172.8 196.6 173.4 213.3 174.7 230.0Z\" fill=\"#0A4A2C\"></path><path d=\"M171.2 63.2 C204.4 111.4 200.9 185.1 171.2 205.0 C141.4 185.1 137.9 111.4 171.2 63.2Z\" fill=\"#0B5733\"></path><path d=\"M171.2 63.2 C137.9 111.4 141.4 185.1 171.2 205.0Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M171.2 205.0 L171.2 77.3\"></path><path d=\"M171.2 189.2 Q163.2 182.1 156.7 172.9\"></path><path d=\"M171.2 189.2 Q179.1 182.1 185.6 172.9\"></path><path d=\"M171.2 166.6 Q160.3 159.5 151.4 150.3\"></path><path d=\"M171.2 166.6 Q182.0 159.5 190.9 150.3\"></path><path d=\"M171.2 144.0 Q159.7 136.9 150.2 127.7\"></path><path d=\"M171.2 144.0 Q182.7 136.9 192.1 127.7\"></path><path d=\"M171.2 121.4 Q161.4 114.3 153.3 105.1\"></path><path d=\"M171.2 121.4 Q181.0 114.3 189.0 105.1\"></path><path d=\"M171.2 98.8 Q165.4 91.7 160.8 82.5\"></path><path d=\"M171.2 98.8 Q176.9 91.7 181.6 82.5\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M81.9 230.0 C83.1 219.8 83.6 209.5 83.9 209.5 L86.5 209.5 C86.8 209.5 87.3 219.8 88.5 230.0Z\" fill=\"#0A4A2C\"></path><path d=\"M85.2 150.7 L117.5 226.5 Q85.2 234.9 52.9 226.5Z\" fill=\"#0B5733\"></path><path d=\"M85.2 150.7 L117.5 226.5 Q101.4 230.7 85.2 230.7Z\" fill=\"#0E6A3E\"></path><path d=\"M85.2 124.6 L110.3 190.2 Q85.2 196.7 60.2 190.2Z\" fill=\"#0B5733\"></path><path d=\"M85.2 124.6 L110.3 190.2 Q97.7 193.5 85.2 193.5Z\" fill=\"#0E6A3E\"></path><path d=\"M85.2 98.5 L103.0 154.0 Q85.2 158.6 67.4 154.0Z\" fill=\"#0B5733\"></path><path d=\"M85.2 98.5 L103.0 154.0 Q94.1 156.3 85.2 156.3Z\" fill=\"#0E6A3E\"></path><path d=\"M85.2 72.4 L95.7 117.7 Q85.2 120.4 74.7 117.7Z\" fill=\"#0B5733\"></path><path d=\"M85.2 72.4 L95.7 117.7 Q90.5 119.1 85.2 119.1Z\" fill=\"#0E6A3E\"></path></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M24.8 230.0 C26.2 194.7 26.8 159.4 27.1 159.4 L30.2 159.4 C30.5 159.4 31.2 194.7 32.5 230.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"28.7\" cy=\"129.8\" rx=\"50.9\" ry=\"53.9\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#mucc2)\"><ellipse cx=\"44.0\" cy=\"121.1\" rx=\"50.9\" ry=\"53.9\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"1.3\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M28.7 183.7 L28.7 98.5\"></path><path d=\"M28.7 166.4 Q44.5 162.1 60.2 148.1\"></path><path d=\"M28.7 152.4 Q10.9 148.1 -6.9 134.1\"></path><path d=\"M28.7 141.6 Q44.0 137.3 59.2 123.3\"></path><path d=\"M28.7 130.8 Q14.4 126.5 0.2 112.5\"></path><path d=\"M28.7 119.0 Q37.8 114.7 47.0 100.6\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M222.9 230.0 C224.1 198.5 224.7 167.1 224.9 167.1 L227.7 167.1 C228.0 167.1 228.5 198.5 229.7 230.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"226.3\" cy=\"140.7\" rx=\"45.3\" ry=\"48.1\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#mucc3)\"><ellipse cx=\"212.7\" cy=\"133.0\" rx=\"45.3\" ry=\"48.1\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"1.2\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M226.3 188.7 L226.3 112.8\"></path><path d=\"M226.3 173.3 Q240.4 169.5 254.4 157.0\"></path><path d=\"M226.3 160.9 Q210.4 157.0 194.6 144.5\"></path><path d=\"M226.3 151.2 Q239.9 147.4 253.5 134.9\"></path><path d=\"M226.3 141.6 Q213.6 137.8 200.9 125.3\"></path><path d=\"M226.3 131.1 Q234.5 127.2 242.6 114.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 5\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.2s; animation-delay: -3.5s\"><path d=\"M279.4 230.0 C280.3 222.1 280.7 214.3 280.9 214.3 L283.0 214.3 C283.2 214.3 283.6 222.1 284.5 230.0Z\" fill=\"#0A4A2C\"></path><path d=\"M281.9 169.2 L306.7 227.3 Q281.9 233.7 257.2 227.3Z\" fill=\"#0B5733\"></path><path d=\"M281.9 169.2 L257.2 227.3 Q269.6 230.5 281.9 230.5Z\" fill=\"#0E6A3E\"></path><path d=\"M281.9 149.2 L301.1 199.5 Q281.9 204.5 262.7 199.5Z\" fill=\"#0B5733\"></path><path d=\"M281.9 149.2 L262.7 199.5 Q272.3 202.0 281.9 202.0Z\" fill=\"#0E6A3E\"></path><path d=\"M281.9 129.2 L295.6 171.7 Q281.9 175.3 268.3 171.7Z\" fill=\"#0B5733\"></path><path d=\"M281.9 129.2 L268.3 171.7 Q275.1 173.5 281.9 173.5Z\" fill=\"#0E6A3E\"></path><path d=\"M281.9 109.2 L290.0 143.9 Q281.9 146.0 273.9 143.9Z\" fill=\"#0B5733\"></path><path d=\"M281.9 109.2 L273.9 143.9 Q277.9 145.0 281.9 145.0Z\" fill=\"#0E6A3E\"></path></g></g>" }} />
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
                            <div className="mu-corps" style={{ position: "relative", boxSizing: "border-box", height: "100%", padding: "26px 28px", display: "flex", flexDirection: "column", gap: "8px" }}>
                              <h2 style={{ "--i": "0", margin: "0", fontSize: "31px", fontWeight: "700", letterSpacing: "-.03em", lineHeight: "1.1", color: "#FFFEFA", maxWidth: "470px", width: "332px" }}>
                                {v.mur_titre}
                              </h2>
                              <p style={{ "--i": "1", margin: "0", fontSize: "17px", fontWeight: "500", lineHeight: "1.32", maxWidth: "430px", width: "320px" }}>
                                {v.mur_txt}
                              </p>
                              <div style={{ "--i": "2", display: "flex", alignItems: "center", gap: "6px", marginTop: "auto" }}>
                                {v.mur_offres ? (
                                  <>
                                    <button type="button" className="of-b mu-offres" onClick={v.voir_offres} style={{ background: "#FFFEFA", color: "#127A49", width: "220px", height: "50px" }}>
                                      {"Voir les offres"}
                                    </button>
                                    <button type="button" className="mu-plus" onClick={v.fermer_mur}>
                                      {"Plus tard"}
                                    </button>
                                  </>
                                ) : null}
                                {v.mur_pause ? (
                                  <>
                                    <button type="button" className="of-b mu-offres" onClick={v.fermer_mur} style={{ background: "#FFFEFA", color: "#127A49", width: "220px", height: "50px" }}>
                                      {"Compris"}
                                    </button>
                                  </>
                                ) : null}
                              </div>
                            </div>
                          </article>
                        </div>
                      </section>
                    </>
                  ) : null}
                  {v.hors_accueil ? (
                    <>
                      <section className="lecture" aria-label="Conversation">
                        <div className="lecture-tete" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
                          <h2>
                            {v.titre_conv}
                          </h2>
                          {v.etat_inscrire ? (
                            <>
                              <button type="button" className="mu-etat" onClick={v.voir_invit} style={{ background: "#14352A", color: "#FFFEFA" }}>
                                <i aria-hidden="true">
                                  <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 42" dangerouslySetInnerHTML={{ __html: "<defs></defs><circle class=\"of-sol\" cx=\"40.32\" cy=\"15.12\" r=\"10.08\" fill=\"#F6C445\"></circle><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M3.1 42.0 C3.5 38.9 3.7 35.7 3.7 35.7 L4.6 35.7 C4.7 35.7 4.9 38.9 5.3 42.0Z\" fill=\"#0A4A2C\"></path><path d=\"M4.2 10.5 C13.5 19.6 12.5 33.5 4.2 37.3 C-4.1 33.5 -5.1 19.6 4.2 10.5Z\" fill=\"#0B5733\"></path><path d=\"M4.2 10.5 C13.5 19.6 12.5 33.5 4.2 37.3Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M4.2 37.3 L4.2 13.2\"></path><path d=\"M4.2 32.5 Q1.6 31.2 -0.6 29.5\"></path><path d=\"M4.2 32.5 Q6.8 31.2 9.0 29.5\"></path><path d=\"M4.2 25.8 Q1.0 24.4 -1.6 22.7\"></path><path d=\"M4.2 25.8 Q7.4 24.4 10.0 22.7\"></path><path d=\"M4.2 19.0 Q2.0 17.7 0.3 15.9\"></path><path d=\"M4.2 19.0 Q6.3 17.7 8.1 15.9\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M36.4 42.0 C36.8 40.2 37.0 38.4 37.1 38.4 L38.1 38.4 C38.2 38.4 38.4 40.2 38.8 42.0Z\" fill=\"#0A4A2C\"></path><path d=\"M37.6 28.0 L43.3 41.4 Q37.6 42.9 31.9 41.4Z\" fill=\"#0B5733\"></path><path d=\"M37.6 28.0 L31.9 41.4 Q34.7 42.1 37.6 42.1Z\" fill=\"#0E6A3E\"></path><path d=\"M37.6 23.4 L42.0 35.0 Q37.6 36.1 33.2 35.0Z\" fill=\"#0B5733\"></path><path d=\"M37.6 23.4 L33.2 35.0 Q35.4 35.6 37.6 35.6Z\" fill=\"#0E6A3E\"></path><path d=\"M37.6 18.8 L40.7 28.6 Q37.6 29.4 34.5 28.6Z\" fill=\"#0B5733\"></path><path d=\"M37.6 18.8 L34.5 28.6 Q36.0 29.0 37.6 29.0Z\" fill=\"#0E6A3E\"></path><path d=\"M37.6 14.2 L39.4 22.2 Q37.6 22.7 35.7 22.2Z\" fill=\"#0B5733\"></path><path d=\"M37.6 14.2 L35.7 22.2 Q36.7 22.5 37.6 22.5Z\" fill=\"#0E6A3E\"></path></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M19.7 42.0 C20.1 39.8 20.3 37.7 20.4 37.7 L21.3 37.7 C21.4 37.7 21.5 39.8 21.9 42.0Z\" fill=\"#0A4A2C\"></path><path d=\"M20.8 20.5 C25.1 26.7 24.7 36.2 20.8 38.8 C17.0 36.2 16.5 26.7 20.8 20.5Z\" fill=\"#0B5733\"></path><path d=\"M20.8 20.5 C25.1 26.7 24.7 36.2 20.8 38.8Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M20.8 38.8 L20.8 22.3\"></path><path d=\"M20.8 35.5 Q19.6 34.6 18.6 33.4\"></path><path d=\"M20.8 35.5 Q22.0 34.6 23.0 33.4\"></path><path d=\"M20.8 30.9 Q19.3 30.0 18.1 28.8\"></path><path d=\"M20.8 30.9 Q22.3 30.0 23.5 28.8\"></path><path d=\"M20.8 26.3 Q19.8 25.4 19.0 24.2\"></path><path d=\"M20.8 26.3 Q21.8 25.4 22.6 24.2\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M50.3 42.0 C50.7 40.3 50.9 38.5 51.0 38.5 L51.9 38.5 C52.0 38.5 52.1 40.3 52.5 42.0Z\" fill=\"#0A4A2C\"></path><path d=\"M51.4 24.7 C54.9 29.7 54.5 37.3 51.4 39.4 C48.3 37.3 48.0 29.7 51.4 24.7Z\" fill=\"#0B5733\"></path><path d=\"M51.4 24.7 C48.0 29.7 48.3 37.3 51.4 39.4Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M51.4 39.4 L51.4 26.2\"></path><path d=\"M51.4 36.8 Q50.4 36.1 49.6 35.1\"></path><path d=\"M51.4 36.8 Q52.4 36.1 53.2 35.1\"></path><path d=\"M51.4 33.1 Q50.2 32.3 49.3 31.4\"></path><path d=\"M51.4 33.1 Q52.6 32.3 53.6 31.4\"></path><path d=\"M51.4 29.4 Q50.6 28.6 50.0 27.7\"></path><path d=\"M51.4 29.4 Q52.2 28.6 52.9 27.7\"></path></g></g></g>" }} />
                                </i>
                                <span>
                                  {"S'inscrire"}
                                </span>
                              </button>
                            </>
                          ) : null}
                          {v.etat_offres ? (
                            <>
                              <button type="button" className="mu-etat" onClick={v.voir_offres} style={{ background: "#F6C445", color: "#14352A" }}>
                                <i aria-hidden="true">
                                  <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 42" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"et22oc1\"><ellipse cx=\"37.0\" cy=\"18.9\" rx=\"11.7\" ry=\"12.4\"></ellipse></clipPath><clipPath id=\"et22oc2\"><ellipse cx=\"21.9\" cy=\"24.8\" rx=\"8.7\" ry=\"9.2\"></ellipse></clipPath><clipPath id=\"et22oc3\"><ellipse cx=\"10.8\" cy=\"29.0\" rx=\"6.6\" ry=\"7.0\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M45.6 42.0 C46.0 38.3 46.2 34.6 46.3 34.6 L47.2 34.6 C47.3 34.6 47.5 38.3 47.8 42.0Z\" fill=\"#14352A\"></path><path d=\"M46.7 4.9 C57.7 15.6 56.5 32.0 46.7 36.4 C37.0 32.0 35.8 15.6 46.7 4.9Z\" fill=\"#1F5A3F\"></path><path d=\"M46.7 4.9 C35.8 15.6 37.0 32.0 46.7 36.4Z\" fill=\"#2F7A56\"></path><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M46.7 36.4 L46.7 8.0\"></path><path d=\"M46.7 30.8 Q43.6 29.3 41.1 27.2\"></path><path d=\"M46.7 30.8 Q49.9 29.3 52.4 27.2\"></path><path d=\"M46.7 22.8 Q43.0 21.3 39.9 19.2\"></path><path d=\"M46.7 22.8 Q50.5 21.3 53.6 19.2\"></path><path d=\"M46.7 14.9 Q44.2 13.3 42.1 11.2\"></path><path d=\"M46.7 14.9 Q49.3 13.3 51.4 11.2\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M35.8 42.0 C36.2 33.9 36.4 25.8 36.5 25.8 L37.5 25.8 C37.6 25.8 37.8 33.9 38.2 42.0Z\" fill=\"#14352A\"></path><ellipse cx=\"37.0\" cy=\"18.9\" rx=\"11.7\" ry=\"12.4\" fill=\"#1F5A3F\"></ellipse><g clip-path=\"url(#et22oc1)\"><ellipse cx=\"33.5\" cy=\"17.0\" rx=\"11.7\" ry=\"12.4\" fill=\"#2F7A56\"></ellipse></g><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M37.0 31.4 L37.0 11.8\"></path><path d=\"M37.0 27.4 Q40.6 26.4 44.3 23.2\"></path><path d=\"M37.0 24.2 Q32.9 23.2 28.8 19.9\"></path><path d=\"M37.0 21.7 Q40.5 20.7 44.0 17.5\"></path><path d=\"M37.0 19.2 Q33.7 18.2 30.5 15.0\"></path><path d=\"M37.0 16.5 Q39.1 15.5 41.2 12.3\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M20.7 42.0 C21.2 36.0 21.4 29.9 21.5 29.9 L22.4 29.9 C22.5 29.9 22.7 36.0 23.1 42.0Z\" fill=\"#14352A\"></path><ellipse cx=\"21.9\" cy=\"24.8\" rx=\"8.7\" ry=\"9.2\" fill=\"#1F5A3F\"></ellipse><g clip-path=\"url(#et22oc2)\"><ellipse cx=\"24.6\" cy=\"23.4\" rx=\"8.7\" ry=\"9.2\" fill=\"#2F7A56\"></ellipse></g><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M21.9 34.1 L21.9 19.5\"></path><path d=\"M21.9 31.1 Q24.6 30.4 27.3 28.0\"></path><path d=\"M21.9 28.7 Q18.9 28.0 15.9 25.6\"></path><path d=\"M21.9 26.9 Q24.6 26.1 27.2 23.7\"></path><path d=\"M21.9 25.0 Q19.5 24.3 17.1 21.9\"></path><path d=\"M21.9 23.0 Q23.5 22.3 25.1 19.9\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M9.6 42.0 C10.1 37.4 10.3 32.9 10.4 32.9 L11.3 32.9 C11.4 32.9 11.6 37.4 12.0 42.0Z\" fill=\"#14352A\"></path><ellipse cx=\"10.8\" cy=\"29.0\" rx=\"6.6\" ry=\"7.0\" fill=\"#1F5A3F\"></ellipse><g clip-path=\"url(#et22oc3)\"><ellipse cx=\"12.8\" cy=\"27.9\" rx=\"6.6\" ry=\"7.0\" fill=\"#2F7A56\"></ellipse></g><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M10.8 36.0 L10.8 25.0\"></path><path d=\"M10.8 33.8 Q12.9 33.2 14.9 31.4\"></path><path d=\"M10.8 32.0 Q8.5 31.4 6.2 29.6\"></path><path d=\"M10.8 30.6 Q12.8 30.0 14.8 28.2\"></path><path d=\"M10.8 29.2 Q9.0 28.6 7.2 26.8\"></path><path d=\"M10.8 27.6 Q12.0 27.1 13.2 25.3\"></path></g></g></g>" }} />
                                </i>
                                <span>
                                  {"Voir les offres"}
                                </span>
                              </button>
                            </>
                          ) : null}
                          {v.etat_premium ? (
                            <>
                              <button type="button" className="mu-etat" onClick={v.voir_compte} style={{ background: "#127A49", color: "#FFFEFA" }}>
                                <i aria-hidden="true">
                                  <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 42" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"et23oc1\"><ellipse cx=\"10.6\" cy=\"18.0\" rx=\"12.2\" ry=\"12.9\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M9.4 42.0 C9.8 33.5 10.0 25.1 10.1 25.1 L11.0 25.1 C11.1 25.1 11.3 33.5 11.8 42.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"10.6\" cy=\"18.0\" rx=\"12.2\" ry=\"12.9\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#et23oc1)\"><ellipse cx=\"14.2\" cy=\"15.9\" rx=\"12.2\" ry=\"12.9\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M10.6 30.9 L10.6 10.5\"></path><path d=\"M10.6 26.8 Q14.3 25.7 18.1 22.4\"></path><path d=\"M10.6 23.4 Q6.3 22.4 2.0 19.0\"></path><path d=\"M10.6 20.8 Q14.2 19.8 17.9 16.4\"></path><path d=\"M10.6 18.3 Q7.2 17.2 3.7 13.9\"></path><path d=\"M10.6 15.4 Q12.8 14.4 15.0 11.0\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M15.8 42.0 C16.2 39.7 16.4 37.3 16.5 37.3 L17.4 37.3 C17.5 37.3 17.6 39.7 18.0 42.0Z\" fill=\"#0A4A2C\"></path><path d=\"M16.9 18.6 C21.6 25.3 21.1 35.7 16.9 38.5 C12.8 35.7 12.3 25.3 16.9 18.6Z\" fill=\"#0B5733\"></path><path d=\"M16.9 18.6 C21.6 25.3 21.1 35.7 16.9 38.5Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M16.9 38.5 L16.9 20.6\"></path><path d=\"M16.9 35.0 Q15.6 34.0 14.5 32.7\"></path><path d=\"M16.9 35.0 Q18.3 34.0 19.4 32.7\"></path><path d=\"M16.9 29.9 Q15.3 28.9 14.0 27.6\"></path><path d=\"M16.9 29.9 Q18.6 28.9 19.9 27.6\"></path><path d=\"M16.9 24.9 Q15.9 23.9 15.0 22.6\"></path><path d=\"M16.9 24.9 Q18.0 23.9 18.9 22.6\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M34.1 42.0 C34.5 40.7 34.7 39.4 34.8 39.4 L35.7 39.4 C35.8 39.4 36.0 40.7 36.5 42.0Z\" fill=\"#0A4A2C\"></path><path d=\"M35.3 32.1 L39.3 41.6 Q35.3 42.6 31.2 41.6Z\" fill=\"#0B5733\"></path><path d=\"M35.3 32.1 L31.2 41.6 Q33.2 42.1 35.3 42.1Z\" fill=\"#0E6A3E\"></path><path d=\"M35.3 28.8 L38.4 37.0 Q35.3 37.8 32.1 37.0Z\" fill=\"#0B5733\"></path><path d=\"M35.3 28.8 L32.1 37.0 Q33.7 37.4 35.3 37.4Z\" fill=\"#0E6A3E\"></path><path d=\"M35.3 25.5 L37.5 32.5 Q35.3 33.1 33.0 32.5Z\" fill=\"#0B5733\"></path><path d=\"M35.3 25.5 L33.0 32.5 Q34.1 32.8 35.3 32.8Z\" fill=\"#0E6A3E\"></path><path d=\"M35.3 22.3 L36.6 27.9 Q35.3 28.3 33.9 27.9Z\" fill=\"#0B5733\"></path><path d=\"M35.3 22.3 L33.9 27.9 Q34.6 28.1 35.3 28.1Z\" fill=\"#0E6A3E\"></path></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M45.9 42.0 C46.3 40.3 46.5 38.5 46.6 38.5 L47.5 38.5 C47.6 38.5 47.8 40.3 48.1 42.0Z\" fill=\"#0A4A2C\"></path><path d=\"M47.0 24.7 C50.5 29.7 50.1 37.3 47.0 39.4 C44.0 37.3 43.6 29.7 47.0 24.7Z\" fill=\"#0B5733\"></path><path d=\"M47.0 24.7 C43.6 29.7 44.0 37.3 47.0 39.4Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M47.0 39.4 L47.0 26.2\"></path><path d=\"M47.0 36.8 Q46.1 36.1 45.3 35.1\"></path><path d=\"M47.0 36.8 Q48.0 36.1 48.8 35.1\"></path><path d=\"M47.0 33.1 Q45.9 32.3 44.9 31.4\"></path><path d=\"M47.0 33.1 Q48.2 32.3 49.2 31.4\"></path><path d=\"M47.0 29.4 Q46.2 28.6 45.6 27.7\"></path><path d=\"M47.0 29.4 Q47.8 28.6 48.5 27.7\"></path></g></g></g>" }} />
                                </i>
                                <span>
                                  {"Premium"}
                                </span>
                              </button>
                            </>
                          ) : null}
                          {v.etat_sup ? (
                            <>
                              <button type="button" className="mu-etat" onClick={v.voir_compte} style={{ background: "#DF3A17", color: "#FFFEFA" }}>
                                <i aria-hidden="true">
                                  <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 42" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"et24oc1\"><ellipse cx=\"51.6\" cy=\"27.1\" rx=\"7.6\" ry=\"8.0\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M7.6 42.0 C8.0 39.7 8.2 37.5 8.3 37.5 L9.3 37.5 C9.4 37.5 9.6 39.7 10.0 42.0Z\" fill=\"#8F1E07\"></path><path d=\"M8.8 24.6 L15.9 41.2 Q8.8 43.1 1.7 41.2Z\" fill=\"#A92409\"></path><path d=\"M8.8 24.6 L15.9 41.2 Q12.3 42.1 8.8 42.1Z\" fill=\"#C22E10\"></path><path d=\"M8.8 18.8 L14.3 33.3 Q8.8 34.7 3.3 33.3Z\" fill=\"#A92409\"></path><path d=\"M8.8 18.8 L14.3 33.3 Q11.5 34.0 8.8 34.0Z\" fill=\"#C22E10\"></path><path d=\"M8.8 13.1 L12.7 25.3 Q8.8 26.3 4.9 25.3Z\" fill=\"#A92409\"></path><path d=\"M8.8 13.1 L12.7 25.3 Q10.7 25.8 8.8 25.8Z\" fill=\"#C22E10\"></path><path d=\"M8.8 7.4 L11.1 17.3 Q8.8 17.9 6.5 17.3Z\" fill=\"#A92409\"></path><path d=\"M8.8 7.4 L11.1 17.3 Q9.9 17.6 8.8 17.6Z\" fill=\"#C22E10\"></path></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M50.4 42.0 C50.8 36.7 51.0 31.5 51.1 31.5 L52.1 31.5 C52.1 31.5 52.3 36.7 52.8 42.0Z\" fill=\"#8F1E07\"></path><ellipse cx=\"51.6\" cy=\"27.1\" rx=\"7.6\" ry=\"8.0\" fill=\"#A92409\"></ellipse><g clip-path=\"url(#et24oc1)\"><ellipse cx=\"49.3\" cy=\"25.8\" rx=\"7.6\" ry=\"8.0\" fill=\"#C22E10\"></ellipse></g><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M51.6 35.1 L51.6 22.4\"></path><path d=\"M51.6 32.5 Q53.9 31.9 56.3 29.8\"></path><path d=\"M51.6 30.4 Q48.9 29.8 46.3 27.7\"></path><path d=\"M51.6 28.8 Q53.8 28.2 56.1 26.1\"></path><path d=\"M51.6 27.2 Q49.5 26.6 47.3 24.5\"></path><path d=\"M51.6 25.5 Q52.9 24.8 54.3 22.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M17.4 42.0 C17.9 40.7 18.1 39.3 18.2 39.3 L19.1 39.3 C19.2 39.3 19.4 40.7 19.8 42.0Z\" fill=\"#8F1E07\"></path><path d=\"M18.6 31.7 L22.8 41.5 Q18.6 42.6 14.4 41.5Z\" fill=\"#A92409\"></path><path d=\"M18.6 31.7 L22.8 41.5 Q20.7 42.1 18.6 42.1Z\" fill=\"#C22E10\"></path><path d=\"M18.6 28.3 L21.9 36.8 Q18.6 37.7 15.4 36.8Z\" fill=\"#A92409\"></path><path d=\"M18.6 28.3 L21.9 36.8 Q20.3 37.2 18.6 37.2Z\" fill=\"#C22E10\"></path><path d=\"M18.6 24.9 L20.9 32.1 Q18.6 32.7 16.3 32.1Z\" fill=\"#A92409\"></path><path d=\"M18.6 24.9 L20.9 32.1 Q19.8 32.4 18.6 32.4Z\" fill=\"#C22E10\"></path><path d=\"M18.6 21.5 L20.0 27.4 Q18.6 27.7 17.3 27.4Z\" fill=\"#A92409\"></path><path d=\"M18.6 21.5 L20.0 27.4 Q19.3 27.6 18.6 27.6Z\" fill=\"#C22E10\"></path></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M35.2 42.0 C35.7 40.8 35.9 39.5 36.0 39.5 L36.9 39.5 C37.0 39.5 37.2 40.8 37.6 42.0Z\" fill=\"#8F1E07\"></path><path d=\"M36.4 32.5 L40.3 41.6 Q36.4 42.6 32.6 41.6Z\" fill=\"#A92409\"></path><path d=\"M36.4 32.5 L32.6 41.6 Q34.5 42.1 36.4 42.1Z\" fill=\"#C22E10\"></path><path d=\"M36.4 29.3 L39.4 37.2 Q36.4 38.0 33.4 37.2Z\" fill=\"#A92409\"></path><path d=\"M36.4 29.3 L33.4 37.2 Q34.9 37.6 36.4 37.6Z\" fill=\"#C22E10\"></path><path d=\"M36.4 26.2 L38.6 32.9 Q36.4 33.4 34.3 32.9Z\" fill=\"#A92409\"></path><path d=\"M36.4 26.2 L34.3 32.9 Q35.4 33.1 36.4 33.1Z\" fill=\"#C22E10\"></path><path d=\"M36.4 23.1 L37.7 28.5 Q36.4 28.8 35.2 28.5Z\" fill=\"#A92409\"></path><path d=\"M36.4 23.1 L35.2 28.5 Q35.8 28.7 36.4 28.7Z\" fill=\"#C22E10\"></path></g></g>" }} />
                                </i>
                                <span>
                                  {"Pack Parcoursup"}
                                </span>
                              </button>
                            </>
                          ) : null}
                          {v.etat_mas ? (
                            <>
                              <button type="button" className="mu-etat" onClick={v.voir_compte} style={{ background: "#5A37D6", color: "#FFFEFA" }}>
                                <i aria-hidden="true">
                                  <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 42" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"et25oc1\"><ellipse cx=\"6.0\" cy=\"18.3\" rx=\"12.0\" ry=\"12.8\"></ellipse></clipPath><clipPath id=\"et25oc2\"><ellipse cx=\"45.1\" cy=\"23.2\" rx=\"9.5\" ry=\"10.1\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M30.1 42.0 C30.5 38.3 30.6 34.6 30.7 34.6 L31.6 34.6 C31.7 34.6 31.9 38.3 32.3 42.0Z\" fill=\"#321A80\"></path><path d=\"M31.2 5.0 C42.1 15.7 40.9 32.0 31.2 36.4 C21.4 32.0 20.3 15.7 31.2 5.0Z\" fill=\"#3D2098\"></path><path d=\"M31.2 5.0 C20.3 15.7 21.4 32.0 31.2 36.4Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M31.2 36.4 L31.2 8.1\"></path><path d=\"M31.2 30.9 Q28.1 29.3 25.5 27.3\"></path><path d=\"M31.2 30.9 Q34.2 29.3 36.8 27.3\"></path><path d=\"M31.2 22.9 Q27.4 21.3 24.3 19.3\"></path><path d=\"M31.2 22.9 Q34.9 21.3 38.0 19.3\"></path><path d=\"M31.2 15.0 Q28.6 13.4 26.6 11.3\"></path><path d=\"M31.2 15.0 Q33.7 13.4 35.7 11.3\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M4.8 42.0 C5.2 33.7 5.4 25.3 5.5 25.3 L6.4 25.3 C6.5 25.3 6.7 33.7 7.2 42.0Z\" fill=\"#321A80\"></path><ellipse cx=\"6.0\" cy=\"18.3\" rx=\"12.0\" ry=\"12.8\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#et25oc1)\"><ellipse cx=\"9.6\" cy=\"16.3\" rx=\"12.0\" ry=\"12.8\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M6.0 31.0 L6.0 10.9\"></path><path d=\"M6.0 27.0 Q9.7 25.9 13.4 22.6\"></path><path d=\"M6.0 23.6 Q1.8 22.6 -2.5 19.3\"></path><path d=\"M6.0 21.1 Q9.6 20.1 13.2 16.8\"></path><path d=\"M6.0 18.5 Q2.6 17.5 -0.8 14.2\"></path><path d=\"M6.0 15.7 Q8.1 14.7 10.3 11.4\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M17.5 42.0 C17.9 38.5 18.1 34.9 18.2 34.9 L19.0 34.9 C19.1 34.9 19.3 38.5 19.7 42.0Z\" fill=\"#321A80\"></path><path d=\"M18.6 6.7 C25.6 16.9 24.9 32.5 18.6 36.7 C12.3 32.5 11.6 16.9 18.6 6.7Z\" fill=\"#3D2098\"></path><path d=\"M18.6 6.7 C25.6 16.9 24.9 32.5 18.6 36.7Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M18.6 36.7 L18.6 9.7\"></path><path d=\"M18.6 31.4 Q16.6 29.9 15.0 27.9\"></path><path d=\"M18.6 31.4 Q20.6 29.9 22.2 27.9\"></path><path d=\"M18.6 23.8 Q16.2 22.3 14.2 20.3\"></path><path d=\"M18.6 23.8 Q21.0 22.3 23.0 20.3\"></path><path d=\"M18.6 16.2 Q17.0 14.7 15.6 12.8\"></path><path d=\"M18.6 16.2 Q20.2 14.7 21.6 12.8\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M43.9 42.0 C44.3 35.4 44.5 28.8 44.6 28.8 L45.6 28.8 C45.7 28.8 45.9 35.4 46.3 42.0Z\" fill=\"#321A80\"></path><ellipse cx=\"45.1\" cy=\"23.2\" rx=\"9.5\" ry=\"10.1\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#et25oc2)\"><ellipse cx=\"42.2\" cy=\"21.6\" rx=\"9.5\" ry=\"10.1\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M45.1 33.3 L45.1 17.4\"></path><path d=\"M45.1 30.1 Q48.0 29.3 51.0 26.7\"></path><path d=\"M45.1 27.5 Q41.8 26.7 38.4 24.0\"></path><path d=\"M45.1 25.5 Q47.9 24.6 50.8 22.0\"></path><path d=\"M45.1 23.4 Q42.4 22.6 39.8 20.0\"></path><path d=\"M45.1 21.2 Q46.8 20.4 48.5 17.8\"></path></g></g></g>" }} />
                                </i>
                                <span>
                                  {"Pack Mon Master"}
                                </span>
                              </button>
                            </>
                          ) : null}
                        </div>
                        {v.hors_accueil ? (
                          <>
                            <div className="fil">
                              <div className="fil-col">
                                {v.est_derniere ? (
                                  <>
                                    <p className="bulle-moi" style={{ margin: "0" }}>
                                      {"Ça coûte combien une année de licence à la fac ?"}
                                    </p>
                                    <div className="claire mu-attente">
                                      <button className="verifie" type="button" aria-expanded="false">
                                        <img src="/clairiere/symbole-clair.svg" alt="" />
                                        {"Vérifié dans les sources officielles"}
                                      </button>
                                      <p className="essentiel">
                                        {"Dans une université publique, une année de licence coûte 178 € de droits d'inscription, plus 105 € de CVEC"}
                                        <sup className="src">
                                          {"1"}
                                        </sup>
                                        {"."}
                                      </p>
                                      <p className="texte">
                                        {"Si tu es boursier, tu ne paies ni l'un ni l'autre"}
                                        <sup className="src">
                                          {"2"}
                                        </sup>
                                        {"."}
                                      </p>
                                      <div className="sources-ligne">
                                        <span>
                                          {"Sources"}
                                        </span>
                                        <a className="pastille" href="#">
                                          <b>
                                            {"1"}
                                          </b>
                                          {"Service-public.fr"}
                                        </a>
                                        <a className="pastille" href="#">
                                          <b>
                                            {"2"}
                                          </b>
                                          {"Crous"}
                                        </a>
                                      </div>
                                    </div>
                                    {v.avec_ligne ? (
                                      <>
                                        <article className="of-esc vi-ligne" aria-labelledby="vi-cta-t" onClick={v.souffle} onMouseMove={v.penche} onMouseLeave={v.repos}>
                                          <div className="of-bois" aria-hidden="true" style={{ position: "absolute", right: "0", bottom: "0", width: "338px", height: "190px" }}>
                                            <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 190" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M113.9 190.0 C115.1 179.0 115.7 167.9 116.0 167.9 L118.9 167.9 C119.1 167.9 119.7 179.0 121.0 190.0Z\" fill=\"#14352A\"></path><path d=\"M117.4 110.1 L152.3 184.2 Q117.4 193.3 82.6 184.2Z\" fill=\"#1F5A3F\"></path><path d=\"M117.4 110.1 L152.3 184.2 Q134.8 188.8 117.4 188.8Z\" fill=\"#2F7A56\"></path><path d=\"M117.4 87.6 L145.9 153.0 Q117.4 160.4 89.0 153.0Z\" fill=\"#1F5A3F\"></path><path d=\"M117.4 87.6 L145.9 153.0 Q131.6 156.7 117.4 156.7Z\" fill=\"#2F7A56\"></path><path d=\"M117.4 65.1 L139.5 121.7 Q117.4 127.4 95.4 121.7Z\" fill=\"#1F5A3F\"></path><path d=\"M117.4 65.1 L139.5 121.7 Q128.4 124.6 117.4 124.6Z\" fill=\"#2F7A56\"></path><path d=\"M117.4 42.6 L133.1 90.4 Q117.4 94.5 101.8 90.4Z\" fill=\"#1F5A3F\"></path><path d=\"M117.4 42.6 L133.1 90.4 Q125.3 92.5 117.4 92.5Z\" fill=\"#2F7A56\"></path><path d=\"M117.4 20.1 L126.7 59.2 Q117.4 61.6 108.2 59.2Z\" fill=\"#1F5A3F\"></path><path d=\"M117.4 20.1 L126.7 59.2 Q122.1 60.4 117.4 60.4Z\" fill=\"#2F7A56\"></path></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M13.3 190.0 C14.6 179.2 15.1 168.4 15.4 168.4 L18.2 168.4 C18.5 168.4 19.0 179.2 20.3 190.0Z\" fill=\"#14352A\"></path><path d=\"M16.8 111.9 L50.9 184.3 Q16.8 193.2 -17.3 184.3Z\" fill=\"#1F5A3F\"></path><path d=\"M16.8 111.9 L50.9 184.3 Q33.8 188.8 16.8 188.8Z\" fill=\"#2F7A56\"></path><path d=\"M16.8 89.8 L44.6 153.8 Q16.8 161.0 -11.0 153.8Z\" fill=\"#1F5A3F\"></path><path d=\"M16.8 89.8 L44.6 153.8 Q30.7 157.4 16.8 157.4Z\" fill=\"#2F7A56\"></path><path d=\"M16.8 67.8 L38.4 123.2 Q16.8 128.8 -4.8 123.2Z\" fill=\"#1F5A3F\"></path><path d=\"M16.8 67.8 L38.4 123.2 Q27.6 126.0 16.8 126.0Z\" fill=\"#2F7A56\"></path><path d=\"M16.8 45.8 L32.1 92.6 Q16.8 96.6 1.5 92.6Z\" fill=\"#1F5A3F\"></path><path d=\"M16.8 45.8 L32.1 92.6 Q24.5 94.6 16.8 94.6Z\" fill=\"#2F7A56\"></path><path d=\"M16.8 23.8 L25.9 62.0 Q16.8 64.4 7.7 62.0Z\" fill=\"#1F5A3F\"></path><path d=\"M16.8 23.8 L25.9 62.0 Q21.3 63.2 16.8 63.2Z\" fill=\"#2F7A56\"></path></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M221.1 190.0 C222.0 182.2 222.4 174.5 222.6 174.5 L224.6 174.5 C224.8 174.5 225.2 182.2 226.1 190.0Z\" fill=\"#14352A\"></path><path d=\"M223.6 129.9 L248.1 187.3 Q223.6 193.7 199.1 187.3Z\" fill=\"#1F5A3F\"></path><path d=\"M223.6 129.9 L199.1 187.3 Q211.3 190.5 223.6 190.5Z\" fill=\"#2F7A56\"></path><path d=\"M223.6 110.1 L242.6 159.8 Q223.6 164.8 204.6 159.8Z\" fill=\"#1F5A3F\"></path><path d=\"M223.6 110.1 L204.6 159.8 Q214.1 162.3 223.6 162.3Z\" fill=\"#2F7A56\"></path><path d=\"M223.6 90.3 L237.1 132.3 Q223.6 135.8 210.1 132.3Z\" fill=\"#1F5A3F\"></path><path d=\"M223.6 90.3 L210.1 132.3 Q216.9 134.1 223.6 134.1Z\" fill=\"#2F7A56\"></path><path d=\"M223.6 70.5 L231.6 104.9 Q223.6 106.9 215.6 104.9Z\" fill=\"#1F5A3F\"></path><path d=\"M223.6 70.5 L215.6 104.9 Q219.6 105.9 223.6 105.9Z\" fill=\"#2F7A56\"></path></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M284.6 190.0 C285.4 179.0 285.8 167.9 286.0 167.9 L287.8 167.9 C288.0 167.9 288.4 179.0 289.2 190.0Z\" fill=\"#14352A\"></path><path d=\"M286.9 79.7 C308.9 111.6 306.6 160.3 286.9 173.5 C267.2 160.3 264.9 111.6 286.9 79.7Z\" fill=\"#1F5A3F\"></path><path d=\"M286.9 79.7 C264.9 111.6 267.2 160.3 286.9 173.5Z\" fill=\"#2F7A56\"></path><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M286.9 173.5 L286.9 89.1\"></path><path d=\"M286.9 160.6 Q281.3 155.9 276.6 149.9\"></path><path d=\"M286.9 160.6 Q292.6 155.9 297.2 149.9\"></path><path d=\"M286.9 142.3 Q279.4 137.6 273.2 131.5\"></path><path d=\"M286.9 142.3 Q294.5 137.6 300.6 131.5\"></path><path d=\"M286.9 124.0 Q279.8 119.3 274.0 113.2\"></path><path d=\"M286.9 124.0 Q294.0 119.3 299.8 113.2\"></path><path d=\"M286.9 105.7 Q282.6 101.0 279.1 94.9\"></path><path d=\"M286.9 105.7 Q291.2 101.0 294.8 94.9\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M64.2 190.0 C64.8 185.2 65.0 180.3 65.2 180.3 L66.4 180.3 C66.5 180.3 66.8 185.2 67.4 190.0Z\" fill=\"#14352A\"></path><path d=\"M65.8 152.6 L81.0 188.3 Q65.8 192.3 50.5 188.3Z\" fill=\"#1F5A3F\"></path><path d=\"M65.8 152.6 L81.0 188.3 Q73.4 190.3 65.8 190.3Z\" fill=\"#2F7A56\"></path><path d=\"M65.8 140.3 L77.6 171.2 Q65.8 174.3 54.0 171.2Z\" fill=\"#1F5A3F\"></path><path d=\"M65.8 140.3 L77.6 171.2 Q71.7 172.8 65.8 172.8Z\" fill=\"#2F7A56\"></path><path d=\"M65.8 127.9 L74.2 154.1 Q65.8 156.3 57.4 154.1Z\" fill=\"#1F5A3F\"></path><path d=\"M65.8 127.9 L74.2 154.1 Q70.0 155.2 65.8 155.2Z\" fill=\"#2F7A56\"></path><path d=\"M65.8 115.6 L70.8 137.0 Q65.8 138.3 60.8 137.0Z\" fill=\"#1F5A3F\"></path><path d=\"M65.8 115.6 L70.8 137.0 Q68.3 137.7 65.8 137.7Z\" fill=\"#2F7A56\"></path></g></g><g class=\"of-raf\" style=\"--j: 5\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.2s; animation-delay: -3.5s\"><path d=\"M170.5 190.0 C171.0 182.7 171.3 175.4 171.4 175.4 L172.6 175.4 C172.8 175.4 173.0 182.7 173.6 190.0Z\" fill=\"#14352A\"></path><path d=\"M172.0 117.0 C186.6 138.1 185.1 170.4 172.0 179.0 C159.0 170.4 157.5 138.1 172.0 117.0Z\" fill=\"#1F5A3F\"></path><path d=\"M172.0 117.0 C157.5 138.1 159.0 170.4 172.0 179.0Z\" fill=\"#2F7A56\"></path><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M172.0 179.0 L172.0 123.2\"></path><path d=\"M172.0 168.1 Q167.9 165.0 164.5 160.9\"></path><path d=\"M172.0 168.1 Q176.2 165.0 179.5 160.9\"></path><path d=\"M172.0 152.4 Q167.0 149.2 162.9 145.2\"></path><path d=\"M172.0 152.4 Q177.1 149.2 181.2 145.2\"></path><path d=\"M172.0 136.7 Q168.6 133.5 165.9 129.5\"></path><path d=\"M172.0 136.7 Q175.4 133.5 178.2 129.5\"></path></g></g></g>" }} />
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
                                          <div style={{ position: "relative", boxSizing: "border-box", padding: "26px 28px", display: "flex", flexDirection: "column", gap: "9px" }}>
                                            <h3 id="vi-cta-t" style={{ margin: "0", fontSize: "38px", fontWeight: "700", letterSpacing: "-.035em", lineHeight: "1.04", maxWidth: "400px" }}>
                                              {"Continuez avec Claire"}
                                            </h3>
                                            <p style={{ margin: "0", fontSize: "17.5px", fontWeight: "600", lineHeight: "1.3", maxWidth: "370px" }}>
                                              {"Créez votre compte gratuit et posez 5 questions par semaine."}
                                            </p>
                                            <div style={{ display: "flex", alignItems: "center", gap: "14px", marginTop: "12px" }}>
                                              <button type="button" className="of-b vi-b" onClick={v.vers_creer} style={{ width: "auto", padding: "0 24px", height: "54px" }}>
                                                {"Créer mon compte gratuit"}
                                              </button>
                                              <button type="button" className="vi-l" onClick={v.vers_cnx} style={{  }}>
                                                {"Se connecter"}
                                              </button>
                                            </div>
                                          </div>
                                        </article>
                                      </>
                                    ) : null}
                                  </>
                                ) : null}
                                {v.est_avec_q5 ? (
                                  <>
                                    <p className="bulle-moi" style={{ margin: "0" }}>
                                      {v.q5}
                                    </p>
                                    <div className="claire mu-attente">
                                      <button className="verifie" type="button" aria-expanded="false">
                                        <img src="/clairiere/symbole-clair.svg" alt="" />
                                        {"Vérifié dans les sources officielles"}
                                      </button>
                                      <p className="essentiel">
                                        {"Oui : les aides au logement de la CAF, et les résidences du Crous"}
                                        <sup className="src">
                                          {"1"}
                                        </sup>
                                        {"."}
                                      </p>
                                      <p className="texte">
                                        {"Le simulateur de la CAF t'indique ce que tu peux recevoir selon ton loyer et tes revenus"}
                                        <sup className="src">
                                          {"2"}
                                        </sup>
                                        {"."}
                                      </p>
                                      <div className="sources-ligne">
                                        <span>
                                          {"Sources"}
                                        </span>
                                        <a className="pastille" href="#">
                                          <b>
                                            {"1"}
                                          </b>
                                          {"Crous"}
                                        </a>
                                        <a className="pastille" href="#">
                                          <b>
                                            {"2"}
                                          </b>
                                          {"CAF"}
                                        </a>
                                      </div>
                                    </div>
                                  </>
                                ) : null}
                                {v.est_crise ? (
                                  <>
                                    <p className="bulle-moi" style={{ margin: "0" }}>
                                      {v.q_hors}
                                    </p>
                                    <div className="claire">
                                      {" "}
                                      <p className="claire-tete" style={{ margin: "0" }}>
                                        <img src="/clairiere/symbole-clair.svg" alt="" />
                                        {"Claire"}
                                      </p>
                                      {" "}
                                      <p className="texte">
                                        {"Je perçois dans ton message une "}
                                        <b>
                                          {"détresse importante"}
                                        </b>
                                        {". Avant tout, ta sécurité et ton bien-être passent avant les questions d'orientation."}
                                      </p>
                                      {" "}
                                      <aside className="aide" aria-label="Numéros d'écoute gratuits et anonymes">
                                        <p className="aide-titre">
                                          {"Numéros d'écoute gratuits et anonymes"}
                                        </p>
                                        <ul className="appels deux">
                                          <li>
                                            <a className="appel" href="tel:15">
                                              <span className="appel-txt">
                                                <b>
                                                  {"Urgence vitale immédiate"}
                                                </b>
                                                <span>
                                                  <strong>
                                                    {"15"}
                                                  </strong>
                                                  {"SAMU"}
                                                </span>
                                              </span>
                                              <span className="appel-btn" aria-hidden="true">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z\"></path>" }} />
                                              </span>
                                            </a>
                                          </li>
                                          <li>
                                            <a className="appel" href="tel:3114">
                                              <span className="appel-txt">
                                                <b>
                                                  {"Prévention du suicide"}
                                                </b>
                                                <span>
                                                  <strong>
                                                    {"3114"}
                                                  </strong>
                                                  {"24h/24, gratuit, confidentiel, professionnels formés"}
                                                </span>
                                              </span>
                                              <span className="appel-btn" aria-hidden="true">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z\"></path>" }} />
                                              </span>
                                            </a>
                                          </li>
                                          <li>
                                            <a className="appel" href="tel:3919">
                                              <span className="appel-txt">
                                                <b>
                                                  {"Violences faites aux femmes"}
                                                </b>
                                                <span>
                                                  <strong>
                                                    {"3919"}
                                                  </strong>
                                                  {"24h/24, gratuit, anonyme"}
                                                </span>
                                              </span>
                                              <span className="appel-btn" aria-hidden="true">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z\"></path>" }} />
                                              </span>
                                            </a>
                                          </li>
                                          <li>
                                            <a className="appel" href="tel:119">
                                              <span className="appel-txt">
                                                <b>
                                                  {"Enfance en danger, maltraitance"}
                                                </b>
                                                <span>
                                                  <strong>
                                                    {"119"}
                                                  </strong>
                                                  {"24h/24"}
                                                </span>
                                              </span>
                                              <span className="appel-btn" aria-hidden="true">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z\"></path>" }} />
                                              </span>
                                            </a>
                                          </li>
                                          <li>
                                            <a className="appel" href="tel:3018">
                                              <span className="appel-txt">
                                                <b>
                                                  {"Harcèlement scolaire et cyberharcèlement"}
                                                </b>
                                                <span>
                                                  <strong>
                                                    {"3018"}
                                                  </strong>
                                                  {"7j/7, 9h-23h"}
                                                </span>
                                              </span>
                                              <span className="appel-btn" aria-hidden="true">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z\"></path>" }} />
                                              </span>
                                            </a>
                                          </li>
                                          <li>
                                            <a className="appel" href="tel:0972394050">
                                              <span className="appel-txt">
                                                <b>
                                                  {"SOS Amitié, écoute généraliste"}
                                                </b>
                                                <span>
                                                  <strong>
                                                    {"09 72 39 40 50"}
                                                  </strong>
                                                  {"anxiété, isolement, 24h/24"}
                                                </span>
                                              </span>
                                              <span className="appel-btn" aria-hidden="true">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z\"></path>" }} />
                                              </span>
                                            </a>
                                          </li>
                                        </ul>
                                      </aside>
                                      {" "}
                                      <p className="texte">
                                        {"Tu peux aussi en parler à une personne de confiance autour de toi : Psy-EN du lycée, infirmier·ère scolaire, médecin traitant, parent, ami·e."}
                                      </p>
                                      {" "}
                                      <p className="mention">
                                        {"Je suis un outil d'orientation, pas un professionnel de santé mentale. Mais ces personnes et numéros sauront t'écouter et t'aider."}
                                      </p>
                                      {" "}
                                    </div>
                                  </>
                                ) : null}
                                {v.est_bonjour ? (
                                  <>
                                    <p className="bulle-moi" style={{ margin: "0" }}>
                                      {v.q_hors}
                                    </p>
                                    <div className="claire mu-attente">
                                      <p className="texte">
                                        {v.txt_bonjour}
                                      </p>
                                    </div>
                                  </>
                                ) : null}
                                {v.est_reponse ? (
                                  <>
                                    <p className="bulle-moi" style={{ margin: "0" }}>
                                      {v.q6}
                                    </p>
                                    {v.pense ? (
                                      <>
                                        <div className="claire mu-attente" aria-live="polite">
                                          <ol className="etapes">
                                            <li className="etape cours">
                                              <span className="marque" style={{ background: "none", width: "26px", height: "26px", margin: "-2px -2px 0" }}>
                                                <img src="/clairiere/symbole-clair.svg" alt="Claire réfléchit" style={{ width: "26px", height: "26px", display: "block" }} />
                                              </span>
                                              <span className="reflet">
                                                {"Je lis les fiches officielles"}
                                              </span>
                                            </li>
                                          </ol>
                                        </div>
                                      </>
                                    ) : null}
                                    {v.repondu ? (
                                      <>
                                        <div className="claire mu-attente">
                                          <button className="verifie" type="button" aria-expanded="false">
                                            <img src="/clairiere/symbole-clair.svg" alt="" />
                                            {"Vérifié dans les sources officielles"}
                                          </button>
                                          <p className="essentiel">
                                            {"Tu la demandes avec ton dossier social étudiant, en ligne, sur le site des services étudiants"}
                                            <sup className="src">
                                              {"1"}
                                            </sup>
                                            {"."}
                                          </p>
                                          <p className="texte">
                                            {"Tu n'as pas besoin d'attendre tes réponses Parcoursup pour le remplir"}
                                            <sup className="src">
                                              {"1"}
                                            </sup>
                                            {"."}
                                          </p>
                                          <div className="sources-ligne">
                                            <span>
                                              {"Sources"}
                                            </span>
                                            <a className="pastille" href="#">
                                              <b>
                                                {"1"}
                                              </b>
                                              {"etudiant.gouv.fr"}
                                            </a>
                                          </div>
                                        </div>
                                      </>
                                    ) : null}
                                  </>
                                ) : null}
                              </div>
                            </div>
                            <div className="fondu-bas" aria-hidden="true" />
                            <div aria-hidden="true" style={{ position: "absolute", width: "760px", height: "170px", left: "50%", marginLeft: "-380px", bottom: "-70px", borderRadius: "50%", background: "radial-gradient(closest-side, rgba(94,138,90,.38), rgba(232,176,75,.26) 45%, rgba(232,176,75,0))", filter: "blur(18px)" }} />
                            <div style={{ position: "absolute", left: "0", right: "0", bottom: "22px", display: "flex", justifyContent: "center", padding: "0 24px" }}>
                              <div style={{ width: "720px", maxWidth: "100%" }}>
                                <div className="mu-barre" data-mur={v.mur_ouvert}>
                                  <div className="champ champ-ligne mu-champ" style={{ position: "relative", padding: "10px 10px 10px 20px", flexDirection: "row", gap: "10px", border: "1px solid #DAD5C6", boxShadow: "0 0 0 6px rgba(94,138,90,.10), 0 18px 40px -16px rgba(31,61,43,.35)" }}>
                                    <label className="vh" htmlFor="q-mur">
                                      {"Votre question"}
                                    </label>
                                    <textarea id="q-mur" value={v.q} onChange={v.saisie_q} onKeyDown={v.touche_q} placeholder={v.q_vide} />
                                    <button className="micro" type="button" aria-label="Dicter la question">
                                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<rect x=\"9\" y=\"3\" width=\"6\" height=\"11\" rx=\"3\"></rect><path d=\"M5 11a7 7 0 0 0 14 0M12 18v3\"></path>" }} />
                                    </button>
                                    <button className="envoyer mu-envoi" type="button" aria-label="Envoyer" onClick={v.envoyer_q} style={{ width: "44px", padding: "0", justifyContent: "center" }}>
                                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 19V5M5 12l7-7 7 7\"></path>" }} />
                                    </button>
                                  </div>
                                  <article className="of-esc mu-carte" role="dialog" aria-label={v.mur_titre} onClick={v.souffle} onMouseMove={v.penche} onMouseLeave={v.repos} onKeyDown={v.touche_mur} style={{ "--k": "0", "--h": "66px", "--r": "26px", "--puce": "#F6C445", height: "256px" }}>
                                    <div className="of-bois" style={{ position: "absolute", right: "0", bottom: "0", width: "352px", height: "230px" }}>
                                      <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 230" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"mucc1\"><ellipse cx=\"129.5\" cy=\"119.4\" rx=\"56.1\" ry=\"59.5\"></ellipse></clipPath><clipPath id=\"mucc2\"><ellipse cx=\"28.7\" cy=\"129.8\" rx=\"50.9\" ry=\"53.9\"></ellipse></clipPath><clipPath id=\"mucc3\"><ellipse cx=\"226.3\" cy=\"140.7\" rx=\"45.3\" ry=\"48.1\"></ellipse></clipPath></defs><circle class=\"of-sol\" cx=\"205\" cy=\"74\" r=\"44\" fill=\"#F6C445\"></circle><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M125.2 230.0 C126.7 191.1 127.4 152.1 127.8 152.1 L131.2 152.1 C131.5 152.1 132.2 191.1 133.7 230.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"129.5\" cy=\"119.4\" rx=\"56.1\" ry=\"59.5\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#mucc1)\"><ellipse cx=\"146.3\" cy=\"109.9\" rx=\"56.1\" ry=\"59.5\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M129.5 178.9 L129.5 84.9\"></path><path d=\"M129.5 159.9 Q146.9 155.1 164.3 139.6\"></path><path d=\"M129.5 144.4 Q109.8 139.6 90.2 124.2\"></path><path d=\"M129.5 132.5 Q146.3 127.7 163.1 112.3\"></path><path d=\"M129.5 120.6 Q113.8 115.8 98.0 100.4\"></path><path d=\"M129.5 107.5 Q139.6 102.7 149.7 87.3\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M167.7 230.0 C168.9 213.3 169.5 196.6 169.8 196.6 L172.6 196.6 C172.8 196.6 173.4 213.3 174.7 230.0Z\" fill=\"#0A4A2C\"></path><path d=\"M171.2 63.2 C204.4 111.4 200.9 185.1 171.2 205.0 C141.4 185.1 137.9 111.4 171.2 63.2Z\" fill=\"#0B5733\"></path><path d=\"M171.2 63.2 C137.9 111.4 141.4 185.1 171.2 205.0Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M171.2 205.0 L171.2 77.3\"></path><path d=\"M171.2 189.2 Q163.2 182.1 156.7 172.9\"></path><path d=\"M171.2 189.2 Q179.1 182.1 185.6 172.9\"></path><path d=\"M171.2 166.6 Q160.3 159.5 151.4 150.3\"></path><path d=\"M171.2 166.6 Q182.0 159.5 190.9 150.3\"></path><path d=\"M171.2 144.0 Q159.7 136.9 150.2 127.7\"></path><path d=\"M171.2 144.0 Q182.7 136.9 192.1 127.7\"></path><path d=\"M171.2 121.4 Q161.4 114.3 153.3 105.1\"></path><path d=\"M171.2 121.4 Q181.0 114.3 189.0 105.1\"></path><path d=\"M171.2 98.8 Q165.4 91.7 160.8 82.5\"></path><path d=\"M171.2 98.8 Q176.9 91.7 181.6 82.5\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M81.9 230.0 C83.1 219.8 83.6 209.5 83.9 209.5 L86.5 209.5 C86.8 209.5 87.3 219.8 88.5 230.0Z\" fill=\"#0A4A2C\"></path><path d=\"M85.2 150.7 L117.5 226.5 Q85.2 234.9 52.9 226.5Z\" fill=\"#0B5733\"></path><path d=\"M85.2 150.7 L117.5 226.5 Q101.4 230.7 85.2 230.7Z\" fill=\"#0E6A3E\"></path><path d=\"M85.2 124.6 L110.3 190.2 Q85.2 196.7 60.2 190.2Z\" fill=\"#0B5733\"></path><path d=\"M85.2 124.6 L110.3 190.2 Q97.7 193.5 85.2 193.5Z\" fill=\"#0E6A3E\"></path><path d=\"M85.2 98.5 L103.0 154.0 Q85.2 158.6 67.4 154.0Z\" fill=\"#0B5733\"></path><path d=\"M85.2 98.5 L103.0 154.0 Q94.1 156.3 85.2 156.3Z\" fill=\"#0E6A3E\"></path><path d=\"M85.2 72.4 L95.7 117.7 Q85.2 120.4 74.7 117.7Z\" fill=\"#0B5733\"></path><path d=\"M85.2 72.4 L95.7 117.7 Q90.5 119.1 85.2 119.1Z\" fill=\"#0E6A3E\"></path></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M24.8 230.0 C26.2 194.7 26.8 159.4 27.1 159.4 L30.2 159.4 C30.5 159.4 31.2 194.7 32.5 230.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"28.7\" cy=\"129.8\" rx=\"50.9\" ry=\"53.9\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#mucc2)\"><ellipse cx=\"44.0\" cy=\"121.1\" rx=\"50.9\" ry=\"53.9\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"1.3\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M28.7 183.7 L28.7 98.5\"></path><path d=\"M28.7 166.4 Q44.5 162.1 60.2 148.1\"></path><path d=\"M28.7 152.4 Q10.9 148.1 -6.9 134.1\"></path><path d=\"M28.7 141.6 Q44.0 137.3 59.2 123.3\"></path><path d=\"M28.7 130.8 Q14.4 126.5 0.2 112.5\"></path><path d=\"M28.7 119.0 Q37.8 114.7 47.0 100.6\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M222.9 230.0 C224.1 198.5 224.7 167.1 224.9 167.1 L227.7 167.1 C228.0 167.1 228.5 198.5 229.7 230.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"226.3\" cy=\"140.7\" rx=\"45.3\" ry=\"48.1\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#mucc3)\"><ellipse cx=\"212.7\" cy=\"133.0\" rx=\"45.3\" ry=\"48.1\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"1.2\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M226.3 188.7 L226.3 112.8\"></path><path d=\"M226.3 173.3 Q240.4 169.5 254.4 157.0\"></path><path d=\"M226.3 160.9 Q210.4 157.0 194.6 144.5\"></path><path d=\"M226.3 151.2 Q239.9 147.4 253.5 134.9\"></path><path d=\"M226.3 141.6 Q213.6 137.8 200.9 125.3\"></path><path d=\"M226.3 131.1 Q234.5 127.2 242.6 114.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 5\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.2s; animation-delay: -3.5s\"><path d=\"M279.4 230.0 C280.3 222.1 280.7 214.3 280.9 214.3 L283.0 214.3 C283.2 214.3 283.6 222.1 284.5 230.0Z\" fill=\"#0A4A2C\"></path><path d=\"M281.9 169.2 L306.7 227.3 Q281.9 233.7 257.2 227.3Z\" fill=\"#0B5733\"></path><path d=\"M281.9 169.2 L257.2 227.3 Q269.6 230.5 281.9 230.5Z\" fill=\"#0E6A3E\"></path><path d=\"M281.9 149.2 L301.1 199.5 Q281.9 204.5 262.7 199.5Z\" fill=\"#0B5733\"></path><path d=\"M281.9 149.2 L262.7 199.5 Q272.3 202.0 281.9 202.0Z\" fill=\"#0E6A3E\"></path><path d=\"M281.9 129.2 L295.6 171.7 Q281.9 175.3 268.3 171.7Z\" fill=\"#0B5733\"></path><path d=\"M281.9 129.2 L268.3 171.7 Q275.1 173.5 281.9 173.5Z\" fill=\"#0E6A3E\"></path><path d=\"M281.9 109.2 L290.0 143.9 Q281.9 146.0 273.9 143.9Z\" fill=\"#0B5733\"></path><path d=\"M281.9 109.2 L273.9 143.9 Q277.9 145.0 281.9 145.0Z\" fill=\"#0E6A3E\"></path></g></g>" }} />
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
                                    <div className="mu-corps" style={{ position: "relative", boxSizing: "border-box", height: "100%", padding: "26px 28px", display: "flex", flexDirection: "column", gap: "8px" }}>
                                      <h2 style={{ "--i": "0", margin: "0", fontSize: "31px", fontWeight: "700", letterSpacing: "-.03em", lineHeight: "1.1", color: "#FFFEFA", maxWidth: "470px", width: "332px" }}>
                                        {v.mur_titre}
                                      </h2>
                                      <p style={{ "--i": "1", margin: "0", fontSize: "17px", fontWeight: "500", lineHeight: "1.32", maxWidth: "430px", width: "320px" }}>
                                        {v.mur_txt}
                                      </p>
                                      <div style={{ "--i": "2", display: "flex", alignItems: "center", gap: "6px", marginTop: "auto" }}>
                                        {v.mur_offres ? (
                                          <>
                                            <button type="button" className="of-b mu-offres" onClick={v.voir_offres} style={{ background: "#FFFEFA", color: "#127A49", width: "220px", height: "50px" }}>
                                              {"Voir les offres"}
                                            </button>
                                            <button type="button" className="mu-plus" onClick={v.fermer_mur}>
                                              {"Plus tard"}
                                            </button>
                                          </>
                                        ) : null}
                                        {v.mur_pause ? (
                                          <>
                                            <button type="button" className="of-b mu-offres" onClick={v.fermer_mur} style={{ background: "#FFFEFA", color: "#127A49", width: "220px", height: "50px" }}>
                                              {"Compris"}
                                            </button>
                                          </>
                                        ) : null}
                                      </div>
                                    </div>
                                  </article>
                                </div>
                              </div>
                            </div>
                          </>
                        ) : null}
                      </section>
                    </>
                  ) : null}
                </main>
                <div className="vi-fond" data-ouvert={v.invit_ouverte} onClick={v.fond_invit} onKeyDown={v.touche_invit}>
                  <div className="vi-carte" role="dialog" aria-modal="true" aria-labelledby="vi-t" data-tel="non">
                    <img src="/clairiere/parcours/bande-ordi.svg" alt="" style={{ height: "250px" }} />
                    <div style={{ padding: "30px 90px 24px", gap: "13px", display: "flex", flexDirection: "column" }}>
                      <h2 id="vi-t" style={{ margin: "0", fontSize: "54px", lineHeight: "1.02", fontWeight: "700", letterSpacing: "-.038em", color: "#14352A", textAlign: "center" }}>
                        {v.invit_titre}
                      </h2>
                      <p style={{ margin: "0", fontSize: "18px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                        {v.invit_txt}
                      </p>
                      <div style={{ width: "380px", margin: "10px auto 0", display: "flex", flexDirection: "column", gap: "12px" }}>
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
              </div>
            </>
          ) : null}
          {" "}
      </div>
    </div>
    {v.bas ? <div className="bas-ombre" aria-hidden="true" /> : null}
    </div>
  )
}
