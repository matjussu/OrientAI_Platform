#!/usr/bin/env node
// Produit les vecteurs de test partagés des contrats C1 à C4 (docs/refonte-clairiere/contrats/vecteurs/), rejoués par
// le test du moteur (entrée -> trame) ET par celui du site (trame -> affichage). Aucune chaîne n'est retapée :
//   - les textes affichés viennent des artboards de l'atelier (Cas-1, Cas-2, Cas-4, Ver-1, Ver-2, Pan-5) ;
//   - les textes déjà émis par le moteur (URGENT_RESPONSE, HORS_SUJET, AIDE, AIDE_DOUX) sont lus dans ses sources à une
//     référence git nommée, par l'analyseur de Python (ast), jamais recopiés.
// Écrit aussi empreintes.json (sha256 de chaque fichier) : les deux tests épinglent ces empreintes.
// Usage : node scripts/refonte-clairiere/vecteurs-contrats.mjs [--verifier] [--moteur <dépôt OrientIA>] [--ref <ref>]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs"
import { createHash } from "node:crypto"
import { execFileSync } from "node:child_process"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { JSDOM } from "jsdom"

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..")
const atelier = join(racine, "docs/refonte-clairiere/atelier")
const dossier = join(racine, "docs/refonte-clairiere/contrats/vecteurs")
const arg = (nom, defaut) => {
  const i = process.argv.indexOf(nom)
  return i > 0 ? process.argv[i + 1] : defaut
}
const verifier = process.argv.includes("--verifier")
const moteur = arg("--moteur", join(racine, "../OrientIA"))
// Référence du moteur dont les textes sont lus : celle du code servi en prod (image 1cc32b76 construite sur 4f632b4f ;
// 104ef0a1 = même src/, data/, scripts/, Dockerfile, mesuré le 15/10 par git diff --quiet).
const ref = arg("--ref", "104ef0a190eb7ca398dcdc5d5cfea3f5842fbfe6")

const sha = (s) => createHash("sha256").update(s).digest("hex")
const texteAtelier = (f) => readFileSync(join(atelier, f), "utf8")
const doc = (f) => new JSDOM(texteAtelier(f).match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]).window.document
const net = (n) => (n ? n.textContent : null)

// ── Moteur : constantes lues par ast à la référence nommée ──
function constantesMoteur() {
  const lire = (chemin) => execFileSync("git", ["-C", moteur, "show", `${ref}:${chemin}`], { encoding: "utf8" })
  const sources = { "src/rag/scope_classifier.py": lire("src/rag/scope_classifier.py"), "src/v2/routeur.py": lire("src/v2/routeur.py") }
  const py = `
import ast, json, sys
src = json.load(sys.stdin)
out = {}
for chemin, noms in (("src/rag/scope_classifier.py", ["URGENT_RESPONSE"]), ("src/v2/routeur.py", ["AIDE", "AIDE_DOUX", "HORS_SUJET", "SALUTATION"])):
    for n in ast.parse(src[chemin]).body:
        if isinstance(n, ast.Assign) and len(n.targets) == 1 and getattr(n.targets[0], "id", None) in noms:
            out[n.targets[0].id] = ast.literal_eval(n.value)
manque = [x for x in ["URGENT_RESPONSE", "AIDE", "AIDE_DOUX", "HORS_SUJET", "SALUTATION"] if x not in out]
if manque: sys.exit("constantes absentes : " + ", ".join(manque))
print(json.dumps(out, ensure_ascii=False))`
  const c = JSON.parse(execFileSync("python3", ["-I", "-c", py], { input: JSON.stringify(sources), encoding: "utf8" }))
  c._empreintes = Object.fromEntries(Object.entries(sources).map(([k, v]) => [k, sha(v)]))
  return c
}

// ── Atelier : numéros d'un encart (.appel), dans l'ordre affiché ──
function appels(aside) {
  const l = [...aside.querySelectorAll(".appels .appel")].map((a) => {
    const ligne = a.querySelector(".appel-txt > span")
    const numero = net(ligne.querySelector("strong"))
    return {
      libelle: net(a.querySelector(".appel-txt > b")),
      numero,
      detail: ligne.textContent.slice(numero.length),
      tel: a.getAttribute("href"),
    }
  })
  if (!l.length) throw new Error("aucun numéro dans l'encart")
  return l
}

