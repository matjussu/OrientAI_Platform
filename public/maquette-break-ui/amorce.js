/*
 * MAQUETTE break-ui (ordre 2026-11-11-1835) : amorce chargée en tête de page, avant tout script de l'application,
 * seulement quand le serveur est lancé avec NEXT_PUBLIC_BREAK_UI=on (src/app/layout.tsx de la branche maquette).
 *
 * Choix du jeu : ?donnees=<jeu>&lecture=<normale|tres-grand-dys> dans l'adresse, sinon le dernier choix de ce
 * navigateur (localStorage breakui_choix). ?donnees=reel retire tout : l'application retrouve son comportement normal.
 *
 * Ce que l'amorce fait, aux seules frontières de données :
 * 1. pose les clés du stockage local du jeu (une fois par changement de jeu : on peut ensuite cocher, naviguer) ;
 * 2. répond aux appels /api que les écrans lisent (compte, paiement, offres, rétractation, conversations) ;
 * 3. fixe le jour du navigateur (Date) au jour du jeu, l'heure continue de tourner ;
 * 4. pour le jeu « contenu », expose window.__BREAKUI__ (jalons, étapes, démarches) lu par dates.ts et echeances.ts.
 */
;(function () {
  var JEUX = window.__BREAKUI_JEUX__ || []
  var CLES = [
    "orientai_profile_v1",
    "orientai_history_v2",
    "orientai_calendar_completions_v1",
    "clairiere_rendez_vous_v1",
    "orientai_possibilites_v1",
    "orientai_a11y_prefs_v1",
    "clairiere_droits_v1",
    "orientai_compte_marque_v1",
    "orientai_conversations_locales_v1",
    "orientai_effacements_en_attente_v1",
  ]
  var ls
  try {
    ls = window.localStorage
  } catch (e) {
    return
  }
  var q = new URLSearchParams(location.search)
  var choix = null
  try {
    choix = JSON.parse(ls.getItem("breakui_choix") || "null")
  } catch (e) {}
  if (q.has("donnees") || q.has("lecture")) {
    choix = { donnees: q.get("donnees") || (choix && choix.donnees) || "demo", lecture: q.get("lecture") || (choix && choix.lecture) || "normale" }
    ls.setItem("breakui_choix", JSON.stringify(choix))
  }
  if (!choix || choix.donnees === "reel") {
    if (ls.getItem("breakui_seme")) {
      CLES.forEach(function (k) { ls.removeItem(k) })
      ls.removeItem("breakui_seme")
    }
    window.__BREAKUI_ACTIF__ = { donnees: "reel", lecture: "normale" }
    return
  }
  var jeu = JEUX.filter(function (j) { return j.id === choix.donnees })[0] || JEUX[0]
  window.__BREAKUI_ACTIF__ = { donnees: jeu.id, lecture: choix.lecture }
  if (jeu.contenu) window.__BREAKUI__ = jeu.contenu

  // 3. Le jour du jeu, 10 h, puis l'heure qui passe.
  var VraieDate = window.Date
  var depart = VraieDate.now()
  var fixe = new VraieDate(jeu.jour + "T10:00:00").getTime()
  var maintenant = function () { return fixe + (VraieDate.now() - depart) }
  function DateJeu() {
    var a = Array.prototype.slice.call(arguments)
    if (!(this instanceof DateJeu)) return new VraieDate(maintenant()).toString()
    if (a.length === 0) return new VraieDate(maintenant())
    return new (Function.prototype.bind.apply(VraieDate, [null].concat(a)))()
  }
  DateJeu.prototype = VraieDate.prototype
  DateJeu.now = maintenant
  DateJeu.parse = VraieDate.parse
  DateJeu.UTC = VraieDate.UTC
  window.Date = DateJeu

  // 1. Stockage du jeu, posé une fois par signature (jeu + lecture).
  var signature = jeu.id + "|" + choix.lecture
  if (ls.getItem("breakui_seme") !== signature) {
    CLES.forEach(function (k) { ls.removeItem(k) })
    if (jeu.profil) ls.setItem("orientai_profile_v1", JSON.stringify({ version: 1, profile: jeu.profil }))
    ls.setItem("orientai_history_v2", JSON.stringify({ version: 2, conversations: jeu.historique }))
    var faites = {}
    jeu.faites.forEach(function (id, i) { faites[id] = { completedAt: new VraieDate(fixe - (i + 1) * 86400000).toISOString() } })
    ls.setItem("orientai_calendar_completions_v1", JSON.stringify({ version: 1, completions: faites }))
    if (jeu.rdv) ls.setItem("clairiere_rendez_vous_v1", JSON.stringify(jeu.rdv))
    var items = []
    for (var i = 0; i < jeu.possibilites; i++) {
      items.push({ id: "f" + i, ajoute_le: new VraieDate(fixe).toISOString(), maj_le: new VraieDate(fixe).toISOString(), instantane: { nom: "BUT Informatique " + (i + 1), espace: "parcoursup" } })
    }
    ls.setItem("orientai_possibilites_v1", JSON.stringify({ version: 1, items: items }))
    ls.setItem(
      "orientai_a11y_prefs_v1",
      JSON.stringify(choix.lecture === "tres-grand-dys" ? { version: 2, dyslexiaMode: true, tailleTexte: "tres-grand" } : { version: 2, dyslexiaMode: false, tailleTexte: "normal" }),
    )
    ls.setItem("clairiere_droits_v1", JSON.stringify(jeu.moi))
    if (jeu.marque) ls.setItem("orientai_compte_marque_v1", jeu.marque)
    ls.setItem("breakui_seme", signature)
  }

  // 2. Réponses de /api.
  var vraiFetch = window.fetch.bind(window)
  var json = function (corps, statut) { return new Response(JSON.stringify(corps), { status: statut || 200, headers: { "content-type": "application/json" } }) }
  window.fetch = function (entree, init) {
    try {
      var url = new URL(typeof entree === "string" ? entree : entree instanceof URL ? entree.href : entree.url, location.href)
      var methode = ((init && init.method) || (entree && entree.method) || "GET").toUpperCase()
      if (url.origin === location.origin && url.pathname.indexOf("/api/") === 0) {
        var p = url.pathname
        if (methode === "GET") {
          if (p === "/api/v1/moi") return Promise.resolve(json(jeu.moi))
          if (p === "/api/v1/paiement/etat") return Promise.resolve(json({ etat: jeu.etatPaiement }))
          if (p === "/api/v1/offres") return Promise.resolve(json({ prix: { mois: "7,99 €", pack_parcoursup: "29 €", pack_monmaster: "29 €" }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null }, rappels: true }))
          if (p === "/api/v1/retractation") return Promise.resolve(json({ possible: false, faite: null }))
          if (p === "/api/v1/conversations") return Promise.resolve(json({ conversations: jeu.serveur || [] }))
        } else if (p.indexOf("/api/v1/") === 0 || p.indexOf("/api/auth/") === 0) {
          // Écritures (prénom changé, conversation envoyée, effacements) : acceptées sans effet.
          return Promise.resolve(json({ ok: true, exclues: [] }))
        }
      }
    } catch (e) {}
    return vraiFetch(entree, init)
  }
})()
