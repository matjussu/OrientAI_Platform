#!/usr/bin/env node
/**
 * Pont de séance (ordre 2026-12-01-1455, Jarvis) : fait vivre à un compte de test le vrai chemin de clairiere.eu, dans un
 * navigateur d'ordinateur, un geste par commande, et rend à l'animateur un objet JSON par geste sur la sortie standard.
 *
 *   node scripts/pont-seance/pont.mjs <geste> --persona <id> [--sortie <dossier>] [--etat <dossier>] [arguments]
 *
 * Gestes : ouvrir | question "<texte>" | toucher "<libellé>" | retour | defiler [bas|haut] | regarder | fermer-rouvrir
 *          | possibilites | offres | inscrire --email ... | supprimer | arreter | version
 * Détail, sortie et garde-fous : LISEZMOI.md à côté de ce fichier.
 *
 * Chaque persona a son propre Chromium, lancé au premier geste et gardé ouvert entre les gestes (comme l'onglet d'un élève),
 * avec son propre profil sur disque : cookies, session et stockage local ne se mélangent jamais d'un persona à l'autre.
 * Les commandes s'y rattachent par le protocole DevTools. Le profil vit dans le dossier d'état, hors du dépôt (refusé sinon).
 */
import { spawn, execFileSync } from "node:child_process"
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import { chromium } from "@playwright/test"

import { choisirElement, gesteInterdit, libellesNumerotes, masquerStripe, verrouillerSaisie } from "./regles.mjs"

const ICI = dirname(fileURLToPath(import.meta.url))
const BASE = (process.env.PONT_BASE ?? "https://clairiere.eu").replace(/\/$/, "")
const HOTE = new URL(BASE).host
const MOTEUR_HEALTH = process.env.PONT_MOTEUR_HEALTH ?? "https://orientia-api-production.up.railway.app/health"
// Taille la plus fréquente de nos captures de référence d'ordinateur : 1280 x 860 (46 occurrences dans verify/ et scripts/,
// relevé du 01/12 par grep « width: 1280, height: 860 » ; 1280 x 800 vient ensuite, 21 fois).
const ECRAN = { width: 1280, height: 860 }
const ATTENTE_MAX_MS = 270_000 // la route coupe à 240 s, le moteur à 210 s (/health de prod, limite_tour, lu le 01/12)
const VERSION_FRAICHE_MS = 10 * 60_000
const GESTES = new Set(["lire-session-paiement", "ouvrir", "question", "toucher", "retour", "defiler", "regarder", "fermer-rouvrir", "possibilites", "offres", "inscrire", "supprimer", "arreter", "version", "compte", "relecture-off"])

// ---------------------------------------------------------------------------------------------------------------- arguments
function lireArguments(argv) {
  const [geste, ...reste] = argv
  const opts = { _: [] }
  for (let i = 0; i < reste.length; i++) {
    const a = reste[i]
    if (a.startsWith("--")) {
      const cle = a.slice(2)
      const suivant = reste[i + 1]
      if (suivant === undefined || suivant.startsWith("--")) opts[cle] = true
      else {
        opts[cle] = suivant
        i++
      }
    } else opts._.push(a)
  }
  return { geste, opts }
}

const { geste, opts } = lireArguments(process.argv.slice(2))

