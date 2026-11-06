"use client"

import type { CSSProperties, ReactNode } from "react"

import { SoleilJalon } from "../accueil-recent/Versions"
import { Coquille } from "../Coquille"
import { CarteV3, CartesV3, PastilleV3, type Repos, type Survol } from "./cartes"
import { FAMILLES, type Famille, feuillu, ICONES_V3, Motif, MOTIFS_ARBRES, Oiseaux, PALETTE_V3, sapin } from "./motifs"

/**
 * Page /maquette-base (ordre 2026-11-06-1603, C) : toutes les pièces de la base commune V3, dans la vraie coquille en
 * V3 (barre latérale comprise), pour que les écrans portés partent des mêmes. Ordinateur seulement. Rien n'y est
 * inventé : chaque pièce est celle de l'accueil retenu (V3, fond 11v), les classes et composants qu'il utilise.
 */

const COULEURS: [string, string, string][] = [
  ["--v3-vert", "#127A49", "blocs forts, boutons, liens"],
  ["--v3-vert-2", "#0E6A3E", "survol d'un bouton vert, plan du milieu"],
  ["--v3-vert-3", "#0B5733", "plan proche, mini-barre"],
  ["--v3-loin", "#2E8C5B", "plan lointain, feuillus"],
  ["--v3-pale", "#CFEBD9", "sol des motifs, pastille douce"],
  ["--v3-soleil", "#F6C445", "soleil, date proche"],
  ["--v3-chemin", "#E9D48C", "chemins"],
  ["--v3-encre", "#14352A", "texte, barre latérale"],
  ["--v3-encre-2", "#4A5C50", "texte second"],
  ["--v3-blanc", "#FFFEFA", "cartes, champ, lecture"],
  ["--v3-creme", "#FBF9F3", "fond de page"],
  ["--v3-ligne", "#DCE8DF", "contour fin"],
  ["--v3-eau", "#C4E4E2", "eau des motifs (seule teinte ajoutée)"],
]

const TEINTES_DOUCES: [string, string][] = [
  ["--v3-vert-doux", "surface douce"],
  ["--v3-soleil-doux", "surface douce soleil"],
  ["--v3-soleil-trait", "contour sur le soleil doux"],
  ["--v3-soleil-fort", "contour appuyé soleil"],
  ["--v3-soleil-socle", "socle soleil, Bourse et logement"],
  ["--v3-gris", "Rentrée"],
  ["--v3-famille-but", "famille BUT, BTS"],
  ["--v3-famille-ecole", "famille école"],
  ["--v3-famille-sante", "famille santé"],
]

const s = {
  page: { outline: "none", flex: "1", minWidth: "0", overflowY: "auto", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gridAutoRows: "max-content", alignContent: "start", gap: "12px", paddingBottom: "40px" } as CSSProperties,
  rangee: { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" } as CSSProperties,
  note: { margin: "6px 0 0", fontSize: "13px", color: "var(--v3-encre-2)" } as CSSProperties,
}

function Section({ titre, note, children }: { titre: string; note?: string; children: ReactNode }) {
  return (
    <section className="v3-bloc" aria-label={titre}>
      <h2 className="v3-titre-bloc">{titre}</h2>
      {note && <p style={s.note}>{note}</p>}
      <div style={{ marginTop: "16px" }}>{children}</div>
    </section>
  )
}

const FLECHE = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
const MICRO = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
const VERIFIE = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ width: 16, height: 16, color: "var(--v3-vert)" }}><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></svg>

const CARTES_DEMO = [
  { cle: "possibilites", ton: "pale", href: "/mes-possibilites", titre: "Mes possibilités", texte: "Sauvegardez les formations qui vous intéressent pour les retrouver ici.", lien: "Ajouter mes formations" },
  { cle: "echeances", ton: "soleil", href: "/echeances", titre: "Échéances", texte: "Les dates clés de votre année s'afficheront ici une fois votre classe connue.", lien: "Voir mes échéances" },
  { cle: "rdv", ton: "encre", href: "/rendez-vous", titre: "Rendez-vous", texte: "Échangez 20 minutes en visio avec l'équipe de Clairière.", lien: "Prendre rendez-vous" },
] as const

