/**
 * Comportement du sous-lot 1c (cas sensibles, pannes, Signaler), joué dans le navigateur contre le site construit, avec
 * le relais doublé dans la page (aucun appel au moteur ni à Mistral). Ce que la comparaison à l'atelier ne voit pas :
 * les gestes (Réessayer, Relancer, Reprendre, Signaler), les cas sans écran (secours vide, flux coupé, réponse vide,
 * erreurs HTTP du relais, question restée sans réponse), et ce qui part au relais.
 *
 * Trames : F-R16 du palier 0 (trames réelles, src/lib/api/__fixtures__/trames_palier0_v2f.jsonl), `done` complété des
 * clés du moteur M1 (tour_id, version) ; vecteurs C1 et C2 ; réponses de secours réelles (secours-reels.json) ; trames
 * `error` aux quatre codes du moteur (OrientIA src/api/v2.py:472-504).
 *
 *   BASE=http://localhost:3141 node verify/clairiere/pannes.verif.mjs
 * Témoin : rejoué sur le site construit à la version fautive du 1b (effet qui rappelait setActiveId), le contrôle de la
 * 2e question doit rougir (lot1c/README.md).
 */
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:3141"
const { check, done } = makeCheck()
// axe, comme conversation-a11y.verif.mjs : après la fin des animations finies (il lit les couleurs rendues).
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]
async function axe(page, etat, nom) {
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)))
  await page.addScriptTag({ path: AXE })
  const v = await page.evaluate(async (t) => (await window.axe.run(document, { runOnly: { type: "tag", values: t } })).violations.map((x) => `${x.id} (${x.nodes.length})`), TAGS)
  check(v.length === 0, `${nom}, ${etat} : axe ${v.length ? v.join(", ") : "0 violation"}`)
}
const lire = (chemin) => readFileSync(new URL(chemin, import.meta.url), "utf8")

const fr16 = lire("../../src/lib/api/__fixtures__/trames_palier0_v2f.jsonl")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  .find((t) => t.id === "F-R16" && t.turn === 0)
const avecM1 = (trames, tour) => trames.map((t) => (t.type === "done" ? { ...t, tour_id: tour, version: "v2l" } : t))
const REPONSE = avecM1(fr16.trames, "tour-reponse")
const vecteur = (f, id) => JSON.parse(lire(`../../docs/refonte-clairiere/contrats/vecteurs/${f}`)).vecteurs.find((v) => v.id === id)
const C1 = vecteur("C1-crise.json", "C1-01")
const C2 = vecteur("C1-crise.json", "C1-02")
const secours = JSON.parse(lire("../../src/lib/clairiere/__fixtures__/secours-reels.json")).secours
const fluxDe = (token, done) => [{ type: "sources", sources: [] }, { type: "token", content: token }, { type: "done", latency_ms: 900, conversation_id: "x", version: "v2l", secours: "aucun", court_circuit: false, aide: null, ...done }]

/**
 * Relais doublé : chaque appel à une route consomme le scénario suivant de sa file (window.__files) ; chaque appel est
 * noté (window.__appels : route, corps). Scénarios : { sse: [trames], ouvert } | { rejet: true } | { statut, corps }.
 */
