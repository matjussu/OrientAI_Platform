import { auth } from "./auth"

export interface Compte {
  id: string
  email: string
}

export async function compteDepuisSession(entetes: Headers): Promise<Compte | null> {
  const s = await auth().api.getSession({ headers: entetes })
  return s?.user ? { id: s.user.id, email: s.user.email } : null
}
