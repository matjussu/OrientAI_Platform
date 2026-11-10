import type { Metadata } from "next"

import { URL_SITE } from "@/lib/comptes/gabarit-v3"

// Aperçu d'un lien partagé (Telegram, WhatsApp, iMessage, réseaux), ordre 2026-11-10-1600. Mesure du 10/11 sur
// clairiere.eu : aucune page ne servait de balise og ni twitter, donc un aperçu sans image ni titre propre.
// Image déclarée ici et non par la convention opengraph-image de Next : mesure du 10/11 sur un build local, une page qui
// pose son propre `openGraph` perdait l'image du fichier de convention (og:image absent sur /conditions-vente), et
// og:image:alt n'était servi nulle part. Next fusionne les métadonnées de façon superficielle : une page qui pose
// `openGraph` ou `twitter` remplace celui du layout en entier, d'où ce socle complet repris par chaque page.
// L'image se régénère par scripts/clairiere-v3/image-apercu.mjs.
const IMAGE = { url: "/clairiere/apercu-liens.png", width: 1200, height: 630, alt: "Le logo Clairière sur un vallon vert, au soleil levant" }

export const BASE_APERCU = new URL(URL_SITE)

// `descriptionApercu` : texte de l'aperçu seul (og et twitter) quand il diffère de la balise description de la page.
export function apercu(
  title: string,
  description: string,
  descriptionApercu: string = description,
): Pick<Metadata, "title" | "description" | "openGraph" | "twitter"> {
  return {
    title,
    description,
    openGraph: { type: "website", siteName: "Clairière", locale: "fr_FR", title, description: descriptionApercu, images: [IMAGE] },
    twitter: { card: "summary_large_image", title, description: descriptionApercu, images: [IMAGE] },
  }
}
