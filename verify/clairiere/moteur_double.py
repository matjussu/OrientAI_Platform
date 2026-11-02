# Moteur pour la partie B de attente-renvoi.verif.mjs : vraie route /v2/answer/stream et vrai verrou d'OrientIA, pipeline doublé de 40 s
# (aucun modèle, aucun coût). À lancer depuis un dépôt OrientIA, réseau local seulement, le site avec ORIENTIA_API_URL=http://127.0.0.1:8899 :
#   cd ~/projets/OrientIA-wt-observation && ../OrientIA/.venv/bin/python -I -c "import sys,runpy; sys.path.insert(0,'.'); runpy.run_path('<ce fichier>',run_name='__main__')"
"""Vraie route /v2/answer/stream et vrai verrou, pipeline doublé (aucun modèle). Tour de DUREE secondes."""
import sys, time, threading
import uvicorn
sys.path.insert(0, ".")
from src.api import server, v2 as sv2
from src.v2.conversations import Memoire
DUREE = 40.0
class Releve:
    appels = ()
    def par_modele(self): return {}
class Client:
    def nouveau_releve(self): return Releve()
class Pipeline:
    def repondre(self, message, etat, on_etape=None):
        on_etape("je cherche les formations")
        time.sleep(DUREE)
        etat.historique += [{"role": "user", "content": message}, {"role": "assistant", "content": "Réponse du moteur doublé."}]
        return {"reponse": "Réponse du moteur doublé.", "sources": [], "trace": {"profil_apres": {}}}
class Outils:
    par_id = {}
u = uvicorn.Server(uvicorn.Config(server.app, host="127.0.0.1", port=8899, log_level="warning"))
def poser():
    time.sleep(2.5)
    server._v2 = sv2.ServiceV2(outils=Outils(), fabriquer=lambda: (Client(), Pipeline()), memoire=Memoire(), empreinte={})
threading.Thread(target=poser, daemon=True).start()
u.run()
