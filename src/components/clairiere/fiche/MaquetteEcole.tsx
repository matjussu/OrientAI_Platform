/**
 * MAQUETTE, ne pas fusionner (ordre 2026-11-21-1500, B593 à B595). Deux variantes de la fiche d'école, pour que Matteo
 * choisisse sur captures. Ce composant ne s'affiche que si la fiche porte `maquette_ecole` et `maquette_variante`, blocs
 * que seul le harness de la maquette injecte (verify/maquettes/fiche-ecole/). La route de prod ne les envoie jamais.
 *
 * A : la section de l'école en quatre rubriques (diplôme, prix, places, devenir), titre = intitulé de l'Onisep.
 * B : un bandeau de quatre chiffres sous le titre, puis chaque sujet dans un bloc de la fiche ; titre = type de diplôme
 *     et école, intitulé de l'Onisep dessous.
 * Les deux : l'identifiant RNCP n'est plus dans une phrase, il reste dans la ligne des sources.
 */
import type { Fiche } from "@/lib/api/fiches-schemas"
import { nombre } from "@/lib/clairiere/fiche"

interface Voie { voie: string; nombre: number }
export interface MaquetteEcole {
  titre: string
  sous_titre: string | null
  type_court: string
  intitule_rncp: string
  entree: number
  sortie: number
  duree: number
  reconnaissance: string
  valeur: string
  rncp: string
  rncp_fin: string
  prix_total: number | null
  prix_an: number | null
  places: { groupes: { quand: string; voies: Voie[] }[]; notes: string[] } | null
  devenir: { suivis: number; emploi: number; etudes: number; autre: number; promo: string; mention: string | null; salaire: number | null; salaire_promo: string | null } | null
}
export type Variante = "A" | "B"

export const maquetteDe = (f: Fiche | null): { m: MaquetteEcole; v: Variante } | null => {
  const g = f as unknown as { maquette_ecole?: MaquetteEcole; maquette_variante?: Variante } | null
  return g?.maquette_ecole && (g.maquette_variante === "A" || g.maquette_variante === "B") ? { m: g.maquette_ecole, v: g.maquette_variante } : null
}

const pct = (v: number) => `${v} %`
const euros = (v: number) => `${nombre(v)} €`
const niveau = (m: MaquetteEcole) => `Bac+${m.sortie}`
const somme = (vs: Voie[]) => vs.reduce((s, x) => s + x.nombre, 0)

/** Titre et ligne sous le titre, selon la variante. */
export function titreMaquette(m: MaquetteEcole, v: Variante, etab: string | null): { titre: string; sous: string | null } {
  if (v === "A") return { titre: m.titre, sous: [m.sous_titre, etab].filter(Boolean).join(", ") || null }
  return { titre: `${m.type_court}, ${etab ?? ""}`.replace(/, $/, ""), sous: m.sous_titre ? `${m.titre}, ${m.sous_titre.toLowerCase()}` : m.titre }
}

export const etiquettesMaquette = (m: MaquetteEcole) => [`${niveau(m)} en ${m.duree} ans`, m.reconnaissance]

const Rubrique = ({ titre, children }: { titre: string; children: React.ReactNode }) => (
  <div className="mq-rubrique">
    <h5>{titre}</h5>
    {children}
  </div>
)

/** « 620 au concours SESAME », « 265 en admission internationale », « 10 sur titres (AST) ». */
const voie = (v: string) =>
  v === "Admission sur titres" ? "sur titres" : v === "AST" ? "sur titres (AST)" : /admission/i.test(v) ? `en ${v.toLowerCase().replace(/admissions internationales/, "admission internationale")}` : /^concours/i.test(v) ? `au ${v[0].toLowerCase()}${v.slice(1)}` : `au concours ${v}`

/** Les places du ministère valent pour tout le programme, tous campus : ce n'est pas la capacité de cette formation sur
 * Parcoursup (ESSEC : 620 au concours SESAME pour 290 places Parcoursup ; EGC : 70 pour 20). */
const PORTEE = "Chiffres du ministère pour tout le programme, tous campus confondus. Les places de cette formation sur Parcoursup sont dans le bloc Admission."

