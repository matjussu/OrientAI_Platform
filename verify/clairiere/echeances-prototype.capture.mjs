/**
 * PROTOTYPE, à jeter (ordre 2026-11-11-0051) : captures de la page Échéances, avant (route /echeances, main) et les
 * trois directions (/prototypes/echeances?v=2..4), plus v=1 (la page de main rendue par la route du prototype) comme
 * témoin que la route ne change rien à l'avant. Forme de frise-prototype.capture.mjs : Playwright et settle() du
 * verify-kit, horloge fixe, doublure du serveur de comptes (/api/v1/**), mouvement réduit.
 *   node verify/clairiere/echeances-prototype.capture.mjs <BASE> <LxH> <sortie>
 * Page entière : la page défile dans son conteneur (.ech-defile) ; la fenêtre est agrandie de ce qui dépasse, puis
 * capturée. Cas : classe et étapes cochées (doublure de /api/v1/moi et du stockage local), à horloge fixe.
 * Par capture : image, erreurs de la console sans filtre, débordement de côté, textes qui se chevauchent, boutons de
 * moins de 44 px au téléphone, et les alignements que chaque direction annonce (colonnes de lignes, bords de la frise).
 * Leviers de falsification : SABOTAGE=chevauche pose le 2e texte de la page sur le 1er (le contrôle de chevauchement
 * doit rougir) ; SABOTAGE=grille décale de 3 px une colonne d'une ligne (le contrôle d'alignement doit rougir).
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const [BASE, TAILLE, OUT] = process.argv.slice(2)
const [w, h] = TAILLE.split("x").map(Number)
const tel = w < 768
mkdirSync(OUT, { recursive: true })
const SABOTAGE = process.env.SABOTAGE
const SEULS = process.env.CAS ? process.env.CAS.split(",") : null

const moi = (classe) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe, voie: "generale", notifications: false, appareil_marque: null })
const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } })
const OFFRES = { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } }
const COCHEES = JSON.stringify({ version: 1, completions: { "parcoursup-voeux-2027": { completedAt: "2027-02-10T18:20:00.000Z" }, "dse-2027": { completedAt: "2027-03-02T17:05:00.000Z" } } })
const MARS = "2027-03-05T10:00:00+01:00"

// [nom, horloge, classe, étapes cochées]
const CAS = [
  ["terminale", MARS, "Terminale", null],
  ["terminale-cochee", MARS, "Terminale", COCHEES],
  ["seconde", MARS, "Seconde", null],
  ["licence2-monmaster", MARS, "Licence 2", null],
  ["classe-inconnue", MARS, null, null],
  ["terminale-11-novembre", "2026-11-11T10:00:00+01:00", "Terminale", null],
].filter(([n]) => !SEULS || SEULS.includes(n))
const VERSIONS = [
  ["avant", "/echeances"],
  ["v1-actuelle", "/prototypes/echeances?v=1&barre=0"],
  ["liste", "/prototypes/echeances?v=2&barre=0"],
  ["calendrier", "/prototypes/echeances?v=3&barre=0"],
  ["themes", "/prototypes/echeances?v=4&barre=0"],
].filter(([n]) => !process.env.VERSIONS || process.env.VERSIONS.split(",").includes(n))

async function capturer(nav, [cas, horloge, classe, cochees], [version, chemin]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", deviceScaleFactor: tel ? 2 : 1, hasTouch: tel, isMobile: false })
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date(horloge))
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  const json = (r, s, c) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(c) })
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    if (u === "/api/v1/moi") return json(r, 200, moi(classe))
    if (u === "/api/v1/offres") return json(r, 200, OFFRES)
    if (u === "/api/v1/paiement/etat") return json(r, 200, { etat: "" })
    return json(r, 200, { ok: true })
  })
  await page.addInitScript(
    ([p, c]) => {
      try {
        localStorage.setItem("orientai_profile_v1", p)
        if (c) localStorage.setItem("orientai_calendar_completions_v1", c)
      } catch {}
    },
    [PROFIL, cochees],
  )
  await page.goto(BASE + chemin, { waitUntil: "networkidle" }).catch(() => {})
  const vue = tel ? ".cq-tel" : ".cq-ordi"
  const defile = `${vue} .ech-defile`
  await page.waitForSelector(defile, { timeout: 20000 }).catch((e) => erreurs.push("attente: " + e.message))
  await settle(page, { extraMs: 700 })
  const surplus = await page.$eval(defile, (el) => el.scrollHeight - el.clientHeight).catch(() => 0)
  if (surplus > 0) {
    await page.setViewportSize({ width: w, height: h + surplus })
    await settle(page, { extraMs: 400 })
  }
  if (SABOTAGE) {
    await page.evaluate(([s, vue]) => {
      const racine = document.querySelector(`${vue} main`)
      if (s === "chevauche") {
        const t = [...racine.querySelectorAll("h2, .ech-titre")].filter((e) => e.getBoundingClientRect().width > 0)
        if (t[1]) {
          const a = t[0].getBoundingClientRect(), b = t[1].getBoundingClientRect()
          t[1].style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px)`
        }
      }
      if (s === "grille") {
        // La coche de la 2e ligne d'une famille que le contrôle mesure à toutes les tailles (première version : une cellule
        // non mesurée au téléphone et la coche du « Déjà fait » du calendrier, restées vertes, 11/11).
        const l = racine.querySelectorAll(".d1-ligne .coche, .d2-periode .d2-ligne .coche, .d3-ligne .coche")
        if (l[1]) l[1].style.transform = "translateX(3px)"
      }
    }, [SABOTAGE, vue])
  }
  const mesure = await page.evaluate(([vue, tel]) => {
    const racine = document.querySelector(`${vue} main`)
    const r = (e) => e.getBoundingClientRect()
    const deborde = Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
    if (!racine) return { deborde, absente: true }
    const visible = (e) => {
      const b = r(e)
      if (b.width < 1 || b.height < 1) return false
      for (let x = e; x; x = x.parentElement) {
        const s = getComputedStyle(x)
        if (s.display === "none" || s.visibility === "hidden" || x.hidden || x.closest("[aria-hidden='true'] .vh")) return false
      }
      // Contenu d'un <details> replié : Chrome lui garde des boîtes sans le peindre (::details-content), ce n'est pas
      // un texte à l'écran (mesure du 11/11, « Déjà fait » replié compté sur la note).
      return !e.closest(".vh") && !e.closest("details:not([open]) > :not(summary)")
    }
    // Rangée qui défile de côté exprès (filtres et mois au téléphone, comme les filtres de main) : son texte peut
    // sortir du cadre, à condition que la rangée défile vraiment ; une rangée qui déborde sans défiler reste rouge.
    const rangee = (e) => {
      for (let x = e.parentElement; x && x !== racine; x = x.parentElement) {
        const o = getComputedStyle(x).overflowX
        if ((o === "auto" || o === "scroll") && x.scrollWidth > x.clientWidth) return x
      }
      return null
    }
    // Textes : éléments qui portent eux-mêmes un nœud texte non vide.
    const textes = [...racine.querySelectorAll("*")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && visible(e))
    const boites = textes.map((e) => {
      const rg = document.createRange()
      rg.selectNodeContents(e)
      // Texte rogné par un parent (overflow autre que visible, ex. une barre trop courte pour son nom) : seule la part
      // peinte compte (11/11 : « Vœux » entièrement rogné comptait comme chevauchant « Dossier »).
      let clip = { left: -1e9, top: -1e9, right: 1e9, bottom: 1e9 }
      for (let x = e.parentElement; x && x !== racine; x = x.parentElement) {
        const st = getComputedStyle(x)
        if (st.overflowX !== "visible" || st.overflowY !== "visible") {
          const b = r(x)
          clip = { left: Math.max(clip.left, b.left), top: Math.max(clip.top, b.top), right: Math.min(clip.right, b.right), bottom: Math.min(clip.bottom, b.bottom) }
        }
      }
      const rs = [...rg.getClientRects()]
        .map((x) => ({ left: Math.max(x.left, clip.left), right: Math.min(x.right, clip.right), top: Math.max(x.top, clip.top), bottom: Math.min(x.bottom, clip.bottom) }))
        .filter((x) => x.right - x.left > 0.5 && x.bottom - x.top > 0.5)
      return { e, rs }
    })
    const peints = boites.filter((b) => b.rs.length)
    const chevauchements = []
    for (let i = 0; i < peints.length; i++)
      for (let j = i + 1; j < peints.length; j++) {
        const A = peints[i], B = peints[j]
        if (A.e.contains(B.e) || B.e.contains(A.e)) continue
        const touche = A.rs.some((a) => B.rs.some((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1))
        if (touche) chevauchements.push([A.e.textContent.trim().slice(0, 30), B.e.textContent.trim().slice(0, 30)])
      }
    const br = r(racine)
    const rangees = [...new Set(boites.map((b) => rangee(b.e)).filter(Boolean))].map((x) => `${x.className.split(" ")[0]} ${x.clientWidth}/${x.scrollWidth}`)
    const horsCadre = boites.filter((b) => !rangee(b.e)).filter((b) => b.rs.some((x) => x.right > br.right + 1 || x.left < br.left - 1)).map((b) => b.e.textContent.trim().slice(0, 30))
    // Cibles du téléphone : boutons et onglets de moins de 44 px de haut ou de large (liens de texte exemptés).
    const petits = tel ? [...racine.querySelectorAll("button, summary, [role=tab]")].filter(visible).map((e) => [e, r(e)]).filter(([, b]) => b.height < 43.5 || b.width < 43.5).map(([e, b]) => `${(e.getAttribute("aria-label") || e.textContent).trim().slice(0, 24)} ${Math.round(b.width)}x${Math.round(b.height)}`) : []
    // Alignements annoncés : pour chaque famille de lignes, le bord gauche de chaque colonne est le même partout.
    const colonnes = (ligne, cellules) => {
      const ls = [...racine.querySelectorAll(ligne)].filter(visible)
      return cellules.map((c) => {
        const xs = new Set(ls.map((l) => l.querySelector(c)).filter((x) => x && visible(x)).map((x) => Math.round(r(x).left - r(x.closest(ligne).parentElement).left)))
        return { cellule: c, n: ls.length, bords: [...xs] }
      })
    }
    const alignements = {
      liste: colonnes(".d1-ligne", tel ? [".d1-quand", ".coche"] : [".d1-quand", ".d1-quoi", ".d1-rb", ".d1-tag", ".coche"]),
      calendrier: colonnes(".d2-periode .d2-ligne", [".d2-quand", ".d2-quoi", ".coche"]),
      themes: colonnes(".d3-ligne", [".d3-quand", ".d3-quoi", ".coche"]),
      actuelle: colonnes(".ech-ligne:not(.faite)", tel ? [".coche"] : [".ech-quand", ".ech-quoi", ".coche"]),
    }
    const desalignes = Object.entries(alignements).flatMap(([k, cs]) => cs.filter((c) => c.bords.length > 1).map((c) => `${k} ${c.cellule} ${c.bords.join("/")}`))
    // Calendrier : la bande du mois choisi a les mêmes bords que son bouton.
    const bande = racine.querySelector(".d2-cal .d2-bande")
    const bouton = racine.querySelector(".d2-cal .d2-m[aria-pressed='true']")
    const ecartBande = bande && bouton ? Math.max(Math.abs(r(bande).left - r(bouton).left), Math.abs(r(bande).right - r(bouton).right)) : null
    // Thèmes : trois colonnes de même largeur.
    const larg = [...racine.querySelectorAll(".d3-colonnes > .d3-theme")].map((e) => Math.round(r(e).width))
    return { deborde, rangees, textes: boites.length, chevauchements, horsCadre, petits, desalignes, ecartBande, largeursThemes: larg, hauteur: Math.round(document.documentElement.scrollHeight) }
  }, [vue, tel])
  // Clavier (CLAVIER=1, ordinateur) : 40 appuis sur Tab depuis le début de la page ; pour chaque arrêt, son texte, sa
  // hauteur dans la page et la présence d'un contour visible (outline ou anneau). L'ordre doit descendre la page.
  let clavier = null
  if (process.env.CLAVIER && !tel) {
    clavier = []
    await page.evaluate(() => document.activeElement?.blur())
    for (let k = 0; k < 40; k++) {
      await page.keyboard.press("Tab")
      clavier.push(
        await page.evaluate(() => {
          const e = document.activeElement
          if (!e || e === document.body) return null
          const s = getComputedStyle(e)
          const b = e.getBoundingClientRect()
          // L'anneau natif de Chromium est un outline de style « auto » (largeur 1) : visible, il compte (piège du 10/11).
          const contour = s.outlineStyle === "auto" || (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2) || /inset|0px 0px 0px [2-9]/.test(s.boxShadow)
          const ligne = e.closest("li, section, [role=group], .pe3-tete, .ech-tete") ?? e
          const yl = Math.round(ligne.getBoundingClientRect().top + window.scrollY)
          return { t: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 28), y: Math.round(b.top + window.scrollY), yl, x: Math.round(b.left), contour, main: !!e.closest("main") }
        }),
      )
    }
  }
  const nom = `${cas}-${version}`
  await page.screenshot({ path: `${OUT}/${nom}.png` })
  await ctx.close()
  return { cas, version, erreurs, clavier, ...mesure }
}

const nav = await chromium.launch()
const resultats = []
for (const c of CAS)
  for (const v of VERSIONS) {
    const r = await capturer(nav, c, v)
    resultats.push(r)
    const rouge = !r.textes || r.erreurs.length || r.deborde || r.chevauchements?.length || r.horsCadre?.length || r.petits?.length || (r.version !== "avant" && r.version !== "v1-actuelle" && r.desalignes?.length) || (r.ecartBande ?? 0) > 1 || (r.largeursThemes?.length > 0 && new Set(r.largeursThemes).size > 1)
    console.log(
      `${rouge ? "ROUGE" : "vert "} ${r.cas} ${r.version} | erreurs ${r.erreurs.length} ${r.erreurs.slice(0, 2).join(" / ").slice(0, 160)} | déborde ${r.deborde} | textes ${r.textes} | chevauchements ${r.chevauchements?.length} ${JSON.stringify(r.chevauchements?.slice(0, 2))} | hors cadre ${r.horsCadre?.length} ${JSON.stringify(r.horsCadre)} | rangées ${JSON.stringify(r.rangees)} | petits ${JSON.stringify(r.petits)} | désalignés ${JSON.stringify(r.desalignes)} | bande ${r.ecartBande} | colonnes ${r.largeursThemes}`,
    )
  }
await nav.close()
if (!resultats.length) throw new Error("aucune capture : une preuve sur zéro capture ne prouve rien")
writeFileSync(`${OUT}/resultats.json`, JSON.stringify(resultats, null, 2))
