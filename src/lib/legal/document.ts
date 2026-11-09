/**
 * La confirmation du contrat sur support durable (L221-13, pièce C de l'ordre 2026-11-09-1455) : les conditions de vente en vigueur au
 * moment de l'achat, formulaire type de rétractation compris (section 6, annexe à R221-1), jointes à l'e-mail de remerciement en un fichier
 * HTML autonome. Un lien vers une page du site ne suffirait pas : la page change, le fichier reçu reste tel qu'il était. Le fichier porte
 * la version du texte et l'achat qu'il accompagne.
 */
import { markdownVersHtml } from "./markdown"
import { TEXTES } from "./textes.gen"

export const VERSION_CGV = TEXTES["conditions-vente"].version
export const NOM_FICHIER_CGV = "conditions-de-vente-clairiere.html"

const echapper = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

export interface AchatConfirme {
  /** « Premium au mois », « Pack Parcoursup »... */
  offre: string
  /** « 9 novembre 2026 à 19:46 » */
  le: string
  /** « 4,90 € », si connu. */
  prix: string | null
}

export function documentConditionsVente(achat: AchatConfirme): string {
  const ligneAchat = `${achat.offre}, acheté le ${achat.le} (heure de Paris)${achat.prix ? `, ${achat.prix}` : ""}.`
  return (
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>Conditions de vente de Clairière</title>` +
    `<style>body{margin:0;padding:24px 16px 48px;background:#FBF9F3;color:#14352A;font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}` +
    `main{max-width:720px;margin:0 auto}h1{font-size:28px;line-height:1.2;margin:0 0 12px}h2{font-size:20px;margin:28px 0 8px}h3{font-size:17px;margin:20px 0 6px}` +
    `blockquote{margin:12px 0;padding:10px 14px;border-left:3px solid #127A49;background:#FFFEFA}table{border-collapse:collapse;width:100%;margin:12px 0}` +
    `th,td{border:1px solid #CFE0D3;padding:6px 8px;text-align:left;vertical-align:top}code{font:14px ui-monospace,Menlo,Consolas,monospace}.achat{padding:12px 14px;border-radius:12px;background:#E4F3E9;margin:0 0 20px}</style></head>` +
    `<body><main><p class="achat"><strong>Votre achat :</strong> ${echapper(ligneAchat)}<br>Conditions de vente en vigueur pour cet achat, version ${echapper(VERSION_CGV)}. Gardez ce fichier : c'est la confirmation de votre contrat.</p>` +
    markdownVersHtml(TEXTES["conditions-vente"].md) +
    `</main></body></html>`
  )
}

/** La pièce jointe de la confirmation : le document en base64, pour Brevo. */
export const pieceConditionsVente = (achat: AchatConfirme) => ({ nom: NOM_FICHIER_CGV, contenu: Buffer.from(documentConditionsVente(achat), "utf8").toString("base64") })