const M = constantesMoteur()
const sources = {
  moteur: { depot: "OrientIA", ref, fichiers: M._empreintes },
  atelier: {},
}
const note = (f) => {
  sources.atelier[f] = sha(texteAtelier(f))
  return doc(f)
}

// ── C1 : crise ──
const d1 = note("Cas-1-crise-ordi.dc.html")
const asideCrise = d1.querySelector("aside.aide")
const blocCrise = asideCrise.parentElement
const parasCrise = [...blocCrise.querySelectorAll(":scope > p.texte, :scope > p.mention")]
const crise = {
  intro: parasCrise[0].innerHTML.replace(/<b>(.*?)<\/b>/g, "**$1**"),
  titre: net(asideCrise.querySelector(".aide-titre")),
  numeros: appels(asideCrise),
  fin: parasCrise[1]?.textContent,
  mention: parasCrise[2]?.textContent,
}
if (parasCrise.length !== 3 || parasCrise[2].className !== "mention") throw new Error(`crise : ${parasCrise.length} paragraphes, 3 attendus`)
if (!M.URGENT_RESPONSE.startsWith(crise.intro)) throw new Error("crise : l'introduction de l'atelier n'ouvre pas URGENT_RESPONSE")

// Identifiant de tour d'exemple : le moteur M1 pose `tour_id` sur chaque `done`. C'est lui qui distingue un
// court-circuit du moteur M1 (sans `crise` = pas de crise) du repli sur le moteur de prod (ni `tour_id` ni `crise`).
const TOUR_ID = "7e1d2c3b-4a59-4f6e-8d7c-1b2a3c4d5e6f"
const C1 = {
  contrat: "docs/refonte-clairiere/contrats/C1-crise.md",
  vecteurs: [
    {
      id: "C1-01",
      nom: "crise : le champ structuré porte les textes de l'atelier, le token reste URGENT_RESPONSE",
      entree: { routage: { label: "urgent", via: "llm" }, court_circuit: true },
      trame: { token: M.URGENT_RESPONSE, done: { court_circuit: true, aide: null, tour_id: TOUR_ID, crise } },
      affichage: {
        titre_conversation: "Conversation",
        badge_verifie: false,
        encart: { titre: crise.titre, numeros: crise.numeros.map((n) => n.numero), tels: crise.numeros.map((n) => n.tel) },
        texte_avant_encart: crise.intro,
        textes_apres_encart: [crise.fin, crise.mention],
        token_affiche: false,
      },
    },
    {
      id: "C1-02",
      nom: "hors sujet : court-circuit sans crise, réponse simple sans badge",
      entree: { routage: { label: "out_of_scope", via: "llm" }, court_circuit: true, registre: "tu" },
      trame: { token: M.HORS_SUJET.tu, done: { court_circuit: true, aide: null, tour_id: TOUR_ID }, absents: ["crise"] },
      affichage: { titre_conversation: "resume", badge_verifie: false, encart: null, token_affiche: true },
    },
    {
      id: "C1-03",
      nom: "salutation : même rendu que le hors sujet",
      entree: { routage: { label: "greeting", via: "regex_greeting" }, court_circuit: true, registre: "tu" },
      trame: { token: M.SALUTATION.tu, done: { court_circuit: true, aide: null, tour_id: TOUR_ID }, absents: ["crise"] },
      affichage: { titre_conversation: "resume", badge_verifie: false, encart: null, token_affiche: true },
    },
    {
      id: "C1-R1",
      nom: "repli (moteur de prod sans C1) : court-circuit sans champ crise, token en Markdown, titre neutre",
      entree: null,
      trame: { token: M.URGENT_RESPONSE, done: { court_circuit: true, aide: null }, absents: ["crise", "tour_id"] },
      affichage: { titre_conversation: "Conversation", badge_verifie: false, encart: null, token_affiche: true },
    },
  ],
}

