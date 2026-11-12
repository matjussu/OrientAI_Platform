/**
 * Finition de la page Échéances (ordre 2026-11-11-1300) : captures, mesures et sondes d'interaction de /echeances.
 *   node verify/clairiere/echeances-finition.capture.mjs <BASE> <LxH> <sortie>
 * Le même script tourne contre la build de main (avant) et contre celle de la branche (après) ; un serveur à la fois.
 * Forme de echeances-prototype.capture.mjs (ordre 0051) : Playwright et settle() du kit, horloge fixe (5 mars 2027 :
 * les vœux ferment dans 6 jours), doublure du serveur de comptes, page entière (fenêtre agrandie du surplus de
 * .ech-defile), mouvement réduit pour les images fixes.
 *
 * Mesures (images fixes, chaque cas) : erreurs de la console sans filtre, débordement de côté, textes qui se touchent,
 * textes hors du cadre, cibles de moins de 44 px au téléphone ; alignement des cartes (bord gauche de la date, du texte
 * et de la coche, bord droit de l'étiquette de démarche, les mêmes d'une carte à l'autre, mesurés par rapport à leur
 * liste) ; calendrier : chaque libellé de piste sur une ligne, chaque étiquette de mois au même écart du bord de sa
 * colonne. Pièges de mesure déjà payés (mémoire reference_controles_texte_captures) : texte rogné par un parent compté
 * pour sa part peinte, rangée qui défile de côté exemptée seulement si elle défile vraiment.
 *
 * Sondes (SONDES=1, après seulement : elles visent le comportement neuf) :
 *   carte    un clic sur le texte de détail d'une carte ouvre UNE page, à l'adresse du lien officiel de l'étape ;
 *   coche    un clic sur la coche n'ouvre aucune page ; la ligne est marquée sortante, la case est remplie à 200 ms,
 *            la ligne quitte sa liste et l'étape est dans « Déjà fait » à 700 ms ; la ligne suivante remonte par au
 *            moins deux positions intermédiaires (pas de saut) ;
 *   reprise  un second clic sur la coche à 150 ms : la ligne reste, l'étape n'est pas faite ;
 *   reduit   en mouvement réduit, la ligne a quitté sa liste dès l'image suivante, sans position intermédiaire ;
 *   barre    un clic sur la barre « Demande de bourse » amène sa ligne dans la vue, la met en évidence et pose le focus
 *            sur son titre ; au clavier (Entrée sur la barre), pareil ; la barre « Vœux » (étape en tête) mène au bloc
 *            Prochaine étape ;
 *   refaire  « Remettre à faire » (cas coché) : l'étape quitte « Déjà fait » et revient dans son mois ;
 *   survol   à la souris, la carte survolée prend le fond vert doux ; au téléphone (hover: none), rien.
 * Leviers de falsification (SONDES=1, chacun doit rougir sa sonde) : SABOTAGE=lien (lien non étiré), coche (lien
 * étiré au-dessus de la coche), saut (ligne sans transition), barre (clic de la barre intercepté avant React) ; et sur les
 * images fixes SABOTAGE=grille (une date décalée de 3 px).
 * VIDEO=1 : enregistre une courte séquence (survol, coche, barre, remettre à faire) dans <sortie>/video/.
 * Sortie : resultats.json, une ligne par cas ; code de sortie 1 si une mesure ou une sonde est hors règle.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const [BASE, TAILLE, OUT] = process.argv.slice(2)
const [w, h] = TAILLE.split("x").map(Number)
const tel = w < 768
mkdirSync(OUT, { recursive: true })
const SABOTAGE = process.env.SABOTAGE

const moi = (classe) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe, voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true })
const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } })
const OFFRES = { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } }
const COCHEES = JSON.stringify({ version: 1, completions: { "parcoursup-voeux-2027": { completedAt: "2027-02-10T18:20:00.000Z" }, "dse-2027": { completedAt: "2027-03-02T17:05:00.000Z" } } })
const MARS = "2027-03-05T10:00:00+01:00"
const CAS = [
  ["terminale", "Terminale", null],
  ["terminale-cochee", "Terminale", COCHEES],
  ["licence2-monmaster", "Licence 2", null],
].filter(([n]) => !process.env.CAS || process.env.CAS.split(",").includes(n))

const SABOTAGES_CSS = {
  lien: ".ech-titre::after { display: none !important }",
  // Le lien étiré passe au-dessus de la coche. Première version (coche en position static, 11/11) : son fond ::before
  // couvrait alors toute la carte et c'est la sonde « carte » qui rougissait, pas « coche » : levier refait.
  coche: ".ech-titre::after { z-index: 2 !important }",
  saut: ".ech-item, .mois-e { transition: none !important }",
}

async function ouvrir(nav, [, classe, cochees], { reduit = true, video = null } = {}) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: reduit ? "reduce" : "no-preference", deviceScaleFactor: tel ? 2 : 1, hasTouch: tel, isMobile: tel, ...(video && { recordVideo: { dir: video, size: { width: w, height: h } } }) })
  // Les liens officiels s'ouvrent dans un onglet : on note l'adresse demandée, sans sortir sur le réseau.
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<title>lien officiel</title>" }))
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date(MARS))
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  const json = (r, c) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(c) })
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    return json(r, u === "/api/v1/moi" ? moi(classe) : u === "/api/v1/offres" ? OFFRES : u === "/api/v1/paiement/etat" ? { etat: "" } : { ok: true })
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
  await page.goto(BASE + "/echeances", { waitUntil: "networkidle" }).catch(() => {})
  const vue = tel ? ".cq-tel" : ".cq-ordi"
  await page.waitForSelector(`${vue} .ech-defile`, { timeout: 20000 }).catch((e) => erreurs.push("attente: " + e.message))
  await settle(page, { extraMs: 1200 })
  if (SABOTAGES_CSS[SABOTAGE]) await page.addStyleTag({ content: SABOTAGES_CSS[SABOTAGE] })
  return { ctx, page, erreurs, vue }
}

async function mesurer(page, vue) {
  return page.evaluate(([vue, tel, sabotage]) => {
    const racine = document.querySelector(`${vue} main`)
    const r = (e) => e.getBoundingClientRect()
    const deborde = Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
    if (!racine) return { deborde, absente: true }
    if (sabotage === "grille") {
      // Une cellule que le contrôle mesure à cette taille : la date à l'ordinateur, le texte au téléphone (la première
      // version décalait la date, que le téléphone n'a pas en colonne : restée verte, 11/11).
      const q = racine.querySelectorAll(tel ? ".ech-ligne:not(.faite) .ech-quoi" : ".ech-ligne:not(.faite) .ech-quand")
      if (q[1]) q[1].style.transform = "translateX(3px)"
    }
    const visible = (e) => {
      const b = r(e)
      if (b.width < 1 || b.height < 1) return false
      for (let x = e; x; x = x.parentElement) {
        const s = getComputedStyle(x)
        if (s.display === "none" || s.visibility === "hidden") return false
      }
      return true
    }
    const rangee = (e) => {
      for (let x = e.parentElement; x && x !== racine; x = x.parentElement) {
        const o = getComputedStyle(x).overflowX
        if ((o === "auto" || o === "scroll") && x.scrollWidth > x.clientWidth) return x
      }
      return null
    }
    const textes = [...racine.querySelectorAll("*")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && visible(e))
    const boites = textes.map((e) => {
      const rg = document.createRange()
      rg.selectNodeContents(e)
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
        if (A.rs.some((a) => B.rs.some((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1))) chevauchements.push([A.e.textContent.trim().slice(0, 30), B.e.textContent.trim().slice(0, 30)])
      }
    const br = r(racine)
    const horsCadre = boites.filter((b) => !rangee(b.e)).filter((b) => b.rs.some((x) => x.right > br.right + 1 || x.left < br.left - 1)).map((b) => b.e.textContent.trim().slice(0, 30))
    const petits = tel ? [...racine.querySelectorAll("button, a.btn-pe")].filter(visible).map((e) => [e, r(e)]).filter(([, b]) => b.height < 43.5 || b.width < 43.5).map(([e, b]) => `${(e.getAttribute("aria-label") || e.textContent).trim().slice(0, 24)} ${Math.round(b.width)}x${Math.round(b.height)}`) : []
    // Alignements des cartes, par rapport à la liste qui les porte (ul.liste-e) : un seul bord par colonne.
    const lignes = [...racine.querySelectorAll(".ech-ligne")].filter(visible)
    const bords = (sel, cote) => {
      const xs = new Set(lignes.map((l) => l.querySelector(sel)).filter((x) => x && visible(x)).map((x) => Math.round(r(x)[cote] - r(x.closest(".liste-e")).left)))
      return { sel: `${sel} ${cote}`, n: lignes.length, bords: [...xs] }
    }
    const colonnes = tel ? [bords(".ech-quoi", "left"), bords(".coche", "left")] : [bords(".ech-quand", "left"), bords(".ech-quoi", "left"), bords(".coche", "left"), bords(".ech-ligne:not(.faite) > .tag-e", "right")]
    const desalignes = colonnes.filter((c) => c.bords.length > 1).map((c) => `${c.sel} ${c.bords.join("/")}`)
    // Calendrier : libellés sur une ligne ; étiquettes de mois au même écart du bord de leur colonne.
    let calendrier = null
    const fm = racine.querySelector(".fe-mois")
    if (fm) {
      const libs = [...racine.querySelectorAll(".fe-lib")].map((e) => {
        const rg = document.createRange()
        rg.selectNodeContents(e)
        return { t: e.textContent.trim(), lignes: new Set([...rg.getClientRects()].map((x) => Math.round(x.top))).size }
      })
      const b = r(fm)
      const col = b.width / 10
      const ecarts = [...fm.querySelectorAll(".fe-m")].map((m, i) => {
        const rg = document.createRange()
        rg.selectNodeContents(m)
        return Math.round((rg.getClientRects()[0].left - (b.left + i * col)) * 10) / 10
      })
      calendrier = { libsSurPlusieursLignes: libs.filter((l) => l.lignes > 1).map((l) => l.t), ecartsMois: ecarts, repere: !!racine.querySelector(".fe-auj-mot") }
    }
    return { deborde, textes: boites.length, chevauchements, horsCadre, petits, desalignes, colonnes, calendrier }
  }, [vue, tel, SABOTAGE])
}

async function capturer(nav, cas) {
  const { ctx, page, erreurs, vue } = await ouvrir(nav, cas)
  const surplus = await page.$eval(`${vue} .ech-defile`, (el) => el.scrollHeight - el.clientHeight).catch(() => 0)
  if (surplus > 0) {
    await page.setViewportSize({ width: w, height: h + surplus })
    await settle(page, { extraMs: 400 })
  }
  const m = await mesurer(page, vue)
  await page.screenshot({ path: `${OUT}/${cas[0]}.png` })
  await ctx.close()
  const cal = m.calendrier
  const fautes = [
    !m.textes && "aucun texte",
    erreurs.length && `console ${erreurs.length}`,
    m.deborde && `déborde ${m.deborde}`,
    m.chevauchements?.length && `chevauchements ${JSON.stringify(m.chevauchements.slice(0, 2))}`,
    m.horsCadre?.length && `hors cadre ${JSON.stringify(m.horsCadre)}`,
    m.petits?.length && `petits ${JSON.stringify(m.petits)}`,
    m.desalignes?.length && `désalignés ${JSON.stringify(m.desalignes)}`,
    cal?.libsSurPlusieursLignes.length && `libellés sur 2 lignes ${JSON.stringify(cal.libsSurPlusieursLignes)}`,
    cal && new Set(cal.ecartsMois.map(Math.round)).size > 1 && `mois décalés ${cal.ecartsMois.join("/")}`,
  ].filter(Boolean)
  return { cas: cas[0], erreurs, fautes, ...m }
}

// ---------- Sondes d'interaction ----------

/**
 * Clic de souris aux coordonnées de l'élément, comme un élève : locator.click() refuse un élément couvert et expire
 * (mesuré le 11/11 : le levier « coche » faisait planter la sonde au lieu de la rougir), alors qu'un vrai clic atteint
 * ce qui est dessus. C'est ce qui est dessus que les sondes doivent voir.
 */
