/* eslint-disable */
// @ts-nocheck
// Généré par scripts/refonte-clairiere/parcours-vers-jsx.mjs depuis l'atelier (Compte-2-tel). Ne pas modifier à la main.
export default function CompteTel({ v }: { v: any }) {
  return (
    <>
      <section className="lecture" aria-labelledby="c-titre" style={{ borderRadius: "30px" }}>
        <div style={{ flex: "none", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", padding: "0 6px", borderBottom: "1px solid #EDE8DC", background: "#FBF9F3" }}>
          <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#1F3D2B" }} onClick={v.ouvrir_menu}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M4 7h16M4 12h16M4 17h10\"></path>" }} />
          </button>
          <h1 id="c-titre" style={{ margin: "0", flex: "1", textAlign: "center", fontSize: "15px", fontWeight: "700" }}>
            {"Mon compte"}
          </h1>
          <span aria-hidden="true" style={{ width: "44px", height: "44px" }} />
        </div>
        <div className="co-page">
          {v.compte_la ? (
            <>
              <div style={{ display: "flex", flexDirection: "column", gap: "22px", padding: "16px 14px 30px" }}>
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
                <article className="co-carte of-esc" data-plan={v.plan_c} onClick={v.souffle} style={{ "--k": "0", "--rot": "0deg", boxSizing: "border-box", display: "flex", flexDirection: "column", minHeight: "196px", padding: "14px", borderRadius: "18px" }}>
                  {v.est_gratuit ? (
                    <>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--encre)" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "18px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                          {"Gratuit"}
                        </span>
                        <span style={{ marginLeft: "auto", fontSize: "14.5px", fontWeight: "700", whiteSpace: "nowrap" }}>
                          {"0 €"}
                        </span>
                      </div>
                      <div style={{ fontSize: "46px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.05em", marginTop: "6px" }}>
                        {"5 questions par semaine"}
                      </div>
                      <div style={{ marginTop: "auto", paddingTop: "12px" }}>
                        <a className="co-b" href={v.lien_conversation} style={{ background: "#14352A", color: "#FFFEFA", height: "44px" }}>
                          {"Voir les offres"}
                        </a>
                      </div>
                    </>
                  ) : null}
                  {v.est_mois ? (
                    <>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--encre)" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "18px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                          {"Premium"}
                        </span>
                        <span style={{ marginLeft: "auto", fontSize: "14.5px", fontWeight: "700", whiteSpace: "nowrap" }}>
                          {v.mois_prix}
                        </span>
                      </div>
                      <div style={{ fontSize: "46px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.05em", marginTop: "6px" }}>
                        {"AUCUNE"}
                      </div>
                      <p style={{ margin: "0", fontSize: "14.5px", fontWeight: "600", lineHeight: "1.28" }}>
                        {"limite de questions par semaine. "}
                        {v.mois_note}
                      </p>
                    </>
                  ) : null}
                  {v.est_resilie ? (
                    <>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--encre)" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "18px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                          {"Premium"}
                        </span>
                        <span style={{ marginLeft: "auto", fontSize: "14.5px", fontWeight: "700", whiteSpace: "nowrap" }}>
                          {"résilié"}
                        </span>
                      </div>
                      <div style={{ fontSize: "46px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.05em", fontSize: "36px", marginTop: "8px" }}>
                        {v.txt_jusquau ?? "Jusqu'au [date]"}
                      </div>
                      <p style={{ margin: "0", fontSize: "14.5px", fontWeight: "600", lineHeight: "1.28" }}>
                        {"Rien ne sera plus débité. Ensuite, vous repassez en gratuit sans rien perdre."}
                      </p>
                      <div style={{ marginTop: "auto", paddingTop: "12px" }}>
                        <button type="button" className="co-b" onClick={v.reprendre} style={{ background: "#F6C445", color: "#14352A", height: "44px" }}>
                          {"Reprendre Premium"}
                        </button>
                      </div>
                    </>
                  ) : null}
                  {v.est_pack ? (
                    <>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--encre)" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "18px", fontWeight: "700", letterSpacing: "-.02em", whiteSpace: "nowrap" }}>
                          {v.nom_pack}
                        </span>
                        <span style={{ marginLeft: "auto", fontSize: "14.5px", fontWeight: "700", whiteSpace: "nowrap" }}>
                          {"payé"}
                        </span>
                      </div>
                      <div style={{ fontSize: "46px", fontWeight: "700", lineHeight: "1", letterSpacing: "-.05em", marginTop: "6px" }}>
                        {"24h/24"}
                      </div>
                      <p style={{ margin: "0", fontSize: "14.5px", fontWeight: "600", lineHeight: "1.28" }}>
                        {"Claire disponible à tout moment, jusqu'au "}
                        {v.date_pack}
                        {". Rien à résilier, le pack ne se renouvelle pas."}
                      </p>
                    </>
                  ) : null}
                </article>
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
                    <div className="regl-ligne pile">
                      <span>
                        <b>
                          {"Prénom"}
                        </b>
                      </span>
                      <input className="co-f" style={{  }} type="text" value={v.prenom} onChange={v.s_prenom} onBlur={v.b_prenom} aria-label="Prénom" autoComplete="off" />
                    </div>
                    <div className="regl-ligne pile">
                      <span>
                        <b>
                          {"E-mail"}
                        </b>
                      </span>
                      {v.mail_fixe ? (
                        <>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", fontSize: "15.5px", whiteSpace: "nowrap" }}>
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
                            <input className="co-f" style={{ flex: "1" }} type="email" value={v.mail_neuf} onChange={v.s_mail} placeholder="Nouvelle adresse" aria-label="Nouvelle adresse e-mail" autoComplete="off" />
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
                    <div className="regl-ligne pile">
                      <span>
                        <b>
                          {"Niveau d'étude"}
                        </b>
                      </span>
                      <select className="co-f co-sel" style={{  }} aria-label="Niveau d'étude" value={v.classe} onChange={v.s_classe}>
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
                <button type="button" className="co-b" onClick={v.ouvre_out} style={{ background: "transparent", color: "#14352A", boxShadow: "inset 0 0 0 1.5px #14352A" }}>
                  {"Se déconnecter"}
                </button>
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
                <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "calc(100% - 24px)", padding: "22px", borderRadius: "22px", display: "flex", flexDirection: "column", gap: "10px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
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
                    <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "calc(100% - 24px)", padding: "22px", borderRadius: "22px", display: "flex", flexDirection: "column", gap: "10px" }}>
                      <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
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
                    <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "calc(100% - 24px)", padding: "22px", borderRadius: "22px", display: "flex", flexDirection: "column", gap: "10px" }}>
                      <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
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
                <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "calc(100% - 24px)", padding: "22px", borderRadius: "22px", display: "flex", flexDirection: "column", gap: "10px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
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
                <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "calc(100% - 24px)", padding: "22px", borderRadius: "22px", display: "flex", flexDirection: "column", gap: "10px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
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
                <div className="co-boite" role="dialog" aria-modal="true" style={{ width: "calc(100% - 24px)", padding: "22px", borderRadius: "22px", display: "flex", flexDirection: "column", gap: "10px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12" }}>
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