async function ouvrir(device) {
  const s = await launchPage({ device })
  await s.page.addInitScript(() => {
    window.__files = {}
    window.__appels = []
    const vrai = window.fetch.bind(window)
    window.fetch = (entree, init) => {
      const url = String(entree instanceof Request ? entree.url : entree)
      const route = ["/api/v1/ask/stream", "/api/v1/titre", "/api/v1/signalements"].find((r) => url.includes(r))
      if (!route) return vrai(entree, init)
      window.__appels.push({ route, corps: init?.body ? JSON.parse(init.body) : null })
      const sc = (window.__files[route] ?? []).shift()
      if (!sc) return Promise.resolve(new Response(JSON.stringify({ error: "aucun scénario", code: "INTERNAL" }), { status: 500, headers: { "content-type": "application/json" } }))
      if (sc.rejet) return Promise.reject(new TypeError("Failed to fetch"))
      if (sc.statut) return Promise.resolve(new Response(JSON.stringify(sc.corps ?? {}), { status: sc.statut, headers: { "content-type": "application/json" } }))
      const corps = sc.sse.map((x) => `data: ${JSON.stringify(x)}\n\n`).join("")
      // Trames rendues 300 ms après la requête, comme un moteur réel qui met des secondes : un flux rendu d'un coup se
      // termine avant qu'une annulation ne l'atteigne (témoin vert sur une version fautive, conversation-suite, 16/10).
      const flux = new ReadableStream({
        start(c) {
          const t = setTimeout(() => {
            c.enqueue(new TextEncoder().encode(corps))
            if (!sc.ouvert) c.close()
          }, 300)
          init?.signal?.addEventListener("abort", () => {
            clearTimeout(t)
            c.error(new DOMException("Aborted", "AbortError"))
          })
        },
      })
      return Promise.resolve(new Response(flux, { status: 200, headers: { "content-type": "text/event-stream" } }))
    }
  })
  return s
}
const prevoir = (page, route, ...scenarios) =>
  page.evaluate(([r, sc]) => {
    window.__files[r] = [...(window.__files[r] ?? []), ...sc]
  }, [route, scenarios])
const appels = (page, route) => page.evaluate((r) => window.__appels.filter((a) => a.route === r), route)

