# Moteur pour verify/reprise/sonde-depart.verif.mjs (ordre 2026-11-16-1105, phase 1) : vraie route /v2/answer/stream, vrais
# verrous, vrai billet en `exige`, vrai budget et vrai avis signé vers le site ; seul le pipeline est doublé (aucun modèle,
# aucun coût réel). Le relevé du tour porte un usage fictif de mistral-small-2603 pour que le coût suive le vrai chemin
# (`cout_du_releve`, `budget.solder`, champ `cout_usd` de l'avis). À lancer depuis un dépôt OrientIA :
#   cd ~/projets/OrientIA-wt-reprise && ../OrientIA/.venv/bin/python -I <ce fichier> <port> <journal>
# Variables lues : DUREE_S (durée du tour, 40 par défaut), et celles du moteur (ORIENTIA_BILLET, secrets, CLAIRIERE_SITE_URL).
"""Vraie route, pipeline doublé de DUREE_S secondes, étapes toutes les 8 s, fin écrite au journal du moteur."""
import json
import logging
import os
import sys
import threading
import time

sys.path.insert(0, os.getcwd())
PORT = int(sys.argv[1])
JOURNAL = sys.argv[2]
logging.basicConfig(filename=JOURNAL, level=logging.INFO, format="%(asctime)s %(name)s %(message)s")

import uvicorn  # noqa: E402

from src.api import server, v2 as sv2  # noqa: E402
from src.v2.conversations import Memoire  # noqa: E402

DUREE = float(os.environ.get("DUREE_S", "40"))
USAGE = {"mistral-small-2603": {"entree": 100_000, "sortie": 10_000}}   # 0,021 USD au tarif de config.PRICES
REPONSE = "Réponse du moteur doublé. Voici trois formations à regarder."


class Releve:
    appels = ()

    def par_modele(self):
        return USAGE


class Client:
    def nouveau_releve(self):
        return Releve()


class Pipeline:
    # En `exige`, la route enveloppe le filtre (GardeFiltre) : le pipeline doublé n'en appelle aucun, la garde ne note rien.
    classifieur = None

    def repondre(self, message, etat, on_etape=None):
        t0 = time.monotonic()
        n = 0
        while time.monotonic() - t0 < DUREE:
            n += 1
            on_etape({"moment": "debut", "texte": f"étape {n} du moteur doublé", "n": n})
            time.sleep(min(8.0, max(0.0, DUREE - (time.monotonic() - t0))))
            on_etape({"moment": "fin", "n": n, "texte": f"étape {n} finie"})
        etat.historique += [{"role": "user", "content": message}, {"role": "assistant", "content": REPONSE}]
        logging.getLogger("double").info(json.dumps({"evenement": "pipeline_fini", "duree_s": round(time.monotonic() - t0, 1)}))
        return {"reponse": REPONSE, "sources": [], "trace": {"profil_apres": {}}}


class Outils:
    par_id = {}


u = uvicorn.Server(uvicorn.Config(server.app, host="127.0.0.1", port=PORT, log_level="warning"))


def poser():
    # Après le lifespan (qui échoue sans base C et pose `_v2 = None`) : le service doublé prend sa place.
    time.sleep(2.5)
    server._v2 = sv2.ServiceV2(outils=Outils(), fabriquer=lambda: (Client(), Pipeline()), memoire=Memoire(), empreinte={},
                               limite={"demande": None, "echeance_s": 210.0, "route_s": 240.0, "anomalie": None})
    logging.getLogger("double").info(json.dumps({"evenement": "service_double_pose", "duree_s": DUREE}))


threading.Thread(target=poser, daemon=True).start()
u.run()
