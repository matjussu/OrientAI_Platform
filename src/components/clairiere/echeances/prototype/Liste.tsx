"use client"

import { parMois, TEXTES } from "@/lib/clairiere/echeances"

import { CadreOrdi, CadreTel, Coche, compte, dateLigne, Etiquette, Filtres, Jauge, Note, Prochaine, Rebours, TitreLien } from "./Communs"
import { axe, DEBUT_ANNEE, parFaiteLe, parFin, type Item, type Proto } from "./donnees"

/**
 * PROTOTYPE, à jeter (ordre 2026-11-11-0051). Direction 1, « La liste d'abord ». Axe : l'urgence. La page répond
 * d'abord à « qu'est-ce que je dois faire ? » : Maintenant (ouvert aujourd'hui), Bientôt (ouvre dans 30 jours ou
 * moins), Plus tard (rangé par mois, en lignes courtes), puis Déjà fait, replié. En haut, la progression et une frise
 * réduite à un trait où chaque étape est un point posé à son dernier jour.
 * Grille de l'ordinateur : toutes les lignes partagent les mêmes 5 colonnes (date 148, texte, compte à rebours 176,
 * démarche 168, coche 44), et chaque contenu part du bord gauche de sa colonne.
 */

function groupes(p: Proto) {
  const tete = p.tete?.etape.id
  const actives = p.visibles.filter((i) => i.statut === "ouverte" || i.statut === "a-venir").filter((i) => i.etape.id !== tete).sort(parFin)
  const maintenant = actives.filter((i) => i.statut === "ouverte")
  const bientot = actives.filter((i) => i.statut === "a-venir" && !i.lointaine)
  const loin = actives.filter((i) => i.lointaine)
  const mois = parMois(loin.map((i) => i.etape)).map((m) => ({ titre: m.titre, items: m.etapes.map((e) => loin.find((i) => i.etape === e)!) }))
  const faites = p.visibles.filter((i) => i.statut === "faite").sort(parFaiteLe)
  return { maintenant, bientot, mois, faites }
}

function Ligne({ p, it, tel, courte = false }: { p: Proto; it: Item; tel: boolean; courte?: boolean }) {
  return (
    <li className="d1-ligne" data-tel={tel || undefined} data-statut={it.statut} data-urgente={it.urgente || undefined} data-courte={courte || undefined}>
      <span className="d1-quand">{dateLigne(it)}</span>
      <div className="d1-quoi">
        <TitreLien etape={it.etape} />
        {!courte && it.etape.detail && <span className="d1-detail">{it.etape.detail}</span>}
      </div>
      <span className="d1-rb">
        <Rebours it={it} />
      </span>
      <span className="d1-tag">
        <Etiquette d={it.etape.demarche} />
      </span>
      <Coche p={p} it={it} />
    </li>
  )
}

function Section({ id, titre, sous, children }: { id: string; titre: string; sous?: string; children: React.ReactNode }) {
  return (
    <section className="d1-section" aria-labelledby={id}>
      <h2 id={id} className="d1-h">
        {titre}
        {sous && <small>{sous}</small>}
      </h2>
      {children}
    </section>
  )
}

/** Frise réduite : un trait de décembre (ou d'aujourd'hui s'il est plus tôt) à fin septembre, un point par étape. */
function FriseReduite({ p, tel }: { p: Proto; tel: boolean }) {
  const a = axe(p.jour < DEBUT_ANNEE ? p.jour : DEBUT_ANNEE)
  const xa = a.x(p.jour)
  return (
    <div className="d1-frise" aria-hidden="true">
      <div className="d1-fm">
        {a.mois.map((m) => (
          <span key={m.iso} style={{ left: `${m.g * 100}%` }} data-passe={m.d <= xa || undefined}>
            {tel ? m.court.slice(0, 1).toUpperCase() : m.court}
          </span>
        ))}
      </div>
      <div className="d1-ft">
        <span className="d1-ft-passe" style={{ width: `${xa * 100}%` }} />
        {a.mois.slice(1).map((m) => (
          <i key={m.iso} className="d1-cran" style={{ left: `${m.g * 100}%` }} />
        ))}
        {/* Deux étapes au même dernier jour : les points s'empilent au-dessus du trait (--k), au lieu de se couvrir. */}
        {p.visibles
          .filter((i) => i.statut !== "passee")
          .map((i, n, l) => (
            <b
              key={i.etape.id}
              className={`d1-pt ${i.etape.demarche}`}
              data-statut={i.statut}
              data-urgente={i.urgente || undefined}
              style={{ left: `${a.x(i.etape.fin) * 100}%`, "--k": l.slice(0, n).filter((j) => j.etape.fin === i.etape.fin).length } as React.CSSProperties}
            />
          ))}
        <span className="d1-auj" style={{ left: `${xa * 100}%` }}>
          <i className="v3-demi-soleil" />
        </span>
      </div>
    </div>
  )
}

function Corps({ p, tel }: { p: Proto; tel: boolean }) {
  if (!p.pret) return null
  const g = groupes(p)
  const c = compte(p.visibles)
  const sfx = tel ? "-tel" : ""
  return (
    <>
      <div className="d1-bandeau">
        <div className="d1-prog">
          <span className="d1-prog-n">
            <b>{c.faites}</b> {c.faites > 1 ? "faites" : "faite"} sur {c.total}
          </span>
          <Jauge faites={c.faites} total={c.total} libelle="Étapes" />
        </div>
        <FriseReduite p={p} tel={tel} />
      </div>
      <Prochaine p={p} id={`d1-pe${sfx}`} />
      {g.maintenant.length > 0 && (
        <Section id={`d1-maint${sfx}`} titre="Maintenant" sous="Ouvert aujourd'hui">
          <ul className="d1-liste">
            {g.maintenant.map((i) => (
              <Ligne key={i.etape.id} p={p} it={i} tel={tel} />
            ))}
          </ul>
        </Section>
      )}
      {g.bientot.length > 0 && (
        <Section id={`d1-bientot${sfx}`} titre="Bientôt" sous="Ouvre dans 30 jours ou moins">
          <ul className="d1-liste">
            {g.bientot.map((i) => (
              <Ligne key={i.etape.id} p={p} it={i} tel={tel} />
            ))}
          </ul>
        </Section>
      )}
      {g.mois.length > 0 && (
        <Section id={`d1-tard${sfx}`} titre="Plus tard">
          {g.mois.map((m) => (
            <div key={m.titre} className="d1-mois">
              <h3>{m.titre}</h3>
              <ul className="d1-liste">
                {m.items.map((i) => (
                  <Ligne key={i.etape.id} p={p} it={i} tel={tel} courte />
                ))}
              </ul>
            </div>
          ))}
        </Section>
      )}
      {g.faites.length > 0 && (
        <details className="d1-faites">
          <summary>
            <span>{TEXTES.titreFaites}</span>
            <span className="d1-faites-n">{g.faites.length}</span>
          </summary>
          <ul className="d1-liste">
            {g.faites.map((i) => (
              <Ligne key={i.etape.id} p={p} it={i} tel={tel} courte />
            ))}
          </ul>
        </details>
      )}
      <Note />
    </>
  )
}

export function ListeOrdi({ p }: { p: Proto }) {
  return (
    <CadreOrdi p={p} dir="liste" entete={<Filtres p={p} tel={false} />}>
      <Corps p={p} tel={false} />
    </CadreOrdi>
  )
}

export function ListeTel({ p }: { p: Proto }) {
  return (
    <CadreTel p={p} dir="liste">
      <Filtres p={p} tel />
      <Corps p={p} tel />
    </CadreTel>
  )
}
