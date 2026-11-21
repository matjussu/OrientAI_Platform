"""MAQUETTE (ordre 2026-11-21-1500, B593 à B595) : données des deux variantes de la fiche d'école, tirées de la base servie.

Rien ici n'est du code de prod. La fiche réelle (`fiches.lire` du back, sans modèle) reste intacte ; ce script lui ajoute
un bloc `maquette_ecole`, lu dans les champs de la base. Ce sont les champs que le rendu `src/v2` transforme
aujourd'hui en phrases (`ecole_*`) ; l'intitulé Onisep et l'intitulé RNCP viennent de `data/reference/v3b_actions.json`.
Le front de la branche maquette ne l'affiche que si ce bloc est présent, et seul le harness l'injecte.

Usage, depuis le dépôt OrientIA :
  PYTHONPATH=. .venv/bin/python <ce fichier> data/processed/base_etape_c.sqlite <sortie.json>
"""
from __future__ import annotations

import hashlib
import json
import re
import sqlite3
import sys
from pathlib import Path

from src.api import fiches, forme
from src.v2 import rendu_v3b as R

IDS = ["psup:26156", "psup:26129", "psup:12043"]  # ESSEC bachelor (devenir) ; PSB titré génériquement (devenir) ; EGC sans devenir
TYPE = re.compile(r"\b(bachelor|bba|programme grande [ée]cole|msc|mba|master|dipl[ôo]me d'ing[ée]nieur)\b", re.I)


def court(t: str) -> str:
    """« bachelor en sciences du management - diplôme ... (ESSEC) » -> titre et sous-titre, sans l'école entre parenthèses."""
    t = re.sub(r"\s*\([^)]*\)\s*$", "", t.strip())
    tete, _, reste = t.partition(" - ")
    maj = lambda s: s[:1].upper() + s[1:] if s else s
    return maj(tete), maj(reste) or None


def type_court(intitule: str, rncp_type: str) -> str:
    m = TYPE.search(intitule)
    if m:
        mot = m.group(1).lower()
        return {"bba": "BBA", "msc": "MSc", "mba": "MBA"}.get(mot, mot[:1].upper() + mot[1:])
    return "Diplôme visé" if "visé" in rncp_type.lower() else "Diplôme d'école"


def reconnaissance(rncp_type: str) -> str:
    t = rncp_type.lower()
    if "grade de master" in t:
        return "Visé par l'État, grade de master"
    if "grade de licence" in t:
        return "Visé par l'État, grade de licence"
    return "Visé par l'État, sans grade"


def places(liste: list[dict]) -> dict:
    """Portes de la table relue, rangées par moment d'entrée (le ministère, février 2026)."""
    groupes: dict[str, list[dict]] = {}
    principale = 0
    ast = 0
    toute_ecole = False
    for x in liste:
        col = x["colonne"]
        toute_ecole |= bool(x.get("toute_ecole"))
        if col in ("principale", "prepa"):
            quand = "Après le bac" if x.get("debut_programme", 0) == 0 else "Après une prépa ou un bac+2"
            voie = x["libelle"] or "Concours"
            principale += x["nombre"]
        else:
            m = re.match(r"ast_(\d)(?:re|e)_annee", col)
            an = int(m.group(1)) if m else 1
            niveau = x.get("debut_programme", 0) + an - 1
            quand = "Après le bac" if niveau == 0 else f"Après un bac+{niveau}"
            voie = x["libelle"] or "Admission sur titres"
            ast += x["nombre"]
        groupes.setdefault(quand, []).append({"voie": voie, "nombre": x["nombre"]})
    notes = []
    if toute_ecole:
        notes.append("Places de tout le programme, tous campus confondus.")
    if principale and ast == principale and toute_ecole:
        notes.append(f"Le ministère ne dit pas si les admissions sur titres s'ajoutent aux {principale} places du concours.")
    return {"groupes": [{"quand": q, "voies": v} for q, v in groupes.items()], "notes": notes}


def main() -> None:
    base, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    con = sqlite3.connect(f"file:{base}?mode=ro", uri=True)
    actions = {a["cle"]: a for a in json.loads(Path("data/reference/v3b_actions.json").read_text(encoding="utf-8"))["lignes"]}
    reponse = fiches.lire(con, IDS)
    if reponse["inconnus"]:
        raise SystemExit(f"fiches inconnues : {reponse['inconnus']}")
    for f in reponse["fiches"]:
        v = {c: (n, t) for c, n, t in con.execute(
            "SELECT champ, valeur_num, valeur_texte FROM valeur WHERE id = ? AND champ LIKE 'ecole%'", (f["id"],))}
        a = actions[v["ecole_cle"][1]]
        titre, sous_titre = court(a["intitule_onisep"])
        valeur = v["ecole_valeur_diplome"][1]
        valeur = valeur.split(" Mot officiel")[0]
        valeur = re.sub(r"\s*\(RNCP\d+\)", "", valeur).strip()
        dev = json.loads(v["ecole_devenir_12m"][1]) if "ecole_devenir_12m" in v else None
        devenir = None
        if dev:
            suivis, parts = R.parts_devenir(dev)
            sal = dev.get("salaire_median_12")
            devenir = {"suivis": suivis, "emploi": parts[0], "etudes": parts[1], "autre": parts[2],
                       "promo": ", ".join(dev.get("promo") or []), "mention": dev.get("mention"),
                       "salaire": sal["valeur"] if sal else None, "salaire_promo": sal["promo"] if sal else None}
        f["maquette_ecole"] = {
            "maquette": True,
            "titre": titre, "sous_titre": sous_titre, "type_court": type_court(a["intitule_onisep"], a["rncp_type"]),
            "intitule_rncp": a["rncp_intitule"],
            "entree": a["entree_bac_plus"], "sortie": a["sortie_bac_plus"], "duree": a["duree_ans"],
            "reconnaissance": reconnaissance(a["rncp_type"]), "valeur": valeur,
            "rncp": v["ecole_rncp"][1], "rncp_fin": v["ecole_rncp_fin"][1],
            "prix_total": v.get("ecole_prix_total", (None,))[0], "prix_an": v.get("ecole_prix", (None,))[0],
            "places": places(json.loads(v["ecole_places_2026"][1])) if "ecole_places_2026" in v else None,
            "devenir": devenir,
        }
    trame = forme.formations({"designees": IDS}, con)
    origine = {"base_sha_fichier": hashlib.sha256(base.read_bytes()).hexdigest()[:12],
               "ecrit_par": "verify/maquettes/fiche-ecole/generer_donnees.py (MAQUETTE, ordre 2026-11-21-1500)"}
    sortie.write_text(json.dumps({"fiches": reponse["fiches"], "trame": trame, "_origine": origine},
                                 ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for f in reponse["fiches"]:
        m = f["maquette_ecole"]
        print(f["id"], "|", m["type_court"], "|", m["titre"], "|", m["sous_titre"], "|", m["reconnaissance"])


if __name__ == "__main__":
    main()
