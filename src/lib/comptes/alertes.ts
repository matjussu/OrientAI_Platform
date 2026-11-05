/** Alertes à Matteo par e-mail (étude v2, section 4, « Alerte à Matteo : seuil, budget, pause »). Sans adresse posée : journal seul. Une alerte qui échoue ne touche jamais au tour. */
import { envoyerCourriel } from "./courriel"
import { courrielAlerteMatteo } from "./gabarits"

export async function alerterMatteo(sujet: string, texte: string): Promise<boolean> {
  console.warn(JSON.stringify({ level: "warn", alerte: sujet, texte }))
  const a = process.env.CLAIRIERE_ALERTE_EMAIL
  if (!a) return false
  try {
    await envoyerCourriel(courrielAlerteMatteo(a, sujet, texte))
    return true
  } catch (e) {
    console.error(JSON.stringify({ level: "error", alerte: sujet, erreur: (e as Error).message.slice(0, 160) }))
    return false
  }
}
