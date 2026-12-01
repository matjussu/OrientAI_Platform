// node --test scripts/pont-seance/regles.test.mjs (falsification : avec PONT_SABOTAGE=garde_paiement, il doit rougir)
import assert from "node:assert/strict"
import { test } from "node:test"

import { choisirElement, gesteInterdit } from "./regles.mjs"

test("sur /paiement, tout est refusé sauf Retour, Annuler, Fermer", () => {
  for (const l of ["Payer 9,99 €", "S'abonner", "Valider", "Confirmer le paiement", "Retourner l'offre"]) assert.ok(gesteInterdit(l, "/paiement"), l)
  for (const l of ["Retour", "Annuler", "Fermer"]) assert.equal(gesteInterdit(l, "/paiement/activation"), null, l)
})

test("déconnexion et suppression de compte refusées partout", () => {
  assert.ok(gesteInterdit("Se déconnecter", "/compte"))
  assert.ok(gesteInterdit("Supprimer mon compte", "/compte"))
  assert.equal(gesteInterdit("Continuer vers le paiement", "/offres"), null)
})

test("choix de l'élément : exact, puis début, puis contient, sans accents ni casse", () => {
  const els = [{ libelle: "Mes possibilités Sauvegardez les formations" }, { libelle: "Mes possibilités" }, { libelle: "Voir mes échéances" }]
  assert.equal(choisirElement(els, "mes possibilites").libelle, "Mes possibilités")
  assert.equal(choisirElement(els, "ECHEANCES").libelle, "Voir mes échéances")
  assert.equal(choisirElement(els, "Mes poss").candidats, 2)
  assert.equal(choisirElement([{ libelle: "Rendez-vous" }], "rendez vous").libelle, "Rendez-vous")
  assert.equal(choisirElement(els, "rien de tel"), null)
  assert.equal(choisirElement(els, "  "), null)
})
