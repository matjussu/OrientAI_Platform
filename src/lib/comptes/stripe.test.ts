import { describe, expect, it } from "vitest"

import { CleStripeRefusee, verifierCle } from "./stripe"

// Fausses clés, écrites en morceaux : aucune n'existe, et aucune ne doit ressembler à un secret pour un scanner.
const k = (a: string, b: string) => `${a}_${b}_${"x".repeat(24)}`

describe("garde des clés Stripe", () => {
  it("accepte les clés de test", () => {
    expect(verifierCle(k("sk", "test"), "secrete", {})).toBeTruthy()
    expect(verifierCle(k("rk", "test"), "secrete", {})).toBeTruthy()
    expect(verifierCle(k("pk", "test"), "publique", {})).toBeTruthy()
  })
  it("refuse une clé réelle sans ouverture explicite", () => {
    expect(() => verifierCle(k("sk", "live"), "secrete", {})).toThrow(CleStripeRefusee)
    expect(() => verifierCle(k("rk", "live"), "secrete", {})).toThrow(CleStripeRefusee)
    expect(() => verifierCle(k("pk", "live"), "publique", {})).toThrow(CleStripeRefusee)
    expect(() => verifierCle(k("sk", "live"), "secrete", { CLAIRIERE_STRIPE_REEL: "non" })).toThrow(CleStripeRefusee)
  })
  it("n'accepte une clé réelle qu'avec l'ouverture du paiement réel", () => {
    expect(verifierCle(k("sk", "live"), "secrete", { CLAIRIERE_STRIPE_REEL: "oui" })).toBeTruthy()
  })
  it("refuse l'absence de clé et toute autre forme, même avec l'ouverture", () => {
    expect(() => verifierCle(undefined, "secrete", {})).toThrow(CleStripeRefusee)
    expect(() => verifierCle("", "secrete", { CLAIRIERE_STRIPE_REEL: "oui" })).toThrow(CleStripeRefusee)
    expect(() => verifierCle("quelconque", "secrete", { CLAIRIERE_STRIPE_REEL: "oui" })).toThrow(CleStripeRefusee)
    expect(() => verifierCle(k("pk", "test"), "secrete", {})).toThrow(CleStripeRefusee)
    expect(() => verifierCle(k("sk", "test"), "publique", {})).toThrow(CleStripeRefusee)
  })
  it("ne recopie jamais la clé dans le message", () => {
    const cle = k("sk", "live")
    let message = ""
    try {
      verifierCle(cle, "secrete", {})
    } catch (e) {
      message = (e as Error).message
    }
    expect(message).toBeTruthy()
    expect(message).not.toContain(cle)
  })
})