async function cliquer(page, loc) {
  await loc.scrollIntoViewIfNeeded()
  const b = await loc.boundingBox()
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
}

const etat = (page, vue) =>
  page.evaluate((vue) => {
    const racine = document.querySelector(`${vue} main`)
    const faits = [...racine.querySelectorAll('.mois-e[aria-label="Déjà fait"] .ech-item:not([data-sortant])')].map((li) => li.id.replace(/^[ot]-etape-/, ""))
    return { faits }
  }, vue)

async function sondeCarte(nav) {
  const { ctx, page, vue } = await ouvrir(nav, CAS[0], { reduit: false })
  const ligne = page.locator(`${vue} .ech-item`).first()
  const lien = await ligne.locator("a.ech-titre").getAttribute("href")
  const pages = []
  ctx.on("page", (p) => pages.push(p))
  // Un vrai clic de souris aux coordonnées du texte : locator.click() refuse un élément couvert, et c'est justement le
  // lien étiré qui le couvre (« <a class=ech-titre> intercepts pointer events », 11/11).
  const b = await ligne.locator(".ech-quoi > span").last().boundingBox()
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
  await page.waitForTimeout(800)
  const urls = pages.map((p) => p.url())
  await ctx.close()
  const ok = urls.length === 1 && urls[0].startsWith(lien.replace(/\/$/, ""))
  return { sonde: "carte", ok, detail: `lien ${lien} ; pages ouvertes ${JSON.stringify(urls)}` }
}

