#!/usr/bin/env node
// Pose les offres dans le compte Stripe de TEST : idempotent, par clé de recherche. Montants de test seulement, les prix réels
// restent à Matteo. Refuse toute clé qui n'est pas de test, sans exception : ce script n'a aucune raison de voir le réel.
//   STRIPE_SECRET_KEY=... node scripts/comptes/stripe-test-init.mjs
import Stripe from "stripe"

const cle = process.env.STRIPE_SECRET_KEY ?? ""
if (!/^(sk|rk)_test_/.test(cle)) {
  console.error("REFUS : ce script ne tourne qu'avec une clé de test.")
  process.exit(2)
}
const s = new Stripe(cle)
// Clés alignées sur CLES_PRIX (src/lib/comptes/stripe.ts), montants sur les prix provisoires du réel (07/11).
const OFFRES = [
  { cle: "clairiere_mois2", nom: "Clairière Premium", montant: 490, recurrence: { interval: "month" } },
  { cle: "clairiere_pack_parcoursup2", nom: "Pack Parcoursup", montant: 2000 },
  { cle: "clairiere_pack_monmaster", nom: "Pack Mon Master", montant: 4900 },
]
for (const o of OFFRES) {
  const deja = await s.prices.list({ lookup_keys: [o.cle], limit: 1 })
  if (deja.data[0]) {
    console.log(`${o.cle} : déjà là (livemode ${deja.data[0].livemode})`)
    continue
  }
  const p = await s.products.create({ name: o.nom })
  const prix = await s.prices.create({ product: p.id, currency: "eur", unit_amount: o.montant, lookup_key: o.cle, ...(o.recurrence ? { recurring: o.recurrence } : {}) })
  console.log(`${o.cle} : créé (livemode ${prix.livemode})`)
}
