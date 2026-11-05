import { NextResponse } from "next/server"

import { comptesOuverts } from "@/lib/comptes/interrupteur"
import { clePublique, creerSessionPaiement, type Offre } from "@/lib/comptes/stripe"

/** Mesures de l'étude v2, section 5.5, en mode test, jamais servie en production. Sans compte : c'est tout l'objet de cet essai. */
export async function POST(requete: Request) {
  if (process.env.VERCEL_ENV === "production" || !comptesOuverts()) return new NextResponse(null, { status: 404 })
  const { offre } = (await requete.json()) as { offre: Offre }
  const session = await creerSessionPaiement({ offre, origine: new URL(requete.url).origin, email: "essai@exemple.fr", metadonnees: { essai: "5.5" } })
  return NextResponse.json({ clientSecret: session.client_secret, clePublique: clePublique() })
}
