/**
 * PROTOTYPE, branche maquette/barre-laterale (ordre Jarvis 2026-11-10-2145) : pistes d'avatar du compte sur la variante
 * Calme. Même forme que barre-variantes.capture.mjs : doublure de /api/v1/**, horloge fixe, mouvement réduit, chromium du
 * verify-kit.
 *   node verify/clairiere/barre-avatar.capture.mjs <BASE> <sortie>    VARIANTES=calme,arbre,soleil,initiale   ETATS=<regex>
 * Par capture : la barre à 1536x695 (échelle 1), le bas de barre à l'échelle 1 et à l'échelle 3 (rendu net), la piste
 * réellement posée (lue sur la page), le prénom affiché, les erreurs de la console sans filtre.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const [BASE, OUT] = process.argv.slice(2)
mkdirSync(OUT, { recursive: true })
const VARIANTES = (process.env.VARIANTES || "calme,arbre,soleil,initiale,paysage,trait,galet").split(",")
// Tour 2 du sélecteur (SelecteurBarre.tsx) : 1 Calme (avatar de main), puis A à F.
const NUMERO = { calme: 1, arbre: 2, soleil: 3, initiale: 4, paysage: 5, trait: 6, galet: 7 }
// Pistes dont le dessin dépend du prénom : on les montre aussi sur d'autres prénoms (rendu net seulement).
const SELON_PRENOM = ["arbre", "initiale", "paysage"]

const moiDe = (o) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "eleve@exemple.fr", prenom: "léa", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, ...o })
const VISITEUR = { ...moiDe({}), connecte: false, reste: 1, mineur: null, email: null, prenom: null, classe: null, voie: null }

// [nom, moi ou "panne", prénom attendu à l'écran]. « panne » : /api/v1/moi ne répond pas (droits inconnus), sans profil
// local : la branche « Ajouter votre prénom » de BarreLaterale. Le navigateur journalise alors la requête refusée : c'est
// la doublure qui la refuse, l'erreur reste comptée et son texte est gardé.
const ETATS = [
  ["court", moiDe({ prenom: "léa" }), "Léa"],
  ["long", moiDe({ prenom: "marie-charlotte" }), "Marie-Charlotte"],
  ["visiteur", VISITEUR, "Se connecter"],
  ["sans-prenom", "panne", "Ajouter votre prénom"],
  // En plus de l'ordre : d'autres prénoms, pour les pistes dont le dessin en dépend (de façon stable).
  ...["hugo", "inès", "noah", "camille", "yanis", "chloé"].map((p) => [`prenom-${p}`, moiDe({ prenom: p }), null]),
]

async function capturer(nav, variante, [nom, moi, attendu], echelle) {
  const ctx = await nav.newContext({ viewport: { width: 1536, height: 695 }, reducedMotion: "reduce", deviceScaleFactor: echelle })
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date("2026-11-10T10:00:00+01:00"))
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    if (u === "/api/v1/moi") return moi === "panne" ? r.abort() : r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(moi) })
    return r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' })
  })
  await page.addInitScript(() => { try { sessionStorage.clear() } catch {} })
  await page.goto(`${BASE}/?tour=2&v=${NUMERO[variante]}`, { waitUntil: "networkidle" }).catch(() => {})
  await page.waitForSelector('html[data-coquille="prete"]', { timeout: 15000 }).catch(() => erreurs.push("coquille jamais prête"))
  await page.waitForTimeout(1500)
  await page.addStyleTag({ content: "[data-proto-selecteur],nextjs-portal{display:none!important}" })
  const lu = await page.evaluate(() => ({
    piste: document.documentElement.dataset.protoAvatar ?? "aucune",
    barre: document.documentElement.dataset.protoBarre ?? "avant",
    texte: document.querySelector(".cq-ordi .carte-compte b")?.textContent ?? null,
    dessin: Boolean(document.querySelector(".cq-ordi .carte-compte .avatar-proto svg")),
    // Le texte du compte ne passe pas sous la roue (mesuré le 10/11 : « Ajouter votre prénom » la chevauchait).
    chevauche: (() => {
      const b = document.querySelector(".cq-ordi .carte-compte b")
      const roue = document.querySelector('.cq-ordi .carte-compte a[aria-label="Réglages"]')
      if (!b || !roue) return null
      const r = document.createRange()
      r.selectNodeContents(b)
      return Math.max(0, Math.round(r.getBoundingClientRect().right - roue.getBoundingClientRect().left))
    })(),
  }))
  const f = `${variante}-${nom}`
  if (echelle === 1) {
    await page.locator(".cq-ordi .side").screenshot({ path: `${OUT}/barre-${f}.png` })
    await page.locator(".cq-ordi .carte-compte").screenshot({ path: `${OUT}/bas-x1-${f}.png` })
  } else await page.locator(".cq-ordi .carte-compte").screenshot({ path: `${OUT}/bas-net-${f}.png` })
  await ctx.close()
  return { variante, etat: nom, echelle, ...lu, attendu, erreurs }
}

const seulement = process.env.ETATS ? new RegExp(process.env.ETATS) : null
const nav = await chromium.launch()
const resultats = []
for (const v of VARIANTES)
  for (const e of ETATS) {
    if (seulement && !seulement.test(e[0])) continue
    const autrePrenom = e[0].startsWith("prenom-")
    if (autrePrenom && !SELON_PRENOM.includes(v)) continue
    for (const echelle of autrePrenom ? [3] : [1, 3]) {
      const r = await capturer(nav, v, e, echelle)
      resultats.push(r)
      console.log(`${v} ${e[0]} x${echelle} | piste: ${r.piste} | barre: ${r.barre} | « ${r.texte} » | dessin: ${r.dessin} | erreurs: ${r.erreurs.length}${r.erreurs.length ? " " + r.erreurs.slice(0, 2).join(" | ") : ""}`)
    }
  }
await nav.close()
if (!resultats.length) throw new Error("aucun état capturé : une preuve sur zéro état ne prouve rien")
writeFileSync(`${OUT}/resultats.json`, JSON.stringify(resultats, null, 2))
// La piste demandée est posée, le dessin est là (sauf Calme, qui garde l'avatar de main), et le libellé est le bon.
const fausses = resultats.filter((r) => r.chevauche !== 0 || r.barre !== "calme" || r.piste !== (r.variante === "calme" ? "aucune" : r.variante) || r.dessin !== (r.variante !== "calme") || (r.attendu && r.texte !== r.attendu))
if (fausses.length) throw new Error(`capture fausse : ${fausses.map((r) => `${r.variante}/${r.etat}/x${r.echelle} (piste ${r.piste}, « ${r.texte} », chevauche ${r.chevauche} px)`).join(", ")}`)