function racineDuDepot() {
  try {
    return execFileSync("git", ["-C", ICI, "rev-parse", "--show-toplevel"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()
  } catch {
    return null
  }
}

/** Le dossier d'état porte des cookies de session : jamais dans le dépôt. */
function dossierEtat() {
  const etat = resolve(opts.etat ?? process.env.PONT_ETAT ?? join(process.env.XDG_STATE_HOME ?? join(homedir(), ".local", "state"), "clairiere-pont"))
  const depot = racineDuDepot()
  if (depot && (etat === depot || etat.startsWith(depot + "/"))) throw new Refus(`dossier d'état dans le dépôt refusé : ${etat}`)
  mkdirSync(etat, { recursive: true, mode: 0o700 })
  chmodSync(etat, 0o700)
  return etat
}

class Refus extends Error {}

// ---------------------------------------------------------------------------------------------------------------- sortie
const debut = Date.now()
const resultat = { geste, persona: opts.persona ?? null, ok: false, capture: null, captures_attente: [], texte: "", duree_s: 0, attente: [], elements: [], url: null, version: null, erreur: null }

function rendre(code = 0) {
  resultat.duree_s = Math.round((Date.now() - debut) / 100) / 10
  process.stdout.write(JSON.stringify(resultat, null, 2) + "\n")
  process.exit(code)
}

// ---------------------------------------------------------------------------------------------------------------- version servie
async function lireVersion(etat, forcer = false) {
  const fichier = join(etat, "version.json")
  if (!forcer && existsSync(fichier)) {
    const v = JSON.parse(readFileSync(fichier, "utf8"))
    if (Date.now() - Date.parse(v.lue_le) < VERSION_FRAICHE_MS) return v
  }
  const v = { lue_le: new Date().toISOString(), moteur: null, site: null }
  try {
    const h = await (await fetch(MOTEUR_HEALTH, { signal: AbortSignal.timeout(20_000) })).json()
    v.moteur = { version: h.version, src_v2_sha: h.v2?.src_v2_sha, prompt_fichier_sha: h.v2?.prompt_fichier_sha, base_sha_fichier: h.v2?.base_sha_fichier, cerveau: h.v2?.cerveau?.actif ?? null }
  } catch (e) {
    v.moteur = { erreur: e.message }
  }
  try {
    // Le site ne publie pas son commit : on le lit chez Vercel, sur le déploiement que sert le domaine (mesuré le 01/12 :
    // `vercel api /v13/deployments/clairiere.eu` rend meta.githubCommitSha).
    const d = JSON.parse(execFileSync("vercel", ["api", `/v13/deployments/${HOTE}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 }))
    v.site = { commit: d.meta?.githubCommitSha?.slice(0, 12) ?? null, branche: d.meta?.githubCommitRef ?? null, deploiement: d.id, etat: d.readyState }
  } catch (e) {
    v.site = { erreur: `lecture Vercel impossible : ${e.message.split("\n")[0]}` }
  }
  writeFileSync(fichier, JSON.stringify(v, null, 2))
  return v
}

// ---------------------------------------------------------------------------------------------------------------- navigateur par persona
const vivant = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function dossierPersona(etat, persona) {
  if (!/^[a-z0-9][a-z0-9_-]{0,40}$/i.test(persona ?? "")) throw new Refus("--persona requis : lettres, chiffres, - et _")
  const d = join(etat, "personas", persona)
  mkdirSync(d, { recursive: true, mode: 0o700 })
  return d
}

async function demarrerNavigateur(dPersona) {
  const fichier = join(dPersona, "navigateur.json")
  if (existsSync(fichier)) {
    const n = JSON.parse(readFileSync(fichier, "utf8"))
    if (vivant(n.pid)) return n
  }
  const profil = join(dPersona, "profil")
  mkdirSync(profil, { recursive: true, mode: 0o700 })
  const port = join(profil, "DevToolsActivePort")
  if (existsSync(port)) unlinkSync(port)
  const enfant = spawn(process.execPath, [fileURLToPath(import.meta.url), "_navigateur", "--profil", profil], { detached: true, stdio: "ignore", cwd: ICI })
  enfant.unref()
  const fin = Date.now() + 30_000
  while (Date.now() < fin) {
    if (existsSync(port)) {
      const n = { pid: enfant.pid, port: Number(readFileSync(port, "utf8").split("\n")[0]) }
      if (n.port) {
        writeFileSync(fichier, JSON.stringify(n))
        return n
      }
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error("le navigateur du persona n'a pas démarré en 30 s")
}

/** Processus détaché : un Chromium à profil persistant, ouvert jusqu'à `arreter`. */
async function processusNavigateur() {
  const ctx = await chromium.launchPersistentContext(opts.profil, {
    headless: true,
    viewport: ECRAN,
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    colorScheme: "light",
    args: ["--remote-debugging-port=0", `--window-size=${ECRAN.width},${ECRAN.height}`],
  })
  const fermer = async () => {
    await ctx.close().catch(() => {})
    process.exit(0)
  }
  process.on("SIGTERM", fermer)
  process.on("SIGINT", fermer)
  ctx.on("close", () => process.exit(0))
  await new Promise(() => {})
}

async function rattacher(n) {
  const navigateur = await chromium.connectOverCDP(`http://127.0.0.1:${n.port}`)
  const ctx = navigateur.contexts()[0]
  let page = ctx.pages().find((p) => !p.isClosed())
  if (!page) page = await ctx.newPage()
  await page.setViewportSize(ECRAN)
  return { navigateur, ctx, page }
}

// ---------------------------------------------------------------------------------------------------------------- lecture de l'écran
/** Ce que l'écran montre, dans l'ordre du document : texte visible seulement (ni opacité nulle, ni caché, ni texte d'accessibilité de 1 px). */
async function lireEcran(page) {
  return page.evaluate(() => {
    const visible = (el) => {
      if (!el || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false
      const r = el.getBoundingClientRect()
      return r.width > 1 && r.height > 1
    }
    const BLOCS = new Set(["block", "flex", "grid", "list-item", "table", "table-row", "table-cell", "flow-root"])
    const blocDe = (el) => {
      while (el && el !== document.body) {
        if (BLOCS.has(getComputedStyle(el).display)) return el
        el = el.parentElement
      }
      return document.body
    }
    const lignes = []
    let bloc = null
    const marche = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => {
        if (n.nodeType === 1) return ["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG"].includes(n.tagName.toUpperCase()) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP
        return n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
      },
    })
    /**
     * Texte rogné par un parent en overflow hidden ou clip : invisible, comme les chiffres d'un compteur animé dont un seul
     * se montre (écran des offres, témoin du 01/12). On s'arrête au premier conteneur qui défile : ce qui en sort se lit en
     * défilant, et la réponse entière doit rester dans `texte`.
     */
    const rogne = (n) => {
      const plage = document.createRange()
      plage.selectNodeContents(n)
      const r = plage.getBoundingClientRect()
      if (r.width < 1 || r.height < 1) return true
      for (let a = n.parentElement; a && a !== document.body; a = a.parentElement) {
        const s = getComputedStyle(a)
        const ox = s.overflowX
        const oy = s.overflowY
        if ([ox, oy].some((o) => o === "auto" || o === "scroll")) return false
        if ([ox, oy].some((o) => o === "hidden" || o === "clip")) {
          const b = a.getBoundingClientRect()
          const largeur = Math.min(r.right, b.right) - Math.max(r.left, b.left)
          const hauteur = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top)
          if (largeur < 1 || hauteur < r.height / 2) return true
        }
      }
      return false
    }
    while (marche.nextNode()) {
      const n = marche.currentNode
      const el = n.parentElement
      if (!visible(el) || rogne(n)) continue
      const b = blocDe(el)
      const t = n.textContent.replace(/\s+/g, " ").trim()
      if (b === bloc && lignes.length) lignes[lignes.length - 1] += " " + t
      else lignes.push(t)
      bloc = b
    }
    // Les champs vides montrent leur texte d'exemple.
    for (const c of document.querySelectorAll("textarea, input:not([type=hidden])")) {
      if (visible(c) && !c.value && c.placeholder) lignes.push(`[champ : ${c.placeholder}]`)
      else if (visible(c) && c.value && c.type !== "password") lignes.push(`[champ rempli : ${c.value}]`)
    }

    const TOUCHABLES = "a[href], button, [role=button], [role=link], [role=switch], [role=checkbox], [role=radio], [role=tab], [role=menuitem], summary, select, input:not([type=hidden]), textarea"
    document.querySelectorAll("[data-pont]").forEach((e) => e.removeAttribute("data-pont"))
    const elements = []
    let i = 0
    for (const el of document.querySelectorAll(TOUCHABLES)) {
      if (!visible(el) || el.closest("[inert]")) continue
      const nom = (el.getAttribute("aria-label") || el.innerText || el.getAttribute("placeholder") || el.getAttribute("title") || el.querySelector("img[alt]")?.alt || "").replace(/\s+/g, " ").trim()
      if (!nom) continue
      el.setAttribute("data-pont", String(i))
      elements.push({ i: i++, libelle: nom.slice(0, 120).trim(), desactive: el.disabled === true || el.getAttribute("aria-disabled") === "true" })
    }
    return { texte: lignes.join("\n"), elements }
  })
}

// ---------------------------------------------------------------------------------------------------------------- captures
function dossierCaptures(persona) {
  const d = resolve(opts.sortie ?? join(dossierEtat(), "captures"), persona)
  mkdirSync(d, { recursive: true })
  return d
}

function prochainNumero(dossier) {
  const n = readdirSync(dossier).map((f) => Number(f.split("-")[0])).filter(Number.isFinite)
  return n.length ? Math.max(...n) + 1 : 1
}

/** Une adresse e-mail ne sort jamais : ni dans le texte, ni dans les captures (la page Mon compte l'affiche, compte `ines` du 01/12). */
const ADRESSE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
// Levier `PONT_SABOTAGE=adresses` : plus rien n'est masqué, et le contrôle d'après (aucun « @ » en sortie) doit rougir.
const SANS_MASQUE = process.env.PONT_SABOTAGE === "adresses"
const masquerAdresses = (t) => (SANS_MASQUE ? t : t.replace(ADRESSE, "[adresse masquée]"))

async function capturer(page, dossier, nom) {
  const f = join(dossier, `${String(prochainNumero(dossier)).padStart(3, "0")}-${nom}.png`)
  await page.screenshot({ path: f, mask: SANS_MASQUE ? [] : [page.getByText(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/), page.locator("input[type=email]")], maskColor: "#14352A" })
  return f
}

async function poser(page) {
  await page.waitForLoadState("domcontentloaded").catch(() => {})
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {})
  await page.waitForTimeout(800)
}

async function allerA(page, chemin) {
  let r = await page.goto(BASE + chemin, { waitUntil: "domcontentloaded", timeout: 90_000 })
  // Le pare-feu de Vercel peut rendre 429 ; un vrai navigateur repasse au second chargement (v2-prod.verif.mjs, 28/09).
  if (r?.status() === 429) {
    await page.waitForTimeout(8000)
    r = await page.reload({ waitUntil: "domcontentloaded" })
  }
  await poser(page)
  return r?.status() ?? null
}

// ---------------------------------------------------------------------------------------------------------------- attente d'une réponse
/**
 * Suit un tour : la requête du flux, les lignes affichées pendant l'attente (étapes et phrases de silence) avec leur seconde
 * depuis l'envoi, puis la fin du flux et l'écran posé. Seules les zones d'annonce les plus intérieures comptent : la zone qui
 * englobe toute la conversation répéterait la question et l'avertissement à chaque ligne (constaté au témoin du 01/12).
 * Une capture par ligne nouvelle, 12 au plus ; les phrases de silence sont toujours capturées. `depart` est l'heure de l'envoi.
 */
const SILENCE = /^(Claire travaille encore|Cette question lui demande|Claire termine)/
async function suivreTour(page, dossier, depart, flux) {
  const lireAttente = () =>
    page
      .evaluate(() => {
        const zones = [...document.querySelectorAll("[role=status], [aria-live]")].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
        return zones
          .filter((z) => !zones.some((autre) => autre !== z && z.contains(autre)))
          .flatMap((z) => z.innerText.split("\n"))
          .map((l) => l.replace(/\s+/g, " ").trim())
          .filter(Boolean)
      })
      .catch(() => [])
  const vues = new Set(await lireAttente())
  let fini = false
  const surveiller = (async () => {
    while (!fini) {
      for (const t of await lireAttente()) {
        if (fini || vues.has(t)) continue
        vues.add(t)
        const s = Math.round((Date.now() - depart) / 100) / 10
        resultat.attente.push({ s, texte: t })
        if (resultat.captures_attente.length < 12 || SILENCE.test(t)) resultat.captures_attente.push(await capturer(page, dossier, `attente-${Math.round(s)}s`).catch(() => null))
      }
      await new Promise((r) => setTimeout(r, 500))
    }
  })()
  try {
    const reponse = await flux
    resultat.flux = { statut: reponse.status() }
    if (reponse.status() !== 200) {
      resultat.erreur = `le flux a rendu ${reponse.status()}`
      return
    }
    await Promise.race([reponse.finished(), new Promise((_, ko) => setTimeout(() => ko(new Error(`pas de fin de flux en ${ATTENTE_MAX_MS / 1000} s`)), ATTENTE_MAX_MS - (Date.now() - depart)))])
    resultat.flux.fin_s = Math.round((Date.now() - depart) / 100) / 10
    fini = true // ce qui s'affiche après le flux est la réponse, pas l'attente
    // Après le flux, le site rend encore la réponse (titre, sources) : on attend que plus rien ne s'annonce en attente.
    const finPose = Date.now() + 20_000
    while (Date.now() < finPose && (await lireAttente()).some((t) => /Claire (travaille|termine|cherche|lit|regarde|compare|note)|Je (cherche|lis|retrouve|compare|regarde|note|utilise)/.test(t))) await page.waitForTimeout(500)
    await poser(page)
  } finally {
    fini = true
    await surveiller
  }
}

const estRequeteFlux = (q) => q.url().includes("/api/v1/ask/stream") && q.method() === "POST"
const estFlux = (r) => estRequeteFlux(r.request())
/**
 * Le départ d'une question se constate par la requête, pas par la réponse : avant de répondre, le relais réserve le tour et
 * assemble la mémoire, et les en-têtes ont mis plus de 15 s à revenir sur une première question de conversation (témoin du
 * 01/12, question 3 : partie, le budget du moteur a bougé, mais aucune réponse en 15 s). La réponse s'attend jusqu'à la limite.
 */
const attendreFlux = (page) => page.waitForResponse(estFlux, { timeout: ATTENTE_MAX_MS })

// ---------------------------------------------------------------------------------------------------------------- inscription
async function attendreCode(fichier) {
  const fin = Date.now() + 5 * 60_000
  while (Date.now() < fin) {
    if (existsSync(fichier)) {
      const code = readFileSync(fichier, "utf8").replace(/\D/g, "")
      unlinkSync(fichier)
      if (code.length === 6) return code
      throw new Refus("le fichier de code ne porte pas 6 chiffres")
    }
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Refus(`aucun code reçu en 5 minutes (fichier attendu : ${fichier})`)
}

async function attendreChemin(page, motif, ms = 30_000) {
  await page.waitForURL((u) => motif.test(new URL(u).pathname), { timeout: ms })
  await poser(page)
}

/** Une carte de classe ou de filière de l'onboarding (bouton `.ca`, nom dans `.ca-nom`), par son nom exact. */
const carte = (page, nom) =>
  page
    .locator("button.ca")
    .filter({ has: page.locator(".ca-nom", { hasText: new RegExp(`^\\s*${nom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`) }) })
    .first()

async function lireMoi(page) {
  return page.evaluate(async () => (await fetch("/api/v1/moi", { cache: "no-store" })).json())
}

/** Ce qu'on peut montrer de `/api/v1/moi` : jamais l'adresse. */
const moiSansAdresse = (m) => ({ connecte: m.connecte, offre: m.offre, reste: m.reste, retour_le: m.retour_le, pause: m.pause, mineur: m.mineur, onboarding: m.onboarding, prenom: m.prenom, classe: m.classe, voie: m.voie, relecture: m.relecture, relecture_montree: m.relecture_montree, fin_le: m.fin_le })

/**
 * Éteint « Aider à améliorer Claire » et le vérifie au serveur, jamais à l'écran. Compte `ines` du 01/12 : la case s'affichait
 * cochée, le clic est parti, et /api/v1/moi disait encore `relecture: true` 1,5 s après (cause supposée, non établie : clic
 * avant que React ne branche la case, la page étant rendue par le serveur). D'où : la case doit d'abord montrer l'état que
 * le serveur rend (signe que la page est branchée et à jour), puis on clique, puis on attend le serveur ; trois essais.
 */
async function eteindreRelecture(page) {
  if (!page.url().startsWith(BASE)) await allerA(page, "/")
  for (let essai = 1; essai <= 3; essai++) {
    const moi = await lireMoi(page)
    if (!moi.relecture) return { essais: essai - 1 }
    await allerA(page, "/compte")
    const bascule = page.getByRole("switch", { name: /Aider à améliorer Claire/ })
    await bascule.waitFor({ state: "visible", timeout: 20_000 })
    await page.waitForFunction(() => document.readyState === "complete")
    await page.waitForTimeout(1500 * essai)
    if ((await bascule.getAttribute("aria-checked")) !== "true") continue
    await bascule.click()
    const fin = Date.now() + 10_000
    while (Date.now() < fin && (await lireMoi(page)).relecture) await page.waitForTimeout(500)
  }
  const moi = await lireMoi(page)
  if (moi.relecture) throw new Error("la relecture est encore active après 3 essais de décochage")
  return { essais: 3 }
}

async function inscrire(page, dossier, etat) {
  for (const c of ["email", "naissance", "classe", "voie", "prenom"]) if (typeof opts[c] !== "string") throw new Refus(`inscrire demande --${c}`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(opts.naissance)) throw new Refus("--naissance au format AAAA-MM-JJ")
  const etapes = []
  const etape = async (nom) => {
    etapes.push(nom)
    resultat.etapes = etapes
  }

  await allerA(page, "/inscription")
  await etape("courriel")
  await page.locator("input[type=email]").fill(opts.email)
  await page.getByRole("button", { name: "Recevoir mon code" }).click()
  await attendreChemin(page, /^\/inscription\/code/)
  await etape("code demandé")
  resultat.captures_attente.push(await capturer(page, dossier, "inscription-code"))

  const code = await attendreCode(join(etat, `${opts.persona}.code`))
  await page.locator(".otp-champ").first().fill(code)
  await attendreChemin(page, /^\/bienvenue\/naissance/, 60_000)
  await etape("code accepté")

  const [a, m, j] = opts.naissance.split("-")
  await page.locator(".otp-champ").first().fill(`${j}${m}${a}`)
  await attendreChemin(page, /^\/bienvenue\/(classe|refus)/, 60_000)
  if (new URL(page.url()).pathname.startsWith("/bienvenue/refus")) throw new Refus("le site a refusé la date de naissance (moins de 15 ans ?)")
  await etape("naissance")

  await carte(page, opts.classe).click()
  await attendreChemin(page, /^\/bienvenue\/filiere/)
  await etape("classe")
  await carte(page, opts.voie).click()
  await attendreChemin(page, /^\/bienvenue\/prenom/)
  await etape("filière")

  await page.locator("#prenom").fill(opts.prenom)
  await page.getByRole("button", { name: /^Continuer$/ }).click()
  await attendreChemin(page, /^\/offres/, 60_000)
  await etape("prénom")
  resultat.captures_attente.push(await capturer(page, dossier, "inscription-offres"))

  // Fin de l'inscription sans rien choisir ni payer : retour à l'accueil.
  await allerA(page, "/")
  await eteindreRelecture(page)
  const moi = await lireMoi(page)
  resultat.compte = moiSansAdresse(moi)
  if (!moi.connecte) throw new Error("inscription finie mais /api/v1/moi dit non connecté")
  if (moi.onboarding !== null) throw new Error(`onboarding inachevé côté serveur : ${moi.onboarding}`)
  if (moi.relecture) throw new Error("la relecture est encore active après le geste de décochage")
  await etape("relecture vérifiée éteinte")
  await allerA(page, "/")
}

// ---------------------------------------------------------------------------------------------------------------- gestes
async function principal() {
  if (geste === "_navigateur") return processusNavigateur()
  if (!geste || geste === "aide") {
    process.stdout.write(readFileSync(join(ICI, "LISEZMOI.md"), "utf8"))
    return
  }
  const etat = dossierEtat()

  if (geste === "version") {
    resultat.version = await lireVersion(etat, true)
    resultat.ok = !resultat.version.moteur?.erreur && !resultat.version.site?.erreur
    return
  }

  if (!GESTES.has(geste)) throw new Refus(`geste inconnu : ${geste} (gestes : ${[...GESTES].join(", ")})`)
  const dPersona = dossierPersona(etat, opts.persona)
  const nFichier = join(dPersona, "navigateur.json")

  if (geste === "arreter") {
    if (existsSync(nFichier)) {
      const n = JSON.parse(readFileSync(nFichier, "utf8"))
      if (vivant(n.pid)) process.kill(n.pid, "SIGTERM")
      unlinkSync(nFichier)
    }
    resultat.ok = true
    return
  }

  resultat.version = await lireVersion(etat, geste === "ouvrir" || geste === "inscrire")
  const dossier = dossierCaptures(opts.persona)
  const n = await demarrerNavigateur(dPersona)
  const { navigateur, ctx, page: pageInitiale } = await rattacher(n)
  let page = pageInitiale
  try {
    try {
      page = await jouer(geste, page, ctx, dossier, etat)
    } catch (e) {
      // L'écran reste lu et capturé après un échec : c'est souvent lui qui dit pourquoi.
      resultat.erreur = e instanceof Refus ? e.message : `${e.name}: ${e.message.split("\n")[0]}`
    }
    resultat.url = page.url()
    const ecran = await lireEcran(page)
    resultat.texte = masquerAdresses(ecran.texte)
    resultat.elements = libellesNumerotes(ecran.elements).map(masquerAdresses)
    resultat.capture = await capturer(page, dossier, resultat.erreur ? `${geste}-echec` : geste)
    if (resultat.erreur === null) resultat.ok = true
  } finally {
    await navigateur.close().catch(() => {}) // se détache seulement : le Chromium du persona reste ouvert
  }

  if (geste === "supprimer" && resultat.ok) {
    const nav = JSON.parse(readFileSync(nFichier, "utf8"))
    if (vivant(nav.pid)) process.kill(nav.pid, "SIGTERM")
    await new Promise((r) => setTimeout(r, 1500))
    rmSync(dPersona, { recursive: true, force: true })
  }
}

// ---------------------------------------------------------------------------------------------------------------- session de paiement
/**
 * `lire-session-paiement` (ordre 2026-12-02-2000, go de Jarvis après lecture du code) : prouver, sans rien payer, que la page
 * de paiement monte les champs de carte de Stripe pour le Pack Mon Master, avec le montant, la devise et le libellé lus DANS la
 * session, et pas dans /v1/offres. Le site crée la session à l'arrivée sur /paiement (ParcoursRoute.tsx, POST
 * /api/v1/paiement/session) ; ses champs de carte sont des cadres Stripe dans notre page (`ui_mode: "elements"`, stripe.ts) :
 * il n'y a pas de page de carte hébergée chez Stripe. Le geste :
 * - refuse sans `--compte-de-test <persona>` égal à `--persona`, et refuse un compte non connecté, non gratuit ou non majeur ;
 * - pose le choix « pack » comme le fait le clic sur « Choisir le pack » (sessionStorage, CLE_CHOIX_OFFRE), puis verrouille
 *   toute saisie (regles.mjs, verrouillerSaisie) AVANT d'ouvrir /paiement : aucun clic, aucune frappe, ni dans la page ni dans
 *   un cadre Stripe. Il ne recharge pas la page : une arrivée, une session ;
 * - lit, sans rien envoyer, les réponses de Stripe et de notre route, et n'en sort que l'hôte, le chemin, le statut et les
 *   champs utiles, identifiants et secrets masqués (masquerStripe).
 */
async function lireSessionPaiement(page) {
  if (!opts["compte-de-test"] || opts["compte-de-test"] !== opts.persona)
    throw new Refus("lire-session-paiement crée une vraie session de paiement : --compte-de-test <persona>, égal à --persona, est requis")
  await allerA(page, "/")
  const moi = await lireMoi(page)
  if (!moi.connecte || moi.offre !== "gratuit" || moi.mineur !== false)
    throw new Refus(`compte refusé pour ce geste : connecté, gratuit et majeur requis (lu : ${JSON.stringify(moiSansAdresse(moi))})`)
  const stripe = []
  const site = []
  const erreurs = []
  const lectures = []
  page.on("console", (m) => m.type() === "error" && erreurs.push(masquerStripe(m.text()).slice(0, 300)))
  page.on("pageerror", (e) => erreurs.push(masquerStripe(String(e)).slice(0, 300)))
  page.on("requestfailed", (r) => erreurs.push(masquerStripe(`échec réseau : ${new URL(r.url()).host}${new URL(r.url()).pathname} ${r.failure()?.errorText ?? ""}`)))
  page.on("response", (r) => {
    const u = new URL(r.url())
    const chemin = masquerStripe(u.pathname)
    if (u.host === HOTE && u.pathname.startsWith("/api/v1/paiement")) site.push({ methode: r.request().method(), chemin, statut: r.status() })
    if (/(^|\.)stripe\.(com|network)$/.test(u.host) && !/\.(js|css|woff2?|png|svg)$/.test(u.pathname)) {
      const entree = { methode: r.request().method(), hote: u.host, chemin, statut: r.status() }
      stripe.push(entree)
      if ((r.headers()["content-type"] ?? "").includes("json"))
        lectures.push(r.json().then((j) => (entree.extrait = extraitStripe(j))).catch(() => {}))
    }
  })
  await page.evaluate(() => sessionStorage.setItem("clairiere_choix_offre", JSON.stringify({ offre: "pack", accord: false })))
  verrouillerSaisie(page)
  const debut = Date.now()
  await allerA(page, "/paiement?depuis=mur")
  // Les champs de carte : un cadre de Stripe monté et visible dans la page (StripeCadre.tsx).
  const monte = await page
    .waitForFunction(() => [...document.querySelectorAll("iframe")].some((f) => /stripe/.test(f.src || f.name) && f.getBoundingClientRect().height > 20), null, { timeout: 60_000 })
    .then(() => true)
    .catch(() => false)
  await page.waitForTimeout(3000)
  await Promise.all(lectures)
  const cadres = await page.evaluate(() =>
    [...document.querySelectorAll("iframe")].filter((f) => /stripe/.test(f.src || f.name)).map((f) => ({ hote: new URL(f.src || "about:blank").host, titre: f.title, hauteur: Math.round(f.getBoundingClientRect().height) })),
  )
  resultat.paiement = {
    champs_montes: monte,
    duree_montage_s: Math.round((Date.now() - debut) / 100) / 10,
    cadres_stripe: cadres,
    sessions_creees: site.filter((x) => x.methode === "POST" && /\/session$/.test(x.chemin) && x.statut === 200).length,
    site,
    stripe,
    erreurs,
  }
  return page
}

/** Les champs utiles d'une réponse de Stripe : montants, devise, libellés, mode, moyens de paiement, tout ce qui parle de « managed ». */
function extraitStripe(j) {
  const sortie = {}
  const garder = /^(livemode|currency|amount_total|amount_subtotal|total|subtotal|due|amount|unit_amount|name|description|product_name|display_name|payment_method_types|ordered_payment_method_types|mode|status|ui_mode|managed_payments|enabled|account_country|business_name|message|code|type)$/
  const parcourir = (o, chemin, profondeur) => {
    if (profondeur > 7 || o === null || typeof o !== "object") return
    for (const [k, v] of Object.entries(o)) {
      const c = chemin ? `${chemin}.${k}` : k
      if (Object.keys(sortie).length >= 150) return
      const valeur = (x) => (typeof x === "string" ? masquerStripe(x).slice(0, 200) : x)
      if (/managed/i.test(k) || (typeof v === "string" && /managed/i.test(v))) sortie[c] = typeof v === "object" && v !== null ? masquerStripe(JSON.stringify(v)).slice(0, 1000) : valeur(v)
      else if (garder.test(k) && (v === null || typeof v !== "object" || Array.isArray(v))) sortie[c] = Array.isArray(v) ? v.slice(0, 12).map(valeur) : valeur(v)
      if (typeof v === "object") parcourir(v, c, profondeur + 1)
    }
  }
  parcourir(j, "", 0)
  return sortie
}

/** Joue un geste et rend la page sur laquelle l'élève se trouve ensuite. */
async function jouer(geste, page, ctx, dossier, etat) {
    const ouvreLeSite = ["lire-session-paiement", "ouvrir", "fermer-rouvrir", "possibilites", "offres", "inscrire", "supprimer", "relecture-off"].includes(geste)
    if (!ouvreLeSite && !page.url().startsWith(BASE)) throw new Refus("le site n'est pas ouvert pour ce persona : geste ouvrir d'abord")
    switch (geste) {
      case "ouvrir": {
        const statut = await allerA(page, "/")
        if (statut !== 200) throw new Error(`l'accueil a rendu ${statut}`)
        break
      }
      case "question": {
        const texte = opts._.join(" ").trim()
        if (!texte) throw new Refus('question "<texte>"')
        const champ = page.locator("textarea:visible").last()
        await champ.waitFor({ timeout: 20_000 })
        // Le champ est contrôlé par React : on vérifie que la valeur tient avant d'envoyer (capture-recit-prod-live.mjs).
        for (let i = 0; i < 8 && (await champ.inputValue()) !== texte; i++) {
          await champ.fill(texte)
          await page.waitForTimeout(300)
        }
        if ((await champ.inputValue()) !== texte) throw new Error("le champ de question ne garde pas le texte")
        const requete = page.waitForRequest(estRequeteFlux, { timeout: 15_000 })
        const flux = attendreFlux(page)
        const depart = Date.now()
        const envoyer = page.getByRole("button", { name: /^Envoyer/ }).last()
        if (await envoyer.isEnabled().catch(() => false)) await envoyer.click()
        else await champ.press("Enter")
        await requete.catch(() => {
          flux.catch(() => {})
          throw new Error("aucune question n'est partie en 15 s")
        })
        await suivreTour(page, dossier, depart, flux)
        break
      }
      case "toucher": {
        const demande = opts._.join(" ")
        if (!demande.trim()) throw new Refus('toucher "<libellé>"')
        const { elements } = await lireEcran(page)
        const choix = choisirElement(elements, demande)
        if (!choix) {
          resultat.erreur = `aucun élément touchable ne correspond à « ${demande} »`
          break
        }
        resultat.touche = { libelle: choix.libelle, candidats: choix.candidats }
        const interdit = gesteInterdit(choix.libelle, new URL(page.url()).pathname)
        if (interdit) {
          resultat.erreur = `geste refusé par l'outil : ${interdit}`
          break
        }
        // Un toucher peut envoyer une question (une suggestion de l'accueil, par exemple) : on suit alors le tour.
        const requete = page.waitForRequest(estRequeteFlux, { timeout: 4000 }).catch(() => null)
        const flux = attendreFlux(page)
        flux.catch(() => {})
        const pagesAvant = ctx.pages().length
        const depart = Date.now()
        await page.locator(`[data-pont="${choix.i}"]`).click({ timeout: 10_000 })
        if (await requete) await suivreTour(page, dossier, depart, flux)
        else await poser(page)
        // Un lien qui ouvre un onglet : l'élève y passe.
        if (ctx.pages().length > pagesAvant) {
          page = ctx.pages().at(-1)
          await poser(page)
        }
        break
      }
      case "retour":
        await page.goBack({ waitUntil: "domcontentloaded" }).catch(() => {})
        await poser(page)
        break
      case "defiler": {
        const sens = opts._[0] === "haut" ? -1 : 1
        await page.mouse.move(ECRAN.width * 0.6, ECRAN.height / 2)
        await page.mouse.wheel(0, sens * ECRAN.height * 0.8)
        await page.waitForTimeout(800)
        break
      }
      case "regarder":
        break
      case "relecture-off":
        resultat.relecture = await eteindreRelecture(page)
        resultat.compte = moiSansAdresse(await lireMoi(page))
        break
      case "compte":
        // Ce que le serveur sait du compte (offre, questions restantes, retour le samedi, pause), jamais l'adresse.
        resultat.compte = moiSansAdresse(await lireMoi(page))
        break
      case "fermer-rouvrir": {
        // L'élève ferme l'onglet et revient sur le site : même navigateur, donc même session et même stockage local.
        for (const p of ctx.pages()) await p.close()
        page = await ctx.newPage()
        await page.setViewportSize(ECRAN)
        await allerA(page, "/")
        break
      }
      case "possibilites": {
        const lien = page.getByRole("link", { name: /^Mes possibilités$/ }).first()
        if (await lien.isVisible().catch(() => false)) {
          await lien.click()
          await page.waitForURL(/\/mes-possibilites/, { timeout: 20_000 }).catch(() => {})
          await poser(page)
        } else await allerA(page, "/mes-possibilites")
        break
      }
      case "lire-session-paiement": {
        page = await lireSessionPaiement(page)
        break
      }
      case "offres": {
        // L'écran des offres tel que l'ouvre la carte du mur (Mur.tsx, voir_offres), sans rien choisir.
        const retour = new URL(page.url()).pathname || "/"
        await allerA(page, `/offres?depuis=mur&retour=${encodeURIComponent(retour.startsWith("/") ? retour : "/")}`)
        break
      }
      case "inscrire":
        await inscrire(page, dossier, etat)
        break
      case "supprimer": {
        await allerA(page, "/")
        const avant = await lireMoi(page)
        if (!avant.connecte) throw new Refus("ce persona n'a pas de session ouverte : rien à supprimer")
        const statut = await page.evaluate(async () => (await fetch("/api/v1/compte", { method: "DELETE" })).status)
        const apres = await lireMoi(page)
        resultat.suppression = { statut, connecte_apres: apres.connecte }
        if (statut !== 200) throw new Error(`DELETE /api/v1/compte a rendu ${statut}`)
        // Le témoin : la même session, relue après, ne doit plus rien ouvrir.
        if (apres.connecte) throw new Error("la session marche encore après la suppression")
        await allerA(page, "/")
        break
      }
      default:
        throw new Refus(`geste inconnu : ${geste}`)
    }
    return page
}

try {
  await principal()
  if (geste === "_navigateur") process.exit(0)
  if (!geste || geste === "aide") process.exit(0)
  rendre(resultat.ok ? 0 : 1)
} catch (e) {
  resultat.ok = false
  resultat.erreur = e instanceof Refus ? e.message : `${e.name}: ${e.message.split("\n")[0]}`
  rendre(e instanceof Refus ? 2 : 1)
}
