/**
 * Poursuites parmi les formations enregistrées (OrientIA docs/panneau/CONTRAT-panneau.md, sections 5.2 et 5.3, règle
 * `VERS_MASTER` de la maquette retenue) : une licence, un BUT, une LAS ou un bachelor d'école d'ingénieurs mène, en
 * général, à un master ; et un master se prépare après l'une d'elles. Dans le même domaine affiché seulement, 8 liens
 * au plus. Repère général, jamais une passerelle propre à un établissement.
 */
import { domaineAffiche } from "@/lib/panneau/domaines"

export const MAX_LIENS = 8

interface Formation {
  id: string
  type?: string | null
  type_libelle?: string | null
  domaine?: string | null
}

/** Le cycle d'ingénieur (bac+5) ne mène pas au master : seul le bachelor (bac+3) compte. */
function verseMaster(f: Formation): boolean {
  if (f.type === "ecole_ingenieur") return !/bac \+ 5/i.test(f.type_libelle ?? "")
  return f.type === "but" || f.type === "licence" || f.type === "las"
}

export type Sens = "vers" | "depuis"

/**
 * Formations de `parmi` reliées à `f` : vers les masters si `f` y mène, depuis les licences, BUT, LAS et bachelors si
 * `f` est un master. Rend aussi le sens, pour dire « mène à » ou « se prépare après ».
 */
export function poursuites<T extends Formation>(f: Formation, parmi: readonly T[]): { sens: Sens; liees: T[] } | null {
  const domaine = domaineAffiche(f.domaine)
  if (!domaine) return null
  const memeDomaine = (g: T) => g.id !== f.id && domaineAffiche(g.domaine) === domaine
  if (verseMaster(f)) {
    const liees = parmi.filter((g) => memeDomaine(g) && g.type === "master").slice(0, MAX_LIENS)
    return liees.length ? { sens: "vers", liees } : null
  }
  if (f.type === "master") {
    const liees = parmi.filter((g) => memeDomaine(g) && verseMaster(g)).slice(0, MAX_LIENS)
    return liees.length ? { sens: "depuis", liees } : null
  }
  return null
}