// ── C2 : encart d'aide ──
const d2 = note("Cas-2-aide-fort-ordi.dc.html")
const asideAide = d2.querySelector("aside.aide")
const aideStructure = {
  titre: net(asideAide.querySelector(".aide-titre")),
  intro: net(asideAide.querySelector(".aide-sous")),
  numeros: appels(asideAide),
  autour: net(asideAide.querySelector(".aide-autour")),
}
// L'écran 3.3 (léger, fin) montre le même encart : vérifié, pas supposé.
const d3 = note("Cas-3-aide-leger-ordi.dc.html")
const a3 = d3.querySelector("aside.aide")
if (a3.outerHTML !== asideAide.outerHTML) throw new Error("aide : l'encart de 3.3 diffère de celui de 3.2")
const d4 = note("Cas-4-phrase-douce-ordi.dc.html")
const doux = net(d4.querySelector("p.doux"))
if (doux !== M.AIDE_DOUX.tu) throw new Error(`aide douce : atelier « ${doux} » ≠ moteur AIDE_DOUX.tu`)

const CORPS = "Réponse du modèle."
const SOURCES = "\n\nSources :\n- Service-public.fr"
const C2 = {
  contrat: "docs/refonte-clairiere/contrats/C2-aide.md",
  vecteurs: [
    {
      id: "C2-01",
      nom: "mal-être fort, encart complet en tête",
      entree: { niveau: "fort", encart: "complet", registre: "tu", reponse: CORPS + SOURCES },
      trame: {
        token: `${M.AIDE}\n\n${CORPS}${SOURCES}`,
        done: { aide: { niveau: "fort", type: "complet", position: "tete", texte: M.AIDE, ...aideStructure } },
      },
      affichage: { encart: "avant", numeros: aideStructure.numeros.map((n) => n.numero), corps: CORPS, doux: null },
    },
    {
      id: "C2-02",
      nom: "mal-être léger porté par un motif, encart complet à la fin, avant les sources",
      entree: { niveau: "leger", encart: "complet", registre: "tu", reponse: CORPS + SOURCES },
      trame: {
        token: `${CORPS}\n\n${M.AIDE}${SOURCES}`,
        done: { aide: { niveau: "leger", type: "complet", position: "fin", texte: M.AIDE, ...aideStructure } },
      },
      affichage: { encart: "apres_sources", numeros: aideStructure.numeros.map((n) => n.numero), corps: CORPS, doux: null },
    },
    {
      id: "C2-03",
      nom: "léger du modèle seul, phrase douce à la fin, sans numéro",
      entree: { niveau: "leger", encart: "doux", registre: "tu", reponse: CORPS + SOURCES },
      trame: {
        token: `${CORPS}\n\n${M.AIDE_DOUX.tu}${SOURCES}`,
        done: { aide: { niveau: "leger", type: "doux", position: "fin", texte: M.AIDE_DOUX.tu } },
        absents: ["aide.numeros", "aide.titre", "aide.intro", "aide.autour"],
      },
      affichage: { encart: null, numeros: [], corps: CORPS, doux: M.AIDE_DOUX.tu },
    },
    {
      id: "C2-04",
      nom: "aucun mal-être",
      entree: { niveau: "aucun", encart: null, registre: "tu", reponse: CORPS + SOURCES },
      trame: { token: CORPS + SOURCES, done: { aide: null } },
      affichage: { encart: null, numeros: [], corps: CORPS, doux: null },
    },
    {
      id: "C2-R1",
      nom: "repli (moteur de prod sans C2) : aide sans numéros structurés, le texte du moteur dans l'encart",
      entree: null,
      trame: {
        token: `${M.AIDE}\n\n${CORPS}${SOURCES}`,
        done: { aide: { niveau: "fort", type: "complet", position: "tete", texte: M.AIDE } },
        absents: ["aide.numeros"],
      },
      affichage: { encart: "avant", encart_texte_moteur: M.AIDE, numeros: [], corps: CORPS, doux: null },
    },
  ],
}

// ── C3 : signalements ──
const d5 = note("Pan-5-signaler-ordi.dc.html")
const motifsTextes = [...d5.querySelectorAll(".choix .choix-l > span")].map((n) => n.textContent)
const C3_MOTIFS = ["fausse", "hors_question", "autre"]
if (motifsTextes.length !== 3) throw new Error(`signaler : ${motifsTextes.length} motifs lus, 3 attendus`)
const d6 = note("Pan-6-signale-ordi.dc.html")
const merci = [...d6.querySelectorAll("p, span, div")].map((n) => n.textContent.trim()).find((t) => t === "Merci, c'est transmis.")
if (!merci) throw new Error("signalé : confirmation introuvable dans 4.6")
const corpsSignal = { conversation_id: "0b6f4c1e-5d2a-4e7b-9f3c-2a1d8e6b7c12", tour_id: TOUR_ID,
  motif: "fausse", detail: "", question: "Ça coûte combien une année de licence à la fac ?", reponse: CORPS, version: "v2l" }
