/**
 * Défilement figé pour la comparaison, et son gardien (accord Jarvis du 15/10 18h48).
 *
 * Mesure qui l'impose (15/10, écran 7.1 ordinateur, l'atelier contre lui-même, facteur 2, seuil 0) : le seul passage
 * du conteneur de la page de overflow hidden à overflow auto donne 166 277 pixels d'écart (texte, dégradés et pastilles
 * semi-transparentes de la zone qui défile ; 7 variantes CSS essayées, aucune ne revient à 0), pour 0 élément déplacé
 * sur 292. C'est le tramage par Chromium d'un conteneur défilant, pas une mise en page différente.
 *
 * En prod, les pages défilent nativement (overflow auto). Pour la comparaison, chaque conteneur défilant déclaré par
 * l'état de l'écran est mis à sa position (haut ou bas), puis passé en overflow hidden à la même position. Le gardien
 * compare alors les boîtes de TOUS les éléments de la page entre les deux modes : la moindre différence fait échouer
 * l'écran, sinon l'image comparée au seuil 0 ne serait plus celle de la page servie.
 *
 * Leviers de falsification du gardien (passés par la spec ou par defilement.verif.mjs), appliqués au passage en
 * hidden seulement, chacun avec sa sonde (la valeur visée doit avoir changé) :
 *   decalage : padding-top du conteneur + 1 px (tout le contenu descend d'1 px)
 *   taille   : padding-bottom du dernier enfant du conteneur dans le flux + 1 px (il grandit sans bouger, rien
 *              d'autre ne change ; sa sonde est sa hauteur mesurée : un padding qui change sans agrandir la boîte, cas
 *              d'un enfant en position absolue de hauteur fixe, a été vu le 15/10 et ne prouverait rien)
 *
 * Défilement horizontal (position « gauche », 21/10 : rangée « Vos questions » du menu du téléphone, écran 1.5, passée
 * en défilement natif par l'ordre 2026-10-21-0827) : même gardien sur l'axe x, contrôle sur overflow-x, conteneur mis
 * au début ; leviers transposés, padding-left du conteneur (decalage, sonde : x du premier enfant) et dernier enfant élargi
 * d'1 px (taille, sonde : sa largeur).
 */

/** @typedef {{ selecteur: string, position: "haut" | "bas" | "gauche" }} Defilant */

const boites = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("body *")].map((e) => {
      const r = e.getBoundingClientRect()
      const id = e.id ? `#${e.id}` : ""
      const cl = typeof e.className === "string" && e.className ? `.${e.className.trim().split(/\s+/).join(".")}` : ""
      return { nom: `${e.localName}${id}${cl}`, boite: [r.x, r.y, r.width, r.height] }
    }),
  )

/**
 * Met chaque conteneur à sa position, le fige en overflow hidden et rend les écarts de boîtes entre les deux modes.
 * @param {import("@playwright/test").Page} page
 * @param {Defilant[]} defilants
 * @param {"decalage" | "taille" | null} levier
 * @returns {Promise<{ total: number, differences: string[] }>}
 */
export async function figerDefilement(page, defilants, levier = null) {
  if (!defilants?.length) throw new Error("figerDefilement : aucun conteneur déclaré")
  for (const d of defilants) {
    const etat = await page.evaluate(({ selecteur, position }) => {
      const els = document.querySelectorAll(selecteur)
      if (els.length !== 1) return { erreur: `${els.length} élément(s) pour ${selecteur}, 1 attendu` }
      const el = els[0]
      const axe = position === "gauche" ? "overflowX" : "overflowY"
      const oy = getComputedStyle(el)[axe]
      if (oy !== "auto" && oy !== "scroll") return { erreur: `${selecteur} n'est pas défilant (${axe} : ${oy})` }
      if (position === "gauche") el.scrollLeft = 0
      else el.scrollTop = position === "bas" ? el.scrollHeight : 0
      return { overflowY: oy, scrollTop: el.scrollTop, depasse: el.scrollHeight > el.clientHeight }
    }, d)
    if (etat.erreur) throw new Error(`figerDefilement : ${etat.erreur}`)
    if (d.position === "bas" && !etat.depasse) throw new Error(`figerDefilement : ${d.selecteur} ne dépasse pas, « bas » ne prouverait rien`)
  }
  const avant = await boites(page)

  for (const d of defilants) {
    const sonde = await page.evaluate(
      ({ selecteur, levier, horizontal }) => {
        const el = document.querySelector(selecteur)
        const haut = el.scrollTop
        const gauche = el.scrollLeft
        el.style.setProperty("overflow", "hidden", "important")
        el.scrollTop = haut
        el.scrollLeft = gauche
        if (el.scrollTop !== haut || el.scrollLeft !== gauche)
          return { erreur: `${selecteur} : position perdue au passage en hidden (${haut}, ${gauche} -> ${el.scrollTop}, ${el.scrollLeft})` }
        // Sonde : une boîte mesurée doit avoir changé (le premier enfant dans le flux descend pour decalage, le
        // dernier grandit pour taille).
        // Un enfant sans boîte (display: contents, éléments de liste de la rangée du menu) est remplacé par son premier
        // enfant : sa propre boîte est nulle, un levier posé sur lui ne déplacerait rien.
        const boite = (c) => (getComputedStyle(c).display === "contents" ? (c.firstElementChild ?? c) : c)
        const dansLeFlux = [...el.children].map(boite).filter((c) => !["absolute", "fixed"].includes(getComputedStyle(c).position))
        const viser = (cible, prop, temoin, mesure) => {
          if (!cible || !temoin) return { erreur: `${selecteur} : aucune cible pour le levier ${levier}` }
          const avantV = mesure(temoin.getBoundingClientRect())
          cible.style.setProperty(prop, `${parseFloat(getComputedStyle(cible).getPropertyValue(prop)) + 1}px`, "important")
          return { avant: avantV, apres: mesure(temoin.getBoundingClientRect()) }
        }
        if (levier === "decalage") return horizontal ? viser(el, "padding-left", dansLeFlux[0], (r) => r.x) : viser(el, "padding-top", dansLeFlux[0], (r) => r.y)
        if (levier === "taille")
          return horizontal
            ? // Largeur, pas padding-right : les cartes de la rangée ont une largeur fixe en border-box, un retrait ne les
              // agrandirait pas (levier sans effet, mesuré le 21/10).
              viser(dansLeFlux.at(-1), "width", dansLeFlux.at(-1), (r) => r.width)
            : viser(dansLeFlux.at(-1), "padding-bottom", dansLeFlux.at(-1), (r) => r.height)
        return {}
      },
      { selecteur: d.selecteur, levier, horizontal: d.position === "gauche" },
    )
    if (sonde.erreur) throw new Error(`figerDefilement : ${sonde.erreur}`)
    if (levier && sonde.avant === sonde.apres) throw new Error(`figerDefilement : levier ${levier} sans effet sur ${d.selecteur}`)
  }
  const apres = await boites(page)

  const differences = []
  if (apres.length !== avant.length) differences.push(`${avant.length} éléments en auto, ${apres.length} en hidden`)
  for (let i = 0; i < Math.min(avant.length, apres.length); i++) {
    if (avant[i].boite.join() !== apres[i].boite.join()) differences.push(`${avant[i].nom} : ${avant[i].boite.join(",")} -> ${apres[i].boite.join(",")}`)
  }
  return { total: avant.length, differences }
}
