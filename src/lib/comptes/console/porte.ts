/**
 * La porte de la console d'administration (ordre 2026-11-08-1238, décisions 14668). Deux clés, toutes les deux exigées :
 * - `CLAIRIERE_CONSOLE_SECRET`, que seule l'application de la console détient (côté serveur). Distinct de `CLAIRIERE_OUTIL_SECRET` : révocable seul ;
 * - une session de Matteo, ouverte par un code à usage unique envoyé à la seule adresse posée ici, `CLAIRIERE_CONSOLE_EMAIL`. L'adresse n'est jamais
 *   lue dans la demande : personne ne fait partir un code vers une autre boîte.
 * Le secret seul n'ouvre donc rien sans la boîte de Matteo, et la boîte seule n'ouvre rien sans le secret.
 */
import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto"

import type { Context, Next } from "hono"
import type { PoolClient } from "pg"

import { base, transaction } from "../base"
import { envoyerCourriel } from "../courriel"

/** Durées supposées, à revoir à l'usage : code 10 minutes, 5 essais, 3 codes par 10 minutes, session 12 heures. */
export const CONSOLE = { codeMinutes: 10, essais: 5, codesParFenetre: 3, fenetreMinutes: 10, sessionHeures: 12 } as const

const secret = () => process.env.CLAIRIERE_CONSOLE_SECRET ?? ""
const empreinte = (texte: string) => createHmac("sha256", secret()).update(texte).digest("hex")

function egal(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export function secretValide(entete: string | undefined): boolean {
  const s = secret()
  return Boolean(s) && Boolean(entete) && egal(entete ?? "", `Bearer ${s}`)
}

export async function journaliser(
  l: Pick<PoolClient, "query">,
  e: { action: string; compteId?: string | null; codeHache?: string | null; details?: Record<string, unknown> | null },
): Promise<void> {
  await l.query("INSERT INTO journal_console (action, compte_id, code_hache, details) VALUES ($1, $2, $3, $4)", [e.action, e.compteId ?? null, e.codeHache ?? null, e.details ? JSON.stringify(e.details) : null])
}

/** Rend vrai si un code est parti. Faux : adresse non posée, ou trop de codes dans la fenêtre. La réponse de la route ne le distingue pas. */
export async function demanderCode(): Promise<boolean> {
  const email = process.env.CLAIRIERE_CONSOLE_EMAIL?.trim().toLowerCase()
  if (!email || !secret()) return false
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0")
  const pris = await transaction(async (c) => {
    // Un verrou pour la fenêtre : deux demandes ensemble ne font pas passer un code de trop.
    await c.query("SELECT pg_advisory_xact_lock(hashtext('console_codes'))")
    const { rows } = await c.query<{ n: number }>(`SELECT count(*)::int AS n FROM console_codes WHERE cree_le > now() - ($1 || ' minutes')::interval`, [String(CONSOLE.fenetreMinutes)])
    if (rows[0].n >= CONSOLE.codesParFenetre) return false
    await c.query(`INSERT INTO console_codes (code_hache, expire_le) VALUES ($1, now() + ($2 || ' minutes')::interval)`, [empreinte(code), String(CONSOLE.codeMinutes)])
    await journaliser(c, { action: "connexion_demandee" })
    return true
  })
  if (!pris) return false
  await envoyerCourriel({
    a: email,
    sujet: `Console Clairière : ${code}`,
    texte: `Code de connexion à la console : ${code}\nValable ${CONSOLE.codeMinutes} minutes. Si vous n'avez rien demandé, ignorez ce message.`,
    html: `<p>Code de connexion à la console : <strong>${code}</strong></p><p>Valable ${CONSOLE.codeMinutes} minutes. Si vous n'avez rien demandé, ignorez ce message.</p>`,
    genre: "console_code",
  })
  return true
}

/** Le dernier code encore valable seulement : un code plus ancien ne sert plus dès qu'un autre est demandé. */
export async function verifierCode(saisi: string): Promise<{ jeton: string; expire_le: Date } | null> {
  if (!secret() || !/^\d{6}$/.test(saisi.trim())) return null
  return transaction(async (c) => {
    const { rows } = await c.query<{ id: string; code_hache: string; essais: number }>(
      `SELECT id, code_hache, essais FROM console_codes WHERE utilise_le IS NULL AND expire_le > now() ORDER BY id DESC LIMIT 1 FOR UPDATE`,
    )
    const l = rows[0]
    if (!l) return null
    const essais = l.essais + 1
    const bon = egal(l.code_hache, empreinte(saisi.trim()))
    // Au cinquième essai faux, le code est brûlé.
    await c.query("UPDATE console_codes SET essais = $2::int, utilise_le = CASE WHEN $3::boolean OR $2::int >= $4::int THEN now() ELSE NULL END WHERE id = $1", [l.id, essais, bon, CONSOLE.essais])
    if (!bon) {
      await journaliser(c, { action: "connexion_refusee", details: { essai: essais } })
      return null
    }
    const jeton = randomBytes(32).toString("base64url")
    const { rows: s } = await c.query<{ expire_le: Date }>(
      `INSERT INTO console_sessions (jeton_hache, expire_le) VALUES ($1, now() + ($2 || ' hours')::interval) RETURNING expire_le`,
      [empreinte(jeton), String(CONSOLE.sessionHeures)],
    )
    await journaliser(c, { action: "connexion" })
    return { jeton, expire_le: s[0].expire_le }
  })
}

export async function sessionValide(jeton: string | undefined): Promise<boolean> {
  if (!jeton || !secret()) return false
  const { rows } = await base().query("SELECT 1 FROM console_sessions WHERE jeton_hache = $1 AND revoque_le IS NULL AND expire_le > now()", [empreinte(jeton)])
  return rows.length === 1
}

export async function fermerSession(jeton: string): Promise<void> {
  await transaction(async (c) => {
    await c.query("UPDATE console_sessions SET revoque_le = now() WHERE jeton_hache = $1 AND revoque_le IS NULL", [empreinte(jeton)])
    await journaliser(c, { action: "deconnexion" })
  })
}

const REFUS = { error: "Refusé.", code: "INTERNAL" } as const

/** Toutes les routes : le secret. */
export async function exigerSecret(c: Context, next: Next) {
  if (!secretValide(c.req.header("authorization"))) return c.json(REFUS, 401)
  await next()
}

/** Toutes sauf la connexion : en plus, une session de Matteo. */
export async function exigerSession(c: Context, next: Next) {
  if (!(await sessionValide(c.req.header("x-console-session")))) return c.json({ error: "Session requise.", code: "SESSION_REQUISE" }, 401)
  await next()
}
