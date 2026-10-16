"""Vecteurs du contrat C5 (fiche formation, écran 2.4, et cartes 2.3 pour Q16) : docs/refonte-clairiere/contrats/vecteurs/C5-fiche.json
et son empreinte (vecteurs/empreintes-C5.json).

Oracle : la base C de prod, lue directement en SQL pour les ajouts (série du taux, lieu, boursiers, académie,
sélectivité, prépa intégrée), avec la même règle d'exposition que la route (`montre_au_modele`) et la même règle de
session (la plus récente, à égalité la fiche publique). Les parties existantes (rubrique `cout`, reprise dans la trame
`formations`) sont la sortie exacte de `fiches.lire`, code du moteur extrait à la référence donnée (git archive, hors de
tout arbre de travail). Les exemples sont choisis par règle dans la base, jamais tapés.

Le script refuse d'écrire si l'atelier contredit la base là où il dessine la même formation (2.4 : psup:4188 ; 2.3 :
cartes de Toulouse III et de Blagnac), si la projection de la vignette (fonction proj() du prototype) ne redonne pas
le repère de l'atelier, ou si un exemple cherché par règle est introuvable. L'écart de la projection aux sommets extrêmes
du contour est publié, pas contrôlé : le contour de l'atelier est simplifié (jusqu'à 6,3 px, mesure du 15/10).

Usage :
  ~/projets/OrientIA/.venv/bin/python -B -I scripts/refonte-clairiere/vecteurs_c5.py --depot ~/projets/OrientIA \
      --ref 094f628f --base <base de prod> [--verifier]
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import math
import re
import sqlite3
import subprocess
import sys
import tarfile
import tempfile
from html.parser import HTMLParser
from pathlib import Path

SITE = Path(__file__).resolve().parents[2]
ATELIER = SITE / "docs/refonte-clairiere/atelier"
PROTOTYPE = SITE / "docs/refonte-clairiere/prototype/prototype-clairiere.html"
SORTIE = SITE / "docs/refonte-clairiere/contrats/vecteurs/C5-fiche.json"
EMPREINTES = SITE / "docs/refonte-clairiere/contrats/vecteurs/empreintes-C5.json"
FILIERE_PREPA = "Formation d'ingénieur Bac + 5"
SELECTIVITE = {"formation sélective": "selective", "formation non sélective": "non_selective"}
METROPOLE = (41.2, 51.2, -5.3, 9.7)
# Points d'appui de la vignette, pour publier l'écart de la projection : sommet extrême du contour de l'atelier (viewBox
# 150 x 145, lu par script, voir appuis()) <-> commune de la base qui porte cette extrémité.
APPUIS = (("xmax", "Lauterbourg", "67"), ("ymin", "Bray-Dunes", "59"), ("xmin", "Plouarzel", "29"),
          ("ymax", "Cerbère", "66"), ("corse_ymin", "Ersa", "2B"))


# ------------------------------------------------------------------ lecture de l'atelier (DOM minimal)
class Noeud:
    def __init__(self, tag, attrs, parent):
        self.tag, self.attrs, self.parent, self.enfants = tag, dict(attrs), parent, []

    @property
    def classes(self):
        return (self.attrs.get("class") or "").split()

    def texte(self) -> str:
        return re.sub(r"\s+", " ", "".join(e if isinstance(e, str) else e.texte() for e in self.enfants)).strip()

    def tous(self):
        for e in self.enfants:
            if isinstance(e, Noeud):
                yield e
                yield from e.tous()

    def par_classe(self, c):
        return [n for n in self.tous() if c in n.classes]

    def par_tag(self, t):
        return [n for n in self.tous() if n.tag == t]


VIDES = {"img", "br", "input", "meta", "link", "hr", "source", "path", "circle", "rect", "line", "use", "polyline",
         "polygon", "ellipse"}


class Lecteur(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.racine = Noeud("#doc", {}, None)
        self.cur = self.racine

    def handle_starttag(self, tag, attrs):
        n = Noeud(tag, attrs, self.cur)
        self.cur.enfants.append(n)
        if tag not in VIDES:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.cur.enfants.append(Noeud(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n is not None and n.tag != tag:
            n = n.parent
        if n is not None and n.parent is not None:
            self.cur = n.parent

    def handle_data(self, d):
        if self.cur.tag not in ("style", "script"):
            self.cur.enfants.append(d)


def lire_artboard(nom: str) -> Noeud:
    p = Lecteur()
    p.feed((ATELIER / nom).read_text(encoding="utf-8"))
    return p.racine


def sha256_fichier(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def appuis(fiche: Noeud):
    """Sommets extrêmes du contour (premier chemin : France, second : Corse) et repère (cercle plein)."""
    carte = fiche.par_classe("f-carte")[0]
    chemins = [[tuple(map(float, m)) for m in re.findall(r"([\d.]+) ([\d.]+)", p.attrs["d"])] for p in carte.par_tag("path")]
    fr, corse = chemins[0], chemins[1]
    som = {"xmax": max(fr), "xmin": min(fr), "ymin": min(fr, key=lambda q: q[1]), "ymax": max(fr, key=lambda q: q[1]),
           "corse_ymin": min(corse, key=lambda q: q[1])}
    reperes = [c for c in carte.par_tag("circle") if c.attrs.get("fill") == "#1F3D2B"]
    assert len(reperes) == 1, reperes
    return som, (float(reperes[0].attrs["cx"]), float(reperes[0].attrs["cy"]))


# ------------------------------------------------------------------ base
def extraire_moteur(depot: Path, ref: str, dest: Path) -> str:
    complet = subprocess.run(["git", "-C", str(depot), "rev-parse", ref], check=True, capture_output=True,
                             text=True).stdout.strip()
    tar = subprocess.run(["git", "-C", str(depot), "archive", complet, "src"], check=True, capture_output=True).stdout
    with tarfile.open(fileobj=io.BytesIO(tar)) as t:
        t.extractall(dest, filter="data")
    return complet


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--depot", type=Path, required=True)
    ap.add_argument("--ref", required=True)
    ap.add_argument("--base", type=Path, required=True)
    ap.add_argument("--verifier", action="store_true")
    a = ap.parse_args()
    erreurs: list[str] = []

    with tempfile.TemporaryDirectory() as tmp:
        ref = extraire_moteur(a.depot, a.ref, Path(tmp))
        sys.path.insert(0, tmp)
        from src.api import fiches as F          # noqa: E402
        from src.base_c import montre_au_modele  # noqa: E402

        con = sqlite3.connect(f"file:{a.base}?mode=ro", uri=True)
        regles = dict(con.execute("SELECT champ, montre_au_modele FROM champ"))
        libelles = dict(con.execute("SELECT champ, libelle FROM champ"))
        formation = {r[0]: r for r in con.execute(
            "SELECT id, espace, type, filiere, intitule, selectivite, statut FROM formation")}

        def chiffres(id_: str, champ: str) -> list[dict]:
            """Une valeur par session visible, préférée comme la route (fiche publique à égalité), triées."""
            par: dict[str, tuple] = {}
            for session, num, sid, statut, unite in con.execute(
                    "SELECT session, valeur_num, source_id, statut, unite FROM valeur_lue WHERE id = ? AND champ = ?",
                    (id_, champ)):
                s = session or "-"
                if statut != "disponible" or num is None or not montre_au_modele(regles.get(champ, "0"),
                                                                                  formation[id_][1], s):
                    continue
                rang = str(sid or "").startswith("page_publique")
                if s not in par or rang > par[s][0]:
                    par[s] = (rang, num, sid, unite)
            return [{"champ": champ, "libelle": libelles.get(champ) or champ, "session": None if s == "-" else s,
                     "valeur": int(v) if float(v).is_integer() else v, "unite": u, "source_id": sid}
                    for s, (_, v, sid, u) in sorted(par.items())]

        # Nom du département : le plus fréquent de la base pour ce code (deux graphies coexistent, « Deux-Sèvres » et
        # « Deux-sèvres » ; les lieux des masters n'en ont aucun). Code sans nom dans la base : clé absente.
        frequences: dict[str, dict[str, int]] = {}
        for code, nom_dep in con.execute("SELECT code_departement, departement FROM lieu WHERE departement IS NOT NULL"):
            frequences.setdefault(code, {}).setdefault(nom_dep, 0)
            frequences[code][nom_dep] += 1
        nom_departement = {code: max(sorted(f), key=f.get) for code, f in frequences.items()}

        def lieu(id_: str) -> dict | None:
            r = con.execute("SELECT commune, code_departement, lat, lon, precision_geo FROM lieu "
                            "WHERE id = ? AND rang = 1", (id_,)).fetchone()
            if not r or r[2] is None:
                return None
            out = dict(zip(("commune", "code_departement", "lat", "lon", "precision"), r))
            if r[1] in nom_departement:
                out["departement"] = nom_departement[r[1]]
            return out

        def route_existante(id_: str) -> dict:
            r = F.lire(con, [id_])
            return r["fiches"][0] if r["fiches"] else {}

        def ajouts(id_: str) -> dict:
            """Ajouts de C5 à la fiche de la route (et, pour sélectivité, prépa et coût, à la formation de la trame)."""
            fo = formation[id_]
            out: dict = {}
            if SELECTIVITE.get(fo[5]):
                out["selectivite"] = SELECTIVITE[fo[5]]
            if fo[3] == FILIERE_PREPA:
                out["prepa_integree"] = True
            li = lieu(id_)
            if li:
                out["lieu"] = li
            rub = {}
            serie = chiffres(id_, "taux_acces")
            if len(serie) >= 2:
                rub["taux_acces_serie"] = serie
            for cle, champ in (("boursiers", "part_boursiers"), ("academie", "part_meme_academie")):
                c = chiffres(id_, champ)
                if c:
                    rub[cle] = c[-1]
            if rub:
                out["rubriques"] = rub
            return out

        def cout_trame(id_: str) -> list[dict]:
            return [{k: c[k] for k in ("champ", "session", "valeur", "unite")} | {"source_id": c["source"]["id"]}
                    for c in route_existante(id_).get("rubriques", {}).get("cout", [])]

        # ---------------- projection de la vignette : fonction proj() du prototype (constantes lues par script), qui
        # doit redonner au dixième le repère de l'atelier pour psup:4188 ; écart aux sommets extrêmes du contour publié.
        proto = PROTOTYPE.read_text(encoding="utf-8")
        m = re.search(r"function proj\(lon,lat\)\{var k=Math\.cos\(([\d.]+)\*Math\.PI/180\);"
                      r"return \[\(lon\+([\d.]+)\)\*k\*([\d.]+),\(([\d.]+)-lat\)\*([\d.]+)\]\}", proto)
        if not m:
            print("REFUS : fonction proj() introuvable dans le prototype")
            return 1
        lat_ref, dlon, kx, lat_n, ky = map(float, m.groups())

        def projeter(lat, lon):
            k = math.cos(lat_ref * math.pi / 180)
            return round((lon + dlon) * k * kx, 1), round((lat_n - lat) * ky, 1)

        fiche24 = lire_artboard("Conv-5-fiche-ordi.dc.html").par_classe("fiche")[0]
        som, (rx, ry) = appuis(fiche24)
        l0 = lieu("psup:4188")
        if projeter(l0["lat"], l0["lon"]) != (rx, ry):
            erreurs.append(f"projection : repère de psup:4188 {projeter(l0['lat'], l0['lon'])} contre l'atelier {(rx, ry)}")
        residus = []
        for cle, nom, dep in APPUIS:
            r = con.execute("SELECT lat, lon FROM commune WHERE nom = ? AND code_departement = ?", (nom, dep)).fetchall()
            if len(r) != 1:
                erreurs.append(f"appui {nom} ({dep}) : {len(r)} communes")
                continue
            (x, y), (px, py) = som[cle], projeter(*r[0])
            residus.append({"sommet": cle, "commune": nom, "atelier": [x, y], "projete": [px, py],
                            "ecart_px": round(((px - x) ** 2 + (py - y) ** 2) ** 0.5, 2)})

        # ---------------- recoupement atelier / base
        def textes(n: Noeud, classe: str) -> list[str]:
            return [x.texte() for x in n.par_classe(classe)]

        a4188 = ajouts("psup:4188")
        tend = [t for t in textes(fiche24, "tendance-lib")]
        vals = [s.texte() for s in fiche24.par_classe("tendance-lib")[0].par_tag("span")]
        annees = [s.texte() for s in fiche24.par_classe("tendance-lib")[1].par_tag("span")]
        serie = a4188["rubriques"]["taux_acces_serie"]
        if vals != [f"{c['valeur']} %" for c in serie] or annees != [c["session"] for c in serie]:
            erreurs.append(f"2.4 tendance {vals} {annees} contre la base {serie}")
        promo = {f.par_tag("span")[0].texte(): f.par_tag("strong")[0].texte() for f in fiche24.par_classe("f-promo")[0].par_classe("fait")}
        for lib, cle in (("boursiers", "boursiers"), ("de l'académie", "academie")):
            if promo.get(lib) != f"{a4188['rubriques'][cle]['valeur']} %":
                erreurs.append(f"2.4 promo {lib} : {promo.get(lib)} contre {a4188['rubriques'][cle]['valeur']} %")
        etiqs = textes(fiche24, "etiq")
        if ("Non sélective" in etiqs) != (a4188.get("selectivite") == "non_selective"):
            erreurs.append(f"2.4 étiquette Non sélective {etiqs} contre {a4188.get('selectivite')}")
        carte = fiche24.par_classe("f-carte")[0]
        attendu_lib = f"{a4188['lieu']['commune']} ({a4188['lieu']['code_departement']})"
        attendu_aria = f"Voir sur la carte : {a4188['lieu']['commune']}, {a4188['lieu']['departement']}"
        if carte.texte() != attendu_lib or carte.attrs.get("aria-label") != attendu_aria:
            erreurs.append(f"2.4 vignette « {carte.texte()} » / « {carte.attrs.get('aria-label')} »")

        cartes23 = {}
        for li in lire_artboard("Conv-3-formations-ordi.dc.html").par_classe("carte-f"):
            nom, lieu_txt = li.par_tag("h4")[0].texte(), li.par_classe("lieu")[0].texte()
            cartes23[(nom, lieu_txt)] = {"etiqs": textes(li, "etiq"),
                                        "faits": [(f.par_tag("strong")[0].texte(), f.par_tag("span")[0].texte())
                                                  for f in li.par_classe("fait")]}
        for id_, cle in (("psup:4188", ("Licence Informatique", "Université Toulouse III, Toulouse")),
                         ("psup:4197", ("BUT Informatique", "IUT de Blagnac, Blagnac"))):
            c23 = cartes23.get(cle)
            aj = ajouts(id_)
            cout = {c["champ"]: c["valeur"] for c in cout_trame(id_)}
            if not c23:
                erreurs.append(f"2.3 : carte {cle} absente")
                continue
            if ("Non sélective" in c23["etiqs"]) != (aj.get("selectivite") == "non_selective"):
                erreurs.append(f"2.3 {cle} étiquettes {c23['etiqs']} contre {aj.get('selectivite')}")
            if (f"{cout.get('cout.droits_inscription_eur')} €", "par an") not in c23["faits"]:
                erreurs.append(f"2.3 {cle} coût {c23['faits']} contre {cout}")

        # ---------------- exemples par règle
        def premier(pred, nom):
            for i in sorted(formation):
                if pred(i):
                    return i
            erreurs.append(f"exemple introuvable : {nom}")
            return None

        def nb_sessions(i):
            return len(chiffres(i, "taux_acces"))

        def hors_metropole(i):
            li = lieu(i)
            return bool(li) and not (METROPOLE[0] <= li["lat"] <= METROPOLE[1] and METROPOLE[2] <= li["lon"] <= METROPOLE[3])

        ex = {
            "prepa": premier(lambda i: formation[i][3] == FILIERE_PREPA, "prépa intégrée"),
            "apprentissage": premier(lambda i: formation[i][1] == "psup_app" and lieu(i), "apprentissage"),
            "master": premier(lambda i: formation[i][1] == "mm" and nb_sessions(i) == 1 and (lieu(i) or {}).get("precision") == "commune", "master"),
            "deux_sessions": premier(lambda i: formation[i][1] == "psup" and nb_sessions(i) == 2, "deux sessions"),
            "tbf": premier(lambda i: formation[i][1] == "psup" and any(
                c["champ"] == "part_mention_tbf" and c["valeur"] for c in route_existante(i).get("rubriques", {}).get("mentions_admis", [])), "mention TBF non nulle"),
            "hors_metropole": premier(lambda i: formation[i][1] == "psup" and hors_metropole(i)
                                      and formation[i][4] and lieu(i)["code_departement"] in ("75",), "coordonnées hors métropole d'une commune de métropole"),
        }
        if erreurs:
            print("REFUS, rien n'est écrit :", *erreurs, sep="\n  ")
            return 1

        def vecteur(vid, but, id_, affichage, absents):
            aj = ajouts(id_)
            fo = {k: aj[k] for k in ("selectivite", "prepa_integree") if k in aj}
            return {"id": vid, "but": but, "entree": {"id": id_, "espace": formation[id_][1]},
                    "trame": {"fiche_ajouts": aj, "formation_ajouts": fo | {"cout": cout_trame(id_)},
                              "absents": absents},
                    "affichage": affichage}

        def absents_de(id_):
            aj = ajouts(id_)
            r = [k for k in ("selectivite", "prepa_integree", "lieu") if k not in aj]
            r += [f"rubriques.{k}" for k in ("taux_acces_serie", "boursiers", "academie") if k not in aj.get("rubriques", {})]
            r.append("insertion")       # Q7 : jamais rendue par C5 (G-P5 tient)
            return r

        def bloc_affichage(id_, **extra):
            aj = ajouts(id_)
            rub = aj.get("rubriques", {})
            li = aj.get("lieu")
            vign = None
            if li and not hors_metropole(id_):
                cx, cy = projeter(li["lat"], li["lon"])
                vign = {"texte": f"{li['commune']} ({li['code_departement']})",
                        "aria": f"Voir sur la carte : {li['commune']}" + (f", {li['departement']}" if "departement" in li else ""),
                        "repere": [cx, cy]}
            serie = rub.get("taux_acces_serie", [])
            trois = [c["session"] for c in serie][-3:]
            tendance = None
            if len(serie) >= 3 and [int(s) for s in trois] == list(range(int(trois[0]), int(trois[0]) + 3)):
                tendance = {"valeurs": [f"{c['valeur']} %" for c in serie[-3:]], "annees": trois,
                            "aria": "Taux de proposition : " + ", ".join(f"{c['valeur']} % en {c['session']}" for c in serie[-3:])}
            return {"etiquettes_c5": (["Non sélective"] if aj.get("selectivite") == "non_selective" else [])
                    + (["Prépa intégrée"] if aj.get("prepa_integree") else []),
                    "vignette": vign, "tendance": tendance,
                    "promo_c5": {k: f"{rub[k]['valeur']} %" for k in ("boursiers", "academie") if k in rub}, **extra}

        vecteurs = [
            vecteur("C5-V1", "Atelier 2.4 : Licence Informatique, Toulouse III (tous les ajouts)", "psup:4188",
                    bloc_affichage("psup:4188", carte_cout="178 € par an"), absents_de("psup:4188")),
            vecteur("C5-V2", "Atelier 2.3 : BUT Informatique, Blagnac (sélective, coût sur la carte)", "psup:4197",
                    bloc_affichage("psup:4197", carte_cout="178 € par an"), absents_de("psup:4197")),
            vecteur("C5-V3", "Prépa intégrée (règle sur la filière)", ex["prepa"], bloc_affichage(ex["prepa"]),
                    absents_de(ex["prepa"])),
            vecteur("C5-V4", "Apprentissage : pas de taux, pas de série, pas de promo", ex["apprentissage"],
                    bloc_affichage(ex["apprentissage"]), absents_de(ex["apprentissage"])),
            vecteur("C5-V5", "Master : une session, lieu au centre de la commune, ni statut ni sélectivité",
                    ex["master"], bloc_affichage(ex["master"]), absents_de(ex["master"])),
            vecteur("C5-V6", "Deux sessions : série rendue, tendance absente à l'écran", ex["deux_sessions"],
                    bloc_affichage(ex["deux_sessions"]), absents_de(ex["deux_sessions"])),
            vecteur("C5-V7", "Mention TBF non nulle (proposé : TB = TB + TBF à l'écran, 4 segments comme l'atelier)",
                    ex["tbf"], bloc_affichage(ex["tbf"]), absents_de(ex["tbf"])),
            vecteur("C5-V8", "Coordonnées hors métropole pour une commune de métropole (défaut de la base) : vignette absente",
                    ex["hors_metropole"], bloc_affichage(ex["hors_metropole"]), absents_de(ex["hors_metropole"])),
        ]
        vecteurs.append({"id": "C5-R1", "but": "Repli : moteur sans C5 (prod v2l) ; rien de C5 à l'écran, cartes sans coût",
                         "entree": None, "trame": {"fiche_ajouts": {}, "formation_ajouts": {},
                                                   "absents": ["selectivite", "prepa_integree", "lieu",
                                                               "rubriques.taux_acces_serie", "rubriques.boursiers",
                                                               "rubriques.academie", "cout (trame)", "insertion"]},
                         "affichage": {"etiquettes_c5": [], "vignette": None, "tendance": None, "promo_c5": {},
                                       "carte_cout": None}})

        doc = {
            "contrat": "C5-fiche", "etat": "proposé (phase A du lot 2, 15/10/2026)",
            "sources": {"base_sha256": hashlib.sha256(a.base.read_bytes()).hexdigest(), "moteur_ref": ref,
                        "atelier": {n: sha256_fichier(ATELIER / n) for n in
                                    ("Conv-5-fiche-ordi.dc.html", "Conv-3-formations-ordi.dc.html")},
                        "prototype": sha256_fichier(PROTOTYPE)},
            "regles": {"prepa_integree": f"formation.filiere = « {FILIERE_PREPA} »",
                       "departement": "nom le plus fréquent de la table lieu pour le code ; clé absente sinon",
                       "departements_a_deux_graphies": {k: sorted(v) for k, v in frequences.items() if len(v) > 1},
                       "selectivite": SELECTIVITE, "metropole": METROPOLE},
            "projection_vignette": {"source": "fonction proj() du prototype (prototype/prototype-clairiere.html)",
                                    "formule": f"x = (lon + {dlon}) * cos({lat_ref} deg) * {kx}, y = ({lat_n} - lat) * {ky}, "
                                               "arrondis au dixième (viewBox 150 x 145)",
                                    "repere_psup_4188": [rx, ry], "appuis": residus},
            "vecteurs": vecteurs,
        }

    texte = json.dumps(doc, ensure_ascii=False, indent=1) + "\n"
    empreinte = json.dumps({"C5-fiche.json": hashlib.sha256(texte.encode()).hexdigest()}, indent=1) + "\n"
    if a.verifier:
        perimes = [p.name for p, t in ((SORTIE, texte), (EMPREINTES, empreinte))
                   if not p.exists() or p.read_text(encoding="utf-8") != t]
        if perimes:
            print("périmé :", ", ".join(perimes))
            return 1
        print("C5 : à jour")
        return 0
    SORTIE.write_text(texte, encoding="utf-8")
    EMPREINTES.write_text(empreinte, encoding="utf-8")
    print("écrit", SORTIE.relative_to(SITE), "et", EMPREINTES.relative_to(SITE))
    return 0


if __name__ == "__main__":
    sys.exit(main())
