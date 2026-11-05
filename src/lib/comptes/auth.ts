/**
 * Connexion : Better Auth, e-mail et code à 6 chiffres (étude du 03/11, section 4). Réglages lus le 05/11 dans le paquet 1.7.17 lui-même
 * (`dist/plugins/email-otp/`), context7 n'étant pas autorisé sur ce poste :
 * - `storeOTP` vaut `plain` par défaut : posé à `hashed` ;
 * - limites en base : la mémoire ne survit pas au serverless ;
 * - le greffon couvre le changement d'adresse (`changeEmail`, type `change-email`), contrairement à ce que dit l'étude v2, section 4 ;
 * - `cookieCache` reste éteint : il laisserait vivante une session révoquée.
 */
import { betterAuth } from "better-auth"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { emailOTP } from "better-auth/plugins"

import { base } from "./base"
import { envoyerCourriel } from "./courriel"
import { courrielCode, courrielCodeNouvelleAdresse } from "./gabarits"
import { sabotage } from "./sabotage"

/** Par adresse : 3 codes par 10 minutes (supposé). Écriture conditionnelle : deux demandes ensemble n'en font pas passer une de trop. */
export const CODES_PAR_ADRESSE = 3
const FENETRE_ADRESSE_S = 600

export async function prendreEnvoiCode(email: string): Promise<boolean> {
  const { rows } = await base().query(
    `INSERT INTO envois_codes (cle, fenetre) VALUES ($1, to_timestamp(floor(extract(epoch from now()) / $2) * $2))
     ON CONFLICT (cle, fenetre) DO UPDATE SET envois = envois_codes.envois + 1 WHERE envois_codes.envois < $3
     RETURNING envois`,
    [email.toLowerCase(), FENETRE_ADRESSE_S, CODES_PAR_ADRESSE],
  )
  return rows.length === 1
}

function construire() {
  return betterAuth({
    appName: "Clairière",
    basePath: "/api/auth",
    // Aucun mot de passe ici, et le profil passe par `PATCH /v1/profil`, qui chiffre. Ces routes du paquet enverraient des codes hors limite ou écriraient du texte libre en clair (lu dans `routes.mjs`, 1.7.17).
    disabledPaths: ["/email-otp/request-password-reset", "/forget-password/email-otp", "/email-otp/reset-password", "/update-user", "/change-password", "/set-password"],
    baseURL: process.env.BETTER_AUTH_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"),
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [process.env.BETTER_AUTH_URL, process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined, process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : undefined].filter((x): x is string => Boolean(x)),
    database: base(),
    user: {
      modelName: "comptes",
      fields: { name: "nom", emailVerified: "email_verifie", createdAt: "cree_le", updatedAt: "modifie_le" },
    },
    session: {
      modelName: "sessions",
      fields: { userId: "compte_id", token: "jeton", expiresAt: "expire_le", ipAddress: "adresse", userAgent: "navigateur", createdAt: "cree_le", updatedAt: "modifie_le" },
      expiresIn: 30 * 86_400,
      updateAge: 86_400,
      cookieCache: { enabled: false },
    },
    account: {
      modelName: "comptes_fournisseurs",
      fields: {
        accountId: "fournisseur_compte", providerId: "fournisseur", userId: "compte_id", accessToken: "jeton_acces", refreshToken: "jeton_renouvellement", idToken: "jeton_identite",
        accessTokenExpiresAt: "jeton_acces_expire_le", refreshTokenExpiresAt: "jeton_renouvellement_expire_le", scope: "portee", password: "mot_de_passe", createdAt: "cree_le", updatedAt: "modifie_le",
      },
    },
    verification: {
      modelName: "codes",
      fields: { identifier: "identifiant", value: "valeur", expiresAt: "expire_le", createdAt: "cree_le", updatedAt: "modifie_le" },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      modelName: "limites",
      fields: { key: "cle", count: "compte", lastRequest: "dernier_appel" },
    },
    advanced: {
      // Vercel réécrit lui-même cet en-tête (documentation Vercel, 03/11) : le client ne peut pas se faire passer pour une autre adresse.
      ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for"] },
      database: { generateId: () => crypto.randomUUID() },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // Toutes les routes qui envoient un code passent par ici, y compris par `auth.api`, que la limite par IP ne couvre pas (revue du 05/11 : 5 codes de suite vers une boîte tierce).
        if (ctx.path !== "/email-otp/send-verification-otp" && ctx.path !== "/email-otp/request-email-change") return
        const corps = ctx.body as { email?: unknown; newEmail?: unknown } | undefined
        const email = String(corps?.newEmail ?? corps?.email ?? "").toLowerCase()
        if (email && !(await prendreEnvoiCode(email))) throw new APIError("TOO_MANY_REQUESTS", { message: "Trop de codes demandés.", code: "TROP_DE_CODES" })
      }),
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 300,
        allowedAttempts: 3,
        storeOTP: sabotage("code_en_clair") ? "plain" : "hashed",
        // Un lycée entier sort par une seule adresse : le défaut de 3 par minute le bloquerait. Par adresse e-mail : `prendreEnvoiCode`.
        rateLimit: { window: 60, max: Number(process.env.CLAIRIERE_CODES_PAR_IP ?? 30) },
        changeEmail: { enabled: true },
        async sendVerificationOTP({ email, otp, type }) {
          await envoyerCourriel(type === "change-email" ? courrielCodeNouvelleAdresse(email, otp) : courrielCode(email, otp))
        },
      }),
    ],
  })
}

type Auth = ReturnType<typeof construire>
let instance: Auth | null = null

export function auth(): Auth {
  instance ??= construire()
  return instance
}

/** Pour les tests : la configuration suit l'environnement du test. */
export function oublierAuth(): void {
  instance = null
}

/** Codes de Better Auth vers ceux du contrat (section 8). */
export const CODES_AUTH: Record<string, string> = { INVALID_OTP: "CODE_INVALIDE", OTP_EXPIRED: "CODE_EXPIRE", TOO_MANY_ATTEMPTS: "TROP_D_ESSAIS", TROP_DE_CODES: "TROP_DE_CODES" }
