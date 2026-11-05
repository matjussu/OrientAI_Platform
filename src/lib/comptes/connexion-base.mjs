/**
 * Comment on se connecte à la base, pour le site (`base.ts`) et pour les migrations (`scripts/comptes/migrer.mjs`).
 *
 * Mesuré le 05/11 sur la vraie image du modèle Railway (`postgres-ssl:18`), en local, `verify/comptes-tls-railway.verif.mjs` :
 * - elle accepte le clair sur toute adresse (`host all all all scram-sha-256`) : une URL nue part donc en clair, sans erreur ;
 * - son certificat ne porte que `localhost` et le nom privé, jamais le nom public du proxy : contrôler le nom composé est toujours refusé ;
 * - un `sslmode` dans l'URL écrase l'option `ssl` : `?sslmode=no-verify` chiffre sans vérifier, même avec une autorité posée.
 *
 * D'où : hors de cette machine, l'autorité est obligatoire ; le certificat se contrôle contre cette autorité et contre le nom qu'il porte
 * vraiment ; l'URL ne décide plus du TLS. Sans autorité sur une base distante, on refuse : mieux vaut le mode `pause` qu'une base en clair.
 */
import tls from "node:tls"

const LOCAUX = new Set(["localhost", "127.0.0.1", "[::1]"])
/** Le nom que le certificat de l'image porte toujours (`init-ssl.sh` de `railwayapp-templates/postgres-ssl`, lu le 05/11). */
const NOM_DU_CERTIFICAT = "localhost"

/** @param {string} url @param {string | undefined} ca */
export function optionsConnexion(url, ca) {
  const u = new URL(url)
  if (!ca) {
    if (!LOCAUX.has(u.hostname)) throw new Error("CLAIRIERE_BASE_CA absente : une base distante ne se joint pas sans TLS vérifié")
    return { connectionString: url }
  }
  for (const cle of [...u.searchParams.keys()]) if (cle.startsWith("ssl") || cle === "uselibpqcompat") u.searchParams.delete(cle)
  return {
    connectionString: u.toString(),
    ssl: {
      rejectUnauthorized: true,
      ca: ca.replace(/\\n/g, "\n"),
      checkServerIdentity: (_nom, certificat) => tls.checkServerIdentity(NOM_DU_CERTIFICAT, certificat),
    },
  }
}

/**
 * Une connexion au repos que la base coupe (redémarrage, mise à jour de l'image) émet `error` sur le pool. Sans écoute, c'est une exception
 * non rattrapée : le processus meurt (mesuré le 05/11, même verif), donc sur Vercel aussi les réponses en cours sur cette instance (supposé, jamais joué).
 * @param {{ on: (e: "error", f: (e: Error & { code?: string }) => void) => unknown }} pool
 */
export function ecouterPannes(pool) {
  pool.on("error", (e) => console.error(JSON.stringify({ level: "error", route: "base", error_type: "connexion_coupee", code: e.code ?? e.name })))
}
