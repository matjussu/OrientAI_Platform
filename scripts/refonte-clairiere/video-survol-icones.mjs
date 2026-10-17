/**
 * Vidéo Chromium du survol des icônes dans le site (ordre 2026-10-17-1515, docs/refonte-clairiere/icones-survol).
 * Accueil (6 boutons), accueil barre repliée et conversation (Envoyer, Micro) ; vitesse réelle puis --lent à 4.
 * Usage, serveur sur BASE, sortie webm dans DIR (puis ffmpeg -c:v libx264 -pix_fmt yuv420p) :
 *   node scripts/refonte-clairiere/video-survol-icones.mjs http://localhost:4483 /chemin/dossier
 */
import { launchPage, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const [BASE, DIR] = process.argv.slice(2)
const JOUR = "2027-01-15T12:00:00+01:00"
const t = (min) => new Date(new Date(JOUR).getTime() - min * 60_000).toISOString()
const HISTOIRE = JSON.stringify({
  version: 2,
  conversations: [
    { id: "toulouse", title: "Licence ou BUT info à Toulouse ?", createdAt: t(1), updatedAt: t(1), messages: [{ id: "m1", role: "user", content: "Licence info, BUT info ou INSA ?", createdAt: t(1) }, { id: "m2", role: "assistant", content: "Trois voies possibles.", createdAt: t(1) }] },
    { id: "insa", title: "Combien coûte une année à l'INSA ?", createdAt: t(2), updatedAt: t(2), messages: [] },
  ],
})

const s = await launchPage({ device: { width: 1280, height: 720 }, video: DIR, initStorage: { orientai_history_v2: HISTOIRE } })
const p = s.page
// Pointeur visible dans la vidéo (Playwright n'enregistre pas le curseur), injecté pour le tournage seulement.
await p.addInitScript(() =>
  addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div")
    c.style.cssText = "position:fixed;left:0;top:0;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:rgba(232,176,75,.55);box-shadow:0 0 0 2px #fff;pointer-events:none;z-index:99999"
    document.body.appendChild(c)
    addEventListener("mousemove", (e) => (c.style.transform = `translate(${e.clientX}px,${e.clientY}px)`))
  }),
)
await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Titre simulé" }) }))
await p.clock.setFixedTime(new Date(JOUR))

const barre = () => p.locator('.cq-ordi nav[aria-label="Navigation principale"]')
const CIBLES = {
  envoyer: () => p.locator(".cq-ordi .envoyer").first(),
  micro: () => p.locator(".cq-ordi .micro").first(),
  poss: () => barre().locator('a[href="/mes-possibilites"]'),
  ech: () => barre().locator('a[href="/echeances"]'),
  rdv: () => barre().locator('a[href="/rendez-vous"]'),
  loupe: () => barre().getByRole("button", { name: "Rechercher dans vos questions" }),
}
// Pointeur posé à côté de l'icône : bord gauche d'Envoyer (ou coin s'il est rond), coin des boutons ronds, droite des
// liens.
async function survol(nom, attente) {
  const b = await CIBLES[nom]().boundingBox()
  const [x, y] =
    nom === "envoyer" && b.width > 60 ? [b.x + 12, b.y + b.height - 8] : ["envoyer", "micro", "loupe"].includes(nom) ? [b.x + b.width - 4, b.y + b.height - 4] : [b.x + b.width - 30, b.y + b.height / 2]
  await p.mouse.move(x, y, { steps: 12 })
  await p.waitForTimeout(attente)
  await p.mouse.move(x, b.y - 40, { steps: 6 })
  await p.waitForTimeout(300)
}
async function passe(attente) {
  await p.goto(BASE + "/")
  await p.waitForSelector('html[data-coquille="prete"]')
  await settle(p)
  await p.waitForTimeout(600)
  for (const nom of ["envoyer", "micro", "poss", "ech", "rdv", "loupe"]) await survol(nom, attente)
  await barre().getByRole("button", { name: "Replier le menu" }).click()
  await p.waitForTimeout(900)
  for (const nom of ["envoyer", "micro"]) await survol(nom, attente)
  await p.locator(".cq-ordi").getByRole("button", { name: "Afficher le menu" }).first().click()
  await p.waitForTimeout(900)
  await p.goto(BASE + "/conversation/toulouse")
  await p.waitForSelector('html[data-coquille="prete"]')
  await settle(p)
  await p.waitForTimeout(600)
  for (const nom of ["envoyer", "micro"]) await survol(nom, attente)
}

await passe(900)
// Ralenti : --lent de mouvement.css porté à 4 (la charte le prévoit pour filmer ou régler), à chaque page.
await p.addInitScript(() => document.documentElement.style.setProperty("--lent", "4"))
await passe(2000)
const v = p.video()
await s.close()
console.log(await v.path())
