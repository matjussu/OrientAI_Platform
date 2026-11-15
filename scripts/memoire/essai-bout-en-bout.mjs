// Essai de bout en bout de la mémoire (lot 3) : site local + moteur local, tours réels. Lancé depuis le worktree du site, en trois phases
// (le moteur redémarré entre 1 et 2, pour l'état perdu) ; rapport du 15/11 : docs/memoire/essais/2026-11-15-bout-en-bout.md.
//   JOURNAL_SITE=<journal du site> node <ce fichier> <url du site> <url de la base> <1|2|3> <fichier d'état, mode 600>
// Le secret de l'envoi est lu dans ~/.config/clairiere/memoire-e2e.secret, jamais affiché.
import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"
import { homedir } from "node:os"

import { createRequire } from "node:module"

// Résolu depuis le worktree du site (cwd), pas depuis ce dossier.
const pg = createRequire(`${process.cwd()}/`)("pg")

const [SITE, BASE, PHASE, ETAT] = process.argv.slice(2)
const { readFileSync: lire, writeFileSync: ecrire } = await import("node:fs")
const SECRET = readFileSync(`${homedir()}/.config/clairiere/memoire-e2e.secret`, "utf8").trim()
const db = new pg.Client({ connectionString: BASE })
await db.connect()
const resultats = []
const noter = (nom, ok, detail = "") => {
  resultats.push({ nom, ok, detail })
  console.log(`${ok ? "OK  " : "ROUGE"} ${nom}${detail ? " : " + detail : ""}`)
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

async function appeler(methode, chemin, corps, cookie) {
  const r = await fetch(`${SITE}/api${chemin}`, {
    method: methode,
    headers: { origin: SITE, ...(corps !== undefined ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}) },
    ...(corps !== undefined ? { body: JSON.stringify(corps) } : {}),
  })
  const texte = await r.text()
  let lu = texte
  try { lu = JSON.parse(texte) } catch {}
  const cookies = r.headers.getSetCookie().filter((c) => !/Max-Age=0/.test(c)).map((c) => c.split(";")[0]).filter((c) => c.includes("session_token"))
  return { statut: r.status, corps: lu, cookie: cookies[0] ?? null }
}

async function inscrire() {
  const email = `essai-memoire-${Date.now()}@exemple.test`
  await appeler("POST", "/auth/email-otp/send-verification-otp", { email, type: "sign-in" })
  const c = await appeler("GET", `/dev/courriels?a=${encodeURIComponent(email)}`)
  const code = /(\d{6})/.exec(c.corps.courriels[0].sujet)[1]
  const r = await appeler("POST", "/auth/sign-in/email-otp", { email, otp: code })
  for (const p of [{ naissance: "2008-03-14" }, { classe: "Terminale" }, { voie: "Générale" }, { fini: true }]) {
    const x = await appeler("PATCH", "/v1/profil", p, r.cookie)
    if (x.statut !== 200) throw new Error(`profil : ${x.statut}`)
  }
  const { rows } = await db.query("SELECT id FROM comptes WHERE email = $1", [email])
  return { cookie: r.cookie, id: rows[0].id }
}