const C3 = {
  contrat: "docs/refonte-clairiere/contrats/C3-signalements.md",
  motifs: Object.fromEntries(C3_MOTIFS.map((m, i) => [m, motifsTextes[i]])),
  vecteurs: [
    { id: "C3-01", nom: "done porte l'identifiant du tour", trame: { done: { tour_id: corpsSignal.tour_id } },
      affichage: { drapeau: true } },
    { id: "C3-02", nom: "envoi valide", requete: { methode: "POST", chemin: "/v2/signalements", corps: corpsSignal },
      reponse: { statut: 201, corps_cles: ["id"] }, affichage: { confirmation: merci, drapeau_plein: true } },
    { id: "C3-03", nom: "même tour signalé deux fois : idempotent, même identifiant", requete: { methode: "POST",
      chemin: "/v2/signalements", corps: corpsSignal, fois: 2 }, reponse: { statut: [201, 200], meme_id: true } },
    { id: "C3-04", nom: "motif hors liste refusé", requete: { methode: "POST", chemin: "/v2/signalements",
      corps: { ...corpsSignal, motif: "spam" } }, reponse: { statut: 422 } },
    { id: "C3-05", nom: "détail trop long refusé (plus de 1 000 caractères)", requete: { methode: "POST",
      chemin: "/v2/signalements", corps: { ...corpsSignal, detail: "x".repeat(1001) } }, reponse: { statut: 422 } },
    { id: "C3-R1", nom: "repli (moteur de prod sans C3) : pas de tour_id, pas de drapeau", trame: { done: {} ,
      absents: ["tour_id"] }, affichage: { drapeau: false } },
  ],
}

// ── C4 : Vérifié ──
const lignes = (d, titre) => {
  const t = [...d.querySelectorAll(".verif-titre")].find((p) => p.textContent === titre)
  if (!t) return []
  return [...t.nextElementSibling.querySelectorAll(".verif-ligne")].map((l) => ({
    titre: net(l.querySelector("b")),
    sous: net(l.querySelector("small")),
    lien: l.tagName === "A",
  }))
}
const v1 = note("Ver-1-ouvert-ordi.dc.html")
const v2 = note("Ver-2-absence-ordi.dc.html")
const resume = (d) => net(d.querySelector(".verif-resume span"))
const fiche = (l, id) => {
  const [formation, commune, session] = l.sous.split(" · ")
  return { id, etablissement: l.titre, formation, commune, session }
}
// Phrases composées par le moteur (libellé et note d'une recherche vide) : espace insécable entre un nombre et son unité
// (règle de l'ordre 2026-10-15-1840 et README de l'atelier, « à l'implémentation »), là où l'artboard 6.2 a une espace
// simple (« 30 km »). Même rendu à l'écran ; la chaîne du contrat porte l'insécable.
const insecable = (t) => t.replace(/(\d) (km|m|minutes?|min|h|places?|%|€)(?=[\s,.;:)]|$)/g, "$1\u00a0$2")
const page = (l, lien) => ({ provenance: l.titre, titre: l.sous, lien: l.lien ? lien : null })
const f61 = lignes(v1, "FICHES LUES")
const p61 = lignes(v1, "PAGES OFFICIELLES")
const f62 = lignes(v2, "FICHE LUE")
const p62 = lignes(v2, "PAGES OFFICIELLES")
const r62 = lignes(v2, "CHERCHÉ SANS RÉSULTAT")
if (f61.length !== 4 || p61.length !== 2 || f62.length !== 1 || p62.length !== 3 || r62.length !== 1)
  throw new Error("vérifié : comptes lus différents de l'atelier (4, 2, 1, 3, 1)")
// Décision de Matteo 12886 (16/10) : nos pages (provenance « Clairière ») ne sont pas des pages officielles. L'artboard
// 6.2 les range encore sous « PAGES OFFICIELLES » ; l'affichage du contrat les sépare dans une section
// « INFORMATIONS DE CLAIRIÈRE », en dernier (site, #95). La trame ne change pas : le moteur émet déjà la provenance.
const PROVENANCE_CLAIRIERE = "Clairière"
const p62officielles = p62.filter((l) => l.titre !== PROVENANCE_CLAIRIERE)
const p62clairiere = p62.filter((l) => l.titre === PROVENANCE_CLAIRIERE)
if (p62clairiere.length !== 1 || p61.some((l) => l.titre === PROVENANCE_CLAIRIERE))
  throw new Error("vérifié : une page « Clairière » attendue en 6.2 et aucune en 6.1")
