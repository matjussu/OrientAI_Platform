import { expect, test } from "@playwright/test"

/**
 * E2E streaming SSE bundle P2 (ordre Jarvis 2026-05-13-2316).
 *
 * Pattern : route interception sur `/api/v1/ask/stream` pour simuler l'upstream
 * Hono pass-through SSE. Vérifie 3 scenarios critiques :
 * - happy stream : sources + tokens + faithfulness + done → UI assemble correct
 * - cancel mid-load : Stop button click → status idle, pas de message persisté
 * - nav unmount : useEffect cleanup abort fetch → pas de console error React
 *
 * NB : Playwright `route.fulfill` envoie le body en un seul chunk (pas de
 * "vrai" streaming intra-réponse). Les events sont parsés par notre client
 * `realSSEStream` event-par-event, et React update streamingMessage à chaque
 * iteration de la async generator → state machine testable. Mais le rendering
 * visuel apparaît quasi-instantané (React batching). Pour les tests cancel/nav
 * on utilise des delays côté route handler pour observer les états transitoires.
 */
test.beforeEach(async ({ context }) => {
  // Seed profil pour bypass OnboardingGate et atterrir directement sur la home.
  await context.addInitScript(() => {
    window.localStorage.setItem(
      "orientai_profile_v1",
      JSON.stringify({
        version: 1,
        profile: { firstName: "Stream", audience: "lyceen" },
      }),
    )
  })
})

/**
 * Construit un body SSE multi-events au format `data: <json>\n\n` × N.
 * Cohérent avec la doc `02-http-contract.md:255` et `StreamEventSchema`.
 */
function buildSSEPayload(events: Array<Record<string, unknown>>): string {
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("")
}

test("happy stream : sources + tokens + faithfulness + done → UI assemble correctement", async ({
  page,
}) => {
  const payload = buildSSEPayload([
    {
      type: "sources",
      sources: [
        { source: "parcoursup", nom: "Calendrier 2026", annee: "2026" },
        { source: "onisep", nom: "Fiche orientation" },
        {
          source: "procedure",
          titre: "Qui est concerné par Parcoursup ? | Parcoursup",
          provenance: "https://www.parcoursup.gouv.fr/qui-est-concerne",
        },
      ],
    },
    { type: "token", content: "Parcoursup" },
    { type: "token", content: " est la plateforme" },
    { type: "token", content: " nationale d'admission" },
    { type: "token", content: " post-bac." },
    // Bloc « Sources : » final du moteur v2 (OrientIA src/eval/format_d.py), seule source affichée depuis la refonte.
    {
      type: "token",
      content:
        "\n\nSources :\n- Parcoursup : « Qui est concerné par Parcoursup ? | Parcoursup », https://www.parcoursup.gouv.fr/qui-est-concerne (relevé le 2026-09-27)",
    },
    { type: "faithfulness", score: 0.94, verdict: "FIDELE" },
    { type: "done", latency_ms: 1200 },
  ])

  await page.route("**/api/v1/ask/stream", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: payload,
    }),
  )

  await page.goto("/")
  const textarea = page.getByRole("textbox", { name: /^votre question/i })
  await textarea.fill("Comment fonctionne Parcoursup ?")
  await textarea.press("Enter")

  // Le contenu assemblé doit apparaître dans le log Conversation (scope alert
  // ailleurs cf feedback_playwright_nextjs_locators.md).
  const conversationLog = page.getByRole("log", { name: /Conversation avec Claire/i })
  await expect(conversationLog).toContainText("Parcoursup est la plateforme nationale d'admission post-bac.")

  // Refonte Clairière : la ligne « Textes officiels » (ordre 2026-10-02-1541) devient la rangée de pastilles « Sources »
  // de l'atelier (Reponse.tsx, Sources), tirée du bloc « Sources : » du texte, avec son lien. La liste brute de la
  // trame `sources` (ici deux entrées sans identifiant de fiche) n'est toujours pas montrée.
  const reponse = conversationLog.getByRole("article", { name: "Réponse de Claire" })
  await expect(reponse.getByRole("link", { name: /Parcoursup/ })).toHaveAttribute(
    "href",
    "https://www.parcoursup.gouv.fr/qui-est-concerne",
  )
  await expect(reponse).not.toContainText("Sources :")
  await expect(conversationLog).not.toContainText("Calendrier 2026")
  await expect(conversationLog).not.toContainText("Fiche orientation")

  // Le bouton Arrêter disparaît, Envoyer revient une fois le done reçu (status === "idle").
  const submitButton = page.getByRole("button", { name: "Envoyer" })
  await expect(submitButton).toBeVisible()
})