async function sondeCoche(nav, { reduit = false, reprise = false } = {}) {
  const { ctx, page, vue } = await ouvrir(nav, CAS[0], { reduit })
  const pages = []
  ctx.on("page", (p) => pages.push(p))
  const items = page.locator(`${vue} .mois-e:not([aria-label]) .ech-item`)
  const cible = items.nth(0)
  const id = (await cible.getAttribute("id")).replace(/^[ot]-etape-/, "")
  const suivante = items.nth(1)
  const y0 = (await suivante.boundingBox()).y
  // Positions de la ligne suivante, image par image, pendant 700 ms après le clic.
  await page.evaluate((vue) => {
    const s = document.querySelectorAll(`${vue} .mois-e:not([aria-label]) .ech-item`)[1]
    window.__ys = []
    const t0 = performance.now()
    const pas = () => {
      window.__ys.push(Math.round(s.getBoundingClientRect().top * 10) / 10)
      if (performance.now() - t0 < 700) requestAnimationFrame(pas)
    }
    requestAnimationFrame(pas)
  }, vue)
  await cliquer(page, cible.locator(".coche"))
  // Juste après le clic : la ligne cochée est-elle encore là, marquée sortante ?
  const a100 = await page.evaluate((vue) => ({ sortante: !!document.querySelector(`${vue} .mois-e:not([aria-label]) .ech-item[data-sortant]`) }), vue)
  if (reprise) {
    await page.waitForTimeout(50)
    // Sans ligne sortante (le premier clic n'a pas coché : levier « coche »), rien à reprendre : la sonde rougit sur
    // la page ouverte au lieu d'attendre un élément absent.
    const sortante = page.locator(`${vue} .mois-e:not([aria-label]) .ech-item[data-sortant] .coche`).first()
    if (await sortante.count()) await cliquer(page, sortante)
  }
  await page.waitForTimeout(100)
  const remplie = await page.evaluate((vue) => {
    const c = document.querySelector(`${vue} .ech-item[data-sortant] .coche`)
    return c ? Number(getComputedStyle(c, "::before").opacity) : null
  }, vue)
  await page.waitForTimeout(500)
  const ys = await page.evaluate(() => window.__ys)
  const fin = await etat(page, vue)
  const dansListe = await page.evaluate(([vue, id]) => [...document.querySelectorAll(`${vue} .mois-e:not([aria-label]) .ech-item`)].some((li) => li.id.endsWith(id)), [vue, id])
  await ctx.close()
  const intermediaires = new Set(ys.filter((y) => y < y0 - 0.5 && y > Math.min(...ys) + 0.5)).size
  let ok, detail
  if (reprise) {
    ok = dansListe && !fin.faits.includes(id) && pages.length === 0
    detail = `reprise : dans la liste ${dansListe}, faite ${fin.faits.includes(id)}`
  } else if (reduit) {
    ok = !a100.sortante && !dansListe && fin.faits.includes(id) && intermediaires === 0 && pages.length === 0
    detail = `réduit : sortante ${a100.sortante}, positions intermédiaires ${intermediaires}, faite ${fin.faits.includes(id)}`
  } else {
    ok = pages.length === 0 && a100.sortante && remplie !== null && remplie > 0.9 && !dansListe && fin.faits.includes(id) && intermediaires >= 2
    detail = `pages ${pages.length}, sortante ${a100.sortante}, case remplie ${remplie}, dans la liste à 700 ms ${dansListe}, faite ${fin.faits.includes(id)}, positions intermédiaires ${intermediaires} (${ys.length} images)`
  }
  return { sonde: reprise ? "reprise" : reduit ? "reduit" : "coche", ok, detail }
}