function Planche({ famille, survol, repos }: { famille: Famille; survol: Survol | null; repos: Repos | null }) {
  return (
    <main id="main" tabIndex={-1} style={s.page}>
      <section className="v3-bloc-fort" style={{ padding: "34px 40px 40px" }}>
        <h1 className="v3-titre-page" style={{ color: "var(--v3-blanc)" }}>
          Base commune
          <span style={{ display: "block", color: "var(--v3-pale)" }}>tirée de l&apos;accueil retenu (V3, fond 11 vert)</span>
        </h1>
        <p style={{ margin: "14px 0 0", maxWidth: "62ch", color: "var(--v3-pale)", fontSize: "15px", lineHeight: 1.45 }}>
          Variables --v3-*, composants .v3-* et cartes partagées (src/styles/clairiere/base-v3.css, src/components/clairiere/base/). Un écran se porte par &lt;Coquille version=&#123;3&#125; ecran=&quot;nom&quot;&gt; : sa structure ne change pas, ses couleurs passent en V3.
        </p>
        <div style={{ position: "absolute", right: "48px", top: "30px", color: "var(--v3-pale)" }}><Oiseaux largeur={110} /></div>
      </section>

      <Section titre="Couleurs" note="Le vert porte les blocs forts et les accents ; le fond reste crème, les surfaces de lecture blanches.">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "10px" }}>
          {COULEURS.map(([nom, hex, role]) => (
            <div key={nom} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <span style={{ width: 40, height: 40, borderRadius: 12, background: `var(${nom})`, boxShadow: "inset 0 0 0 1px var(--v3-ligne)", flex: "none" }} />
              <span style={{ fontSize: "13px", lineHeight: 1.3 }}><b>{nom}</b> {hex}<br /><span style={{ color: "var(--v3-encre-2)" }}>{role}</span></span>
            </div>
          ))}
        </div>
      </Section>

      <Section titre="Typographie" note="Atkinson Hyperlegible Next, celle de la coquille. Titres serrés (-0,035 em), texte à 1,45.">
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <p className="v3-titre-page">Titre de page, 34 px</p>
          <p className="v3-titre-bloc">Titre de bloc ou de carte, 18 px</p>
          <p className="v3-texte">Texte courant, 14,5 px, encre seconde. Les formations que vous gardez, rangées par année d&apos;études.</p>
          <p className="v3-chiffre">18 janv. <span className="v3-texte" style={{ fontWeight: 600, color: "var(--v3-encre)" }}>chiffre ou date, 24 px</span></p>
        </div>
      </Section>

      <Section titre="Champ, boutons, liens" note="Aplats, coins de 12 (18 pour le champ), aucune ombre. Survol : la flèche d'Envoyer part en diagonale, le soulignement du lien descend.">
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: "16px", alignItems: "start" }}>
          <div className="v3-bloc-fort" style={{ padding: "22px" }}>
            <div className="v3-champ">
              <textarea aria-label="Exemple de champ" placeholder="Ex. : quelles licences d'informatique près de Lyon ?" />
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13.5px", color: "var(--v3-encre-2)", marginRight: "auto" }}>{VERIFIE}Sources officielles</span>
                <button type="button" className="v3-bouton-contour" data-rond="" aria-label="Dicter">{MICRO}</button>
                <button type="button" className="v3-bouton">Envoyer{FLECHE}</button>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="v3-champ" data-fond="clair">
              <textarea aria-label="Exemple de champ sur fond clair" placeholder="Sur fond clair : contour d'encre léger" />
            </div>
            <div style={s.rangee}>
              <button type="button" className="v3-bouton">Bouton vert</button>
              <button type="button" className="v3-bouton" data-ton="encre">Bouton encre</button>
              <button type="button" className="v3-bouton-contour">Bouton contour</button>
            </div>
            <div style={s.rangee}>
              <a className="v3-lien" href="#main">Calendrier complet →</a>
              <a className="v3-action" href="#main">Voir mes échéances <span aria-hidden="true" className="r3-fleche">→</span></a>
            </div>
          </div>
        </div>
      </Section>

      <Section titre="Suggestions" note="Sur le vert : vertes cerclées de blanc, blanches au survol. Sur fond clair : vertes, encre au survol.">
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: "16px" }}>
          <div className="v3-bloc-fort" style={{ padding: "18px", ...s.rangee }}>
            <a className="v3-puce" href="#main">Licence ou BUT en informatique ?</a>
            <a className="v3-puce" href="#main">Devenir kiné : le parcours</a>
          </div>
          <div style={{ padding: "18px 0", ...s.rangee }}>
            <a className="v3-puce" data-fond="clair" href="#main">Licence ou BUT en informatique ?</a>
            <a className="v3-puce" data-fond="clair" href="#main">Prépa MPSI : mes chances ?</a>
          </div>
        </div>
      </Section>

      <Section titre="Pastilles" note="44 x 44, coins de 12. Les trois teintes de la maquette (vert pâle, soleil, encre) et le vert plein.">
        <div style={s.rangee}>
          <PastilleV3 ton="pale">{ICONES_V3.possibilites}</PastilleV3>
          <PastilleV3 ton="soleil">{ICONES_V3.echeances}</PastilleV3>
          <PastilleV3 ton="encre">{ICONES_V3.rdv}</PastilleV3>
          <PastilleV3 ton="vert">{ICONES_V3.possibilites}</PastilleV3>
          <PastilleV3 ton="pale" taille={36}>{ICONES_V3.echeances}</PastilleV3>
        </div>
      </Section>

      <section aria-label="Cartes" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <div className="v3-bloc" style={{ paddingBottom: "14px" }}>
          <h2 className="v3-titre-bloc">Cartes</h2>
          <p style={s.note}>
            Celles de l&apos;accueil sans compte (CartesV3, CarteV3). Place réservée pour l&apos;effet retenu : attributs repos et survol du conteneur. Essais sur cette page : ?repos=1 à 3, ?survol=1 à 3, ?cartes=montagne... Ici : famille {famille}, repos {repos ?? "1 (retenu)"}, survol {survol ?? "2 (retenu)"}.
          </p>
        </div>
        <CartesV3 label="Cartes de démonstration" style={{ height: "196px", flex: "none" }} famille={famille} survol={survol} repos={repos}>
          {CARTES_DEMO.map((c) => (
            <CarteV3 key={c.cle} cle={`demo-${c.cle}`} ton={c.ton} href={c.href} titre={c.titre} texte={c.texte} lien={c.lien} icone={ICONES_V3[c.cle]} motif={FAMILLES[famille][c.cle]} />
          ))}
        </CartesV3>
      </section>

      <Section titre="Motifs" note="Aplats, formes géométriques, rangés en trois plans. Les arbres se penchent et le soleil se lève au survol de leur carte ; le vol d'oiseaux dérive lentement.">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "14px" }}>
          {[
            ["Sapins et feuillu", <>{sapin(46, 76, 52, PALETTE_V3.vert)}{sapin(74, 76, 38, PALETTE_V3.milieu)}{feuillu(104, 76, 46, PALETTE_V3.loin, PALETTE_V3.milieu)}</>],
            ["Soleil sur l'horizon", <><circle cx="80" cy="66" r="24" fill={PALETTE_V3.soleil} /><path d="M0 84C40 70 84 66 160 66V84Z" fill={PALETTE_V3.pale} /></>],
            ["Chemin", <><path d="M0 84C36 70 78 61 116 60C138 60 152 62 160 64V84Z" fill={PALETTE_V3.pale} /><path d="M40 84C64 76 92 68 114 61L120 61C110 68 100 76 96 84Z" fill={PALETTE_V3.chemin} /></>],
            ...(["possibilites", "echeances", "rdv"] as const).map((k) => [`Carte ${k === "rdv" ? "Rendez-vous" : k === "echeances" ? "Échéances" : "Mes possibilités"} (arbres)`, MOTIFS_ARBRES[k]] as [string, ReactNode]),
          ].map(([nom, dessin]) => (
            <figure key={nom as string} style={{ margin: 0 }}>
              <div style={{ position: "relative", height: "96px", borderRadius: "14px", background: "var(--v3-creme)", overflow: "hidden" }}>
                <Motif>{dessin}</Motif>
              </div>
              <figcaption style={s.note}>{nom}</figcaption>
            </figure>
          ))}
          <figure style={{ margin: 0 }}>
            <div style={{ height: "96px", borderRadius: "14px", background: "var(--v3-vert)", color: "var(--v3-pale)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Oiseaux largeur={120} />
            </div>
            <figcaption style={s.note}>Oiseaux (vol du fond 11)</figcaption>
          </figure>
        </div>
      </Section>

      <section className="frise" aria-labelledby="mb-frise" style={{ height: "196px", flex: "none" }}>
        <div className="frise-tete">
          <h2 id="mb-frise">Frise des dates</h2>
          <a href="#main">{"Calendrier complet "}<span aria-hidden="true" className="fleche">→</span></a>
        </div>
        <ol className="jalons" style={{ listStyle: "none", margin: "22px 0 0", padding: "0" }}>
          {[["18 janv.", "Ouverture des vœux"], ["11 mars", "Dernier jour pour les vœux"], ["1er avril", "Confirmation des vœux"], ["1er juin", "Premières réponses"]].map(([d, q], i) => (
            <li key={d} className={i === 0 ? "jalon proche" : "jalon"}>
              <span className="pt"><SoleilJalon /></span>
              <span className="date">{d}</span>
              <span className="quoi">{q}</span>
            </li>
          ))}
        </ol>
      </section>

      <Section titre="Pièces remontées de la vague 1" note="Teintes douces, par démarche et par famille ; demi-soleil (.v3-demi-soleil, soleil, sur sa ligne avec data-sol, ou vert) ; petit soleil repère (.v3-repere) ; état vide (.v3-vide dans un .v3-bloc) ; socle sous un champ flottant (.v3-socle-champ). Les boutons Envoyer, Micro, Arrêter et Réessayer de main sont branchés sur ceux de la base dans tout écran porté, et le mouvement réduit y est commun.">
        <div style={s.rangee}>
          {TEINTES_DOUCES.map(([v, lib]) => (
            <span key={v} style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--v3-encre-2)" }}>
              <i style={{ width: "28px", height: "28px", borderRadius: "8px", background: `var(${v})`, boxShadow: "inset 0 0 0 1px var(--v3-ligne)" }} />
              <code>{v}</code> {lib}
            </span>
          ))}
        </div>
        <div style={{ ...s.rangee, marginTop: "18px", gap: "22px" }}>
          <i className="v3-demi-soleil" />
          <i className="v3-demi-soleil" data-sol="" />
          <i className="v3-demi-soleil" data-teinte="vert" style={{ "--v3-demi": "14px" } as CSSProperties} />
          <i className="v3-repere" />
          <span className="v3-texte">Demi-soleil, sur sa ligne, vert de 14 ; repère.</span>
        </div>
        <section className="v3-bloc v3-vide" aria-label="État vide" style={{ marginTop: "18px", boxShadow: "inset 0 0 0 1.5px var(--v3-ligne)" }}>
          <PastilleV3 ton="soleil">{ICONES_V3.echeances}</PastilleV3>
          <h3 className="v3-titre-bloc">Titre de l&apos;état vide</h3>
          <p className="v3-texte">Une phrase qui dit ce qui manque, sans rien inventer.</p>
          <Motif>{MOTIFS_ARBRES.echeances}</Motif>
        </section>
      </Section>

      <Section titre="Mouvement" note="Trois courbes : sortie douce (--v3-sortie), ressort (--v3-ressort), rebond (--v3-rebond). Durées : 180 ms (couleurs), 360 ms (icônes), 700 à 900 ms (arrivées, plans). Sous un mouvement réduit, rien ne bouge.">
        <div style={s.rangee}>
          {["Arrivée 1", "Arrivée 2", "Arrivée 3"].map((n, k) => (
            <div key={n} className="v3-arrivee" style={{ "--k": k, padding: "14px 18px", borderRadius: "var(--v3-r-bouton)", background: "var(--v3-pale)", color: "var(--v3-vert-3)", fontWeight: 700 } as CSSProperties}>{n}</div>
          ))}
          <span className="v3-texte">Les blocs montent l&apos;un après l&apos;autre (.v3-arrivee, --k pour le rang).</span>
        </div>
      </Section>
    </main>
  )
}

export function MaquetteBase({ famille, survol, repos }: { famille: Famille; survol: Survol | null; repos: Repos | null }) {
  return (
    <Coquille
      version={3}
      ecran="base"
      ordi={<Planche famille={famille} survol={survol} repos={repos} />}
      tel={<p style={{ padding: "24px", fontSize: "15px" }}>La base commune se montre sur ordinateur.</p>}
    />
  )
}
