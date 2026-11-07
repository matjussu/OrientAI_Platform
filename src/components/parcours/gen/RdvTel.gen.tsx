/* eslint-disable */
// @ts-nocheck
// Généré par scripts/refonte-clairiere/parcours-vers-jsx.mjs depuis l'atelier (I15-23-tel). Ne pas modifier à la main.
export default function RdvTel({ v }: { v: any }) {
  return (
    <section className="lecture" style={{ borderRadius: "30px" }}>
      <div style={{ flex: "none", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", padding: "0 6px", borderBottom: "1px solid #EDE8DC", background: "#FBF9F3" }}>
        <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#1F3D2B" }} onClick={v.ouvrir_menu}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: "<path d=\"M4 7h16M4 12h16M4 17h10\"></path>" }} />
        </button>
        <h1 style={{ margin: "0", flex: "1", textAlign: "center", fontSize: "15px", fontWeight: "700" }}>
          {"Rendez-vous"}
        </h1>
        <span aria-hidden="true" style={{ width: "44px", height: "44px" }} />
      </div>
      <div style={{ flex: "1", minHeight: "0", overflowY: "auto", padding: "14px" }}>
        <article className="of-esc" onClick={v.souffle} style={{ "--k": "0", "--rot": "0deg", "--puce": "#F6C445", position: "relative", overflow: "hidden", boxSizing: "border-box", height: "660px", borderRadius: "22px", background: "#127A49", color: "#FFFEFA" }}>
          <div className="of-bois" aria-hidden="true" style={{ position: "absolute", left: "0", right: "0", bottom: "0", height: "200px" }}>
            <svg aria-hidden="true" preserveAspectRatio="xMidYMax meet" style={{ display: "block", width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 200" dangerouslySetInnerHTML={{ __html: "<defs><clipPath id=\"rvc1\"><ellipse cx=\"265.2\" cy=\"81.0\" rx=\"60.4\" ry=\"64.0\"></ellipse></clipPath><clipPath id=\"rvc2\"><ellipse cx=\"195.1\" cy=\"83.7\" rx=\"59.0\" ry=\"62.5\"></ellipse></clipPath></defs><circle class=\"of-sol\" cx=\"300\" cy=\"70\" r=\"34\" fill=\"#F6C445\"></circle><g class=\"of-raf\" style=\"--j: 0\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 2.8s; animation-delay: -0.0s\"><path d=\"M260.7 200.0 C262.3 158.1 263.0 116.2 263.4 116.2 L267.1 116.2 C267.4 116.2 268.2 158.1 269.8 200.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"265.2\" cy=\"81.0\" rx=\"60.4\" ry=\"64.0\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#rvc1)\"><ellipse cx=\"247.1\" cy=\"70.8\" rx=\"60.4\" ry=\"64.0\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"1.6\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M265.2 145.0 L265.2 43.9\"></path><path d=\"M265.2 124.5 Q284.0 119.4 302.7 102.8\"></path><path d=\"M265.2 107.9 Q244.1 102.8 223.0 86.1\"></path><path d=\"M265.2 95.1 Q283.3 90.0 301.5 73.3\"></path><path d=\"M265.2 82.3 Q248.3 77.2 231.4 60.5\"></path><path d=\"M265.2 68.2 Q276.1 63.1 287.0 46.4\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 1\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 3.2s; animation-delay: -0.7s\"><path d=\"M190.7 200.0 C192.3 159.1 193.0 118.1 193.3 118.1 L196.9 118.1 C197.3 118.1 198.0 159.1 199.6 200.0Z\" fill=\"#0A4A2C\"></path><ellipse cx=\"195.1\" cy=\"83.7\" rx=\"59.0\" ry=\"62.5\" fill=\"#0B5733\"></ellipse><g clip-path=\"url(#rvc2)\"><ellipse cx=\"177.4\" cy=\"73.7\" rx=\"59.0\" ry=\"62.5\" fill=\"#0E6A3E\"></ellipse></g><g stroke=\"#3F9A69\" stroke-width=\"1.5\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M195.1 146.3 L195.1 47.5\"></path><path d=\"M195.1 126.3 Q213.4 121.3 231.7 105.0\"></path><path d=\"M195.1 110.0 Q174.5 105.0 153.8 88.7\"></path><path d=\"M195.1 97.5 Q212.8 92.5 230.5 76.2\"></path><path d=\"M195.1 85.0 Q178.6 80.0 162.1 63.7\"></path><path d=\"M195.1 71.2 Q205.8 66.2 216.4 50.0\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 2\"><g class=\"of-ar\" style=\"--a: 4.2deg; animation-duration: 3.6s; animation-delay: -1.4s\"><path d=\"M99.1 200.0 C100.2 184.6 100.8 169.1 101.0 169.1 L103.6 169.1 C103.9 169.1 104.4 184.6 105.6 200.0Z\" fill=\"#0A4A2C\"></path><path d=\"M102.3 45.6 C147.8 90.2 143.0 158.5 102.3 176.8 C61.6 158.5 56.8 90.2 102.3 45.6Z\" fill=\"#0B5733\"></path><path d=\"M102.3 45.6 C147.8 90.2 143.0 158.5 102.3 176.8Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"1.3\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M102.3 176.8 L102.3 58.7\"></path><path d=\"M102.3 158.9 Q90.6 152.3 81.0 143.8\"></path><path d=\"M102.3 158.9 Q114.0 152.3 123.6 143.8\"></path><path d=\"M102.3 133.2 Q86.7 126.7 74.0 118.1\"></path><path d=\"M102.3 133.2 Q117.9 126.7 130.6 118.1\"></path><path d=\"M102.3 107.6 Q87.7 101.0 75.7 92.5\"></path><path d=\"M102.3 107.6 Q117.0 101.0 129.0 92.5\"></path><path d=\"M102.3 81.9 Q93.4 75.3 86.0 66.8\"></path><path d=\"M102.3 81.9 Q111.3 75.3 118.6 66.8\"></path></g></g></g><g class=\"of-raf\" style=\"--j: 3\"><g class=\"of-ar\" style=\"--a: 2.8deg; animation-duration: 4.0s; animation-delay: -2.1s\"><path d=\"M34.7 200.0 C35.6 192.1 36.0 184.3 36.3 184.3 L38.3 184.3 C38.5 184.3 38.9 192.1 39.8 200.0Z\" fill=\"#0A4A2C\"></path><path d=\"M37.3 139.1 L62.1 197.3 Q37.3 203.7 12.5 197.3Z\" fill=\"#0B5733\"></path><path d=\"M37.3 139.1 L62.1 197.3 Q49.7 200.5 37.3 200.5Z\" fill=\"#0E6A3E\"></path><path d=\"M37.3 119.0 L56.5 169.4 Q37.3 174.4 18.0 169.4Z\" fill=\"#0B5733\"></path><path d=\"M37.3 119.0 L56.5 169.4 Q46.9 171.9 37.3 171.9Z\" fill=\"#0E6A3E\"></path><path d=\"M37.3 99.0 L50.9 141.6 Q37.3 145.1 23.6 141.6Z\" fill=\"#0B5733\"></path><path d=\"M37.3 99.0 L50.9 141.6 Q44.1 143.4 37.3 143.4Z\" fill=\"#0E6A3E\"></path><path d=\"M37.3 78.9 L45.4 113.7 Q37.3 115.8 29.2 113.7Z\" fill=\"#0B5733\"></path><path d=\"M37.3 78.9 L45.4 113.7 Q41.3 114.8 37.3 114.8Z\" fill=\"#0E6A3E\"></path></g></g><g class=\"of-raf\" style=\"--j: 4\"><g class=\"of-ar\" style=\"--a: 3.5deg; animation-duration: 2.8s; animation-delay: -2.8s\"><path d=\"M359.6 200.0 C360.4 190.1 360.7 180.3 360.9 180.3 L362.5 180.3 C362.7 180.3 363.0 190.1 363.8 200.0Z\" fill=\"#0A4A2C\"></path><path d=\"M361.7 101.4 C381.4 129.9 379.3 173.5 361.7 185.2 C344.1 173.5 342.0 129.9 361.7 101.4Z\" fill=\"#0B5733\"></path><path d=\"M361.7 101.4 C342.0 129.9 344.1 173.5 361.7 185.2Z\" fill=\"#0E6A3E\"></path><g stroke=\"#3F9A69\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M361.7 185.2 L361.7 109.7\"></path><path d=\"M361.7 170.4 Q356.1 166.2 351.5 160.7\"></path><path d=\"M361.7 170.4 Q367.3 166.2 371.8 160.7\"></path><path d=\"M361.7 149.2 Q354.9 145.0 349.3 139.5\"></path><path d=\"M361.7 149.2 Q368.5 145.0 374.0 139.5\"></path><path d=\"M361.7 127.9 Q357.1 123.8 353.4 118.3\"></path><path d=\"M361.7 127.9 Q366.2 123.8 370.0 118.3\"></path></g></g></g>" }} />
          </div>
          <div style={{ position: "relative", boxSizing: "border-box", padding: "24px", display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start" }}>
            <h2 style={{ margin: "0", fontSize: "40px", fontWeight: "700", letterSpacing: "-.04em", lineHeight: "1.02", maxWidth: "640px" }}>
              {"Les rendez-vous arrivent bientôt"}
            </h2>
            <p style={{ margin: "0", fontSize: "17px", fontWeight: "500", lineHeight: "1.36", maxWidth: "500px" }}>
              {"Vous pourrez bientôt échanger avec un conseiller. Nous vous écrivons dès que c'est ouvert."}
            </p>
            {v.pas_prevenu ? (
              <>
                <button type="button" className="m-b" onClick={v.prevenir} style={{ marginTop: "10px", background: "#FFFEFA", color: "#127A49" }}>
                  {"Me prévenir"}
                </button>
              </>
            ) : null}
            {v.prevenu ? (
              <>
                <p role="status" style={{ margin: "10px 0 0", padding: "14px 18px", borderRadius: "14px", background: "#FFFEFA", color: "#14352A", fontSize: "16px", fontWeight: "600", animation: "entre 420ms cubic-bezier(.22,1,.36,1) both" }}>
                  {/* Édité à la main (ordre 2026-11-07-1603, décision 16) : l'adresse du compte, posée par RendezVousBientot, plus jamais celle de l'atelier. */}
                  {v.phrase_prevenu}
                </p>
              </>
            ) : null}
          </div>
        </article>
      </div>
    </section>
  )
}
