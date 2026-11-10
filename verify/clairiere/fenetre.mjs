/**
 * Ce qu'une page doit tenir sur un écran d'ordinateur (Matteo 14319, 14320, 05/11) : aucun défilement, et tout ce qui se clique
 * dans la fenêtre. Rend la liste des défauts, vide si tout tient. Partagé par sans-defilement.verif.mjs et le parcours réel.
 *
 * Une conversation et un historique ont le droit de défiler : c'est leur nature, pas une page trop haute. D'où LIBRES.
 */
const LIBRES = [".conv-couche .lecture", ".conv-couche nav.side", "nav.side", "[data-fil]", "[data-clairiere-fil]"]

/**
 * Le contenu au repos : une carte qui entre passe sous la fenêtre le temps de son animation, ce n'est pas un débordement.
 * Et la police chargée : mesurée le 09/11 sur I10-6-ordi à 1366x650, la police de secours fait 667 px pour 650 (le titre passe sur deux
 * lignes) et la police du site 650. La CI de #161 a rendu 663 sans que #161 touche l'écran : la mesure tombait avant la police.
 */
export async function repos(page) {
  await page.evaluate(() => Promise.race([Promise.allSettled([document.fonts.ready, ...document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished)]), new Promise((f) => setTimeout(f, 3000))]))
}

export async function defauts(page) {
  return page.evaluate((libres) => {
    const out = []
    const H = innerHeight
    const W = innerWidth
    const nom = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : ""} « ${(el.textContent || el.getAttribute("aria-label") || el.getAttribute("placeholder") || "").trim().slice(0, 28)} »`
    const libre = (el) => libres.some((s) => el.closest(s))
    const racine = document.scrollingElement
    if (racine.scrollHeight > H + 1) out.push(`la page défile : ${racine.scrollHeight} pour ${H}`)
    for (const el of document.querySelectorAll("body *")) {
      // Un conteneur sans barre peut quand même être remonté par un focus : la page est alors coupée sans moyen de revenir.
      if (el.scrollTop > 0 && !libre(el)) out.push(`${nom(el).slice(0, 40)} est remonté de ${Math.round(el.scrollTop)} px`)
      if (!el.clientHeight || el.scrollHeight <= el.clientHeight + 1) continue
      const o = getComputedStyle(el).overflowY
      // .bas-defile sans barre : un contenu qui dépasse y serait coupé, c'est pire qu'un défilement.
      if ((o === "auto" || o === "scroll" || el.matches(".bas-defile")) && !libre(el)) out.push(`${nom(el).slice(0, 40)} défile : ${el.scrollHeight} pour ${el.clientHeight}`)
    }
    const zone = document.querySelector(".scene") ?? document.querySelector("main") ?? document.body
    for (const el of zone.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, iframe")) {
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue
      const b = el.getBoundingClientRect()
      if (b.width < 2 || b.height < 2 || libre(el)) continue
      if (b.bottom > H + 1 || b.top < -1 || b.right > W + 1 || b.left < -1) out.push(`${nom(el)} hors de la fenêtre : de ${Math.round(b.top)} à ${Math.round(b.bottom)} pour ${H}`)
      const cadre = el.closest(".of-esc, .pa-panneau, .pa-tuile")?.getBoundingClientRect()
      if (cadre && (b.bottom > cadre.bottom + 8 || b.top < cadre.top - 8)) out.push(`${nom(el)} sort de sa carte : ${Math.round(b.bottom)} pour ${Math.round(cadre.bottom)}`)
    }
    // La barre de progression et le logo ne passent pas au travers du titre (recette du 05/11, 2.png et 3.png).
    const h1 = [...document.querySelectorAll(".scene main h1")].find((x) => x.checkVisibility())?.getBoundingClientRect()
    const croise = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom - 1 && b.top < a.bottom - 1
    const barre = document.querySelector('.scene [role="img"][aria-label^="Étape"]')?.getBoundingClientRect()
    if (croise(h1, barre)) out.push("la barre de progression passe au travers du titre")
    const logo = document.querySelector('.scene img[alt="Clairière"]')?.getBoundingClientRect()
    if (croise(h1, logo)) out.push("le logo touche le titre")
    const sceau = document.querySelector('.scene .sc[data-sceau="ouvert"]')?.getBoundingClientRect()
    if (croise(sceau, logo)) out.push("le sceau touche le logo")
    return out
  }, LIBRES)
}