function Places({ p }: { p: NonNullable<MaquetteEcole["places"]> }) {
  return (
    <>
      <ul className="mq-places">
        {p.groupes.map((g) => (
          <li key={g.quand}>
            <span className="mq-quand">{g.quand}</span>
            <span>
              {g.voies.map((x, i) => (
                <span key={i}>
                  {i > 0 && ", "}
                  <b>{nombre(x.nombre)}</b> {voie(x.voie)}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      {[PORTEE, ...p.notes.filter((n) => !/tous campus/.test(n))].map((n) => (
        <p key={n} className="mq-note">{n}</p>
      ))}
    </>
  )
}

function Devenir({ d }: { d: NonNullable<MaquetteEcole["devenir"]> }) {
  return (
    <>
      <div className="f-promo">
        <span className="fait"><strong>{pct(d.emploi)}</strong><span>en emploi salarié en France</span></span>
        <span className="fait"><strong>{pct(d.etudes)}</strong><span>poursuivent leurs études</span></span>
        <span className="fait"><strong>{pct(d.autre)}</strong><span>autre situation, non détaillée</span></span>
      </div>
      <p className="mq-note">
        {`${nombre(d.suivis)} diplômés suivis 12 mois après, promotion ${d.promo}${d.mention ? `, ${d.mention}` : ""}.`}
        {d.salaire ? ` Salaire net médian : ${euros(d.salaire)} par mois (promotion ${d.salaire_promo}).` : ""}
      </p>
    </>
  )
}

const SANS_DEVENIR = "L'école ne publie pas encore le devenir de ses diplômés."

function Sources({ f, m }: { f: Fiche; m: MaquetteEcole }) {
  const s = f.selon_ecole?.sources ?? []
  return (
    <p className="mq-sources">
      {"Sources : "}
      {s.map((x, i) => (
        <span key={i}>
          {i > 0 && " ; "}
          {x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer">{x.id === "rncp_export_2026_11_17" ? `France compétences, fiche ${m.rncp}` : x.libelle}<span className="sr-only">{", dans un nouvel onglet"}</span></a> : x.libelle}
        </span>
      ))}
    </p>
  )
}

/** Variante A : la section de l'école, en quatre rubriques. */
export function SectionEcoleA({ f, m }: { f: Fiche; m: MaquetteEcole }) {
  return (
    <div className="f-section mq mq-a" data-section="selon-ecole" data-maquette="A">
      <h4>{"L'ÉCOLE ET SON DIPLÔME"}</h4>
      <Rubrique titre="Le diplôme">
        <p className="mq-texte">{m.valeur}</p>
      </Rubrique>
      {m.prix_total !== null && (
        <Rubrique titre="Prix">
          <p className="mq-texte"><b>{euros(m.prix_total)}</b>{` pour les ${m.duree} ans`}{m.prix_an ? `, environ ${euros(m.prix_an)} par an` : ""}</p>
        </Rubrique>
      )}
      {m.places && (
        <Rubrique titre="Places aux concours 2026, tout le programme">
          <Places p={m.places} />
        </Rubrique>
      )}
      <Rubrique titre="Après le diplôme">
        {m.devenir ? <Devenir d={m.devenir} /> : <p className="f-vide">{SANS_DEVENIR}</p>}
      </Rubrique>
      <Sources f={f} m={m} />
    </div>
  )
}

/** Variante B, haut de fiche : quatre chiffres. */
export function BandeauB({ f, m }: { f: Fiche; m: MaquetteEcole }) {
  const psup = f.rubriques.places
  const d = m.devenir
  // Devenir : la situation la plus fréquente des deux suivies (ESSEC : 64 % poursuivent, 8 % en emploi).
  const dev: [string, string] = !d ? ["Pas publié", "devenir des diplômés"] : d.etudes > d.emploi ? [pct(d.etudes), "poursuivent leurs études"] : [pct(d.emploi), "en emploi 12 mois après"]
  const faits: [string, string][] = [
    [niveau(m), m.reconnaissance.replace("Visé par l'État, ", "visé, ")],
    ...(m.prix_an ? [[euros(m.prix_an), "par an environ"] as [string, string]] : []),
    ...(psup ? [[String(nombre(psup.valeur)), `places sur Parcoursup en ${psup.session ?? ""}`.trim()] as [string, string]] : []),
    dev,
  ]
  return (
    <div className="grille-faits mq mq-b-bandeau" data-maquette="B">
      {faits.map(([v, l]) => (
        <span key={l} className={`fait${v === "Pas publié" ? " vide" : ""}`}>
          <strong>{v}</strong>
          <span>{l}</span>
        </span>
      ))}
    </div>
  )
}

/** Variante B, corps : un bloc de fiche par sujet, à la place de la section de l'école. */
export function BlocsEcoleB({ f, m }: { f: Fiche; m: MaquetteEcole }) {
  const apres = m.type_court === "Diplôme visé" ? "APRÈS LE DIPLÔME" : `APRÈS LE ${m.type_court.toUpperCase()}`
  return (
    <>
      <div className="f-section mq" data-section="selon-ecole" data-maquette="B">
        <h4>CE QUE VAUT LE DIPLÔME</h4>
        <p className="mq-texte">{m.valeur}</p>
      </div>
      {m.prix_total !== null && (
        <div className="f-section mq">
          <h4>COÛT</h4>
          <p className="mq-texte"><b>{euros(m.prix_total)}</b>{` pour les ${m.duree} ans`}{m.prix_an ? `, environ ${euros(m.prix_an)} par an` : ""}</p>
        </div>
      )}
      {m.places && (
        <div className="f-section mq">
          <h4>PLACES AUX CONCOURS 2026, TOUT LE PROGRAMME</h4>
          <Places p={m.places} />
        </div>
      )}
      <div className="f-section mq">
        <h4>{apres}</h4>
        {m.devenir ? <Devenir d={m.devenir} /> : <p className="f-vide">{SANS_DEVENIR}</p>}
      </div>
      <Sources f={f} m={m} />
    </>
  )
}