async function sondeBarre(nav, { clavier = false, texte = "Demande de bourse", attendu = "dse-2027" } = {}) {
  const { ctx, page, vue } = await ouvrir(nav, CAS[0], { reduit: false })
  if (SABOTAGE === "barre") await page.evaluate(() => document.addEventListener("click", (e) => e.target.closest?.(".fe-barre") && e.stopPropagation(), true))
  const barre = page.locator(`${vue} .fe-barre`, { hasText: texte })
  if (clavier) {
    await barre.focus()
    await page.keyboard.press("Enter")
  } else await cliquer(page, barre)
  await page.waitForTimeout(250)
  const repere = await page.evaluate((id) => !!document.querySelector(`#o-etape-${id}[data-repere], .prochaine[data-etape="${id}"][data-repere]`), attendu)
  await page.waitForTimeout(700)
  const r = await page.evaluate(([vue, id]) => {
    const a = document.activeElement
    const cible = document.getElementById(`o-etape-${id}`) ?? document.querySelector(`${vue} .prochaine[data-etape="${id}"]`)
    const d = document.querySelector(`${vue} .ech-defile`).getBoundingClientRect()
    const b = cible?.getBoundingClientRect()
    return { focus: !!cible && cible.contains(a), dansLaVue: !!b && b.top >= d.top && b.bottom <= d.bottom, actif: (a?.textContent || "").trim().slice(0, 40) }
  }, [vue, attendu])
  await ctx.close()
  return { sonde: `barre ${texte}${clavier ? " (clavier)" : ""}`, ok: r.focus && r.dansLaVue && repere, detail: `focus ${r.focus} (${r.actif}), dans la vue ${r.dansLaVue}, mise en évidence ${repere}` }
}

