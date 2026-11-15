// Second essai de bout en bout de la mémoire (nuit du 15/11, demande de Jarvis) : site local (5dbc39a) + moteur local, tours réels.
// Ce que le premier n'avait pas joué : le Oui au bouton avec le vrai moteur, le résumé par /v2/court, un retrait de Ma liste par la
// route, et le texte de la réponse après redémarrage du moteur. Lancé depuis le worktree du site, en deux phases (moteur redémarré
// entre les deux) :
//   JOURNAL_SITE=<journal du site> node <ce fichier> <url du site> <url de la base> <1|2> <fichier d'état, mode 600>
// Aucun secret n'est lu ni affiché ici. Garde de budget : aucun tour nouveau au-delà de 0,40 USD dépensés sur ce compte.
import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"

const pg = createRequire(`${process.cwd()}/`)("pg")
const [SITE, BASE, PHASE, ETAT] = process.argv.slice(2)
const db = new pg.Client({ connectionString: BASE })
await db.connect()
const etat = PHASE === "1" ? {} : JSON.parse(readFileSync(ETAT, "utf8"))
const garder = () => writeFileSync(ETAT, JSON.stringify(etat), { mode: 0o600 })
const resultats = []
const noter = (nom, ok, detail = "") => {
  resultats.push({ nom, ok })
  console.log(`${ok ? "OK  " : "ROUGE"} ${nom}${detail ? " : " + detail : ""}`)
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const BUDGET = 0.4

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
  const email = `essai-memoire-2-${Date.now()}@exemple.test`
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

const depense = async () => Number((await db.query("SELECT coalesce(sum(cout_usd), 0)::float AS usd FROM tours WHERE compte_id = $1", [etat.id])).rows[0].usd)

/** Une question : le flux lu jusqu'à `done` ; rend le tour, `done`, le texte (trames `token`) et la trame `formations`. */
async function question(cid, texte) {
  const deja = await depense()
  if (deja > BUDGET) throw new Error(`garde de budget : ${deja} USD déjà dépensés, aucun tour de plus`)
  const r = await fetch(`${SITE}/api/v1/ask/stream`, {
    method: "POST",
    headers: { origin: SITE, "content-type": "application/json", cookie: etat.cookie },
    body: JSON.stringify({ question: texte, conversation_id: cid, tour_cle: `essai2-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }),
  })
  if (!r.ok) throw new Error(`question : ${r.status} ${await r.text()}`)
  const lecteur = r.body.getReader()
  let tampon = ""
  let done = null
  let reponse = ""
  let formations = null
  for (;;) {
    const { value, done: fini } = await lecteur.read()
    if (fini) break
    tampon += new TextDecoder().decode(value)
    for (const bloc of tampon.split("\n\n").slice(0, -1)) {
      const ligne = bloc.split("\n").find((l) => l.startsWith("data: "))
      if (!ligne) continue
      try {
        const ev = JSON.parse(ligne.slice(6))
        if (ev.type === "done") done = ev
        if (ev.type === "token" && typeof ev.content === "string") reponse += ev.content
        if (ev.type === "formations") formations = { blocs: ev.blocs, tableaux_remplaces: ev.tableaux_remplaces ?? [] }
      } catch {}
    }
    tampon = tampon.split("\n\n").at(-1)
  }
  const { rows } = await db.query("SELECT tour_id FROM tours WHERE compte_id = $1 ORDER BY cree_le DESC LIMIT 1", [etat.id])
  return { tour: rows[0].tour_id, done, reponse, formations }
}

async function attendreEnvoi(tour, ms = 90_000) {
  const fin = Date.now() + ms
  while (Date.now() < fin) {
    const { rows } = await db.query("SELECT etat, avis_sur, memoire FROM tours WHERE tour_id = $1", [tour])
    if (rows[0]?.memoire) return rows[0]
    await pause(500)
  }
  return (await db.query("SELECT etat, avis_sur, memoire FROM tours WHERE tour_id = $1", [tour])).rows[0]
}
const extrait = (t) => (t ?? "").replace(/\s+/g, " ").slice(0, 600)
const vue = async () => (await appeler("GET", "/v1/memoire", undefined, etat.cookie)).corps
const valeurDe = (v, champ) => v.rubriques?.find((r) => r.champ === champ)?.elements.map((e) => e.libelle).join("|") ?? null
/** Les messages d'une conversation, au format du navigateur, pour la ranger sur le serveur (ce que fait la synchro). */
const messages = []
const ranger = (q, t) => {
  const le = new Date().toISOString()
  messages.push({ id: `u${messages.length}`, role: "user", content: q, createdAt: le })
  messages.push({ id: `a${messages.length}`, role: "assistant", content: t.reponse || "(vide)", createdAt: le, ...(t.formations ? { formations: t.formations } : {}) })
}

if (PHASE === "1") {
  const e = await inscrire()
  Object.assign(etat, { cookie: e.cookie, id: e.id, A: `essai2-a-${Date.now()}`, messages: [] })
  garder()

  // A1 : la ville et le projet, cases vides : écrits directement.
  const q1 = "J'habite à Bordeaux et je voudrais devenir développeur web. Quelles formations après le bac ?"
  const t1 = await question(etat.A, q1)
  ranger(q1, t1)
  const l1 = await attendreEnvoi(t1.tour)
  noter("A1 : avis sûr et envoi reçu", Boolean(l1?.avis_sur && l1?.memoire), JSON.stringify(l1))
  noter("A1 : la ville écrite dans la mémoire", valeurDe(await vue(), "commune") === "Bordeaux", `commune = ${valeurDe(await vue(), "commune")}`)
  const premier = t1.formations?.blocs?.flatMap((b) => b.formations)?.find((f) => /^psup/.test(f.id))
  console.log("A1 formations citées :", JSON.stringify(t1.formations?.blocs?.flatMap((b) => b.formations.map((f) => `${f.id} ${f.nom}`)) ?? []))

  // A2 : la contradiction (une proposition, rien d'écrit) et la demande d'ajout à Ma liste, dans le même tour (budget).
  const q2 = `En fait j'ai déménagé, j'habite maintenant à Lyon. Et ajoute à ma liste ${premier ? `le ${premier.nom}` : "la première formation dont tu m'as parlé"}.`
  const t2 = await question(etat.A, q2)
  ranger(q2, t2)
  const props = t2.done?.memoire?.propositions ?? []
  noter("A2 : le moteur propose au lieu d'écrire (done.memoire.propositions)", props.length > 0, JSON.stringify(props))
  console.log("A2 réponse (extrait) :", extrait(t2.reponse))

  // Témoin 1 : le Oui par la route du site, tout de suite (409 tant que l'envoi n'est pas là), puis jusqu'à 200.
  const p = props.find((x) => x.champ === "commune") ?? props[0]
  if (p) {
    const statuts = []
    for (let k = 0; k < 20; k++) {
      const r = await appeler("POST", "/v1/memoire/reponse", { conversation_id: etat.A, tour_id: t2.tour, n: p.n, reponse: "oui", champ: p.champ, type: p.type, valeur: p.valeur, ...(p.lies ? { lies: p.lies } : {}) }, etat.cookie)
      statuts.push(r.statut)
      if (r.statut !== 409) break
      await pause(250)
    }
    noter("témoin 1 : 409 tant que l'envoi n'est pas là, puis 200", statuts[0] === 409 && statuts.at(-1) === 200, `statuts ${statuts.join(", ")}`)
    const v = await vue()
    noter("témoin 1 : la case écrite après le Oui", valeurDe(v, p.champ) !== null && JSON.stringify(v).includes(String(p.valeur)), `${p.champ} = ${valeurDe(v, p.champ)} ; dernier changement ${JSON.stringify(v.changements?.[0] ?? null)}`)
  }

  // Témoin 3 : Claire a ajouté à Ma liste ; retiré ensuite par la route.
  await attendreEnvoi(t2.tour)
  const liste = await appeler("GET", "/v1/liste", undefined, etat.cookie)
  const deClaire = (liste.corps.items ?? []).filter((i) => i.origine === "claire").map((i) => i.id)
  noter("témoin 3 : un ajout de Claire dans Ma liste", deClaire.length > 0, `done.liste_ajouts ${JSON.stringify(t2.done?.memoire?.liste_ajouts ?? null)} ; en base ${JSON.stringify(deClaire)}`)
  if (deClaire.length) {
    const r = await appeler("POST", "/v1/liste/gestes", { geste: "retirer", id: deClaire[0] }, etat.cookie)
    const apres = await appeler("GET", "/v1/liste", undefined, etat.cookie)
    noter("témoin 3 : Retirer par la route", r.statut === 200 && !(apres.corps.items ?? []).some((i) => i.id === deClaire[0]), `statut ${r.statut}`)
  }
  etat.messages = messages
  garder()
}

if (PHASE === "2") {
  messages.push(...etat.messages)
  // Témoin 4 : après redémarrage du moteur (état perdu), la question suppose la ville sans la dire.
  const q3 = "Et dans ma ville, il y a des formations en alternance pour ça ?"
  const t3 = await question(etat.A, q3)
  ranger(q3, t3)
  await attendreEnvoi(t3.tour)
  console.log("A3 réponse (texte complet) :", extrait(t3.reponse))
  const redemande = /(quelle ville|dans quelle ville|où (habites|vis|es)-tu|ta ville\s*\?|tu habites où|indique[- ]moi ta ville|précise[- ]moi ta ville)/i.test(t3.reponse)
  noter("témoin 4 : Claire ne redemande pas la ville", t3.reponse.length > 0 && !redemande, `cite Lyon : ${/lyon/i.test(t3.reponse)} ; cite Bordeaux : ${/bordeaux/i.test(t3.reponse)}`)

  // Témoin 2 : la conversation A rangée sur le serveur (ce que fait la synchro), puis la première question d'une nouvelle conversation B.
  const le = new Date().toISOString()
  const put = await appeler("PUT", `/v1/conversations/${etat.A}`, { donnees: { id: etat.A, title: "Développeur web à Bordeaux", messages, createdAt: le, updatedAt: le }, modifie_le: le }, etat.cookie)
  noter("témoin 2 : conversation A rangée sur le serveur", put.statut === 200, `statut ${put.statut}`)
  const B = `essai2-b-${Date.now()}`
  const t4 = await question(B, "Quelles écoles d'informatique en apprentissage ?")
  await attendreEnvoi(t4.tour)
  let resumes = []
  for (let k = 0; k < 60 && !resumes.length; k++) {
    resumes = (await vue()).resumes ?? []
    if (!resumes.length) await pause(1000)
  }
  const texte = resumes[0]?.texte ?? ""
  const secours = /^Conversation du /.test(texte)
  noter("témoin 2 : un résumé rangé après la première question de B", resumes.length === 1, `texte : « ${texte} » ; ${secours ? "ligne de secours" : "texte du moteur"}`)
  noter("témoin 2 : ni Il ni Elle en tête (sinon : la ligne de secours, sans titre)", !/^(Il|Elle|Ils|Elles)\b/.test(texte) && !texte.includes("Développeur web à Bordeaux"), texte)
  const { rows } = await db.query("SELECT coalesce(sum(cout_usd), 0)::float AS usd, count(*)::int AS tours FROM tours WHERE compte_id = $1", [etat.id])
  console.log(JSON.stringify({ cout_tours_usd: rows[0].usd, tours: rows[0].tours }))
}
console.log(JSON.stringify({ phase: PHASE, rouges: resultats.filter((r) => !r.ok).map((r) => r.nom) }))
await db.end()