/** Une question : le flux lu jusqu'à `done`. `pendant` : un geste fait au premier événement reçu (avant la fin du tour). */
async function question(e, cid, texte, pendant) {
  const r = await fetch(`${SITE}/api/v1/ask/stream`, {
    method: "POST",
    headers: { origin: SITE, "content-type": "application/json", cookie: e.cookie },
    body: JSON.stringify({ question: texte, conversation_id: cid, tour_cle: `essai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }),
  })
  if (!r.ok) throw new Error(`question : ${r.status} ${await r.text()}`)
  const lecteur = r.body.getReader()
  let tampon = ""
  let done = null
  let reponse = ""
  let premier = true
  for (;;) {
    const { value, done: fini } = await lecteur.read()
    if (fini) break
    if (premier && pendant) { premier = false; await pendant() }
    tampon += new TextDecoder().decode(value)
    for (const bloc of tampon.split("\n\n").slice(0, -1)) {
      const ligne = bloc.split("\n").find((l) => l.startsWith("data: "))
      if (!ligne) continue
      try {
        const ev = JSON.parse(ligne.slice(6))
        if (ev.type === "done") done = ev
        // Le texte de la réponse vient des trames `token` (schemas.ts), pas de `done` : l'essai du 15/11 le cherchait dans `done` et ne l'a pas capté.
        if (ev.type === "token" && typeof ev.content === "string") reponse += ev.content
      } catch {}
    }
    tampon = tampon.split("\n\n").at(-1)
  }
  const { rows } = await db.query("SELECT tour_id FROM tours WHERE compte_id = $1 ORDER BY cree_le DESC LIMIT 1", [e.id])
  return { tour: rows[0].tour_id, done, reponse }
}

/** Attend que l'avis et l'envoi soient arrivés (au plus `ms`). */
async function attendreEnvoi(tour, ms = 90_000) {
  const fin = Date.now() + ms
  while (Date.now() < fin) {
    const { rows } = await db.query("SELECT etat, avis_sur, memoire FROM tours WHERE tour_id = $1", [tour])
    if (rows[0]?.memoire) return rows[0]
    await pause(1000)
  }
  const { rows } = await db.query("SELECT etat, avis_sur, memoire FROM tours WHERE tour_id = $1", [tour])
  return rows[0]
}

const signer = (corps, secret) => {
  const t = Math.floor(Date.now() / 1000)
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${corps}`).digest("hex")}`
}
async function envoiAMain(tour, secret) {
  const corps = JSON.stringify({ v: 1, tour_id: tour, le: new Date().toISOString(), depart: "memoire", profil: {}, changements: [{ champ: "projet", type: "ajout", valeur: "témoin forgé", avant: null, avant_de: null, confirme: null }], propositions: [], ecartes: [], liste: { ajouts: [], retraits: [] } })
  const r = await fetch(`${SITE}/api/v1/moteur/memoire`, { method: "POST", headers: { "content-type": "application/json", "x-clairiere-copie": signer(corps, secret) }, body: corps })
  return r.status
}

const hacher = async (cid) => (await db.query("SELECT conversation_hache FROM tours WHERE tour_id = $1", [cid])).rows[0]?.conversation_hache

// -------------------------------------------------------------------------------------------------------------------------------------------
const etat = PHASE === "1" ? {} : JSON.parse(lire(ETAT, "utf8"))
const garder = () => ecrire(ETAT, JSON.stringify(etat), { mode: 0o600 })
const extrait = (t) => (t?.reponse ?? "").replace(/\s+/g, " ").slice(0, 400)

if (PHASE === "1") {
  const e = await inscrire()
  Object.assign(etat, { cookie: e.cookie, id: e.id, A: `essai-memoire-a-${Date.now()}` })
  garder()
  const t1 = await question(e, etat.A, "J'habite à Bordeaux et je voudrais devenir développeur web. Quelles formations après le bac ?")
  const l1 = await attendreEnvoi(t1.tour)
  etat.t1 = t1.tour
  garder()
  noter("A1 : avis sûr et envoi reçu (tours.avis_sur, tours.memoire)", Boolean(l1?.avis_sur && l1?.memoire), JSON.stringify(l1))
  noter("A1 : done.memoire présent", Boolean(t1.done?.memoire), JSON.stringify(t1.done?.memoire ?? null))
  const vue1 = await appeler("GET", "/v1/memoire", undefined, e.cookie)
  const rubriques1 = (vue1.corps.rubriques ?? []).map((r) => `${r.champ}=${r.elements.map((x) => x.libelle).join("|")}`)
  noter("A1 : Mon compte montre ce que Claire a noté", rubriques1.length > 0, rubriques1.join(", "))
  const h = await hacher(t1.tour)
  const rep1 = await db.query("SELECT 1 FROM reprises WHERE compte_id = $1 AND id_hache = $2", [e.id, h])
  noter("A1 : reprise rangée", rep1.rowCount === 1)
  console.log("A1 réponse (extrait) :", extrait(t1))
  // A2, état du moteur vivant : règle 2, il repart de la reprise du dernier tour servi.
  const t2 = await question(e, etat.A, "Ajoute à ma liste le premier BUT informatique dont tu m'as parlé.")
  const l2 = await attendreEnvoi(t2.tour)
  etat.t2 = t2.tour
  garder()
  const liste = await appeler("GET", "/v1/liste", undefined, e.cookie)
  const deClaire = (liste.corps.items ?? []).filter((i) => i.origine === "claire").map((i) => i.id)
  noter("A2 : envoi reçu", Boolean(l2?.memoire), JSON.stringify(l2))
  noter("A2 : Ma liste (observé, le modèle décide)", true, `ajouts de Claire en base : ${JSON.stringify(deClaire)} ; done.liste_ajouts : ${JSON.stringify(t2.done?.memoire?.liste_ajouts ?? null)}`)
  noter("M-E3 : second envoi du même tour, 204", (await envoiAMain(t2.tour, SECRET)) === 204)
  const vue3 = await appeler("GET", "/v1/memoire", undefined, e.cookie)
  noter("M-E3 : « témoin forgé » absent de la mémoire", !JSON.stringify(vue3.corps).includes("témoin forgé"))
  noter("M-E1 : signé à un autre secret, 401", (await envoiAMain(t2.tour, "un-autre-secret")) === 401)
}

if (PHASE === "2") {
  // Après un redémarrage du moteur (état perdu) : A3 doit partir de la reprise (règle 1 avec reprise, `depart: reprise`).
  const e = { cookie: etat.cookie, id: etat.id }
  const t3 = await question(e, etat.A, "Et dans ma ville, il y en a un en alternance ?")
  const l3 = await attendreEnvoi(t3.tour)
  etat.t3 = t3.tour
  garder()
  noter("A3 (moteur redémarré) : envoi reçu", Boolean(l3?.memoire), JSON.stringify(l3))
  console.log("A3 réponse (extrait) :", extrait(t3))
}

if (PHASE === "3") {
  // M-E4 (Jarvis) : Éteindre pendant le tour, l'envoi arrive après ; rien ne revient en base.
  const e = { cookie: etat.cookie, id: etat.id }
  const B = `essai-memoire-b-${Date.now()}`
  const t4 = await question(e, B, "Je suis à Toulouse et j'aime la biologie, quelles licences ?", async () => {
    const x = await appeler("PATCH", "/v1/profil", { memoire: false }, e.cookie)
    if (x.statut !== 200) throw new Error(`éteindre : ${x.statut}`)
  })
  etat.t4 = t4.tour
  garder()
  const l4 = await attendreEnvoi(t4.tour, 60_000)
  const m4 = await db.query("SELECT 1 FROM memoires WHERE compte_id = $1", [e.id])
  const r4 = await db.query("SELECT 1 FROM reprises WHERE compte_id = $1", [e.id])
  noter("M-E4 : envoi arrivé après Éteindre (tours.memoire)", Boolean(l4?.memoire), JSON.stringify(l4))
  noter("M-E4 : rien en base (aucune mémoire, aucune reprise)", m4.rowCount === 0 && r4.rowCount === 0, `memoires ${m4.rowCount}, reprises ${r4.rowCount}`)
  const { rows: cout } = await db.query("SELECT coalesce(sum(cout_usd), 0)::float AS usd, count(*)::int AS tours FROM tours WHERE compte_id = $1", [e.id])
  console.log(JSON.stringify({ cout_tours_usd: cout[0].usd, tours: cout[0].tours }))
}
console.log(JSON.stringify({ phase: PHASE, rouges: resultats.filter((r) => !r.ok).map((r) => r.nom) }))
await db.end()