async function sondeRefaire(nav) {
  const { ctx, page, vue } = await ouvrir(nav, CAS[1], { reduit: false })
  const avant = await etat(page, vue)
  await cliquer(page, page.locator(`${vue} .mois-e[aria-label="Déjà fait"] .btn-refaire`).first())
  await page.waitForTimeout(700)
  const apres = await etat(page, vue)
  const parti = avant.faits.find((f) => !apres.faits.includes(f))
  const revenu = parti ? await page.evaluate(([vue, id]) => [...document.querySelectorAll(`${vue} .mois-e:not([aria-label]) .ech-item`)].some((li) => li.id.endsWith(id)) || document.querySelector(`${vue} .prochaine`)?.textContent.length > 0, [vue, parti]) : false
  await ctx.close()
  return { sonde: "refaire", ok: !!parti && revenu, detail: `faites avant ${avant.faits.join(",")}, après ${apres.faits.join(",")}` }
}

async function sondeSurvol(nav) {
  const { ctx, page, vue } = await ouvrir(nav, CAS[0], { reduit: false })
  const hover = await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)
  const carte = page.locator(`${vue} .ech-item`).first()
  const fond = () => carte.locator(".ech-ligne").evaluate((e) => getComputedStyle(e).backgroundColor)
  const repos = await fond()
  if (!tel) await carte.hover()
  else {
    const b = await carte.locator(".ech-quoi > span").last().boundingBox()
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  }
  await page.waitForTimeout(300)
  const survol = await fond()
  await ctx.close()
  const ok = tel ? !hover && survol === repos : hover && survol !== repos
  return { sonde: "survol", ok, detail: `hover:hover ${hover}, fond au repos ${repos}, survolé ${survol}` }
}

