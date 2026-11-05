/**
 * Point d'accroche pour Claudette 2 (L5) : résilier chez Stripe avant de supprimer un compte (D18 : résiliation immédiate, parent prévenu). Sans L5, rien à résilier.
 */
export async function resilierPourSuppression(compteId: string): Promise<{ emailParent: string | null }> {
  void compteId
  return { emailParent: null }
}