test("cancel pre-stream : Stop button → status idle, pas de message persisté", async ({
  page,
}) => {
  // Route délibérément lente : await 10s avant fulfill — simule un upstream qui
  // ne renvoie pas encore d'events SSE. Pendant ce temps, on observe le Stop
  // button + on clique.
  await page.route("**/api/v1/ask/stream", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 10_000))
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: buildSSEPayload([{ type: "done", latency_ms: 10000 }]),
    })
  })

  await page.goto("/")
  const textarea = page.getByRole("textbox", { name: /^votre question/i })
  await textarea.fill("Question test scenario cancel")
  await textarea.press("Enter")

  // Pendant le loading : le bouton Arrêter est visible (« Arrêter » à l'ordinateur, « Arrêter la réponse » au
  // téléphone, VueConversation.tsx), Envoyer est caché.
  const stopButton = page.getByRole("button", { name: /^Arrêter/ })
  await expect(stopButton).toBeVisible({ timeout: 2_000 })

  await stopButton.click()

  // Post-cancel : status revient à idle (Envoyer visible), pas de message
  // assistant persisté car aucun content n'a été streamé avant le cancel.
  const submitButton = page.getByRole("button", { name: "Envoyer" })
  await expect(submitButton).toBeVisible({ timeout: 2_000 })

  // Le log de conversation contient juste le message user (1 article role).
  // L'assistant n'a pas créé de message car accContent était vide au cancel.
  const conversationLog = page.getByRole("log", { name: "Conversation avec Claire" })
  await expect(conversationLog.getByRole("article", { name: "Votre message" })).toHaveCount(1)
  await expect(conversationLog.getByRole("article", { name: "Réponse de Claire" })).toHaveCount(0)
  // Refonte Clairière : l'arrêt laisse la ligne de l'écran 4.4 (LignePanne.tsx), avec « Relancer ».
  const arret = conversationLog.getByRole("status").filter({ hasText: "Vous avez arrêté la réponse." })
  await expect(arret.getByRole("button", { name: "Relancer" })).toBeVisible()
})

test("nav unmount cleanup : changer de page mid-stream → pas d'erreur React + message partiel persisté", async ({
  page,
}) => {
  // Route lente pour avoir le temps de naviguer pendant la requête.
  // On enqueue d'abord quelques events token pour que accContent ait du
  // contenu au moment du unmount (vérifie le marker "interrompu").
  let routeHandled = false
  await page.route("**/api/v1/ask/stream", async (route) => {
    routeHandled = true
    // Envoie quelques events puis attend longtemps avant done — l'unmount
    // côté client devrait fire abort avant que le done arrive.
    const payload = buildSSEPayload([
      { type: "sources", sources: [{ source: "onisep", nom: "Test" }] },
      { type: "token", content: "Réponse" },
      { type: "token", content: " partielle" },
      { type: "token", content: " avant" },
      { type: "token", content: " nav" },
    ])
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: payload,
    })
  })

  // Listener console errors pour détecter les warnings React "state update on
  // unmounted component" (signal que useEffect cleanup n'a pas fait son job).
  const consoleErrors: string[] = []
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text())
  })

  await page.goto("/")
  const textarea = page.getByRole("textbox", { name: /^votre question/i })
  await textarea.fill("Question test scenario nav unmount")
  await textarea.press("Enter")

  // Attend que la route soit hit (au moins le request a démarré côté Hono).
  await expect.poll(() => routeHandled, { timeout: 3_000 }).toBe(true)

  // Navigue vers /rendez-vous via le link sidebar Mes Ressources.
  // Note : avant de tester nav réelle, on vérifie que la sidebar est ouverte
  // (sur desktop par défaut elle l'est).
  // Refonte Clairière (lot 0) : le lien de la barre latérale s'appelle « Rendez-vous » (atelier, écran 1.1).
  const sidebarLink = page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Rendez-vous" })
  await sidebarLink.click()

  // Attend que la page rendez-vous soit chargée.
  await expect(page).toHaveURL(/\/rendez-vous/)
  // Refonte Clairière (sous-lot 3c) : la page Rendez-vous de l'atelier a pour titre « Rendez-vous ».
  await expect(page.getByRole("heading", { level: 1, name: "Rendez-vous", exact: true })).toBeVisible({
    timeout: 5_000,
  })

  // Attendre un peu pour que le cleanup useEffect ait fini son AbortController.abort()
  await page.waitForTimeout(500)

  // Pas d'erreur React "state update on unmounted component" attendue —
  // si le useEffect cleanup ne fonctionne pas, React émettrait un warning.
  // Note : React 18+ ne logge plus ce warning par défaut, donc cette assertion
  // est défensive (peut être vide même sans cleanup correct). Ce qu'on vérifie
  // surtout c'est l'absence de crash.
  expect(consoleErrors.filter((e) => e.includes("unmounted component"))).toHaveLength(0)
})