const ids61 = ["psup:ifsi-1", "psup:ifsi-2", "psup:ifsi-3", "psup:ifsi-4"]
const C4 = {
  contrat: "docs/refonte-clairiere/contrats/C4-verifie.md",
  vecteurs: [
    {
      id: "C4-01",
      nom: "fiches lues et pages officielles (écran 6.1)",
      trame: { done: { verification: { chiffres_verifies: Number(resume(v1).match(/^\d+/)[0]), fiches: 4, pages_procedure: 2,
        ouvrir: false, fiches_lues: f61.map((l, i) => fiche(l, ids61[i])),
        pages: p61.map((l, i) => page(l, `https://example.invalid/page-${i + 1}`)), recherches_vides: [] } } },
      affichage: { resume: resume(v1), sections: ["FICHES LUES", "PAGES OFFICIELLES"], lignes: [...f61, ...p61] },
    },
    {
      id: "C4-02",
      nom: "recherche sans résultat en tête (écran 6.2)",
      entree: { outil: "chercher_formations", arguments: { types: ["but"], filieres: ["Informatique"], apprentissage: true,
        pres_de: { commune: "Roubaix", rayon_km: 30 } }, trouve: 0 },
      trame: { done: { verification: { chiffres_verifies: Number(resume(v2).match(/^\d+/)[0]), fiches: 1, pages_procedure: 3,
        ouvrir: true, fiches_lues: f62.map((l) => fiche(l, "psup:iut-lille-info")),
        pages: p62.map((l, i) => page(l, `https://example.invalid/page-${i + 1}`)),
        recherches_vides: r62.map((l) => ({ outil: "chercher_formations",
          filtres: { types: ["but"], filieres: ["Informatique"], apprentissage: true, pres_de: { commune: "Roubaix", rayon_km: 30 } },
          libelle: insecable(l.titre), note: insecable(l.sous) })) } } },
      affichage: { resume: resume(v2),
        sections: ["CHERCHÉ SANS RÉSULTAT", "FICHE LUE", p62officielles.length > 1 ? "PAGES OFFICIELLES" : "PAGE OFFICIELLE",
          "INFORMATIONS DE CLAIRIÈRE"],
        lignes: [...r62.map((l) => ({ ...l, titre: insecable(l.titre), sous: insecable(l.sous) })), ...f62, ...p62officielles,
          ...p62clairiere] },
    },
    {
      id: "C4-R1",
      nom: "repli (moteur de prod sans C4) : comptes seulement, le panneau montre le résumé",
      trame: { done: { verification: { chiffres_verifies: 14, fiches: 4, pages_procedure: 2, ouvrir: false } },
        absents: ["verification.fiches_lues", "verification.pages", "verification.recherches_vides"] },
      affichage: { resume: resume(v1), sections: [], lignes: [] },
    },
  ],
}

// ── Écriture ou vérification ──
const fichiers = { "C1-crise.json": C1, "C2-aide.json": C2, "C3-signalements.json": C3, "C4-verifie.json": C4 }
const contenu = Object.fromEntries(Object.entries(fichiers).map(([n, v]) => [n, JSON.stringify({ ...v, sources }, null, 2) + "\n"]))
const empreintes = JSON.stringify(Object.fromEntries(Object.entries(contenu).map(([n, c]) => [n, sha(c)])), null, 2) + "\n"
contenu["empreintes.json"] = empreintes
if (verifier) {
  const perimes = Object.entries(contenu).filter(([n, c]) => !existsSync(join(dossier, n)) || readFileSync(join(dossier, n), "utf8") !== c)
  if (perimes.length) {
    console.error(`vecteurs périmés : ${perimes.map(([n]) => n).join(", ")}`)
    process.exit(1)
  }
  console.log("vecteurs à jour")
} else {
  mkdirSync(dossier, { recursive: true })
  for (const [n, c] of Object.entries(contenu)) writeFileSync(join(dossier, n), c)
  console.log(empreintes)
}
