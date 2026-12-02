/* eslint-disable */
// @ts-nocheck
// Généré par scripts/refonte-clairiere/parcours-vers-jsx.mjs depuis l'atelier (I10-1-tel). Ne pas modifier à la main.
import type { ReactNode } from "react"

export default function SceneTel({ v, foret }: { v: any; foret: ReactNode }) {
  return (
    <div className="scene" data-etape={v.numero} data-rafale={v.rafale} data-fin={v.fin_scene} data-conv={v.conv_scene} data-bas={v.bas ? "oui" : "non"} data-ecran={v.ecran} data-offre={v.choix} style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#F4F1E8", fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif" }}>
    {foret}
    <div aria-hidden="true" style={{ position: "absolute", inset: "0", overflow: "hidden", pointerEvents: "none", zIndex: v.bas ? "0" : "4" }}>
      <span className="feuille" style={{ top: "52%", "--i": "0", "--l": "570" }}>
        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 2C18 7 19 15 12 22C5 15 6 7 12 2Z\" fill=\"#3F8259\"></path>" }} />
      </span>
      <span className="feuille" style={{ top: "38%", "--i": "1", "--l": "502" }}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 2C18 7 19 15 12 22C5 15 6 7 12 2Z\" fill=\"#6AA675\"></path>" }} />
      </span>
      <span className="feuille" style={{ top: "66%", "--i": "2", "--l": "540" }}>
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 2C18 7 19 15 12 22C5 15 6 7 12 2Z\" fill=\"#2B6345\"></path>" }} />
      </span>
      <span className="feuille" style={{ top: "47%", "--i": "3", "--l": "475" }}>
        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 2C18 7 19 15 12 22C5 15 6 7 12 2Z\" fill=\"#3F8259\"></path>" }} />
      </span>
      <span className="feuille" style={{ top: "58%", "--i": "4", "--l": "524" }}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 2C18 7 19 15 12 22C5 15 6 7 12 2Z\" fill=\"#6AA675\"></path>" }} />
      </span>
      <span className="feuille" style={{ top: "70%", "--i": "5", "--l": "490" }}>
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
                <div className="of-cartes" style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: "8px", boxSizing: "border-box", padding: "0 12px 10px" }}>
                  <article className="of-esc" data-o="gratuit" onClick={v.souffle} style={{ "--k": "0", "--rot": "0deg", "--puce": "#127A49", position: "relative", boxSizing: "border-box", height: "206px", padding: "12px 14px", display: "flex", flexDirection: "column", gap: "5px", borderRadius: "18px", overflow: "hidden", background: "#F6C445", color: "#14352A" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#14352A" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "18px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                        {"Gratuit"}
                      </span>
                      <span style={{ marginLeft: "auto", fontSize: "14.5px", fontWeight: "700", whiteSpace: "nowrap" }}>
                        {"0 €"}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{ flex: "none", fontSize: "44px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.045em" }}>
                        <span style={{ fontSize: "37px", letterSpacing: "-.05em", whiteSpace: "nowrap" }}>
                          <span role="img" aria-label="5" style={{ display: "inline-flex" }}>
                            <span className="of-r">
                              <span className="of-rc" style={{ "--n": "5", animationDelay: "300ms" }}>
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
                      </span>
                      <span style={{ fontSize: "14.5px", fontWeight: "700", lineHeight: "1.12" }}>
                        {"par semaine"}
                        <br />
                        {"et profitez de :"}
                      </span>
                    </div>
                    <ul className="of-puces" style={{ display: "flex", flexDirection: "column", gap: "1px", fontSize: "13px", lineHeight: "1.3" }}>
                      <li style={{ "--j": "0" }}>
                        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                        <span>
                          {"Vos formations préférées enregistrées"}
                        </span>
                      </li>
                      <li style={{ "--j": "1" }}>
                        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                        <span>
                          {"Un calendrier de vos échéances"}
                        </span>
                      </li>
                      <li style={{ "--j": "2" }}>
                        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                        <span>
                          {v.rappels_txt}
                        </span>
                      </li>
                    </ul>
                    <div style={{ marginTop: "auto" }}>
                      {v.hors_mur ? (
                        <>
                          <a className="of-b" href={v.lien_conversation} style={{ background: "#14352A", color: "#FFFEFA", height: "42px", fontSize: "15px" }}>
                            {"Continuer gratuitement"}
                          </a>
                        </>
                      ) : null}
                      {v.en_mur ? (
                        <>
                          <button type="button" className="of-b" onClick={v.pick_attendre} style={{ background: "#14352A", color: "#FFFEFA", height: "42px", fontSize: "15px" }}>
                            {"Rester en gratuit"}
                          </button>
                          {/* Édité à la main (ordre 2026-12-02-0910, point 4 ; Matteo 16250) : « Attendre samedi » n'était pas compris au test du 01/12. Nombre et jour lus par Machine.tsx (txt_rester_sous). */}
                          <span className="of-sous">{v.txt_rester_sous}</span>
                        </>
                      ) : null}
                      {v.en_visite ? (
                        <>
                          <button type="button" className="of-b" onClick={v.pick_retour} style={{ background: "#14352A", color: "#FFFEFA", height: "42px", fontSize: "15px" }}>
                            {"Continuer gratuitement"}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </article>
                  <article className="of-esc" data-o="mois" onClick={v.souffle} style={{ "--k": "1", "--rot": "0deg", "--puce": "#F6C445", position: "relative", boxSizing: "border-box", height: "206px", padding: "12px 14px", display: "flex", flexDirection: "column", gap: "5px", borderRadius: "18px", overflow: "hidden", background: "#127A49", color: "#FFFEFA" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#FFFEFA" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "18px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                        {"Premium"}
                      </span>
                      <span style={{ marginLeft: "auto", fontSize: "14.5px", fontWeight: "700", whiteSpace: "nowrap" }}>
                        {v.prix_mois}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{ flex: "none", fontSize: "44px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.045em" }}>
                        <span className="of-mot">
                          {"AUCUNE"}
                        </span>
                      </span>
                      <span style={{ fontSize: "14.5px", fontWeight: "700", lineHeight: "1.12" }}>
                        {"limite de questions par semaine"}
                        <span className="of-suite">
                          {" et profitez de :"}
                        </span>
                      </span>
                    </div>
                    <ul className="of-puces" style={{ display: "flex", flexDirection: "column", gap: "1px", fontSize: "13px", lineHeight: "1.3" }}>
                      <li style={{ "--j": "0" }}>
                        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                        <span>
                          {"Vos formations préférées enregistrées"}
                        </span>
                      </li>
                      <li style={{ "--j": "1" }}>
                        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                        <span>
                          {"Un calendrier de vos échéances"}
                        </span>
                      </li>
                      <li style={{ "--j": "2" }}>
                        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z\" fill=\"currentColor\"></path>" }} />
                        <span>
                          {v.rappels_txt}
                        </span>
                      </li>
                    </ul>
                    <div style={{ marginTop: "auto" }}>
                      <button type="button" className="of-b" onClick={v.pick_mois} style={{ background: "#FFFEFA", color: "#127A49", height: "42px", fontSize: "15px" }}>
                        {"Choisir au mois"}
                      </button>
                    </div>
                  </article>
                  {v.avec_parcoursup ? (
                    <>
                      <article className="of-esc" data-o="pack" onClick={v.souffle} style={{ "--k": "2", "--rot": "0deg", "--puce": "#F6C445", position: "relative", boxSizing: "border-box", height: "226px", padding: "12px 14px", display: "flex", flexDirection: "column", gap: "4px", borderRadius: "18px", overflow: "hidden", background: "#DF3A17", color: "#FFFEFA" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#FFFEFA" }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "18px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                            <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", flex: "none", width: "30px", height: "30px", borderRadius: "8px", background: "#FFFEFA", color: "#DF3A17" }}>
                              <svg viewBox="0 0 24 24" width="19" height="19" dangerouslySetInnerHTML={{ __html: "<path d=\"M7 7.5h10M7 12h10M7 16.5h6\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" fill=\"none\"></path><path d=\"M15.5 16.5l1.8 1.8 3.2-3.8\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path>" }} />
                            </span>
                            {"Pack Parcoursup"}
                          </span>
                          <span style={{ marginLeft: "auto", fontSize: "14.5px", fontWeight: "700", whiteSpace: "nowrap" }}>
                            {v.prix_parcoursup}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <span style={{ fontSize: "44px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.05em" }}>
                            <span role="img" aria-label="24h/24" style={{ display: "inline-flex" }}>
                              <span className="of-r">
                                <span className="of-rc" style={{ "--n": "2", animationDelay: "400ms" }}>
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
                                <span className="of-rc" style={{ "--n": "4", animationDelay: "490ms" }}>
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
                                <span className="of-rc" style={{ "--n": "2", animationDelay: "760ms" }}>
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
                                <span className="of-rc" style={{ "--n": "14", animationDelay: "850ms" }}>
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
                          </span>
                          <span style={{ fontSize: "14.5px", fontWeight: "700", lineHeight: "1.12" }}>
                            {"Claire disponible"}
                            <br />
                            {"à tout moment"}
                          </span>
                        </div>
                        <p style={{ margin: "0", fontSize: "13px", lineHeight: "1.28", fontWeight: "500" }}>
                          {"Ce pack vous donne accès à l'offre premium jusqu'au "}
                          <b>
                            {"9 septembre 2027"}
                          </b>
                          {" pour vous aider pendant toute la période Parcoursup"}
                        </p>
                        <div style={{ marginTop: "auto" }}>
                          <button type="button" className="of-b" onClick={v.pick_pack} style={{ background: "#F6C445", color: "#14352A", height: "42px", fontSize: "15px" }}>
                            {"Choisir le pack"}
                          </button>
                        </div>
                      </article>
                    </>
                  ) : null}
                  {v.avec_master ? (
                    <>
                      <article className="of-esc" data-o="pack" onClick={v.souffle} style={{ "--k": "2", "--rot": "0deg", "--puce": "#F6C445", position: "relative", boxSizing: "border-box", height: "226px", padding: "12px 14px", display: "flex", flexDirection: "column", gap: "4px", borderRadius: "18px", overflow: "hidden", background: "#5A37D6", color: "#FFFEFA" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#FFFEFA" }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "18px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                            <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", flex: "none", width: "30px", height: "30px", borderRadius: "8px", background: "#FFFEFA", color: "#5A37D6" }}>
                              <svg viewBox="0 0 24 24" width="19" height="19" dangerouslySetInnerHTML={{ __html: "<path d=\"M2.5 9.5L12 5l9.5 4.5L12 14z\" fill=\"currentColor\"></path><path d=\"M6.5 12.2v4.3c1.5 1.4 3.4 2 5.5 2s4-.6 5.5-2v-4.3\" stroke=\"currentColor\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"></path>" }} />
                            </span>
                            {"Pack Mon Master"}
                          </span>
                          <span style={{ marginLeft: "auto", fontSize: "14.5px", fontWeight: "700", whiteSpace: "nowrap" }}>
                            {v.prix_monmaster}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <span style={{ fontSize: "44px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.05em" }}>
                            <span role="img" aria-label="24h/24" style={{ display: "inline-flex" }}>
                              <span className="of-r">
                                <span className="of-rc" style={{ "--n": "2", animationDelay: "400ms" }}>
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
                                <span className="of-rc" style={{ "--n": "4", animationDelay: "490ms" }}>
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
                                <span className="of-rc" style={{ "--n": "2", animationDelay: "760ms" }}>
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
                                <span className="of-rc" style={{ "--n": "14", animationDelay: "850ms" }}>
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
                          </span>
                          <span style={{ fontSize: "14.5px", fontWeight: "700", lineHeight: "1.12" }}>
                            {"Claire disponible"}
                            <br />
                            {"à tout moment"}
                          </span>
                        </div>
                        {/* Édité à la main (ordre 2026-12-02-0910, Matteo 16290 relayé par Jarvis) : pack pas encore en vente, ni prix ni date à trou ; la phrase de la date part, la note reste. */}
                        {v.master_manque ? null : (
                        <p style={{ margin: "0", fontSize: "13px", lineHeight: "1.28", fontWeight: "500" }}>
                          {"Ce pack vous donne accès à l'offre premium jusqu'au "}
                          <b>
                            {v.date_monmaster ?? "[date]"}
                          </b>
                          {" pour vous aider pendant toute la période Mon Master"}
                        </p>
                        )}
                        <div style={{ marginTop: "auto" }}>
                          <button type="button" className="of-b" onClick={v.pick_pack} style={{ background: "#F6C445", color: "#14352A", height: "42px", fontSize: "15px" }}>
                            {"Choisir le pack"}
                          </button>
                        </div>
                      </article>
                    </>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
          {" "}
          <img src="/clairiere/lockup-clair.svg" alt="Clairière" style={{ position: "absolute", left: "50%", top: "22px", height: "26px", width: "113px", marginLeft: "-56px" }} />
          {" "}
          <div style={{ position: "absolute", left: "8px", top: "14px" }}>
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
              <div role="img" aria-label={`Étape ${v.numero} sur 4`} style={{ position: "absolute", left: "50%", top: "60px", width: "150px", marginLeft: "-75px", display: "flex", gap: "6px" }}>
                <span className="pas" />
                <span className="pas" />
                <span className="pas" />
                <span className="pas" />
              </div>
            </>
          ) : null}
          {" "}
          <main className="ecran" data-sortie={v.sortie} style={{ position: "absolute", left: "50%", top: "86px", width: "346px", marginLeft: "-173px" }}>
            {v.est_activation ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Paiement reçu"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Vous avez déjà Premium"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Ce lien a expiré"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Ce lien a déjà servi"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Résilier Premium"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"C'est fait"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {v.titre_code}
                  </h1>
                  {v.code_etat_on ? (
                    <>
                      <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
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
                        <div className="otp" data-phase={v.code_phase} style={{ width: "318px" }}>
                          <div className="otp-goo" aria-hidden="true" style={{ filter: "url(#cod-goo)" }}>
                            <span className="otp-case" style={{ "--x": "0px", "--milieu": "135px", width: "48px" }} />
                            <span className="otp-case" style={{ "--x": "54px", "--milieu": "135px", width: "48px" }} />
                            <span className="otp-case" style={{ "--x": "108px", "--milieu": "135px", width: "48px" }} />
                            <span className="otp-case" style={{ "--x": "162px", "--milieu": "135px", width: "48px" }} />
                            <span className="otp-case" style={{ "--x": "216px", "--milieu": "135px", width: "48px" }} />
                            <span className="otp-case" style={{ "--x": "270px", "--milieu": "135px", width: "48px" }} />
                            <span className="otp-capsule" />
                          </div>
                          <span className="otp-place" style={{ "--x": "0px", width: "48px" }}>
                            {v.c0 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c0}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <span className="otp-place" style={{ "--x": "54px", width: "48px" }}>
                            {v.c1 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c1}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <span className="otp-place" style={{ "--x": "108px", width: "48px" }}>
                            {v.c2 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c2}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <span className="otp-place" style={{ "--x": "162px", width: "48px" }}>
                            {v.c3 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c3}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <span className="otp-place" style={{ "--x": "216px", width: "48px" }}>
                            {v.c4 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c4}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <span className="otp-place" style={{ "--x": "270px", width: "48px" }}>
                            {v.c5 ? (
                              <>
                                <span className="otp-chiffre">
                                  {v.c5}
                                </span>
                              </>
                            ) : null}
                          </span>
                          <i className="otp-curseur cod-cur" data-pos={v.code_pos} style={{ left: "23px" }} />
                          <span className="otp-ok">
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                            {"Vérifié"}
                          </span>
                          <input className="otp-champ" value={v.code} onChange={v.saisie_code} inputMode="numeric" autoComplete="one-time-code" aria-label="Code à 6 chiffres" spellCheck="false" data-1p-ignore="true" data-lpignore="true" data-bwignore="true" data-form-type="other" />
                          <svg aria-hidden="true" style={{ position: "absolute", width: "0", height: "0", overflow: "hidden" }} dangerouslySetInnerHTML={{ __html: "<defs><filter id=\"cod-goo\" x=\"-20%\" y=\"-50%\" width=\"140%\" height=\"200%\" color-interpolation-filters=\"sRGB\"><feGaussianBlur in=\"SourceGraphic\" stdDeviation=\"2.2\"></feGaussianBlur><feColorMatrix type=\"matrix\" values=\"1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -12\"></feColorMatrix></filter></defs>" }} />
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Quelle est votre date de naissance ?"}
                  </h1>
                  <div className="entre" style={{ "--i": "2", display: "flex", justifyContent: "center", marginTop: "6px" }}>
                    <div className="otp" data-phase={v.phase}>
                      <div className="otp-goo" aria-hidden="true">
                        <span className="otp-case" style={{ "--x": "0px", "--milieu": "146px" }} />
                        <span className="otp-case" style={{ "--x": "40px", "--milieu": "146px" }} />
                        <span className="otp-case" style={{ "--x": "86px", "--milieu": "146px" }} />
                        <span className="otp-case" style={{ "--x": "126px", "--milieu": "146px" }} />
                        <span className="otp-case" style={{ "--x": "172px", "--milieu": "146px" }} />
                        <span className="otp-case" style={{ "--x": "212px", "--milieu": "146px" }} />
                        <span className="otp-case" style={{ "--x": "252px", "--milieu": "146px" }} />
                        <span className="otp-case" style={{ "--x": "292px", "--milieu": "146px" }} />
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
                      <span className="otp-place" style={{ "--x": "40px" }}>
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
                      <span className="otp-place" style={{ "--x": "86px" }}>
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
                      <span className="otp-place" style={{ "--x": "126px" }}>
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
                      <span className="otp-place" style={{ "--x": "172px" }}>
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
                      <span className="otp-place" style={{ "--x": "212px" }}>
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
                      <span className="otp-place" style={{ "--x": "252px" }}>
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
                      <span className="otp-place" style={{ "--x": "292px" }}>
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
                      <svg aria-hidden="true" style={{ position: "absolute", width: "0", height: "0", overflow: "hidden" }} dangerouslySetInnerHTML={{ __html: "<defs><filter id=\"otp-goo\" x=\"-20%\" y=\"-50%\" width=\"140%\" height=\"200%\" color-interpolation-filters=\"sRGB\"><feGaussianBlur in=\"SourceGraphic\" stdDeviation=\"2.2\"></feGaussianBlur><feColorMatrix type=\"matrix\" values=\"1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -12\"></feColorMatrix></filter></defs>" }} />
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Vous êtes en quelle classe ?"}
                  </h1>
                  <div className="ca-tout" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "7px", width: "346px", marginTop: "6px" }}>
                    <button type="button" className="of-esc ca" data-on={v.clo0} onClick={v.cl0} style={{ "--k": "0.0", "--rot": "-0.5deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M69.5 66.0 C69.9 63.2 70.1 60.4 70.1 60.4 L71.0 60.4 C71.1 60.4 71.3 63.2 71.7 66.0Z\" fill=\"#14352A\"></path><path d=\"M70.6 38.2 C76.1 46.2 75.6 58.5 70.6 61.8 C65.6 58.5 65.0 46.2 70.6 38.2Z\" fill=\"#1F5A3F\"></path><path d=\"M70.6 38.2 C65.0 46.2 65.6 58.5 70.6 61.8Z\" fill=\"#2F7A56\"></path><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M70.6 61.8 L70.6 40.5\"></path><path d=\"M70.6 57.6 Q69.0 56.5 67.7 54.9\"></path><path d=\"M70.6 57.6 Q72.2 56.5 73.5 54.9\"></path><path d=\"M70.6 51.7 Q68.7 50.5 67.1 48.9\"></path><path d=\"M70.6 51.7 Q72.5 50.5 74.1 48.9\"></path><path d=\"M70.6 45.7 Q69.3 44.5 68.2 42.9\"></path><path d=\"M70.6 45.7 Q71.9 44.5 72.9 42.9\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
                        {"Seconde"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo1} onClick={v.cl1} style={{ "--k": "0.35", "--rot": "0.4deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M53.4 66.0 C53.8 62.9 53.9 59.8 54.0 59.8 L54.9 59.8 C55.0 59.8 55.2 62.9 55.6 66.0Z\" fill=\"#14352A\"></path><path d=\"M54.5 35.1 C63.6 44.1 62.6 57.7 54.5 61.4 C46.3 57.7 45.4 44.1 54.5 35.1Z\" fill=\"#1F5A3F\"></path><path d=\"M54.5 35.1 C63.6 44.1 62.6 57.7 54.5 61.4Z\" fill=\"#2F7A56\"></path><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M54.5 61.4 L54.5 37.8\"></path><path d=\"M54.5 56.7 Q51.9 55.4 49.8 53.7\"></path><path d=\"M54.5 56.7 Q57.0 55.4 59.2 53.7\"></path><path d=\"M54.5 50.1 Q51.3 48.8 48.8 47.1\"></path><path d=\"M54.5 50.1 Q57.6 48.8 60.2 47.1\"></path><path d=\"M54.5 43.5 Q52.4 42.1 50.6 40.4\"></path><path d=\"M54.5 43.5 Q56.6 42.1 58.3 40.4\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M81.6 66.0 C81.9 63.9 82.1 61.8 82.2 61.8 L83.1 61.8 C83.2 61.8 83.4 63.9 83.8 66.0Z\" fill=\"#14352A\"></path><path d=\"M82.7 44.8 C88.9 51.0 88.2 60.3 82.7 62.8 C77.1 60.3 76.4 51.0 82.7 44.8Z\" fill=\"#1F5A3F\"></path><path d=\"M82.7 44.8 C76.4 51.0 77.1 60.3 82.7 62.8Z\" fill=\"#2F7A56\"></path><g stroke=\"#6AA675\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M82.7 62.8 L82.7 46.6\"></path><path d=\"M82.7 59.6 Q80.9 58.7 79.4 57.6\"></path><path d=\"M82.7 59.6 Q84.4 58.7 85.9 57.6\"></path><path d=\"M82.7 55.1 Q80.5 54.2 78.7 53.0\"></path><path d=\"M82.7 55.1 Q84.8 54.2 86.6 53.0\"></path><path d=\"M82.7 50.5 Q81.2 49.6 80.0 48.5\"></path><path d=\"M82.7 50.5 Q84.1 49.6 85.3 48.5\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
                        {"Première"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo2} onClick={v.cl2} style={{ "--k": "0.7", "--rot": "-0.3deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M48.7 66.0 C49.1 63.9 49.3 61.7 49.4 61.7 L50.4 61.7 C50.5 61.7 50.7 63.9 51.1 66.0Z\" fill=\"#14352A\"></path><path d=\"M49.9 49.4 L56.7 65.3 Q49.9 67.0 43.2 65.3Z\" fill=\"#1F5A3F\"></path><path d=\"M49.9 49.4 L56.7 65.3 Q53.3 66.1 49.9 66.1Z\" fill=\"#2F7A56\"></path><path d=\"M49.9 44.0 L55.1 57.7 Q49.9 59.0 44.7 57.7Z\" fill=\"#1F5A3F\"></path><path d=\"M49.9 44.0 L55.1 57.7 Q52.5 58.4 49.9 58.4Z\" fill=\"#2F7A56\"></path><path d=\"M49.9 38.5 L53.6 50.1 Q49.9 51.1 46.2 50.1Z\" fill=\"#1F5A3F\"></path><path d=\"M49.9 38.5 L53.6 50.1 Q51.8 50.6 49.9 50.6Z\" fill=\"#2F7A56\"></path><path d=\"M49.9 33.0 L52.1 42.5 Q49.9 43.1 47.7 42.5Z\" fill=\"#1F5A3F\"></path><path d=\"M49.9 33.0 L52.1 42.5 Q51.0 42.8 49.9 42.8Z\" fill=\"#2F7A56\"></path></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M92.2 66.0 C92.6 63.9 92.8 61.8 92.9 61.8 L93.9 61.8 C94.0 61.8 94.2 63.9 94.6 66.0Z\" fill=\"#14352A\"></path><path d=\"M93.4 49.6 L100.1 65.3 Q93.4 67.0 86.7 65.3Z\" fill=\"#1F5A3F\"></path><path d=\"M93.4 49.6 L86.7 65.3 Q90.1 66.1 93.4 66.1Z\" fill=\"#2F7A56\"></path><path d=\"M93.4 44.2 L98.6 57.8 Q93.4 59.1 88.2 57.8Z\" fill=\"#1F5A3F\"></path><path d=\"M93.4 44.2 L88.2 57.8 Q90.8 58.4 93.4 58.4Z\" fill=\"#2F7A56\"></path><path d=\"M93.4 38.7 L97.1 50.2 Q93.4 51.2 89.7 50.2Z\" fill=\"#1F5A3F\"></path><path d=\"M93.4 38.7 L89.7 50.2 Q91.6 50.7 93.4 50.7Z\" fill=\"#2F7A56\"></path><path d=\"M93.4 33.3 L95.6 42.7 Q93.4 43.3 91.2 42.7Z\" fill=\"#1F5A3F\"></path><path d=\"M93.4 33.3 L91.2 42.7 Q92.3 43.0 93.4 43.0Z\" fill=\"#2F7A56\"></path></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
                        {"Terminale"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo3} onClick={v.cl3} style={{ "--k": "1.05", "--rot": "-0.5deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc14c1\"><ellipse cx=\"69.4\" cy=\"48.2\" rx=\"9.0\" ry=\"9.6\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M42.4 66.0 C42.8 63.7 43.0 61.5 43.1 61.5 L44.1 61.5 C44.2 61.5 44.4 63.7 44.8 66.0Z\" fill=\"#0A4A2C\"></path><path d=\"M43.6 48.4 L50.8 65.2 Q43.6 67.1 36.4 65.2Z\" fill=\"#0B5733\"></path><path d=\"M43.6 48.4 L50.8 65.2 Q47.2 66.1 43.6 66.1Z\" fill=\"#0E6A3E\"></path><path d=\"M43.6 42.6 L49.2 57.2 Q43.6 58.6 38.0 57.2Z\" fill=\"#0B5733\"></path><path d=\"M43.6 42.6 L49.2 57.2 Q46.4 57.9 43.6 57.9Z\" fill=\"#0E6A3E\"></path><path d=\"M43.6 36.8 L47.5 49.1 Q43.6 50.2 39.7 49.1Z\" fill=\"#0B5733\"></path><path d=\"M43.6 36.8 L47.5 49.1 Q45.6 49.7 43.6 49.7Z\" fill=\"#0E6A3E\"></path><path d=\"M43.6 31.1 L45.9 41.1 Q43.6 41.7 41.3 41.1Z\" fill=\"#0B5733\"></path><path d=\"M43.6 31.1 L45.9 41.1 Q44.8 41.4 43.6 41.4Z\" fill=\"#0E6A3E\"></path></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M97.2 66.0 C97.6 63.2 97.8 60.4 97.9 60.4 L98.7 60.4 C98.8 60.4 99.0 63.2 99.4 66.0Z\" fill=\"#0A4A2C\"></path><path d=\"M98.3 37.8 C103.9 46.0 103.3 58.4 98.3 61.8 C93.3 58.4 92.7 46.0 98.3 37.8Z\" fill=\"#0B5733\"></path><path d=\"M98.3 37.8 C92.7 46.0 93.3 58.4 98.3 61.8Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M98.3 61.8 L98.3 40.2\"></path><path d=\"M98.3 57.5 Q96.7 56.3 95.4 54.8\"></path><path d=\"M98.3 57.5 Q99.9 56.3 101.2 54.8\"></path><path d=\"M98.3 51.5 Q96.4 50.3 94.8 48.7\"></path><path d=\"M98.3 51.5 Q100.2 50.3 101.8 48.7\"></path><path d=\"M98.3 45.4 Q97.0 44.2 95.9 42.7\"></path><path d=\"M98.3 45.4 Q99.6 44.2 100.7 42.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M68.2 66.0 C68.6 59.7 68.8 53.5 68.9 53.5 L69.9 53.5 C70.0 53.5 70.1 59.7 70.6 66.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"69.4\" cy=\"48.2\" rx=\"9.0\" ry=\"9.6\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#cc14c1)\"><ellipse cx=\"66.7\" cy=\"46.7\" rx=\"9.0\" ry=\"9.6\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M69.4 57.8 L69.4 42.7\"></path><path d=\"M69.4 54.7 Q72.2 54.0 75.0 51.5\"></path><path d=\"M69.4 52.2 Q66.2 51.5 63.1 49.0\"></path><path d=\"M69.4 50.3 Q72.1 49.6 74.8 47.1\"></path><path d=\"M69.4 48.4 Q66.9 47.6 64.3 45.2\"></path><path d=\"M69.4 46.3 Q71.0 45.5 72.6 43.1\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
                        {"BTS"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo4} onClick={v.cl4} style={{ "--k": "1.4", "--rot": "0.4deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc15c1\"><ellipse cx=\"67.8\" cy=\"38.9\" rx=\"13.8\" ry=\"14.6\"></ellipse></clipPath><clipPath id=\"cc15c2\"><ellipse cx=\"55.7\" cy=\"50.3\" rx=\"8.0\" ry=\"8.5\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M66.6 66.0 C67.0 56.4 67.2 46.9 67.3 46.9 L68.3 46.9 C68.4 46.9 68.6 56.4 69.0 66.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"67.8\" cy=\"38.9\" rx=\"13.8\" ry=\"14.6\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#cc15c1)\"><ellipse cx=\"63.7\" cy=\"36.5\" rx=\"13.8\" ry=\"14.6\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M67.8 53.5 L67.8 30.4\"></path><path d=\"M67.8 48.8 Q72.1 47.6 76.3 43.8\"></path><path d=\"M67.8 45.0 Q63.0 43.8 58.1 40.0\"></path><path d=\"M67.8 42.1 Q71.9 40.9 76.1 37.1\"></path><path d=\"M67.8 39.1 Q63.9 38.0 60.1 34.2\"></path><path d=\"M67.8 35.9 Q70.3 34.8 72.7 31.0\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M88.6 66.0 C89.0 63.5 89.2 61.0 89.3 61.0 L90.3 61.0 C90.4 61.0 90.6 63.5 91.0 66.0Z\" fill=\"#0A4A2C\"></path><path d=\"M89.8 46.6 L97.7 65.1 Q89.8 67.2 81.9 65.1Z\" fill=\"#0B5733\"></path><path d=\"M89.8 46.6 L81.9 65.1 Q85.9 66.2 89.8 66.2Z\" fill=\"#0E6A3E\"></path><path d=\"M89.8 40.3 L95.9 56.3 Q89.8 57.9 83.7 56.3Z\" fill=\"#0B5733\"></path><path d=\"M89.8 40.3 L83.7 56.3 Q86.7 57.1 89.8 57.1Z\" fill=\"#0E6A3E\"></path><path d=\"M89.8 33.9 L94.1 47.4 Q89.8 48.6 85.5 47.4Z\" fill=\"#0B5733\"></path><path d=\"M89.8 33.9 L85.5 47.4 Q87.6 48.0 89.8 48.0Z\" fill=\"#0E6A3E\"></path><path d=\"M89.8 27.5 L92.4 38.6 Q89.8 39.2 87.2 38.6Z\" fill=\"#0B5733\"></path><path d=\"M89.8 27.5 L87.2 38.6 Q88.5 38.9 89.8 38.9Z\" fill=\"#0E6A3E\"></path></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M54.5 66.0 C54.9 60.5 55.1 54.9 55.2 54.9 L56.2 54.9 C56.3 54.9 56.5 60.5 56.9 66.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"55.7\" cy=\"50.3\" rx=\"8.0\" ry=\"8.5\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#cc15c2)\"><ellipse cx=\"53.3\" cy=\"48.9\" rx=\"8.0\" ry=\"8.5\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M55.7 58.7 L55.7 45.3\"></path><path d=\"M55.7 56.0 Q58.2 55.3 60.6 53.1\"></path><path d=\"M55.7 53.8 Q52.9 53.1 50.1 50.9\"></path><path d=\"M55.7 52.1 Q58.1 51.4 60.5 49.2\"></path><path d=\"M55.7 50.4 Q53.4 49.8 51.2 47.5\"></path><path d=\"M55.7 48.6 Q57.1 47.9 58.6 45.7\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
                        {"BUT"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo5} onClick={v.cl5} style={{ "--k": "1.75", "--rot": "-0.3deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M46.1 66.0 C46.5 62.6 46.7 59.2 46.7 59.2 L47.6 59.2 C47.7 59.2 47.9 62.6 48.3 66.0Z\" fill=\"#0A4A2C\"></path><path d=\"M47.2 31.9 C54.0 41.7 53.3 56.8 47.2 60.9 C41.1 56.8 40.4 41.7 47.2 31.9Z\" fill=\"#0B5733\"></path><path d=\"M47.2 31.9 C54.0 41.7 53.3 56.8 47.2 60.9Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M47.2 60.9 L47.2 34.8\"></path><path d=\"M47.2 55.7 Q45.3 54.3 43.7 52.4\"></path><path d=\"M47.2 55.7 Q49.1 54.3 50.7 52.4\"></path><path d=\"M47.2 48.4 Q44.8 47.0 42.9 45.1\"></path><path d=\"M47.2 48.4 Q49.5 47.0 51.5 45.1\"></path><path d=\"M47.2 41.1 Q45.6 39.6 44.3 37.7\"></path><path d=\"M47.2 41.1 Q48.8 39.6 50.1 37.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M91.3 66.0 C91.7 63.1 91.8 60.2 91.9 60.2 L92.8 60.2 C92.9 60.2 93.1 63.1 93.5 66.0Z\" fill=\"#0A4A2C\"></path><path d=\"M92.4 36.8 C101.0 45.2 100.1 58.1 92.4 61.6 C84.7 58.1 83.8 45.2 92.4 36.8Z\" fill=\"#0B5733\"></path><path d=\"M92.4 36.8 C83.8 45.2 84.7 58.1 92.4 61.6Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M92.4 61.6 L92.4 39.3\"></path><path d=\"M92.4 57.2 Q89.9 56.0 87.9 54.4\"></path><path d=\"M92.4 57.2 Q94.8 56.0 96.8 54.4\"></path><path d=\"M92.4 50.9 Q89.4 49.7 87.0 48.1\"></path><path d=\"M92.4 50.9 Q95.3 49.7 97.8 48.1\"></path><path d=\"M92.4 44.7 Q90.4 43.4 88.8 41.8\"></path><path d=\"M92.4 44.7 Q94.4 43.4 96.0 41.8\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M67.7 66.0 C68.0 63.5 68.2 61.0 68.3 61.0 L69.2 61.0 C69.3 61.0 69.5 63.5 69.9 66.0Z\" fill=\"#0A4A2C\"></path><path d=\"M68.8 40.9 C76.1 48.1 75.4 59.2 68.8 62.2 C62.1 59.2 61.4 48.1 68.8 40.9Z\" fill=\"#0B5733\"></path><path d=\"M68.8 40.9 C61.4 48.1 62.1 59.2 68.8 62.2Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M68.8 62.2 L68.8 43.0\"></path><path d=\"M68.8 58.5 Q66.7 57.4 64.9 56.0\"></path><path d=\"M68.8 58.5 Q70.8 57.4 72.6 56.0\"></path><path d=\"M68.8 53.1 Q66.2 52.0 64.1 50.6\"></path><path d=\"M68.8 53.1 Q71.3 52.0 73.4 50.6\"></path><path d=\"M68.8 47.7 Q67.0 46.6 65.6 45.2\"></path><path d=\"M68.8 47.7 Q70.5 46.6 71.9 45.2\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
                        {"Prépa"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo6} onClick={v.cl6} style={{ "--k": "2.1", "--rot": "-0.5deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M45.3 66.0 C45.7 61.8 45.9 57.6 46.0 57.6 L46.9 57.6 C47.0 57.6 47.1 61.8 47.5 66.0Z\" fill=\"#8F1E07\"></path><path d=\"M46.4 23.9 C58.8 36.0 57.5 54.7 46.4 59.7 C35.3 54.7 34.0 36.0 46.4 23.9Z\" fill=\"#A92409\"></path><path d=\"M46.4 23.9 C58.8 36.0 57.5 54.7 46.4 59.7Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M46.4 59.7 L46.4 27.4\"></path><path d=\"M46.4 53.3 Q42.9 51.5 40.0 49.2\"></path><path d=\"M46.4 53.3 Q50.0 51.5 52.8 49.2\"></path><path d=\"M46.4 44.3 Q42.1 42.5 38.6 40.2\"></path><path d=\"M46.4 44.3 Q50.7 42.5 54.2 40.2\"></path><path d=\"M46.4 35.2 Q43.6 33.4 41.2 31.1\"></path><path d=\"M46.4 35.2 Q49.3 33.4 51.7 31.1\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M60.5 66.0 C60.9 61.9 61.1 57.7 61.1 57.7 L62.0 57.7 C62.1 57.7 62.3 61.9 62.7 66.0Z\" fill=\"#8F1E07\"></path><path d=\"M61.6 24.7 C73.7 36.6 72.5 54.9 61.6 59.8 C50.7 54.9 49.4 36.6 61.6 24.7Z\" fill=\"#A92409\"></path><path d=\"M61.6 24.7 C49.4 36.6 50.7 54.9 61.6 59.8Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M61.6 59.8 L61.6 28.2\"></path><path d=\"M61.6 53.6 Q58.1 51.8 55.3 49.5\"></path><path d=\"M61.6 53.6 Q65.0 51.8 67.9 49.5\"></path><path d=\"M61.6 44.7 Q57.4 42.9 53.9 40.7\"></path><path d=\"M61.6 44.7 Q65.8 42.9 69.2 40.7\"></path><path d=\"M61.6 35.8 Q58.8 34.1 56.5 31.8\"></path><path d=\"M61.6 35.8 Q64.4 34.1 66.7 31.8\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M101.2 66.0 C101.6 62.6 101.8 59.1 101.9 59.1 L102.8 59.1 C102.9 59.1 103.0 62.6 103.4 66.0Z\" fill=\"#8F1E07\"></path><path d=\"M102.3 31.6 C112.5 41.5 111.4 56.7 102.3 60.8 C93.3 56.7 92.2 41.5 102.3 31.6Z\" fill=\"#A92409\"></path><path d=\"M102.3 31.6 C92.2 41.5 93.3 56.7 102.3 60.8Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M102.3 60.8 L102.3 34.5\"></path><path d=\"M102.3 55.7 Q99.5 54.2 97.1 52.3\"></path><path d=\"M102.3 55.7 Q105.2 54.2 107.6 52.3\"></path><path d=\"M102.3 48.3 Q98.8 46.8 96.0 44.9\"></path><path d=\"M102.3 48.3 Q105.8 46.8 108.7 44.9\"></path><path d=\"M102.3 40.9 Q100.0 39.4 98.1 37.5\"></path><path d=\"M102.3 40.9 Q104.7 39.4 106.6 37.5\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M76.2 66.0 C76.6 63.3 76.8 60.7 76.8 60.7 L77.7 60.7 C77.8 60.7 78.0 63.3 78.4 66.0Z\" fill=\"#8F1E07\"></path><path d=\"M77.3 39.5 C82.6 47.1 82.0 58.9 77.3 62.0 C72.5 58.9 72.0 47.1 77.3 39.5Z\" fill=\"#A92409\"></path><path d=\"M77.3 39.5 C72.0 47.1 72.5 58.9 77.3 62.0Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M77.3 62.0 L77.3 41.7\"></path><path d=\"M77.3 58.0 Q75.8 56.9 74.6 55.4\"></path><path d=\"M77.3 58.0 Q78.8 56.9 80.0 55.4\"></path><path d=\"M77.3 52.3 Q75.5 51.2 74.0 49.7\"></path><path d=\"M77.3 52.3 Q79.1 51.2 80.6 49.7\"></path><path d=\"M77.3 46.6 Q76.1 45.5 75.1 44.0\"></path><path d=\"M77.3 46.6 Q78.5 45.5 79.5 44.0\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
                        {"Licence 1"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo7} onClick={v.cl7} style={{ "--k": "2.45", "--rot": "0.4deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc18c1\"><ellipse cx=\"95.8\" cy=\"36.2\" rx=\"15.1\" ry=\"16.1\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M59.9 66.0 C60.3 61.3 60.5 56.6 60.6 56.6 L61.5 56.6 C61.6 56.6 61.8 61.3 62.1 66.0Z\" fill=\"#8F1E07\"></path><path d=\"M61.0 19.0 C70.4 32.6 69.4 53.4 61.0 59.0 C52.7 53.4 51.7 32.6 61.0 19.0Z\" fill=\"#A92409\"></path><path d=\"M61.0 19.0 C51.7 32.6 52.7 53.4 61.0 59.0Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M61.0 59.0 L61.0 23.0\"></path><path d=\"M61.0 51.9 Q58.4 49.9 56.2 47.3\"></path><path d=\"M61.0 51.9 Q63.7 49.9 65.9 47.3\"></path><path d=\"M61.0 41.8 Q57.8 39.8 55.2 37.2\"></path><path d=\"M61.0 41.8 Q64.3 39.8 66.9 37.2\"></path><path d=\"M61.0 31.7 Q58.9 29.7 57.1 27.1\"></path><path d=\"M61.0 31.7 Q63.2 29.7 65.0 27.1\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M94.6 66.0 C95.0 55.5 95.2 45.0 95.3 45.0 L96.3 45.0 C96.4 45.0 96.6 55.5 97.0 66.0Z\" fill=\"#8F1E07\"></path><ellipse cx=\"95.8\" cy=\"36.2\" rx=\"15.1\" ry=\"16.1\" fill=\"#A92409\"></ellipse><g clip-path=\"url(#cc18c1)\"><ellipse cx=\"91.2\" cy=\"33.6\" rx=\"15.1\" ry=\"16.1\" fill=\"#C22E10\"></ellipse></g><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M95.8 52.2 L95.8 26.9\"></path><path d=\"M95.8 47.1 Q100.5 45.8 105.2 41.6\"></path><path d=\"M95.8 42.9 Q90.5 41.6 85.2 37.5\"></path><path d=\"M95.8 39.7 Q100.3 38.4 104.9 34.2\"></path><path d=\"M95.8 36.5 Q91.6 35.2 87.3 31.0\"></path><path d=\"M95.8 33.0 Q98.5 31.7 101.2 27.5\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M41.7 66.0 C42.1 61.9 42.3 57.8 42.4 57.8 L43.3 57.8 C43.4 57.8 43.5 61.9 43.9 66.0Z\" fill=\"#8F1E07\"></path><path d=\"M42.8 25.1 C54.9 36.9 53.6 55.0 42.8 59.9 C32.1 55.0 30.8 36.9 42.8 25.1Z\" fill=\"#A92409\"></path><path d=\"M42.8 25.1 C54.9 36.9 53.6 55.0 42.8 59.9Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M42.8 59.9 L42.8 28.6\"></path><path d=\"M42.8 53.7 Q39.4 52.0 36.6 49.7\"></path><path d=\"M42.8 53.7 Q46.3 52.0 49.0 49.7\"></path><path d=\"M42.8 44.9 Q38.7 43.2 35.3 40.9\"></path><path d=\"M42.8 44.9 Q47.0 43.2 50.4 40.9\"></path><path d=\"M42.8 36.1 Q40.0 34.4 37.8 32.1\"></path><path d=\"M42.8 36.1 Q45.6 34.4 47.9 32.1\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M77.0 66.0 C77.3 62.7 77.5 59.4 77.6 59.4 L78.5 59.4 C78.6 59.4 78.8 62.7 79.2 66.0Z\" fill=\"#8F1E07\"></path><path d=\"M78.1 32.8 C87.8 42.4 86.8 57.1 78.1 61.0 C69.3 57.1 68.3 42.4 78.1 32.8Z\" fill=\"#A92409\"></path><path d=\"M78.1 32.8 C68.3 42.4 69.3 57.1 78.1 61.0Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M78.1 61.0 L78.1 35.6\"></path><path d=\"M78.1 56.0 Q75.3 54.6 73.0 52.8\"></path><path d=\"M78.1 56.0 Q80.8 54.6 83.1 52.8\"></path><path d=\"M78.1 48.9 Q74.7 47.5 71.9 45.6\"></path><path d=\"M78.1 48.9 Q81.4 47.5 84.2 45.6\"></path><path d=\"M78.1 41.7 Q75.8 40.3 73.9 38.5\"></path><path d=\"M78.1 41.7 Q80.3 40.3 82.2 38.5\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
                        {"Licence 2"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo8} onClick={v.cl8} style={{ "--k": "2.8", "--rot": "-0.3deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc19c1\"><ellipse cx=\"45.9\" cy=\"36.6\" rx=\"14.9\" ry=\"15.8\"></ellipse></clipPath><clipPath id=\"cc19c2\"><ellipse cx=\"73.3\" cy=\"39.3\" rx=\"13.6\" ry=\"14.4\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M44.7 66.0 C45.2 55.6 45.4 45.3 45.5 45.3 L46.4 45.3 C46.5 45.3 46.7 55.6 47.1 66.0Z\" fill=\"#8F1E07\"></path><ellipse cx=\"45.9\" cy=\"36.6\" rx=\"14.9\" ry=\"15.8\" fill=\"#A92409\"></ellipse><g clip-path=\"url(#cc19c1)\"><ellipse cx=\"50.4\" cy=\"34.0\" rx=\"14.9\" ry=\"15.8\" fill=\"#C22E10\"></ellipse></g><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M45.9 52.4 L45.9 27.4\"></path><path d=\"M45.9 47.3 Q50.6 46.1 55.2 42.0\"></path><path d=\"M45.9 43.2 Q40.7 42.0 35.5 37.8\"></path><path d=\"M45.9 40.1 Q50.4 38.8 54.9 34.7\"></path><path d=\"M45.9 36.9 Q41.8 35.6 37.6 31.5\"></path><path d=\"M45.9 33.4 Q48.6 32.1 51.3 28.0\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M102.5 66.0 C102.9 61.5 103.1 57.0 103.1 57.0 L104.0 57.0 C104.1 57.0 104.3 61.5 104.7 66.0Z\" fill=\"#8F1E07\"></path><path d=\"M103.6 21.0 C116.8 34.0 115.4 53.9 103.6 59.2 C91.7 53.9 90.3 34.0 103.6 21.0Z\" fill=\"#A92409\"></path><path d=\"M103.6 21.0 C90.3 34.0 91.7 53.9 103.6 59.2Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M103.6 59.2 L103.6 24.8\"></path><path d=\"M103.6 52.5 Q99.8 50.6 96.7 48.1\"></path><path d=\"M103.6 52.5 Q107.3 50.6 110.4 48.1\"></path><path d=\"M103.6 42.8 Q99.0 40.9 95.3 38.4\"></path><path d=\"M103.6 42.8 Q108.2 40.9 111.9 38.4\"></path><path d=\"M103.6 33.1 Q100.5 31.2 98.0 28.7\"></path><path d=\"M103.6 33.1 Q106.7 31.2 109.2 28.7\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M72.1 66.0 C72.5 56.6 72.7 47.2 72.8 47.2 L73.8 47.2 C73.9 47.2 74.1 56.6 74.5 66.0Z\" fill=\"#8F1E07\"></path><ellipse cx=\"73.3\" cy=\"39.3\" rx=\"13.6\" ry=\"14.4\" fill=\"#A92409\"></ellipse><g clip-path=\"url(#cc19c2)\"><ellipse cx=\"69.2\" cy=\"37.0\" rx=\"13.6\" ry=\"14.4\" fill=\"#C22E10\"></ellipse></g><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M73.3 53.7 L73.3 30.9\"></path><path d=\"M73.3 49.1 Q77.5 47.9 81.7 44.2\"></path><path d=\"M73.3 45.3 Q68.6 44.2 63.8 40.4\"></path><path d=\"M73.3 42.4 Q77.4 41.3 81.5 37.6\"></path><path d=\"M73.3 39.6 Q69.5 38.4 65.7 34.7\"></path><path d=\"M73.3 36.4 Q75.8 35.3 78.2 31.5\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M57.5 66.0 C57.9 62.3 58.1 58.7 58.2 58.7 L59.1 58.7 C59.1 58.7 59.3 62.3 59.7 66.0Z\" fill=\"#8F1E07\"></path><path d=\"M58.6 29.3 C69.4 39.9 68.3 56.1 58.6 60.5 C49.0 56.1 47.8 39.9 58.6 29.3Z\" fill=\"#A92409\"></path><path d=\"M58.6 29.3 C47.8 39.9 49.0 56.1 58.6 60.5Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M58.6 60.5 L58.6 32.5\"></path><path d=\"M58.6 55.0 Q55.6 53.4 53.0 51.4\"></path><path d=\"M58.6 55.0 Q61.7 53.4 64.2 51.4\"></path><path d=\"M58.6 47.1 Q54.9 45.5 51.8 43.5\"></path><path d=\"M58.6 47.1 Q62.3 45.5 65.4 43.5\"></path><path d=\"M58.6 39.2 Q56.1 37.7 54.1 35.6\"></path><path d=\"M58.6 39.2 Q61.1 37.7 63.2 35.6\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M83.6 66.0 C84.0 62.5 84.1 59.0 84.2 59.0 L85.1 59.0 C85.2 59.0 85.4 62.5 85.8 66.0Z\" fill=\"#8F1E07\"></path><path d=\"M84.7 30.8 C95.0 41.0 93.9 56.5 84.7 60.7 C75.4 56.5 74.3 41.0 84.7 30.8Z\" fill=\"#A92409\"></path><path d=\"M84.7 30.8 C74.3 41.0 75.4 56.5 84.7 60.7Z\" fill=\"#C22E10\"></path><g stroke=\"#F0795C\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M84.7 60.7 L84.7 33.8\"></path><path d=\"M84.7 55.4 Q81.7 53.9 79.3 52.0\"></path><path d=\"M84.7 55.4 Q87.6 53.9 90.0 52.0\"></path><path d=\"M84.7 47.9 Q81.1 46.4 78.1 44.4\"></path><path d=\"M84.7 47.9 Q88.2 46.4 91.2 44.4\"></path><path d=\"M84.7 40.3 Q82.3 38.8 80.3 36.8\"></path><path d=\"M84.7 40.3 Q87.1 38.8 89.0 36.8\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
                        {"Licence 3"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo9} onClick={v.cl9} style={{ "--k": "3.15", "--rot": "-0.5deg", "--puce": "#FFFEFA", background: "#5A37D6", color: "#FFFEFA", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc20c1\"><ellipse cx=\"56.5\" cy=\"37.6\" rx=\"14.4\" ry=\"15.3\"></ellipse></clipPath><clipPath id=\"cc20c2\"><ellipse cx=\"82.7\" cy=\"41.1\" rx=\"12.7\" ry=\"13.4\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M46.7 66.0 C47.1 63.1 47.3 60.2 47.4 60.2 L48.3 60.2 C48.4 60.2 48.6 63.1 49.1 66.0Z\" fill=\"#321A80\"></path><path d=\"M47.9 43.5 L57.0 65.0 Q47.9 67.4 38.7 65.0Z\" fill=\"#3D2098\"></path><path d=\"M47.9 43.5 L57.0 65.0 Q52.5 66.2 47.9 66.2Z\" fill=\"#4A2AB6\"></path><path d=\"M47.9 36.0 L55.0 54.7 Q47.9 56.5 40.7 54.7Z\" fill=\"#3D2098\"></path><path d=\"M47.9 36.0 L55.0 54.7 Q51.4 55.6 47.9 55.6Z\" fill=\"#4A2AB6\"></path><path d=\"M47.9 28.6 L52.9 44.4 Q47.9 45.7 42.8 44.4Z\" fill=\"#3D2098\"></path><path d=\"M47.9 28.6 L52.9 44.4 Q50.4 45.0 47.9 45.0Z\" fill=\"#4A2AB6\"></path><path d=\"M47.9 21.2 L50.9 34.1 Q47.9 34.9 44.9 34.1Z\" fill=\"#3D2098\"></path><path d=\"M47.9 21.2 L50.9 34.1 Q49.4 34.5 47.9 34.5Z\" fill=\"#4A2AB6\"></path></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M55.3 66.0 C55.7 56.0 55.9 46.0 56.0 46.0 L57.0 46.0 C57.1 46.0 57.3 56.0 57.7 66.0Z\" fill=\"#321A80\"></path><ellipse cx=\"56.5\" cy=\"37.6\" rx=\"14.4\" ry=\"15.3\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#cc20c1)\"><ellipse cx=\"52.2\" cy=\"35.2\" rx=\"14.4\" ry=\"15.3\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M56.5 52.9 L56.5 28.8\"></path><path d=\"M56.5 48.0 Q61.0 46.8 65.4 42.8\"></path><path d=\"M56.5 44.0 Q51.5 42.8 46.4 38.9\"></path><path d=\"M56.5 41.0 Q60.8 39.8 65.1 35.8\"></path><path d=\"M56.5 37.9 Q52.5 36.7 48.4 32.8\"></path><path d=\"M56.5 34.6 Q59.1 33.4 61.7 29.4\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M74.5 66.0 C75.0 63.3 75.2 60.5 75.3 60.5 L76.2 60.5 C76.3 60.5 76.5 63.3 76.9 66.0Z\" fill=\"#321A80\"></path><path d=\"M75.7 44.8 L84.4 65.1 Q75.7 67.3 67.1 65.1Z\" fill=\"#3D2098\"></path><path d=\"M75.7 44.8 L67.1 65.1 Q71.4 66.2 75.7 66.2Z\" fill=\"#4A2AB6\"></path><path d=\"M75.7 37.8 L82.4 55.4 Q75.7 57.1 69.0 55.4Z\" fill=\"#3D2098\"></path><path d=\"M75.7 37.8 L69.0 55.4 Q72.4 56.2 75.7 56.2Z\" fill=\"#4A2AB6\"></path><path d=\"M75.7 30.8 L80.5 45.6 Q75.7 46.9 71.0 45.6Z\" fill=\"#3D2098\"></path><path d=\"M75.7 30.8 L71.0 45.6 Q73.4 46.3 75.7 46.3Z\" fill=\"#4A2AB6\"></path><path d=\"M75.7 23.8 L78.6 35.9 Q75.7 36.7 72.9 35.9Z\" fill=\"#3D2098\"></path><path d=\"M75.7 23.8 L72.9 35.9 Q74.3 36.3 75.7 36.3Z\" fill=\"#4A2AB6\"></path></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M81.5 66.0 C81.9 57.2 82.1 48.4 82.2 48.4 L83.2 48.4 C83.3 48.4 83.5 57.2 83.9 66.0Z\" fill=\"#321A80\"></path><ellipse cx=\"82.7\" cy=\"41.1\" rx=\"12.7\" ry=\"13.4\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#cc20c2)\"><ellipse cx=\"78.9\" cy=\"38.9\" rx=\"12.7\" ry=\"13.4\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M82.7 54.5 L82.7 33.3\"></path><path d=\"M82.7 50.2 Q86.6 49.1 90.5 45.6\"></path><path d=\"M82.7 46.7 Q78.3 45.6 73.8 42.1\"></path><path d=\"M82.7 44.0 Q86.5 42.9 90.3 39.5\"></path><path d=\"M82.7 41.3 Q79.1 40.3 75.6 36.8\"></path><path d=\"M82.7 38.4 Q85.0 37.3 87.2 33.8\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M96.3 66.0 C96.7 62.4 96.9 58.7 97.0 58.7 L97.8 58.7 C97.9 58.7 98.1 62.4 98.5 66.0Z\" fill=\"#321A80\"></path><path d=\"M97.4 29.7 C104.7 40.2 103.9 56.2 97.4 60.5 C90.9 56.2 90.2 40.2 97.4 29.7Z\" fill=\"#3D2098\"></path><path d=\"M97.4 29.7 C90.2 40.2 90.9 56.2 97.4 60.5Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M97.4 60.5 L97.4 32.7\"></path><path d=\"M97.4 55.1 Q95.4 53.5 93.7 51.5\"></path><path d=\"M97.4 55.1 Q99.5 53.5 101.1 51.5\"></path><path d=\"M97.4 47.3 Q94.9 45.7 92.9 43.7\"></path><path d=\"M97.4 47.3 Q99.9 45.7 102.0 43.7\"></path><path d=\"M97.4 39.5 Q95.7 37.9 94.4 35.9\"></path><path d=\"M97.4 39.5 Q99.1 37.9 100.5 35.9\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
                        {"Master 1"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo10} onClick={v.cl10} style={{ "--k": "3.5", "--rot": "0.4deg", "--puce": "#FFFEFA", background: "#5A37D6", color: "#FFFEFA", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M86.0 66.0 C86.4 62.8 86.6 59.6 86.7 59.6 L87.6 59.6 C87.7 59.6 87.9 62.8 88.4 66.0Z\" fill=\"#321A80\"></path><path d=\"M87.2 41.3 L97.2 64.9 Q87.2 67.5 77.1 64.9Z\" fill=\"#3D2098\"></path><path d=\"M87.2 41.3 L77.1 64.9 Q82.1 66.2 87.2 66.2Z\" fill=\"#4A2AB6\"></path><path d=\"M87.2 33.2 L95.0 53.6 Q87.2 55.6 79.4 53.6Z\" fill=\"#3D2098\"></path><path d=\"M87.2 33.2 L79.4 53.6 Q83.3 54.6 87.2 54.6Z\" fill=\"#4A2AB6\"></path><path d=\"M87.2 25.1 L92.7 42.3 Q87.2 43.8 81.6 42.3Z\" fill=\"#3D2098\"></path><path d=\"M87.2 25.1 L81.6 42.3 Q84.4 43.1 87.2 43.1Z\" fill=\"#4A2AB6\"></path><path d=\"M87.2 16.9 L90.4 31.1 Q87.2 31.9 83.9 31.1Z\" fill=\"#3D2098\"></path><path d=\"M87.2 16.9 L83.9 31.1 Q85.5 31.5 87.2 31.5Z\" fill=\"#4A2AB6\"></path></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M103.8 66.0 C104.2 61.3 104.4 56.7 104.5 56.7 L105.3 56.7 C105.4 56.7 105.6 61.3 106.0 66.0Z\" fill=\"#321A80\"></path><path d=\"M104.9 19.3 C114.2 32.8 113.2 53.5 104.9 59.0 C96.6 53.5 95.6 32.8 104.9 19.3Z\" fill=\"#3D2098\"></path><path d=\"M104.9 19.3 C95.6 32.8 96.6 53.5 104.9 59.0Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M104.9 59.0 L104.9 23.3\"></path><path d=\"M104.9 52.0 Q102.3 50.0 100.1 47.4\"></path><path d=\"M104.9 52.0 Q107.5 50.0 109.7 47.4\"></path><path d=\"M104.9 41.9 Q101.7 40.0 99.1 37.4\"></path><path d=\"M104.9 41.9 Q108.1 40.0 110.7 37.4\"></path><path d=\"M104.9 31.9 Q102.7 29.9 101.0 27.4\"></path><path d=\"M104.9 31.9 Q107.1 29.9 108.8 27.4\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M39.8 66.0 C40.2 61.3 40.4 56.7 40.5 56.7 L41.3 56.7 C41.4 56.7 41.6 61.3 42.0 66.0Z\" fill=\"#321A80\"></path><path d=\"M40.9 19.4 C54.6 32.9 53.2 53.5 40.9 59.0 C28.6 53.5 27.2 32.9 40.9 19.4Z\" fill=\"#3D2098\"></path><path d=\"M40.9 19.4 C54.6 32.9 53.2 53.5 40.9 59.0Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M40.9 59.0 L40.9 23.4\"></path><path d=\"M40.9 52.0 Q37.0 50.0 33.8 47.5\"></path><path d=\"M40.9 52.0 Q44.8 50.0 48.0 47.5\"></path><path d=\"M40.9 42.0 Q36.2 40.0 32.3 37.5\"></path><path d=\"M40.9 42.0 Q45.6 40.0 49.5 37.5\"></path><path d=\"M40.9 32.0 Q37.7 30.0 35.1 27.4\"></path><path d=\"M40.9 32.0 Q44.1 30.0 46.7 27.4\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M67.7 66.0 C68.1 63.3 68.3 60.5 68.4 60.5 L69.4 60.5 C69.5 60.5 69.7 63.3 70.1 66.0Z\" fill=\"#321A80\"></path><path d=\"M68.9 44.7 L77.6 65.0 Q68.9 67.3 60.2 65.0Z\" fill=\"#3D2098\"></path><path d=\"M68.9 44.7 L60.2 65.0 Q64.6 66.2 68.9 66.2Z\" fill=\"#4A2AB6\"></path><path d=\"M68.9 37.7 L75.6 55.3 Q68.9 57.1 62.2 55.3Z\" fill=\"#3D2098\"></path><path d=\"M68.9 37.7 L62.2 55.3 Q65.5 56.2 68.9 56.2Z\" fill=\"#4A2AB6\"></path><path d=\"M68.9 30.7 L73.7 45.6 Q68.9 46.8 64.1 45.6Z\" fill=\"#3D2098\"></path><path d=\"M68.9 30.7 L64.1 45.6 Q66.5 46.2 68.9 46.2Z\" fill=\"#4A2AB6\"></path><path d=\"M68.9 23.7 L71.7 35.9 Q68.9 36.6 66.1 35.9Z\" fill=\"#3D2098\"></path><path d=\"M68.9 23.7 L66.1 35.9 Q67.5 36.2 68.9 36.2Z\" fill=\"#4A2AB6\"></path></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M53.8 66.0 C54.1 62.5 54.3 59.0 54.4 59.0 L55.3 59.0 C55.4 59.0 55.6 62.5 56.0 66.0Z\" fill=\"#321A80\"></path><path d=\"M54.9 30.8 C61.9 41.0 61.1 56.5 54.9 60.7 C48.6 56.5 47.8 41.0 54.9 30.8Z\" fill=\"#3D2098\"></path><path d=\"M54.9 30.8 C61.9 41.0 61.1 56.5 54.9 60.7Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M54.9 60.7 L54.9 33.8\"></path><path d=\"M54.9 55.4 Q52.9 53.9 51.2 52.0\"></path><path d=\"M54.9 55.4 Q56.8 53.9 58.5 52.0\"></path><path d=\"M54.9 47.9 Q52.4 46.4 50.4 44.4\"></path><path d=\"M54.9 47.9 Q57.3 46.4 59.3 44.4\"></path><path d=\"M54.9 40.3 Q53.2 38.8 51.9 36.9\"></path><path d=\"M54.9 40.3 Q56.5 38.8 57.8 36.9\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 5\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.2s; animation-delay: -3.5s\"><path d=\"M79.4 66.0 C79.8 63.0 80.0 59.9 80.1 59.9 L80.9 59.9 C81.0 59.9 81.2 63.0 81.6 66.0Z\" fill=\"#321A80\"></path><path d=\"M80.5 35.7 C86.5 44.4 85.9 57.8 80.5 61.4 C75.1 57.8 74.4 44.4 80.5 35.7Z\" fill=\"#3D2098\"></path><path d=\"M80.5 35.7 C74.4 44.4 75.1 57.8 80.5 61.4Z\" fill=\"#4A2AB6\"></path><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M80.5 61.4 L80.5 38.2\"></path><path d=\"M80.5 56.9 Q78.8 55.6 77.4 53.9\"></path><path d=\"M80.5 56.9 Q82.2 55.6 83.6 53.9\"></path><path d=\"M80.5 50.4 Q78.4 49.1 76.7 47.4\"></path><path d=\"M80.5 50.4 Q82.6 49.1 84.3 47.4\"></path><path d=\"M80.5 43.8 Q79.1 42.5 77.9 40.9\"></path><path d=\"M80.5 43.8 Q81.9 42.5 83.0 40.9\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
                        {"Master 2"}
                      </span>
                      <span className="ca-coche">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                      </span>
                    </button>
                    <button type="button" className="of-esc ca" data-on={v.clo11} onClick={v.cl11} style={{ "--k": "3.85", "--rot": "-0.3deg", "--puce": "#FFFEFA", background: "#5A37D6", color: "#FFFEFA", height: "104px", width: "100%" }}>
                      <span className="ca-bois of-bois" style={{ height: "66px" }}>
                        <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 66" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"cc22c1\"><ellipse cx=\"99.4\" cy=\"31.6\" rx=\"17.5\" ry=\"18.5\"></ellipse></clipPath><clipPath id=\"cc22c2\"><ellipse cx=\"74.2\" cy=\"38.6\" rx=\"13.9\" ry=\"14.8\"></ellipse></clipPath><clipPath id=\"cc22c3\"><ellipse cx=\"55.6\" cy=\"43.6\" rx=\"11.4\" ry=\"12.1\"></ellipse></clipPath></defs><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M98.1 66.0 C98.6 53.9 98.8 41.8 98.9 41.8 L100.0 41.8 C100.1 41.8 100.3 53.9 100.8 66.0Z\" fill=\"#321A80\"></path><ellipse cx=\"99.4\" cy=\"31.6\" rx=\"17.5\" ry=\"18.5\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#cc22c1)\"><ellipse cx=\"94.2\" cy=\"28.6\" rx=\"17.5\" ry=\"18.5\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M99.4 50.1 L99.4 20.8\"></path><path d=\"M99.4 44.2 Q104.9 42.7 110.3 37.9\"></path><path d=\"M99.4 39.3 Q93.3 37.9 87.2 33.0\"></path><path d=\"M99.4 35.6 Q104.7 34.2 109.9 29.3\"></path><path d=\"M99.4 31.9 Q94.5 30.5 89.7 25.6\"></path><path d=\"M99.4 27.9 Q102.6 26.4 105.7 21.6\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M73.0 66.0 C73.4 56.3 73.6 46.7 73.7 46.7 L74.7 46.7 C74.8 46.7 75.0 56.3 75.4 66.0Z\" fill=\"#321A80\"></path><ellipse cx=\"74.2\" cy=\"38.6\" rx=\"13.9\" ry=\"14.8\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#cc22c2)\"><ellipse cx=\"70.0\" cy=\"36.2\" rx=\"13.9\" ry=\"14.8\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M74.2 53.3 L74.2 30.0\"></path><path d=\"M74.2 48.6 Q78.5 47.4 82.8 43.6\"></path><path d=\"M74.2 44.8 Q69.3 43.6 64.4 39.8\"></path><path d=\"M74.2 41.8 Q78.4 40.6 82.5 36.8\"></path><path d=\"M74.2 38.9 Q70.3 37.7 66.4 33.9\"></path><path d=\"M74.2 35.6 Q76.7 34.4 79.2 30.6\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M54.4 66.0 C54.8 58.1 55.0 50.2 55.1 50.2 L56.1 50.2 C56.2 50.2 56.4 58.1 56.8 66.0Z\" fill=\"#321A80\"></path><ellipse cx=\"55.6\" cy=\"43.6\" rx=\"11.4\" ry=\"12.1\" fill=\"#3D2098\"></ellipse><g clip-path=\"url(#cc22c3)\"><ellipse cx=\"52.2\" cy=\"41.6\" rx=\"11.4\" ry=\"12.1\" fill=\"#4A2AB6\"></ellipse></g><g stroke=\"#8E74EE\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M55.6 55.6 L55.6 36.6\"></path><path d=\"M55.6 51.8 Q59.1 50.8 62.6 47.7\"></path><path d=\"M55.6 48.6 Q51.6 47.7 47.6 44.5\"></path><path d=\"M55.6 46.2 Q59.0 45.3 62.4 42.1\"></path><path d=\"M55.6 43.8 Q52.4 42.8 49.2 39.7\"></path><path d=\"M55.6 41.1 Q57.6 40.2 59.7 37.0\"></path></g></g></g>" }} />
                      </span>
                      <span className="ca-nom" style={{ fontSize: "16px" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {v.titre_filiere}
                  </h1>
                  {v.est_lyc ? (
                    <>
                      <div className="ca-tout" style={{ display: "flex", flexDirection: "column", gap: "10px", width: "346px" }}>
                        {v.vx0 ? (
                          <>
                            <button type="button" className="of-esc ca" data-on={v.vo0} onClick={v.vp0} style={{ "--k": "0", "--rot": "0deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "124px", width: "100%" }}>
                              <span className="ca-ill" style={{ width: "88px", height: "88px" }}>
                                <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<path d=\"M50 32C40 24 24 22 8 25V82C24 79 40 81 50 90Z\" fill=\"#2F7A56\"></path><path d=\"M50 32C60 24 76 22 92 25V82C76 79 60 81 50 90Z\" fill=\"#FFF3C4\"></path><path d=\"M18 40c8-1 16 1 23 5M18 53c8-1 16 1 23 5M18 66c8-1 16 1 23 5\" fill=\"none\" stroke=\"#FFF3C4\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M59 45c7-4 15-6 23-5M59 58c7-4 15-6 23-5M59 71c7-4 15-6 23-5\" fill=\"none\" stroke=\"#14352A\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>" }} />
                              </span>
                              <span className="ca-nom" style={{ fontSize: "25px" }}>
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
                            <button type="button" className="of-esc ca" data-on={v.vo1} onClick={v.vp1} style={{ "--k": "1", "--rot": "0deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "124px", width: "100%" }}>
                              <span className="ca-ill" style={{ width: "88px", height: "88px" }}>
                                <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<path d=\"M72.0 56.0L70.1 66.9L64.1 64.8L59.6 72.5L64.5 76.6L56.0 83.7L52.8 78.2L44.4 81.2L45.6 87.5L34.4 87.5L35.6 81.2L27.2 78.2L24.0 83.7L15.5 76.6L20.4 72.5L15.9 64.8L9.9 66.9L8.0 56.0L14.4 56.0L15.9 47.2L9.9 45.1L15.5 35.4L20.4 39.5L27.2 33.8L24.0 28.3L34.4 24.5L35.6 30.8L44.4 30.8L45.6 24.5L56.0 28.3L52.8 33.8L59.6 39.5L64.5 35.4L70.1 45.1L64.1 47.2L65.6 56.0Z\" fill=\"#0A4A2C\"></path><circle cx=\"40\" cy=\"56\" r=\"11.5\" fill=\"#127A49\"></circle><path d=\"M94.0 30.0L92.0 38.7L88.4 36.9L84.0 42.5L86.5 45.6L78.5 49.5L77.6 45.6L70.4 45.6L69.5 49.5L61.5 45.6L64.0 42.5L59.6 36.9L56.0 38.7L54.0 30.0L58.0 30.0L59.6 23.1L56.0 21.3L61.5 14.4L64.0 17.5L70.4 14.4L69.5 10.5L78.5 10.5L77.6 14.4L84.0 17.5L86.5 14.4L92.0 21.3L88.4 23.1L90.0 30.0Z\" fill=\"#3F9A69\"></path><circle cx=\"74\" cy=\"30\" r=\"7.2\" fill=\"#127A49\"></circle>" }} />
                              </span>
                              <span className="ca-nom" style={{ fontSize: "25px" }}>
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
                            <button type="button" className="of-esc ca" data-on={v.vo2} onClick={v.vp2} style={{ "--k": "2", "--rot": "0deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "124px", width: "100%" }}>
                              <span className="ca-ill" style={{ width: "88px", height: "88px" }}>
                                <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<g transform=\"rotate(42 50 50)\"><rect x=\"45\" y=\"20\" width=\"10\" height=\"74\" rx=\"5\" fill=\"#8F1E07\"></rect><rect x=\"28\" y=\"6\" width=\"44\" height=\"22\" rx=\"5\" fill=\"#8F1E07\"></rect></g><g transform=\"rotate(-42 50 50)\"><rect x=\"45\" y=\"30\" width=\"10\" height=\"64\" rx=\"5\" fill=\"#F0795C\"></rect><circle cx=\"50\" cy=\"21\" r=\"17\" fill=\"#F0795C\"></circle><rect x=\"43\" y=\"0\" width=\"14\" height=\"20\" fill=\"#DF3A17\"></rect></g>" }} />
                              </span>
                              <span className="ca-nom" style={{ fontSize: "25px" }}>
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
                      <div className="ca-tout" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "8px", width: "346px", marginTop: "8px" }}>
                        <button type="button" className="of-esc ca" data-on={v.do0} onClick={v.dp0} style={{ "--k": "0.0", "--rot": "-0.4deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "118px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "62px", height: "62px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<circle cx=\"50\" cy=\"52\" r=\"10\" fill=\"#F6C445\"></circle><ellipse cx=\"50\" cy=\"52\" rx=\"42\" ry=\"16\" fill=\"none\" stroke=\"#0A4A2C\" stroke-width=\"4.4\" transform=\"rotate(0 50 52)\"></ellipse><ellipse cx=\"50\" cy=\"52\" rx=\"42\" ry=\"16\" fill=\"none\" stroke=\"#3F9A69\" stroke-width=\"4.4\" transform=\"rotate(60 50 52)\"></ellipse><ellipse cx=\"50\" cy=\"52\" rx=\"42\" ry=\"16\" fill=\"none\" stroke=\"#0A4A2C\" stroke-width=\"4.4\" transform=\"rotate(120 50 52)\"></ellipse>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "16px" }}>
                            {"Sciences et techno"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do1} onClick={v.dp1} style={{ "--k": "0.5", "--rot": "0.3deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "118px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "62px", height: "62px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<path d=\"M50 90C16 66 6 48 10 32C14 16 38 12 50 32C62 12 86 16 90 32C94 48 84 66 50 90Z\" fill=\"#2F7A56\"></path><rect x=\"43\" y=\"32\" width=\"14\" height=\"36\" rx=\"3\" fill=\"#FFF3C4\"></rect><rect x=\"32\" y=\"43\" width=\"36\" height=\"14\" rx=\"3\" fill=\"#FFF3C4\"></rect>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "16px" }}>
                            {"Santé"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do2} onClick={v.dp2} style={{ "--k": "1.0", "--rot": "-0.4deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "118px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "62px", height: "62px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<rect x=\"47\" y=\"14\" width=\"6\" height=\"68\" fill=\"#8F1E07\"></rect><rect x=\"30\" y=\"82\" width=\"40\" height=\"8\" rx=\"3\" fill=\"#8F1E07\"></rect><rect x=\"12\" y=\"20\" width=\"76\" height=\"6\" rx=\"3\" fill=\"#8F1E07\"></rect><circle cx=\"50\" cy=\"16\" r=\"7\" fill=\"#F6C445\"></circle><path d=\"M18 26L6 58M18 26L30 58M82 26L70 58M82 26L94 58\" fill=\"none\" stroke=\"#8F1E07\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M3 58h30a15 15 0 0 1-30 0z\" fill=\"#F0795C\"></path><path d=\"M67 58h30a15 15 0 0 1-30 0z\" fill=\"#F0795C\"></path>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "16px" }}>
                            {"Droit"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do3} onClick={v.dp3} style={{ "--k": "1.5", "--rot": "0.3deg", "--puce": "#FFFEFA", background: "#5A37D6", color: "#FFFEFA", height: "118px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "62px", height: "62px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<rect x=\"10\" y=\"60\" width=\"18\" height=\"30\" rx=\"3\" fill=\"#321A80\"></rect><rect x=\"36\" y=\"44\" width=\"18\" height=\"46\" rx=\"3\" fill=\"#8E74EE\"></rect><rect x=\"62\" y=\"30\" width=\"18\" height=\"60\" rx=\"3\" fill=\"#321A80\"></rect><path d=\"M10 40L36 24L54 32L84 8\" fill=\"none\" stroke=\"#F6C445\" stroke-width=\"4.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M70 8H84V22\" fill=\"none\" stroke=\"#F6C445\" stroke-width=\"4.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "16px" }}>
                            {"Économie, gestion"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do4} onClick={v.dp4} style={{ "--k": "2.0", "--rot": "-0.4deg", "--puce": "#14352A", background: "#F6C445", color: "#14352A", height: "118px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "62px", height: "62px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<path d=\"M6 14H70a6 6 0 0 1 6 6V52a6 6 0 0 1-6 6H32L16 74V58H12a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6Z\" fill=\"#2F7A56\"></path><path d=\"M18 30H64M18 43H50\" fill=\"none\" stroke=\"#FFF3C4\" stroke-width=\"4.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M94 42V72a5 5 0 0 1-5 5H86V90L72 77H48a5 5 0 0 1-5-5V66H74a8 8 0 0 0 8-8V37H89a5 5 0 0 1 5 5Z\" fill=\"#FFF3C4\"></path>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "16px" }}>
                            {"Lettres, langues"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do5} onClick={v.dp5} style={{ "--k": "2.5", "--rot": "0.3deg", "--puce": "#FFFEFA", background: "#5A37D6", color: "#FFFEFA", height: "118px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "62px", height: "62px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<circle cx=\"34\" cy=\"34\" r=\"16\" fill=\"#321A80\"></circle><path d=\"M6 90C6 66 18 56 34 56S62 66 62 90Z\" fill=\"#321A80\"></path><circle cx=\"68\" cy=\"42\" r=\"13\" fill=\"#8E74EE\"></circle><path d=\"M46 90C46 72 56 62 68 62S94 72 94 90Z\" fill=\"#8E74EE\"></path>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "16px" }}>
                            {"Sciences humaines"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do6} onClick={v.dp6} style={{ "--k": "3.0", "--rot": "-0.4deg", "--puce": "#FFFEFA", background: "#127A49", color: "#FFFEFA", height: "118px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "62px", height: "62px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<path d=\"M50 12C22 12 6 32 6 52C6 72 24 88 44 88C54 88 56 80 52 74C48 66 54 60 62 60H78C88 60 94 52 94 44C94 26 74 12 50 12Z\" fill=\"#0A4A2C\"></path><circle cx=\"30\" cy=\"38\" r=\"8\" fill=\"#F6C445\"></circle><circle cx=\"52\" cy=\"28\" r=\"7\" fill=\"#3F9A69\"></circle><circle cx=\"74\" cy=\"36\" r=\"7\" fill=\"#F6C445\"></circle><circle cx=\"24\" cy=\"60\" r=\"7\" fill=\"#3F9A69\"></circle>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "16px" }}>
                            {"Arts"}
                          </span>
                          <span className="ca-coche">
                            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M5 12.5l4.5 4.5L19 7.5\"></path>" }} />
                          </span>
                        </button>
                        <button type="button" className="of-esc ca" data-on={v.do7} onClick={v.dp7} style={{ "--k": "3.5", "--rot": "0.3deg", "--puce": "#FFFEFA", background: "#DF3A17", color: "#FFFEFA", height: "118px", width: "100%" }}>
                          <span className="ca-ill" style={{ width: "62px", height: "62px" }}>
                            <svg aria-hidden="true" viewBox="0 0 100 100" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"#8F1E07\"></circle><circle cx=\"50\" cy=\"50\" r=\"31\" fill=\"none\" stroke=\"#F0795C\" stroke-width=\"3\"></circle><path d=\"M66 32L56 56L34 68L44 44Z\" fill=\"#F6C445\"></path><circle cx=\"50\" cy=\"50\" r=\"4.5\" fill=\"#8F1E07\"></circle>" }} />
                          </span>
                          <span className="ca-nom" style={{ fontSize: "16px" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {v.salut}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {v.sous_titre_t}
                  </p>
                </div>
              </>
            ) : null}
            {v.est_refus ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Il faut avoir 15 ans pour créer un compte"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Votre paiement"}
                  </h1>
                </div>
              </>
            ) : null}
            {v.est_mineur ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"L'accord d'un parent"}
                  </h1>
                </div>
              </>
            ) : null}
            {v.est_merci ? (
              <>
                <div className="pile fin">
                  <div aria-hidden="true" style={{ height: "106px" }} />
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {v.salut_merci}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Lien envoyé"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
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
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {v.titre_parent}
                  </h1>
                </div>
              </>
            ) : null}
            {v.est_parent_ok ? (
              <>
                <div className="pile fin">
                  <div aria-hidden="true" style={{ height: "106px" }} />
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"Merci"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
                    {v.parent_ok_txt}
                  </p>
                </div>
              </>
            ) : null}
            {v.est_parent_non ? (
              <>
                <div className="pile">
                  <h1 className="entre" style={{ margin: "0", fontSize: "36px", lineHeight: "1.03", fontWeight: "700", letterSpacing: "-.036em", color: "#14352A", textAlign: "center", textWrap: "balance" }}>
                    {"C'est noté"}
                  </h1>
                  <p className="entre" style={{ "--i": "1", margin: "0", fontSize: "15.5px", lineHeight: "1.42", color: "#4A5C50", textAlign: "center", textWrap: "balance" }}>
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
                  <div className="pa-panneau" data-pay={v.pay} style={{ position: "absolute", left: "12px", right: "12px", top: "240px", padding: "14px", borderRadius: "18px", justifyContent: "space-between", gap: "7px" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "12px" }}>
                        <span style={{ fontSize: "15.5px", fontWeight: "600" }}>
                          {"À payer aujourd'hui"}
                        </span>
                        <span style={{ fontSize: "23px", fontWeight: "700", letterSpacing: "-.03em", lineHeight: "1" }}>
                          {v.prix_du}
                        </span>
                      </div>
                      <p style={{ margin: "2px 0 0", fontSize: "13px", lineHeight: "1.3", color: "#4A5C50" }}>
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
                          <p style={{ margin: "0", fontSize: "20px", fontWeight: "700", letterSpacing: "-.02em", lineHeight: "1.15" }}>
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
                  {v.stripe ? null : (<div className="pa-note" style={{ left: "12px", right: "12px", bottom: "6px", padding: "3px 8px", fontSize: "11px", textAlign: "center", whiteSpace: "nowrap" }}>
                    <b style={{ display: "inline", fontSize: "11px" }}>
                      {"Maquette, jamais de vraie carte."}
                    </b>
                    {" Test : 4242 4242 4242 4242"}
                  </div>)}
                </div>
              </>
            ) : null}
            {" "}
            {v.est_parent ? (
              <>
                <div className="pa-plan">
                  <div className="pa-panneau" data-pay={v.pay} style={{ position: "absolute", left: "12px", right: "12px", top: "240px", padding: "14px", borderRadius: "18px", justifyContent: "space-between", gap: "7px" }}>
                    <p style={{ margin: "0", fontSize: "13.5px", lineHeight: "1.36", fontWeight: "500" }}>
                      {v.nom_eleve}
                      {" a choisi cette offre sur Clairière, un service d'aide à l'orientation. Rien n'est débité sans votre accord."}
                    </p>
                    <div>
                      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "12px" }}>
                        <span style={{ fontSize: "15.5px", fontWeight: "600" }}>
                          {"À payer aujourd'hui"}
                        </span>
                        <span style={{ fontSize: "23px", fontWeight: "700", letterSpacing: "-.03em", lineHeight: "1" }}>
                          {v.prix_du}
                        </span>
                      </div>
                      <p style={{ margin: "2px 0 0", fontSize: "13px", lineHeight: "1.3", color: "#4A5C50" }}>
                        {v.conditions}
                      </p>
                    </div>
                    <label className="pa-case pa-accord" data-alerte={v.alerte} style={{ fontSize: "13.5px" }}>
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
                      <button type="button" className="pa-lien" onClick={v.non_merci} style={{ display: "block", width: "100%", padding: "2px", fontSize: "13.5px" }}>
                        {"Non merci, garder l'accès gratuit"}
                      </button>
                    </div>
                    {v.en_banque ? (
                      <>
                        <div className="pa-banque" role="dialog" aria-label="Confirmation de la banque">
                          <p style={{ margin: "0", fontSize: "20px", fontWeight: "700", letterSpacing: "-.02em", lineHeight: "1.15" }}>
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
                  {v.stripe ? null : (<div className="pa-note" style={{ left: "12px", right: "12px", bottom: "6px", padding: "3px 8px", fontSize: "11px", textAlign: "center", whiteSpace: "nowrap" }}>
                    <b style={{ display: "inline", fontSize: "11px" }}>
                      {"Maquette, jamais de vraie carte."}
                    </b>
                    {" Test : 4242 4242 4242 4242"}
                  </div>)}
                </div>
              </>
            ) : null}
            {" "}
            {v.est_mineur ? (
              <>
                <div className="pa-plan">
                  <div className="pa-tuile" style={{ position: "absolute", left: "12px", right: "12px", top: "240px", height: "240px", padding: "14px 16px", borderRadius: "18px", background: "#14352A", color: "#FFFEFA", gap: "6px" }}>
                    <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.03em", color: "#FFFEFA" }}>
                      {"Un parent paie"}
                    </h2>
                    <p style={{ margin: "0", fontSize: "14px", lineHeight: "1.35", fontWeight: "500" }}>
                      {"À moins de 18 ans, ce paiement passe par un parent. Nous lui envoyons un lien par e-mail."}
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "auto" }}>
                      <input className="pa-mail" type="email" value={v.mail} onChange={v.saisie_mail} placeholder="E-mail de votre parent" autoComplete="off" aria-label="E-mail de votre parent" style={{ flex: "none" }} />
                      <button type="button" className="of-b" onClick={v.envoyer} style={{ background: "#F6C445", color: "#14352A", height: "44px" }}>
                        {"Envoyer le lien"}
                      </button>
                    </div>
                    <p role="status" style={{ margin: "0", minHeight: "16px", fontSize: "13px", fontWeight: "600" }}>
                      {v.erreur_mail}
                    </p>
                  </div>
                  <div className="pa-tuile" style={{ position: "absolute", left: "12px", right: "12px", top: "488px", height: "208px", padding: "14px 16px", borderRadius: "18px", background: "#F6C445", color: "#14352A", gap: "6px" }}>
                    <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.03em", color: "#14352A" }}>
                      {"J'ai son accord"}
                    </h2>
                    <p style={{ margin: "0", fontSize: "14px", lineHeight: "1.35", fontWeight: "500" }}>
                      {"Vous payez vous-même, avec l'accord d'un parent."}
                    </p>
                    <label className="pa-case" style={{ marginTop: "auto", fontSize: "14px" }}>
                      <input type="checkbox" checked={v.accord} onChange={v.bascule_accord} />
                      <span>
                        {"Un parent est d'accord pour cet achat"}
                      </span>
                    </label>
                    <button type="button" aria-disabled={v.classe_accord ? "true" : undefined} className={`of-b ${v.classe_accord}`} onClick={v.avec_accord} style={{ background: "#14352A", color: "#FFFEFA", height: "44px" }}>
                      {"Continuer vers le paiement"}
                    </button>
                  </div>
                  {v.hors_mur ? (
                    <>
                      <a className="pa-lien" href={v.lien_conversation} style={{ position: "absolute", left: "0", right: "0", top: "702px", boxSizing: "border-box", fontSize: "15px", color: "#14352A" }}>
                        {"Continuer gratuitement"}
                      </a>
                    </>
                  ) : null}
                  {v.en_mur ? (
                    <>
                      <button type="button" className="pa-lien" onClick={v.pick_attendre} style={{ position: "absolute", left: "0", right: "0", top: "702px", boxSizing: "border-box", fontSize: "15px", color: "#14352A" }}>
                        {"Rester en gratuit"}
                      </button>
                      {/* Édité à la main (ordre 2026-12-02-0910, point 4, alignement accepté par Matteo 16290) : « Attendre samedi » n'était pas compris au test du 01/12. Nombre et jour lus par Machine.tsx (txt_rester_sous). */}
                      <span className="of-sous" style={{ position: "absolute", left: "0", right: "0", top: "calc(702px + 30px)", boxSizing: "border-box", color: "#14352A" }}>{v.txt_rester_sous}</span>
                    </>
                  ) : null}
                  {v.en_visite ? (
                    <>
                      <button type="button" className="pa-lien" onClick={v.pick_retour} style={{ position: "absolute", left: "0", right: "0", top: "702px", boxSizing: "border-box", fontSize: "15px", color: "#14352A" }}>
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
                  <article className="pa-lettre" style={{ position: "absolute", left: "12px", right: "12px", top: "96px", padding: "20px", borderRadius: "18px", fontSize: "15px", lineHeight: "1.45" }}>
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
          <div className="sc pa-c" data-c={v.couleur_offre} data-sceau={v.sceau} aria-hidden="true" style={{ position: "absolute", left: "50%", top: "64px", width: "128px", height: "128px", marginLeft: "-64px" }}>
            <svg viewBox="10 10 196 196" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} dangerouslySetInnerHTML={{ __html: "<circle class=\"sc-p sc-ext\" cx=\"90\" cy=\"18\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"108\" cy=\"18\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"126\" cy=\"18\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"36\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"72\" cy=\"36\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"90\" cy=\"36\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"108\" cy=\"36\" r=\"6.86\" style=\"--d: 0.783\"></circle><circle class=\"sc-p sc-ext\" cx=\"126\" cy=\"36\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"144\" cy=\"36\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"36\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"54\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"54\" r=\"7.48\" style=\"--d: 0.830\"></circle><circle class=\"sc-p sc-ext\" cx=\"72\" cy=\"54\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-int\" cx=\"90\" cy=\"54\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-int\" cx=\"108\" cy=\"54\" r=\"4.29\" style=\"--d: 0.587\"></circle><circle class=\"sc-p sc-int\" cx=\"126\" cy=\"54\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-ext\" cx=\"144\" cy=\"54\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"54\" r=\"7.48\" style=\"--d: 0.830\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"54\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"72\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"72\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-int\" cx=\"72\" cy=\"72\" r=\"3.84\" style=\"--d: 0.553\"></circle><circle class=\"sc-p sc-int\" cx=\"90\" cy=\"72\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"108\" cy=\"72\" r=\"1.71\" style=\"--d: 0.391\"></circle><circle class=\"sc-p sc-int\" cx=\"126\" cy=\"72\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"144\" cy=\"72\" r=\"3.84\" style=\"--d: 0.553\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"72\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"72\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"18\" cy=\"90\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"90\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-int\" cx=\"54\" cy=\"90\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-int\" cx=\"72\" cy=\"90\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"144\" cy=\"90\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"162\" cy=\"90\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"90\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"198\" cy=\"90\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"18\" cy=\"108\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"108\" r=\"6.86\" style=\"--d: 0.783\"></circle><circle class=\"sc-p sc-int\" cx=\"54\" cy=\"108\" r=\"4.29\" style=\"--d: 0.587\"></circle><circle class=\"sc-p sc-int\" cx=\"72\" cy=\"108\" r=\"1.71\" style=\"--d: 0.391\"></circle><circle class=\"sc-p sc-int\" cx=\"144\" cy=\"108\" r=\"1.71\" style=\"--d: 0.391\"></circle><circle class=\"sc-p sc-int\" cx=\"162\" cy=\"108\" r=\"4.29\" style=\"--d: 0.587\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"108\" r=\"6.86\" style=\"--d: 0.783\"></circle><circle class=\"sc-p sc-ext\" cx=\"198\" cy=\"108\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"18\" cy=\"126\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"126\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-int\" cx=\"54\" cy=\"126\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-int\" cx=\"72\" cy=\"126\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"144\" cy=\"126\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"162\" cy=\"126\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"126\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"198\" cy=\"126\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"144\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"144\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-int\" cx=\"72\" cy=\"144\" r=\"3.84\" style=\"--d: 0.553\"></circle><circle class=\"sc-p sc-int\" cx=\"90\" cy=\"144\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"108\" cy=\"144\" r=\"1.71\" style=\"--d: 0.391\"></circle><circle class=\"sc-p sc-int\" cx=\"126\" cy=\"144\" r=\"2.32\" style=\"--d: 0.437\"></circle><circle class=\"sc-p sc-int\" cx=\"144\" cy=\"144\" r=\"3.84\" style=\"--d: 0.553\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"144\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"144\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"36\" cy=\"162\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"162\" r=\"7.48\" style=\"--d: 0.830\"></circle><circle class=\"sc-p sc-ext\" cx=\"72\" cy=\"162\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-int\" cx=\"90\" cy=\"162\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-int\" cx=\"108\" cy=\"162\" r=\"4.29\" style=\"--d: 0.587\"></circle><circle class=\"sc-p sc-int\" cx=\"126\" cy=\"162\" r=\"4.70\" style=\"--d: 0.619\"></circle><circle class=\"sc-p sc-ext\" cx=\"144\" cy=\"162\" r=\"5.84\" style=\"--d: 0.705\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"162\" r=\"7.48\" style=\"--d: 0.830\"></circle><circle class=\"sc-p sc-ext\" cx=\"180\" cy=\"162\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"54\" cy=\"180\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"72\" cy=\"180\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"90\" cy=\"180\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"108\" cy=\"180\" r=\"6.86\" style=\"--d: 0.783\"></circle><circle class=\"sc-p sc-ext\" cx=\"126\" cy=\"180\" r=\"7.17\" style=\"--d: 0.807\"></circle><circle class=\"sc-p sc-ext\" cx=\"144\" cy=\"180\" r=\"8.00\" style=\"--d: 0.875\"></circle><circle class=\"sc-p sc-ext\" cx=\"162\" cy=\"180\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"90\" cy=\"198\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-p sc-ext\" cx=\"108\" cy=\"198\" r=\"8.00\" style=\"--d: 0.978\"></circle><circle class=\"sc-p sc-ext\" cx=\"126\" cy=\"198\" r=\"8.00\" style=\"--d: 0.998\"></circle><circle class=\"sc-sol\" cx=\"108\" cy=\"108\" r=\"30\"></circle><path class=\"sc-v\" d=\"M94.5 108.5l9.5 9.5 18.5-20\" pathLength=\"1\"></path>" }} />
          </div>
          {" "}
          {v.avec_conv ? (
            <>
              <div className="conv-couche" data-sortie={v.sortie} data-partir={v.partir} style={{ padding: "8px", flexDirection: "column", gap: "8px" }}>
                {v.est_accueil ? (
                  <>
                    <div className="heros" data-mur={v.mur_ouvert} style={{ flex: "1", display: "flex", flexDirection: "column", background: "linear-gradient(165deg, #2A4C37 0%, #1F3D2B 40%, #182F21 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.09), 0 18px 40px -18px rgba(31,61,43,.45)" }}>
                      <div aria-hidden="true" style={{ position: "absolute", width: "620px", height: "300px", left: "50%", marginLeft: "-310px", bottom: "-40px", borderRadius: "50%", background: "radial-gradient(closest-side, rgba(246,205,120,.5), rgba(232,176,75,.2) 55%, rgba(232,176,75,0))", mixBlendMode: "screen", filter: "blur(30px)" }} />
                      <div style={{ position: "relative", height: "60px", flex: "none", display: "flex", alignItems: "center", padding: "0 6px" }}>
                        <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#F4F1E8" }}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M4 7h16M4 12h16M4 17h10\"></path>" }} />
                        </button>
                      </div>
                      <div style={{ position: "relative", flex: "1", padding: "30px 18px 0" }}>
                        <h1 className="salut" style={{ fontSize: "40px" }}>
                          <span>
                            {v.salut_acc}
                          </span>
                          <span style={{ color: "#CFDCC6" }}>
                            {"Quelle est votre question ?"}
                          </span>
                        </h1>
                      </div>
                      <div style={{ position: "relative", flex: "none", padding: "0 10px 28px" }}>
                        <div className="mu-barre" data-mur={v.mur_ouvert} style={{ width: "auto", position: "relative" }}>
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
                        </div>
                      </div>
                    </div>
                  </>
                ) : null}
                {v.hors_accueil ? (
                  <>
                    <section className="lecture" aria-label="Conversation" style={{ borderRadius: "30px" }}>
                      <div style={{ flex: "none", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", padding: "0 8px 0 6px", borderBottom: "1px solid #EDE8DC" }}>
                        <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#1F3D2B" }}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M4 7h16M4 12h16M4 17h10\"></path>" }} />
                        </button>
                        <h2 style={{ margin: "0", flex: "1", minWidth: "0", textAlign: "center", fontSize: "15px", fontWeight: "700", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {v.titre_conv}
                        </h2>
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
                      </div>
                      <div className="fil" style={{ padding: "18px", gap: "16px" }}>
                        {v.est_derniere ? (
                          <>
                            <p className="bulle-moi" style={{ margin: "0", maxWidth: "88%", fontSize: "15.5px" }}>
                              {"Ça coûte combien une année de licence à la fac ?"}
                            </p>
                            <div className="claire mu-attente">
                              <button className="verifie" type="button" aria-expanded="false" style={{ fontSize: "13.5px" }}>
                                <img src="/clairiere/symbole-clair.svg" alt="" />
                                {"Vérifié dans les sources officielles"}
                              </button>
                              <p className="essentiel" style={{ fontSize: "18px" }}>
                                {"Dans une université publique, une année de licence coûte 178 € de droits d'inscription, plus 105 € de CVEC"}
                                <sup className="src">
                                  {"1"}
                                </sup>
                                {"."}
                              </p>
                              <p className="texte" style={{ fontSize: "16px" }}>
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
                                <article className="of-esc vi-ligne" aria-labelledby="vi-cta-t" onClick={v.souffle}>
                                  <div style={{ position: "relative", boxSizing: "border-box", padding: "20px 18px 16px", display: "flex", flexDirection: "column", gap: "8px" }}>
                                    <h3 id="vi-cta-t" style={{ margin: "0", fontSize: "30px", fontWeight: "700", letterSpacing: "-.035em", lineHeight: "1.04" }}>
                                      {"Continuez avec Claire"}
                                    </h3>
                                    <p style={{ margin: "0", fontSize: "16px", fontWeight: "600", lineHeight: "1.3" }}>
                                      {"Créez votre compte gratuit et posez 5 questions par semaine."}
                                    </p>
                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "stretch", gap: "2px", marginTop: "8px" }}>
                                      <button type="button" className="of-b vi-b" onClick={v.vers_creer} style={{ width: "100%", padding: "0 24px", height: "50px" }}>
                                        {"Créer mon compte gratuit"}
                                      </button>
                                      <button type="button" className="vi-l" onClick={v.vers_cnx} style={{ alignSelf: "center" }}>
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
                            <p className="bulle-moi" style={{ margin: "0", maxWidth: "88%", fontSize: "15.5px" }}>
                              {v.q5}
                            </p>
                            <div className="claire mu-attente">
                              <button className="verifie" type="button" aria-expanded="false" style={{ fontSize: "13.5px" }}>
                                <img src="/clairiere/symbole-clair.svg" alt="" />
                                {"Vérifié dans les sources officielles"}
                              </button>
                              <p className="essentiel" style={{ fontSize: "18px" }}>
                                {"Oui : les aides au logement de la CAF, et les résidences du Crous"}
                                <sup className="src">
                                  {"1"}
                                </sup>
                                {"."}
                              </p>
                              <p className="texte" style={{ fontSize: "16px" }}>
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
                            <p className="bulle-moi" style={{ margin: "0", maxWidth: "88%", fontSize: "15.5px" }}>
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
                                <ul className="appels">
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
                            <p className="bulle-moi" style={{ margin: "0", maxWidth: "88%", fontSize: "15.5px" }}>
                              {v.q_hors}
                            </p>
                            <div className="claire mu-attente">
                              <p className="texte" style={{ fontSize: "16px" }}>
                                {v.txt_bonjour}
                              </p>
                            </div>
                          </>
                        ) : null}
                        {v.est_reponse ? (
                          <>
                            <p className="bulle-moi" style={{ margin: "0", maxWidth: "88%", fontSize: "15.5px" }}>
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
                                  <button className="verifie" type="button" aria-expanded="false" style={{ fontSize: "13.5px" }}>
                                    <img src="/clairiere/symbole-clair.svg" alt="" />
                                    {"Vérifié dans les sources officielles"}
                                  </button>
                                  <p className="essentiel" style={{ fontSize: "18px" }}>
                                    {"Tu la demandes avec ton dossier social étudiant, en ligne, sur le site des services étudiants"}
                                    <sup className="src">
                                      {"1"}
                                    </sup>
                                    {"."}
                                  </p>
                                  <p className="texte" style={{ fontSize: "16px" }}>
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
                      <div className="fondu-bas" aria-hidden="true" style={{ height: "130px" }} />
                      <div aria-hidden="true" style={{ position: "absolute", width: "440px", height: "150px", left: "50%", marginLeft: "-220px", bottom: "-60px", borderRadius: "50%", background: "radial-gradient(closest-side, rgba(94,138,90,.38), rgba(232,176,75,.26) 45%, rgba(232,176,75,0))", filter: "blur(16px)" }} />
                      <div style={{ position: "absolute", left: "10px", right: "10px", bottom: "28px" }}>
                        <div className="mu-barre" data-mur={v.mur_ouvert}>
                          <div className="champ champ-ligne mu-champ" style={{ position: "relative", width: "auto", padding: "8px 8px 8px 16px", flexDirection: "row", gap: "8px", border: "1px solid #DAD5C6", boxShadow: "0 0 0 5px rgba(94,138,90,.10), 0 16px 34px -14px rgba(31,61,43,.35)" }}>
                            <label className="vh" htmlFor="q-mur">
                              {"Votre question"}
                            </label>
                            <textarea id="q-mur" value={v.q} onChange={v.saisie_q} onKeyDown={v.touche_q} placeholder={v.q_vide_t} style={{ height: "24px", fontSize: "16px" }} />
                            <button className="micro" type="button" aria-label="Dicter la question">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<rect x=\"9\" y=\"3\" width=\"6\" height=\"11\" rx=\"3\"></rect><path d=\"M5 11a7 7 0 0 0 14 0M12 18v3\"></path>" }} />
                            </button>
                            <button className="envoyer mu-envoi" type="button" aria-label="Envoyer" onClick={v.envoyer_q} style={{ width: "44px", padding: "0", justifyContent: "center" }}>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M12 19V5M5 12l7-7 7 7\"></path>" }} />
                            </button>
                          </div>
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
                        </div>
                      </div>
                    </section>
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
                ) : null}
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