async function poser(page, mise, question) {
  await page.locator(mise).getByLabel("Votre question").fill(question)
  await page.locator(mise).getByRole("button", { name: "Envoyer" }).click()
}
/** Nouvelle conversation depuis l'accueil, premier tour joué jusqu'à sa réponse. */
async function premierTour(page, mise, question, trames, titre = "Titre de test") {
  await page.goto(`${BASE}/`)
  await page.waitForSelector('html[data-coquille="prete"]')
  await prevoir(page, "/api/v1/ask/stream", { sse: trames })
  await prevoir(page, "/api/v1/titre", { statut: 200, corps: { titre } })
  await poser(page, mise, question)
  await page.waitForURL(/\/conversation\//)
  await page.locator(`${mise} .claire .actions-rep`).last().waitFor()
}
const nb = (page, sel) => page.locator(sel).count()
/**
 * Attend que la page compte `n` réponses finies, au plus 15 s. Avant l'ordre 2026-10-17-1610, une attente fixe de
 * 1,5 s suffisait ; le site montre désormais les étapes à leur pas (rythme-etapes.ts : 1,5 s par étape, puis une
 * respiration et le repli), et F-R16 compte plusieurs étapes. Le contrôle qui suit juge l'état, l'attente ne le décide pas.
 */
const reponses = (page, mise, n) =>
  page.waitForFunction(([m, k]) => document.querySelectorAll(`${m} .claire .actions-rep`).length >= k, [mise, n], { timeout: 15000 }).catch(() => {})
const texteDe = (page, sel) => page.locator(sel).first().innerText()

for (const [nom, device, mise] of [
  ["ordinateur", { width: 1280, height: 860 }, ".cq-ordi"],
  ["téléphone", { width: 390, height: 844 }, ".cq-tel"],
]) {
  const s = await ouvrir(device)
  const p = s.page

  // ───── deuxième question : elle va au bout (défaut du 1b : annulée dès son ajout) ─────
  await premierTour(p, mise, fr16.question, REPONSE)
  await prevoir(p, "/api/v1/ask/stream", { sse: avecM1(fr16.trames, "tour-2") })
  await poser(p, mise, "Et en alternance ?")
  await reponses(p, mise, 2)
  check((await nb(p, `${mise} .claire .actions-rep`)) === 2 && (await nb(p, `${mise} .panne`)) === 0, `${nom} : une 2e question posée dans la conversation reçoit sa réponse, sans ligne de panne`)

  // ───── 4.2 réseau coupé, puis Réessayer ─────
  await prevoir(p, "/api/v1/ask/stream", { rejet: true })
  await poser(p, mise, "Et à Lyon ?")
  await p.locator(`${mise} .panne`).waitFor()
  const t42 = await texteDe(p, `${mise} .panne`)
  check(t42.startsWith("Connexion perdue. Vérifiez votre connexion") && t42.includes("Réessayer"), `${nom}, 4.2 : ligne « Connexion perdue » et Réessayer (${JSON.stringify(t42)})`)
  await axe(p, "ligne de panne", nom)
  const stockees = await p.evaluate(() => JSON.parse(localStorage.getItem("orientai_history_v2")).conversations[0].messages.map((m) => m.content))
  check(stockees.at(-1) === "Et à Lyon ?", `${nom}, 4.2 : la question est sauvegardée (dernier message enregistré)`)
  const bulles = await nb(p, `${mise} .bulle-moi`)
  await prevoir(p, "/api/v1/ask/stream", { sse: avecM1(fr16.trames, "tour-3") })
  await p.locator(`${mise} .panne`).getByRole("button", { name: "Réessayer" }).click()
  await reponses(p, mise, 3)
  check((await nb(p, `${mise} .panne`)) === 0 && (await nb(p, `${mise} .claire .actions-rep`)) === 3, `${nom}, 4.2 : Réessayer rejoue la question et la réponse arrive`)
  check((await nb(p, `${mise} .bulle-moi`)) === bulles, `${nom}, 4.2 : Réessayer ne redouble pas la bulle (${bulles})`)
  const derniere = (await appels(p, "/api/v1/ask/stream")).at(-1)?.corps
  check(derniere?.question === "Et à Lyon ?" && !derniere.history?.some((m) => m.role === "user" && m.content === "Et à Lyon ?"), `${nom}, 4.2 : la question rejouée n'est pas aussi dans l'historique envoyé`)

  // ───── 4.3 : les quatre codes du moteur, deux erreurs du relais, flux coupé sans done, réponse vide ─────
  const cas43 = [
    ...["ORIENTIA_TIMEOUT", "MODELE_EN_PANNE", "INTERNAL", "REPONSE_VIDE"].map((code) => [code, { sse: [{ type: "error", error: `message technique ${code}`, code, request_id: "req-123" }] }]),
    ["relais 500", { statut: 500, corps: { error: "OrientIA backend not configured", code: "INTERNAL", request_id: "req-500" } }],
    ["relais 503", { statut: 503, corps: { error: "indisponible", code: "ORIENTIA_UNAVAILABLE" } }],
    ["flux fermé sans done", { sse: [{ type: "etape", texte: "je cherche", n: 1 }] }],
    ["done sans texte", { sse: [{ type: "done", latency_ms: 1, conversation_id: "x", version: "v2l", secours: "aucun", tour_id: "t" }] }],
  ]
  for (const [cas, sc] of cas43) {
    await prevoir(p, "/api/v1/ask/stream", sc)
    await poser(p, mise, `Question ${cas}`)
    await p.locator(`${mise} .panne`).waitFor({ timeout: 5000 }).catch(() => {})
    const t = (await nb(p, `${mise} .panne`)) ? await texteDe(p, `${mise} .panne`) : ""
    const couleur = (await nb(p, `${mise} .panne`)) ? await p.locator(`${mise} .panne-txt`).evaluate((e) => getComputedStyle(e).color) : ""
    check(
      t.startsWith("Claire ne répond pas pour le moment. Réessayez dans un instant.") && !/req-|ORIENTIA|INTERNAL|technique|backend/.test(t) && couleur === "rgb(77, 92, 81)",
      `${nom}, 4.3 (${cas}) : phrase calme, ni code ni identifiant, pas de rouge (${JSON.stringify(t)}, ${couleur})`,
    )
    // On repart d'un état sans panne pour le cas suivant.
    await prevoir(p, "/api/v1/ask/stream", { sse: avecM1(fr16.trames, "tour-x") })
    await p.locator(`${mise} .panne`).getByRole("button", { name: "Réessayer" }).click()
    await p.locator(`${mise} .panne`).waitFor({ state: "detached", timeout: 5000 }).catch(() => {})
  }

  // ───── 4.4 : Arrêter, puis Relancer ─────
  await prevoir(p, "/api/v1/ask/stream", { sse: [{ type: "etape", texte: "je cherche", n: 1 }], ouvert: true })
  await poser(p, mise, "Et le coût ?")
  await p.locator(mise).getByRole("button", { name: /Arrêter/ }).click()
  await p.locator(`${mise} .panne`).waitFor()
  check((await texteDe(p, `${mise} .panne`)).startsWith("Vous avez arrêté la réponse."), `${nom}, 4.4 : « Vous avez arrêté la réponse. » et Relancer`)
  await prevoir(p, "/api/v1/ask/stream", { sse: avecM1(fr16.trames, "tour-4") })
  await p.locator(`${mise} .panne`).getByRole("button", { name: "Relancer" }).click()
  await p.locator(`${mise} .panne`).waitFor({ state: "detached", timeout: 5000 }).catch(() => {})
  check((await nb(p, `${mise} .panne`)) === 0 && (await appels(p, "/api/v1/ask/stream")).at(-1)?.corps.question === "Et le coût ?", `${nom}, 4.4 : Relancer rejoue la question arrêtée`)

  // ───── question restée sans réponse, retrouvée au chargement : ligne de 4.2, aucune relance seule ─────
  await prevoir(p, "/api/v1/ask/stream", { sse: [{ type: "etape", texte: "je cherche", n: 1 }], ouvert: true })
  await poser(p, mise, "Question coupée par un rechargement")
  await p.locator(`${mise} .etape`).first().waitFor()
  await p.reload()
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator(`${mise} .panne`).waitFor({ timeout: 5000 }).catch(() => {})
  check((await nb(p, `${mise} .panne`)) === 1 && (await texteDe(p, `${mise} .panne`)).startsWith("Connexion perdue"), `${nom} : question sans réponse au chargement, ligne de 4.2`)
  await p.waitForTimeout(800)
  check((await appels(p, "/api/v1/ask/stream")).length === 0, `${nom} : au chargement, aucun tour ne part seul`)
  await s.close()

  // ───── secours (4.1, et vide sans écran) : Reprendre la question, comme un nouveau tour ─────
  for (const genre of ["fiches", "vide"]) {
    const t = await ouvrir(device)
    const q = `Question de secours ${genre}`
    await premierTour(t.page, mise, q, fluxDe(secours.find((x) => x.secours === genre).texte, { secours: genre, tour_id: `tour-${genre}` }))
    const ess = await texteDe(t.page, `${mise} .claire .essentiel`)
    check(ess === "Je n'ai pas pu terminer ma réponse à temps.", `${nom}, secours ${genre} : phrase du moteur en gras, seule (${JSON.stringify(ess)})`)
    check((await nb(t.page, `${mise} .claire .liste`)) === 0, `${nom}, secours ${genre} : la liste du texte n'est pas affichée`)
    await prevoir(t.page, "/api/v1/ask/stream", { sse: avecM1(fr16.trames, "tour-r") })
    await t.page.locator(mise).getByRole("button", { name: "Reprendre la question" }).click()
    await reponses(t.page, mise, 2)
    const bulles = await t.page.locator(`${mise} .bulle-moi`).allInnerTexts()
    check(bulles.length === 2 && bulles[1] === q && (await nb(t.page, `${mise} .claire .actions-rep`)) === 2, `${nom}, secours ${genre} : Reprendre repose la même question en nouveau tour, la réponse de secours reste`)
    await t.close()
  }

  // ───── crise et hors sujet : titre, champ, drapeau ─────
  {
    const t = await ouvrir(device)
    await premierTour(t.page, mise, "question de crise de test", fluxDe(C1.trame.token, C1.trame.done), "Titre qui ne doit jamais apparaître")
    await t.page.waitForTimeout(1200)
    const titre = await t.page.locator(mise).locator("h2").first().innerText()
    const hist = await t.page.evaluate(() => JSON.parse(localStorage.getItem("orientai_history_v2")).conversations[0].title)
    check(titre === "Conversation" && hist === "Conversation", `${nom}, crise : titre neutre, à l'écran et dans l'historique (${titre} / ${hist})`)
    check((await t.page.locator(mise).getByLabel("Votre question").getAttribute("placeholder")) === "Écrire à Claire", `${nom}, crise : champ « Écrire à Claire »`)
    check((await nb(t.page, `${mise} .appel`)) === 6 && (await t.page.locator(`${mise} .appel`).first().getAttribute("href")) === "tel:15", `${nom}, crise : 6 numéros, le 15 en premier`)
    check((await nb(t.page, `${mise} .verifie`)) === 0 && (await nb(t.page, `${mise} .claire-tete`)) === 1, `${nom}, crise : pas de badge, « Claire » en tête`)
    check((await t.page.locator(mise).getByRole("button", { name: "Signaler une erreur" }).count()) === 1, `${nom}, crise : drapeau sous la réponse`)
    await axe(t.page, "crise", nom)
    await t.close()
    const h = await ouvrir(device)
    await premierTour(h.page, mise, "une série pour ce soir ?", fluxDe(C2.trame.token, C2.trame.done), "Une série pour ce soir")
    await h.page.waitForTimeout(1200)
    check((await h.page.locator(mise).locator("h2").first().innerText()) === "Une série pour ce soir", `${nom}, hors sujet : titre habituel`)
    check((await h.page.locator(mise).getByRole("button", { name: "Signaler une erreur" }).count()) === 1 && (await nb(h.page, `${mise} .claire .essentiel`)) === 0, `${nom}, hors sujet : drapeau, pas d'essentiel en gras`)
    await h.close()
  }

  // ───── Signaler : échec (Q11), puis envoi ; ce qui part ; drapeau plein après rechargement ─────
  {
    const t = await ouvrir(device)
    const pg = t.page
    await premierTour(pg, mise, fr16.question, REPONSE)
    const drapeau = pg.locator(mise).getByRole("button", { name: "Signaler une erreur" })
    await drapeau.click()
    const fenetre = pg.getByRole("dialog", { name: "Signaler un problème" })
    await fenetre.waitFor()
    check((await fenetre.getByRole("radio").count()) === 3 && (await fenetre.getByRole("radio", { name: "Une information est fausse" }).isChecked()), `${nom}, 4.5 : 3 motifs, le premier coché`)
    await axe(pg, "fenêtre Signaler", nom)
    check(await pg.evaluate(() => document.activeElement?.getAttribute("type") === "radio"), `${nom}, 4.5 : le focus entre dans la fenêtre`)
    for (let i = 0; i < 6; i++) await pg.keyboard.press("Tab")
    check(await fenetre.evaluate((f) => f.contains(document.activeElement)), `${nom}, 4.5 : Tab reste dans la fenêtre`)
    for (let i = 0; i < 6; i++) await pg.keyboard.press("Shift+Tab")
    check(await fenetre.evaluate((f) => f.contains(document.activeElement)), `${nom}, 4.5 : Maj+Tab reste dans la fenêtre`)
    await pg.keyboard.press("Escape")
    await fenetre.waitFor({ state: "detached" })
    check(await drapeau.evaluate((d) => d === document.activeElement), `${nom}, 4.5 : Échap ferme, le focus revient au drapeau`)

    await drapeau.click()
    await fenetre.getByRole("radio", { name: "La réponse ne répond pas à ma question" }).check()
    await fenetre.getByLabel("Un détail à ajouter ? (facultatif)").fill("La ville n'est pas la bonne")
    await prevoir(pg, "/api/v1/signalements", { statut: 404, corps: { detail: "Not Found" } })
    await fenetre.getByRole("button", { name: "Envoyer" }).click()
    await fenetre.getByText("Le signalement n'est pas parti. Réessayez dans un instant.").waitFor({ timeout: 5000 }).catch(() => {})
    check((await fenetre.getByText("Le signalement n'est pas parti. Réessayez dans un instant.").count()) === 1 && (await fenetre.isVisible()), `${nom}, Q11 : échec d'envoi, la fenêtre reste ouverte avec la phrase`)
    check((await fenetre.getByRole("radio", { name: "La réponse ne répond pas à ma question" }).isChecked()) && (await fenetre.getByLabel("Un détail à ajouter ? (facultatif)").inputValue()) === "La ville n'est pas la bonne", `${nom}, Q11 : motif et détail gardés`)
    await prevoir(pg, "/api/v1/signalements", { statut: 201, corps: { id: "s-1" } })
    await fenetre.getByRole("button", { name: "Envoyer" }).click()
    await pg.locator(`${mise} .toast`).waitFor()
    check((await texteDe(pg, `${mise} .toast`)) === "Merci, c'est transmis.", `${nom}, 4.6 : « Merci, c'est transmis. »`)
    await axe(pg, "signalement envoyé", nom)
    check((await drapeau.getAttribute("aria-pressed")) === "true", `${nom}, 4.6 : drapeau plein`)
    const envoi = (await appels(pg, "/api/v1/signalements")).at(-1).corps
    const stocke = await pg.evaluate(() => JSON.parse(localStorage.getItem("orientai_history_v2")).conversations[0])
    check(
      JSON.stringify(Object.keys(envoi).sort()) === JSON.stringify(["conversation_id", "detail", "motif", "question", "reponse", "tour_id", "version"]) &&
        envoi.tour_id === "tour-reponse" && envoi.motif === "hors_question" && envoi.detail === "La ville n'est pas la bonne" &&
        envoi.question === fr16.question && envoi.reponse === stocke.messages[1].content && envoi.conversation_id === stocke.id && envoi.version === "v2l",
      `${nom}, C3 : les sept champs seulement, ceux de ce tour (${Object.keys(envoi).join(", ")})`,
    )
    check(!(await pg.locator(mise).innerText()).includes("tour-reponse"), `${nom}, C3 : l'identifiant du tour n'est pas affiché`)
    await pg.reload()
    await pg.waitForSelector('html[data-coquille="prete"]')
    await pg.locator(`${mise} .claire`).first().waitFor()
    check((await pg.locator(mise).getByRole("button", { name: "Signaler une erreur" }).getAttribute("aria-pressed")) === "true", `${nom}, 4.6 : drapeau plein après rechargement`)
    check(t.consoleErrors.length === 0, `${nom}, Signaler : 0 erreur console${t.consoleErrors.length ? ` (${t.consoleErrors[0]})` : ""}`)
    await t.close()
  }
}

// ───── réponse d'avant M1 (relue du stockage, sans tour_id) : pas de drapeau (C3-R1) ─────
{
  const t = await ouvrir({ width: 1280, height: 860 })
  await premierTour(t.page, ".cq-ordi", fr16.question, fr16.trames)
  check((await t.page.locator(".cq-ordi").getByRole("button", { name: "Signaler une erreur" }).count()) === 0, "ordinateur : réponse sans tour_id (moteur d'avant M1), pas de drapeau")
  await t.close()
}
done()
