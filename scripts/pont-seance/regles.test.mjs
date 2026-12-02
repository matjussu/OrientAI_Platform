// node --test scripts/pont-seance/regles.test.mjs (falsification : avec PONT_SABOTAGE=garde_paiement ou garde_saisie, il doit rougir)
import assert from "node:assert/strict"
import { test } from "node:test"

import { choisirElement, gesteInterdit, libellesNumerotes, masquerStripe, verrouillerSaisie } from "./regles.mjs"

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

test("deux éléments au même libellé : numérotés à la lecture, visés par #N", () => {
  const els = [{ i: 0, libelle: "Sauvegarder Licence Informatique" }, { i: 1, libelle: "Autre" }, { i: 2, libelle: "Sauvegarder Licence Informatique" }]
  assert.deepEqual(libellesNumerotes(els), ["Sauvegarder Licence Informatique", "Autre", "Sauvegarder Licence Informatique #2"])
  assert.equal(choisirElement(els, "Sauvegarder Licence Informatique #2").i, 2)
  assert.equal(choisirElement(els, "Sauvegarder Licence Informatique").i, 0)
  assert.equal(choisirElement(els, "Sauvegarder Licence Informatique #3"), null)
})

test("lire-session-paiement : le verrou refuse toute saisie et tout clic, la lecture reste permise", async () => {
  class Locator { click() { return "clic" } fill() { return "saisi" } textContent() { return "texte" } }
  class Frame { click() { return "clic" } evaluate() { return "lu" } }
  const cadre = new Frame()
  const page = {
    keyboard: { type: () => "tape", press: () => "touche", insertText: () => "insere" },
    mouse: { click: () => "clic" },
    click: () => "clic",
    fill: () => "saisi",
    evaluate: () => "lu",
    screenshot: () => "capture",
    mainFrame: () => cadre,
    locator: () => new Locator(),
  }
  verrouillerSaisie(page)
  for (const [quoi, f] of [["clavier", () => page.keyboard.type("4242")], ["touche", () => page.keyboard.press("Enter")], ["souris", () => page.mouse.click(1, 1)], ["page.click", () => page.click("button")], ["page.fill", () => page.fill("input", "x")], ["locator.click", () => page.locator("button").click()], ["locator.fill", () => page.locator("input").fill("4242")], ["cadre.click", () => new Frame().click("x")]])
    assert.throws(f, /saisie interdite/, quoi)
  assert.equal(page.evaluate(), "lu")
  assert.equal(page.screenshot(), "capture")
  assert.equal(page.locator("p").textContent(), "texte")
  assert.equal(cadre.evaluate(), "lu")
})

test("sortie de Stripe : identifiants de session, secrets et adresses masqués", () => {
  const t = masquerStripe("cs_live_a1B2c3D4e5F6g7H8 cs_live_a1B2_secret_zZ9 pi_3Abcdefghijklmno eleve@exemple.fr price_1UiISC9dCpEoim9qdhJBBdAE")
  assert.doesNotMatch(t, /a1B2c3D4|zZ9|Abcdefghijklmno|eleve@|1UiISC9/)
  assert.match(t, /cs_live_\[masqué\]/)
})
