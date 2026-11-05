/** Le parcours réel d'un élève, par les vraies routes : le code se lit où l'écran le lira en local, dans les e-mails affichés. */
import { GET, PATCH, POST, DELETE, PUT } from "@/app/api/[[...route]]/route"

import { base } from "../base"

const SITE = "http://front.test"
let adresseSuivante = 0

export const adresse = () => `eleve${++adresseSuivante}-${Date.now()}@exemple.test`
const ip = () => `198.51.100.${(adresseSuivante % 250) + 1}`

export type Reponse = { statut: number; corps: any; cookie: string | null; brut: Response } // eslint-disable-line @typescript-eslint/no-explicit-any

export async function appeler(methode: "GET" | "POST" | "PATCH" | "DELETE" | "PUT", chemin: string, corps?: unknown, cookie?: string | null, entetes: Record<string, string> = {}): Promise<Reponse> {
  const r = new Request(`${SITE}/api${chemin}`, {
    method: methode,
    headers: { origin: SITE, "x-vercel-forwarded-for": ip(), ...(corps !== undefined ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}), ...entetes },
    ...(corps !== undefined ? { body: JSON.stringify(corps) } : {}),
  })
  const brut = await { GET, POST, PATCH, DELETE, PUT }[methode](r)
  const texte = await brut.clone().text()
  let lu: unknown = texte
  try {
    lu = JSON.parse(texte)
  } catch {}
  const posees = brut.headers.getSetCookie().filter((c) => !/Max-Age=0/.test(c)).map((c) => c.split(";")[0]).filter((c) => c.includes("session_token"))
  return { statut: brut.status, corps: lu, cookie: posees[0] ?? null, brut }
}

export const dernierCode = async (email: string): Promise<string> => {
  const r = await appeler("GET", `/dev/courriels?a=${encodeURIComponent(email)}`)
  const m = /(\d{6})/.exec(r.corps.courriels[0].sujet)
  if (!m) throw new Error(`aucun code pour ${email}`)
  return m[1]
}

/** E-mail, code : le compte existe, sans âge encore. */
export async function connecter(email = adresse()): Promise<{ email: string; cookie: string; id: string }> {
  await appeler("POST", "/auth/email-otp/send-verification-otp", { email, type: "sign-in" })
  const code = await dernierCode(email)
  const r = await appeler("POST", "/auth/sign-in/email-otp", { email, otp: code })
  if (r.statut !== 200 || !r.cookie) throw new Error(`connexion refusée : ${r.statut} ${JSON.stringify(r.corps)}`)
  const { rows } = await base().query("SELECT id FROM comptes WHERE email = $1", [email])
  return { email, cookie: r.cookie, id: rows[0].id }
}

export async function inscrire(naissance = "2008-03-14", classe = "Terminale", voie = "Générale") {
  const c = await connecter()
  for (const p of [{ naissance }, { classe }, { voie }, { fini: true as const }]) {
    const r = await appeler("PATCH", "/v1/profil", p, c.cookie)
    if (r.statut !== 200) throw new Error(`profil refusé : ${r.statut} ${JSON.stringify(r.corps)}`)
  }
  return c
}
