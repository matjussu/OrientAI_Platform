/**
 * Envoi des e-mails (docs/comptes/CONTRACT.md, section 9). Une seule fonction, deux transports.
 * - `affiche` : rien ne part, le message va dans `courriels_affiches`, lu par `GET /api/dev/courriels` si `CLAIRIERE_DEV_COURRIELS=1`. Seul mode possible hors production.
 * - `scaleway` : Scaleway Transactional Email, Paris. **Jamais joué** : aucun compte à ce jour, et le brief interdit tout vrai e-mail. Forme de
 *   l'appel lue dans la doc, à relire à la mise en service.
 *
 * En production, sans transport réel configuré, l'envoi échoue : jamais d'affichage en production, un code serait lisible par une route.
 */
import { sabotage } from "./sabotage"
import { base } from "./base"

export interface Courriel {
  a: string
  sujet: string
  texte: string
  html: string
  genre: string
}

export const enProduction = () => process.env.VERCEL_ENV === "production"

export function modeCourriel(): "affiche" | "scaleway" {
  const mode = process.env.CLAIRIERE_COURRIEL ?? (enProduction() ? "scaleway" : "affiche")
  if (mode !== "affiche" && mode !== "scaleway") throw new Error(`CLAIRIERE_COURRIEL inconnu : ${mode}`)
  if (mode === "affiche" && enProduction() && !sabotage("courriel_prod_affiche")) throw new Error("Affichage des e-mails refusé en production")
  return mode
}

async function envoyerScaleway(m: Courriel): Promise<void> {
  const jeton = process.env.SCALEWAY_TEM_CLE
  const projet = process.env.SCALEWAY_PROJET
  const expediteur = process.env.CLAIRIERE_COURRIEL_DE
  if (!jeton || !projet || !expediteur) throw new Error("Transport Scaleway non configuré")
  const r = await fetch("https://api.scaleway.com/transactional-email/v1alpha1/regions/fr-par/emails", {
    method: "POST",
    headers: { "content-type": "application/json", "x-auth-token": jeton },
    body: JSON.stringify({ from: { email: expediteur, name: "Clairière" }, to: [{ email: m.a }], subject: m.sujet, text: m.texte, html: m.html, project_id: projet }),
    signal: AbortSignal.timeout(8_000),
  })
  if (!r.ok) throw new Error(`Scaleway TEM : ${r.status}`)
}

export async function envoyerCourriel(m: Courriel): Promise<void> {
  if (modeCourriel() === "affiche") {
    await base().query("INSERT INTO courriels_affiches (a, sujet, texte, html, genre) VALUES ($1, $2, $3, $4, $5)", [m.a, m.sujet, m.texte, m.html, m.genre])
    return
  }
  await envoyerScaleway(m)
}

export async function lireCourriels(a: string, limite = 20) {
  const { rows } = await base().query("SELECT id, a, sujet, texte, html, genre, cree_le FROM courriels_affiches WHERE a = $1 ORDER BY id DESC LIMIT $2", [a.toLowerCase(), limite])
  return rows
}