async function video(nav) {
  const dir = `${OUT}/video`
  const { ctx, page, vue } = await ouvrir(nav, CAS[0], { reduit: false, video: dir })
  // Un point qui suit la souris : la vidéo de Playwright ne montre pas le pointeur.
  await page.addStyleTag({ content: "#vk-souris{position:fixed;z-index:99999;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(20,53,42,.35);box-shadow:0 0 0 2px #fff;pointer-events:none;transition:transform 120ms}#vk-souris.appui{transform:scale(.7)}" })
  await page.evaluate(() => {
    const d = document.createElement("div")
    d.id = "vk-souris"
    document.body.append(d)
    addEventListener("mousemove", (e) => { d.style.left = e.clientX + "px"; d.style.top = e.clientY + "px" })
    addEventListener("mousedown", () => d.classList.add("appui"))
    addEventListener("mouseup", () => d.classList.remove("appui"))
  })
  const centre = async (loc) => {
    const b = await loc.boundingBox()
    return [b.x + b.width / 2, b.y + b.height / 2]
  }
  await page.mouse.move(w / 2, 120)
  await page.waitForTimeout(500)
  const items = page.locator(`${vue} .mois-e:not([aria-label]) .ech-item`)
  for (const k of [0, 1, 2]) {
    const [x, y] = await centre(items.nth(k).locator(".ech-quoi"))
    await page.mouse.move(x, y, { steps: 12 })
    await page.waitForTimeout(500)
  }
  const [cx, cy] = await centre(items.nth(1).locator(".coche"))
  await page.mouse.move(cx, cy, { steps: 12 })
  await page.waitForTimeout(400)
  await page.mouse.down()
  await page.mouse.up()
  await page.waitForTimeout(1300)
  const [bx, by] = await centre(page.locator(`${vue} .fe-barre`, { hasText: "Logement Crous" }))
  await page.mouse.move(bx, by, { steps: 15 })
  await page.waitForTimeout(400)
  await page.mouse.down()
  await page.mouse.up()
  await page.waitForTimeout(1600)
  const refaire = page.locator(`${vue} .mois-e[aria-label="Déjà fait"] .btn-refaire`).first()
  await refaire.scrollIntoViewIfNeeded()
  await page.waitForTimeout(500)
  const [rx, ry] = await centre(refaire)
  await page.mouse.move(rx, ry, { steps: 12 })
  await page.waitForTimeout(300)
  await page.mouse.down()
  await page.mouse.up()
  await page.waitForTimeout(1500)
  const chemin = await page.video().path()
  await ctx.close()
  return chemin
}

const nav = await chromium.launch()
const resultats = []
let rouges = 0
if (!process.env.SONDES) {
  for (const c of CAS) {
    const x = await capturer(nav, c)
    resultats.push(x)
    if (x.fautes.length) rouges++
    console.log(`${x.fautes.length ? "ROUGE" : "vert "} ${x.cas} | textes ${x.textes} | colonnes ${JSON.stringify(x.colonnes?.map((c) => c.bords))} | calendrier ${JSON.stringify(x.calendrier)}${x.fautes.length ? `  <- ${x.fautes.join(" ; ")}` : ""}${x.erreurs.length ? ` ${x.erreurs.slice(0, 2).join(" / ").slice(0, 200)}` : ""}`)
  }
} else {
  const sondes = tel
    ? [() => sondeCarte(nav), () => sondeCoche(nav), () => sondeCoche(nav, { reduit: true }), () => sondeSurvol(nav), () => sondeRefaire(nav)]
    : [
        () => sondeCarte(nav),
        () => sondeCoche(nav),
        () => sondeCoche(nav, { reprise: true }),
        () => sondeCoche(nav, { reduit: true }),
        () => sondeBarre(nav),
        () => sondeBarre(nav, { clavier: true }),
        () => sondeBarre(nav, { texte: "Vœux", attendu: "parcoursup-voeux-2027" }),
        () => sondeRefaire(nav),
        () => sondeSurvol(nav),
      ]
  for (const s of sondes) {
    const x = await s()
    resultats.push(x)
    if (!x.ok) rouges++
    console.log(`${x.ok ? "vert " : "ROUGE"} ${x.sonde} | ${x.detail}`)
  }
  if (process.env.VIDEO) console.log("vidéo :", await video(nav))
}
await nav.close()
if (!resultats.length) throw new Error("aucun résultat : une preuve sur zéro cas ne prouve rien")
writeFileSync(`${OUT}/resultats.json`, JSON.stringify(resultats, null, 2))
console.log(`${resultats.length} ${process.env.SONDES ? "sondes" : "cas"}, ${rouges} rouges`)
process.exitCode = rouges ? 1 : 0
