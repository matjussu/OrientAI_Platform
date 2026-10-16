"""Couverture des faits de la fiche formation (écran 2.4) et des cartes (2.3, Q16) sur la base C de prod.

Phase A du lot 2 (ordre 2026-10-15-2322). Lecture seule de la base, aucun appel réseau, aucun modèle.

Ce que le script fait :
- extrait le code du moteur à la référence donnée (`git archive <ref> src`) dans un dossier temporaire, hors de tout
  arbre de travail, et y importe `src.api.fiches` : les rubriques existantes sont comptées sur la sortie EXACTE de la
  route `GET /v2/fiches` (`fiches.lire`), pas sur une requête qui l'imiterait ;
- compte les faits que la route ne rend pas encore (série du taux d'accès, coordonnées, boursiers, académie,
  sélectivité, prépa intégrée, insertion) par des requêtes sur la même base, avec la même règle d'exposition
  (`montre_au_modele`, table `champ`) que la route ;
- refait les comptes sur les formations des trames réelles du site (`trames_v2f_72.jsonl`, 72 tours) ;
- écrit `couverture_fiche.json` à côté de lui.

Témoins (le script refuse d'écrire si l'un d'eux échoue) :
- positif : la fiche psup:4188 doit redonner les chiffres de l'atelier (Conv-5-fiche-ordi : 45 %, 53/57/45 %, 294
  places, 3 054 candidats, mentions 49/34/15/2, 97 % bac général, 21 % boursiers, 68 % de l'académie, 178 € et
  105 €, « formation non sélective », Toulouse 31). Un instrument qui lirait mal la base (mauvaise règle de session,
  mauvaise colonne) rougit ici ;
- négatif : un identifiant absent de la base (`psup:0`) doit sortir dans `inconnus` ;
- dénominateurs : aucun compte ne porte sur zéro formation.

Usage (python du moteur, qui a ses dépendances) :
  ~/projets/OrientIA/.venv/bin/python -B -I docs/refonte-clairiere/lot2/mesures/couverture_fiche.py \
      --depot ~/projets/OrientIA --ref 094f628f \
      --base ~/projets/OrientIA-wt-v2m/data/embeddings/base_c_20261013_v2j/base_etape_c.sqlite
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
from collections import Counter
from pathlib import Path

ICI = Path(__file__).resolve().parent
SITE = ICI.parents[3]
TRAMES = SITE / "src/lib/api/__fixtures__/trames_v2f_72.jsonl"

# Atelier, écran 2.4 (Conv-5-fiche-ordi.dc.html) : chiffres de la Licence Informatique de Toulouse III.
TEMOIN_ID = "psup:4188"
TEMOIN_ATTENDU = {
    "taux_acces": 45, "places": 294, "candidats": 3054,
    "mentions": {"part_mention_sans_mention": 49, "part_mention_ab": 34, "part_mention_b": 15, "part_mention_tb": 2},
    "bac_general": 97, "serie_taux": {"2023": 53, "2024": 57, "2025": 45}, "boursiers": 21, "academie": 68,
    "cout": {"cout.droits_inscription_eur": 178, "cout.cvec_eur": 105},
    "selectivite": "formation non sélective", "departement": "31", "commune": "Toulouse",
}

ESPACES = ("psup", "psup_app", "mm")
SEUIL_LOIN_KM = 20


def sha256(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for bloc in iter(lambda: f.read(1 << 20), b""):
            h.update(bloc)
    return h.hexdigest()


def extraire_moteur(depot: Path, ref: str, dest: Path) -> str:
    complet = subprocess.run(["git", "-C", str(depot), "rev-parse", ref], check=True, capture_output=True,
                             text=True).stdout.strip()
    tar = subprocess.run(["git", "-C", str(depot), "archive", complet, "src"], check=True, capture_output=True).stdout
    with tarfile.open(fileobj=io.BytesIO(tar)) as t:
        t.extractall(dest, filter="data")
    return complet


def ids_trames() -> list[str]:
    ids: list[str] = []

    def parcourir(x):
        if isinstance(x, dict):
            if x.get("type") == "formations":
                for b in x.get("blocs", []):
                    ids.extend(f["id"] for f in b["formations"])
            for v in x.values():
                parcourir(v)
        elif isinstance(x, list):
            for v in x:
                parcourir(v)

    for ligne in TRAMES.read_text(encoding="utf-8").splitlines():
        parcourir(json.loads(ligne))
    return ids


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--depot", type=Path, required=True)
    ap.add_argument("--ref", required=True)
    ap.add_argument("--base", type=Path, required=True)
    a = ap.parse_args()

    with tempfile.TemporaryDirectory() as tmp:
        ref = extraire_moteur(a.depot, a.ref, Path(tmp))
        sys.path.insert(0, tmp)
        from src.api import fiches as F          # noqa: E402 - code du moteur extrait à la référence
        from src.base_c import montre_au_modele  # noqa: E402
        assert Path(F.__file__).resolve().is_relative_to(Path(tmp).resolve()), F.__file__

        con = sqlite3.connect(f"file:{a.base}?mode=ro", uri=True)
        regles = dict(con.execute("SELECT champ, montre_au_modele FROM champ"))
        formations = {r[0]: r for r in con.execute(
            "SELECT id, espace, type, filiere, intitule, selectivite, statut FROM formation")}
        tous = sorted(formations)

        # --- route existante, sortie exacte -------------------------------------------------------------------
        sortie: dict[str, dict] = {}
        for i in range(0, len(tous), F.MAX_IDS):
            r = F.lire(con, tous[i:i + F.MAX_IDS])
            assert not r["inconnus"], r["inconnus"][:3]
            sortie.update({f["id"]: f for f in r["fiches"]})
        negatif = F.lire(con, ["psup:0"])

        # --- faits hors route, même règle d'exposition --------------------------------------------------------
        def visibles(champ: str) -> dict[str, dict[str, float]]:
            par: dict[str, dict[str, float]] = {}
            for id_, session, num, statut in con.execute(
                    "SELECT id, session, valeur_num, statut FROM valeur_lue WHERE champ = ?", (champ,)):
                if statut != "disponible" or num is None:
                    continue
                if not montre_au_modele(regles.get(champ, "0"), formations[id_][1], session or "-"):
                    continue
                par.setdefault(id_, {})[session or "-"] = num
            return par

        serie = visibles("taux_acces")
        boursiers = visibles("part_boursiers")
        academie = visibles("part_meme_academie")
        lieux: dict[str, list[tuple]] = {}
        for id_, rang, lat, lon, prec, dep, commune in con.execute(
                "SELECT id, rang, lat, lon, precision_geo, code_departement, commune FROM lieu ORDER BY id, rang"):
            lieux.setdefault(id_, []).append((rang, lat, lon, prec, dep, commune))
        # Cohérence du repère : distance du lieu au centre de sa commune (table `commune`), en km.
        loin: dict[str, float] = {}
        for id_, lat, lon, clat, clon in con.execute(
                "SELECT l.id, l.lat, l.lon, c.lat, c.lon FROM lieu l JOIN commune c ON c.code_insee = l.code_insee "
                "WHERE l.rang = 1 AND l.lat IS NOT NULL AND c.lat IS NOT NULL"):
            p1, p2 = math.radians(lat), math.radians(clat)
            d = 2 * 6371 * math.asin(math.sqrt(math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2)
                                               * math.sin(math.radians(clon - lon) / 2) ** 2))
            if d > SEUIL_LOIN_KM:
                loin[id_] = round(d)
        METROPOLE = (41.2, 51.2, -5.3, 9.7)      # boîte de l'extrait de fond de carte mesuré (README, section 5)
        insertion: dict[str, list[tuple]] = {}
        for id_, disp, gran, t12, ts12, tp, t6 in con.execute(
                "SELECT id, dispositif, granularite, taux_emploi_12m, taux_emploi_salarie_fr_12m, "
                "taux_poursuite_etudes, taux_emploi_6m FROM insertion_lue"):
            insertion.setdefault(id_, []).append((disp, gran, t12, ts12, tp, t6))
        nationale = {c: visibles(c) for c in ("insertion_nationale_emploi_salarie_fr", "insertion_nationale_sortants",
                                              "insertion_nationale_poursuivants")}
        PREPA_INTITULE = re.compile(r"pr[ée]pa(ratoire)? int[ée]gr[ée]e|cycle pr[ée]paratoire int[ée]gr[ée]|\bCPI\b",
                                    re.I)

        def faits(id_: str) -> dict[str, bool]:
            fo = formations[id_]
            fi = sortie[id_]
            rub = fi["rubriques"]
            mentions = {c["champ"] for c in rub.get("mentions_admis", [])}
            cout = {c["champ"] for c in rub.get("cout", [])}
            s = serie.get(id_, {})
            l1 = (lieux.get(id_) or [None])[0]
            ins = insertion.get(id_, [])
            return {
                "taux_acces_route": "taux_acces" in rub,
                "places_route": "places" in rub,
                "candidats_route": "candidats" in rub,
                "anneau_complet (taux, places, candidats)": all(k in rub for k in ("taux_acces", "places", "candidats")),
                "serie_taux_3_sessions": all(x in s for x in ("2023", "2024", "2025")),
                "serie_taux_2_sessions_ou_plus": len(s) >= 2,
                "mentions_5_parts": len(mentions) == 5,
                "mentions_au_moins_1": bool(mentions),
                "mention_tbf_non_nulle": any(c["champ"] == "part_mention_tbf" and c["valeur"] not in (0, None)
                                             for c in rub.get("mentions_admis", [])),
                "bac_general": any(c["champ"] == "repartition_admis_bac_general" for c in rub.get("bac_admis", [])),
                "boursiers": bool(boursiers.get(id_)),
                "academie": bool(academie.get(id_)),
                "promo_3_chiffres": (any(c["champ"] == "repartition_admis_bac_general" for c in rub.get("bac_admis", []))
                                     and bool(boursiers.get(id_)) and bool(academie.get(id_))),
                "cout_un_chiffre_au_moins": bool(cout - {"cout.texte_source"}),
                "cout_droits_et_cvec": {"cout.droits_inscription_eur", "cout.cvec_eur"} <= cout,
                "cout_scolarite_annuelle": "cout.scolarite_annuel_eur" in cout,
                "cout_texte_seul": cout == {"cout.texte_source"},
                "coordonnees": bool(l1 and l1[1] is not None),
                "coordonnees_precision_formation": bool(l1 and l1[1] is not None and l1[3] == "formation"),
                "coordonnees_hors_metropole": bool(l1 and l1[1] is not None and not (
                    METROPOLE[0] <= l1[1] <= METROPOLE[1] and METROPOLE[2] <= l1[2] <= METROPOLE[3])),
                f"coordonnees_a_plus_de_{SEUIL_LOIN_KM}_km_de_la_commune": id_ in loin,
                "plusieurs_lieux": len(lieux.get(id_, [])) > 1,
                "departement": bool(l1 and l1[4]),
                "statut": bool(fo[6]),
                "selectivite": fo[5] is not None,
                "non_selective": fo[5] == "formation non sélective",
                "prepa_integree_filiere_ingenieur_bac5": fo[3] == "Formation d'ingénieur Bac + 5",
                "prepa_integree_intitule": bool(PREPA_INTITULE.search(fo[4] or "")),
                "insertion_etablissement": bool(ins),
                "insertion_etablissement_avec_taux": any(any(v is not None for v in x[2:]) for x in ins),
                "insertion_nationale_seule": (not any(any(v is not None for v in x[2:]) for x in ins)
                                              and any(nationale[c].get(id_) for c in nationale)),
                "fiche_sans_aucun_chiffre": not rub,
            }

        def compter(ids: list[str]) -> dict:
            par_espace: dict[str, Counter] = {e: Counter() for e in ESPACES}
            totaux = Counter(formations[i][1] for i in ids)
            for i in ids:
                for k, v in faits(i).items():
                    if v:
                        par_espace[formations[i][1]][k] += 1
            cles = list(faits(ids[0]).keys())
            return {"formations": dict(totaux), "faits": {k: {e: par_espace[e][k] for e in ESPACES if totaux[e]}
                                                          for k in cles}}

        # --- témoins -------------------------------------------------------------------------------------------
        erreurs = []
        t = sortie[TEMOIN_ID]
        rub = t["rubriques"]
        lu = {
            "taux_acces": rub["taux_acces"]["valeur"], "places": rub["places"]["valeur"],
            "candidats": rub["candidats"]["valeur"],
            "mentions": {c["champ"]: c["valeur"] for c in rub["mentions_admis"] if c["champ"] != "part_mention_tbf"},
            "bac_general": next(c["valeur"] for c in rub["bac_admis"] if c["champ"] == "repartition_admis_bac_general"),
            "serie_taux": {k: int(v) for k, v in serie[TEMOIN_ID].items()},
            "boursiers": int(boursiers[TEMOIN_ID][max(boursiers[TEMOIN_ID])]),
            "academie": int(academie[TEMOIN_ID][max(academie[TEMOIN_ID])]),
            "cout": {c["champ"]: c["valeur"] for c in rub["cout"]},
            "selectivite": formations[TEMOIN_ID][5], "departement": lieux[TEMOIN_ID][0][4],
            "commune": lieux[TEMOIN_ID][0][5],
        }
        for k, v in TEMOIN_ATTENDU.items():
            if lu[k] != v:
                erreurs.append(f"témoin {TEMOIN_ID} {k} : lu {lu[k]!r}, atelier {v!r}")
        # Témoin de la mesure de distance : défaut vu à la main le 15/10 (orthoptie, Université Paris Cité, commune
        # Paris, coordonnées à Mayotte : -12,87 ; 45,21). Le contrôle doit le trouver, et pas psup:4188.
        if "psup:42672" not in loin or TEMOIN_ID in loin:
            erreurs.append(f"témoin de distance : psup:42672 {'absent' if 'psup:42672' not in loin else 'vu'}, "
                           f"{TEMOIN_ID} {'vu' if TEMOIN_ID in loin else 'absent'}")
        if negatif["inconnus"] != ["psup:0"]:
            erreurs.append(f"témoin négatif : {negatif}")

        trames = ids_trames()
        connus = [i for i in trames if i in formations]
        resultat = {
            "base": {"chemin": str(a.base), "sha256": sha256(a.base)},
            "moteur": {"depot": str(a.depot), "ref": ref},
            "commande": "python -B -I docs/refonte-clairiere/lot2/mesures/couverture_fiche.py --depot <OrientIA> "
                        f"--ref {a.ref} --base <base>",
            "temoin_positif": {"id": TEMOIN_ID, "lu": lu},
            f"lieux_a_plus_de_{SEUIL_LOIN_KM}_km_de_leur_commune": {
                i: {"km": loin[i], "intitule": formations[i][4], "commune": lieux[i][0][5]} for i in sorted(loin)},
            "base_entiere": compter(tous),
            "trames_reelles": {"fichier": str(TRAMES.relative_to(SITE)), "occurrences": len(trames),
                               "distinctes": len(set(trames)), "absentes_de_la_base": len(trames) - len(connus),
                               **compter(connus)},
        }
        for nom, bloc in (("base", resultat["base_entiere"]), ("trames", resultat["trames_reelles"])):
            if not sum(bloc["formations"].values()):
                erreurs.append(f"{nom} : dénominateur nul")
        if erreurs:
            print("REFUS, rien n'est écrit :", *erreurs, sep="\n  ")
            return 1
        (ICI / "couverture_fiche.json").write_text(json.dumps(resultat, ensure_ascii=False, indent=1) + "\n",
                                                   encoding="utf-8")
        print("écrit", ICI / "couverture_fiche.json")
        return 0


if __name__ == "__main__":
    sys.exit(main())
