// @vitest-environment node
/**
 * Les règles de connexion, sans base. La preuve sur la vraie image de Railway, avec ses rouges, est dans `verify/comptes-tls-railway.verif.mjs`.
 */
import { describe, expect, it } from "vitest"

import { ecouterPannes, optionsConnexion } from "./connexion-base.mjs"

const DISTANTE = "postgresql://postgres:x@shuttle.proxy.rlwy.net:15140/railway"

describe("options de connexion", () => {
  it("une base distante sans autorité est refusée : l'image accepte le clair, et rien d'autre ne l'empêcherait", () => {
    expect(() => optionsConnexion(DISTANTE, undefined)).toThrow(/CLAIRIERE_BASE_CA/)
    expect(() => optionsConnexion(DISTANTE, "")).toThrow(/CLAIRIERE_BASE_CA/)
    expect(() => optionsConnexion(`${DISTANTE}?sslmode=require`, undefined)).toThrow(/CLAIRIERE_BASE_CA/)
  })

  it("une base locale reste sans TLS : tests, conteneur de développement", () => {
    for (const hote of ["localhost:5433", "127.0.0.1:5433", "[::1]:5433"]) {
      const url = `postgres://u:p@${hote}/b`
      expect(optionsConnexion(url, undefined)).toEqual({ connectionString: url })
    }
  })

  it("un nom qui contient seulement « localhost » reste distant", () => {
    expect(() => optionsConnexion("postgres://u:p@localhost.exemple.com/b", undefined)).toThrow(/CLAIRIERE_BASE_CA/)
  })

  it.each(["?sslmode=no-verify", "?sslmode=disable", "?sslmode=require&uselibpqcompat=true", "?sslrootcert=/tmp/x&sslmode=verify-full"])("l'URL ne décide plus du TLS : %s", (suite) => {
    const o = optionsConnexion(`${DISTANTE}${suite}`, "CA")
    expect(o.connectionString).toBe(DISTANTE)
    expect(o.ssl?.rejectUnauthorized).toBe(true)
  })

  it("garde le reste de l'URL, et remet les sauts de ligne d'un certificat posé sur une ligne", () => {
    const o = optionsConnexion(`${DISTANTE}?application_name=site`, "a\\nb")
    expect(o.connectionString).toBe(`${DISTANTE}?application_name=site`)
    expect(o.ssl?.ca).toBe("a\nb")
  })

  it("une panne de connexion a une écoute, et son journal ne recopie pas le message d'erreur", () => {
    const ecoutes: ((e: Error & { code?: string }) => void)[] = []
    ecouterPannes({ on: (_e: "error", f: (e: Error & { code?: string }) => void) => ecoutes.push(f) })
    expect(ecoutes).toHaveLength(1)
    const journal: string[] = []
    const avant = console.error
    console.error = (l: string) => journal.push(l)
    try {
      ecoutes[0](Object.assign(new Error("postgresql://postgres:SECRET@hote"), { code: "57P01" }))
    } finally {
      console.error = avant
    }
    expect(journal[0]).toContain("57P01")
    expect(journal[0]).not.toContain("SECRET")
  })
})
