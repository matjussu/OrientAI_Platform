/**
 * Fiche d'école, variante B « chiffres d'abord » (ordre 2026-11-21-1625, choix de Matteo 15887). Dessine ce que
 * lib/clairiere/ecole-b.ts calcule depuis le bloc `ecole` de la route : le bandeau de quatre chiffres sous le titre,
 * puis un bloc de fiche par sujet (valeur du diplôme, coût, places, devenir) et les sources, où l'identifiant RNCP reste
 * cité. Sans bloc `ecole` (fiche d'avant le déploiement du moteur), la fiche garde la section en phrases.
 */
import type { Ecole, Fiche } from "@/lib/api/fiches-schemas"
import { bandeau, coutEcole, devenirEcole, placesEcole, SANS_DEVENIR, titreApres } from "@/lib/clairiere/ecole-b"

export function BandeauEcole({ e, f }: { e: Ecole; f: Fiche }) {
  return (
    <div className="grille-faits ecole-bandeau" data-section="ecole-bandeau">
      {bandeau(e, f).map((t) => (
        <span key={t.libelle} className={`fait${t.vide ? " vide" : ""}`}>
          <strong>{t.valeur}</strong>
          <span>{t.libelle}</span>
        </span>
      ))}
    </div>
  )
}

export function SectionsEcole({ e, f }: { e: Ecole; f: Fiche }) {
  const cout = coutEcole(e)
  const places = placesEcole(e, f)
  const dev = devenirEcole(e)
  const sources = f.selon_ecole?.sources ?? []
  return (
    <>
      {e.valeur && (
        <div className="f-section" data-section="ecole-valeur">
          <h4>CE QUE VAUT LE DIPLÔME</h4>
          <p className="ecole-texte">{e.valeur}</p>
        </div>
      )}
      {cout && (
        <div className="f-section" data-section="ecole-cout">
          <h4>COÛT</h4>
          <p className="ecole-texte">
            {cout.fort && <b>{cout.fort}</b>}
            {cout.texte}
          </p>
        </div>
      )}
      {places && (
        <div className="f-section" data-section="ecole-places">
          <h4>PLACES AUX CONCOURS 2026, TOUT LE PROGRAMME</h4>
          <ul className="ecole-places">
            {places.groupes.map((g) => (
              <li key={g.quand}>
                <span className="ecole-quand">{g.quand}</span>
                <span>{g.voies.join(", ")}</span>
              </li>
            ))}
          </ul>
          {places.notes.map((n) => (
            <p key={n} className="ecole-note">{n}</p>
          ))}
        </div>
      )}
      <div className="f-section" data-section="ecole-devenir">
        <h4>{titreApres(e)}</h4>
        {dev ? (
          <>
            <div className="f-promo">
              {dev.faits.map((x) => (
                <span key={x.libelle} className="fait">
                  <strong>{x.valeur}</strong>
                  <span>{x.libelle}</span>
                </span>
              ))}
            </div>
            <p className="ecole-note">{dev.note}</p>
            {dev.avertissement && <p className="ecole-note">{dev.avertissement}</p>}
          </>
        ) : (
          <p className="f-vide">{SANS_DEVENIR}</p>
        )}
      </div>
      {sources.length > 0 && (
        <p className="ecole-sources" data-section="ecole-sources">
          {"Sources : "}
          {sources.map((x, i) => (
            <span key={i}>
              {i > 0 && " ; "}
              {x.url ? (
                <a href={x.url} target="_blank" rel="noopener noreferrer">
                  {/^rncp_/.test(String(x.id ?? "")) && e.reconnaissance.rncp ? `France compétences, fiche ${e.reconnaissance.rncp}` : x.libelle}
                  <span className="sr-only">{", dans un nouvel onglet"}</span>
                </a>
              ) : (
                x.libelle
              )}
            </span>
          ))}
        </p>
      )}
    </>
  )
}
