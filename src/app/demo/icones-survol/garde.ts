/**
 * Page de démo des survols d'icônes (ordre Jarvis 2026-10-17-1430) : servie sur les aperçus Vercel et en local, jamais
 * en production. Même garde que la route de démo de l'API (src/app/api/[[...route]]/route.ts, VERCEL_ENV). La page est
 * rendue à la requête (force-dynamic) : la garde lit l'environnement du déploiement qui sert, pas celui du build.
 */
export function demoVisible(env: string | undefined = process.env.VERCEL_ENV): boolean {
  return env !== "production"
}
