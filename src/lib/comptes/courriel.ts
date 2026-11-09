/**
 * Envoi des e-mails (docs/comptes/CONTRACT.md, section 9). Une seule fonction, deux transports.
 * - `affiche` : rien ne part, le message va dans `courriels_affiches`, lu par `GET /api/dev/courriels` si `CLAIRIERE_DEV_COURRIELS=1`. Seul mode possible hors production.
 * - `brevo` : API de Brevo (décision 14361 de Matteo, 05/11). **Jamais joué** : aucun vrai e-mail à ce jour. Forme de l'appel lue dans sa référence, `reference/send-transac-email`, le 05/11.
 *
 * En production, sans transport réel configuré, l'envoi échoue : jamais d'affichage en production, un code serait lisible par une route.
 */
import { waitUntil } from "@vercel/functions"

import { sabotage } from "./sabotage"
import { base } from "./base"

/** Une pièce jointe : la confirmation du contrat porte les conditions de vente (pièce C). Brevo accepte `html` (doc lue le 09/11). */
export interface Piece {
  nom: string
  /** Contenu en base64, comme Brevo le veut. */
  contenu: string
}

export interface Courriel {
  a: string
  sujet: string
  texte: string
  html: string
  genre: string
  pieces?: Piece[]
}

export const enProduction = () => process.env.VERCEL_ENV === "production"

export function modeCourriel(): "affiche" | "brevo" {
  const mode = process.env.CLAIRIERE_COURRIEL ?? (enProduction() ? "brevo" : "affiche")
  if (mode !== "affiche" && mode !== "brevo") throw new Error(`CLAIRIERE_COURRIEL inconnu : ${mode}`)
  if (mode === "affiche" && enProduction() && !sabotage("courriel_prod_affiche")) throw new Error("Affichage des e-mails refusé en production")
  return mode
}

const BREVO = "https://api.brevo.com/v3/smtp"

async function envoyerBrevo(m: Courriel): Promise<void> {
  const cle = process.env.BREVO_CLE_API
  const expediteur = process.env.CLAIRIERE_COURRIEL_DE
  if (!cle || !expediteur) throw new Error("Transport Brevo non configuré")
  const r = await fetch(`${BREVO}/email`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json", "api-key": cle },
    // `attachment` : `name` et `content` en base64 (référence de Brevo, send-transac-email, lue le 09/11 ; extensions admises : html, pdf, txt...).
    body: JSON.stringify({ sender: { email: expediteur, name: "Clairière" }, to: [{ email: m.a }], subject: m.sujet, textContent: m.texte, htmlContent: m.html, ...(m.pieces?.length ? { attachment: m.pieces.map((p) => ({ name: p.nom, content: p.contenu })) } : {}) }),
    signal: AbortSignal.timeout(8_000),
  })
  if (!r.ok) throw new Error(`Brevo : ${r.status}`)
}

export async function envoyerCourriel(m: Courriel): Promise<void> {
  if (modeCourriel() === "affiche") {
    await base().query("INSERT INTO courriels_affiches (a, sujet, texte, html, genre, pieces) VALUES ($1, $2, $3, $4, $5, $6)", [m.a, m.sujet, m.texte, m.html, m.genre, m.pieces?.length ? JSON.stringify(m.pieces) : null])
    return
  }
  await envoyerBrevo(m)
}

/**
 * Un compte effacé : Brevo garde sinon son adresse et le contenu de ses e-mails, codes compris, jusqu'à sa règle de conservation (1 mois au mieux, sans limite par défaut d'après son
 * aide, relue par un résumé de recherche le 05/11 : page refusée en lecture directe). `DELETE /smtp/log/{adresse}` les retire (doc lue le 05/11). Hors de la transaction de l'effacement : il ne doit ni
 * l'allonger ni la faire échouer. Un échec se journalise, sans l'adresse, et la règle de conservation reste le filet. Jamais joué.
 */
export function oublierChezLeTransport(email: string): void {
  try {
    const cle = process.env.BREVO_CLE_API
    if (modeCourriel() !== "brevo" || !cle || sabotage("transport_non_oublie")) return
    waitUntil(
      fetch(`${BREVO}/log/${encodeURIComponent(email)}`, { method: "DELETE", headers: { accept: "application/json", "api-key": cle }, signal: AbortSignal.timeout(8_000) })
        .then((r) => {
          if (!r.ok && r.status !== 404) throw new Error(`Brevo : ${r.status}`)
        })
        .catch((e) => console.error(JSON.stringify({ level: "error", route: "courriel", error_type: "oubli_transport", message: (e as Error).message }))),
    )
  } catch (e) {
    console.error(JSON.stringify({ level: "error", route: "courriel", error_type: "oubli_transport", message: (e as Error).message }))
  }
}

export async function lireCourriels(a: string, limite = 20) {
  const { rows } = await base().query("SELECT id, a, sujet, texte, html, genre, pieces, cree_le FROM courriels_affiches WHERE a = $1 ORDER BY id DESC LIMIT $2", [a.toLowerCase(), limite])
  return rows
}
