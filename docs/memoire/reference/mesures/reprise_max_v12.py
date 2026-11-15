"""CONTRAT v1.2 : taille de la reprise aux bornes, avec `tour_id` et les propositions en attente (section 5.5).
Même profil que reprise_max.py (bornes de src/v2/profil.py d'origin/main f33b71b8, plus projet et voeux), plus :
- `tour_id` à 64 caractères, la borne du contrat des comptes (`^[A-Za-z0-9_-]{8,64}$`, docs/comptes/CONTRACT.md l.36) ;
- N propositions à leur pire : la plus longue valeur possible d'un champ du profil (projet ou un voeu, 120 caractères
  accentués), le plus long nom de champ, le type le plus long, et `lies` d'une commune (code INSEE).
Lancé avec -I : profil_main.py est lu par chemin explicite."""
import importlib.util, json, sys, typing
spec = importlib.util.spec_from_file_location("profil_main", sys.argv[1])
pm = importlib.util.module_from_spec(spec); sys.modules["profil_main"] = pm; spec.loader.exec_module(pm)
def plus_long(lit):
    return max(typing.get_args(lit), key=len)
X = "é"
n_citees, n_prop = int(sys.argv[2]), int(sys.argv[3])
id_max = "univ:" + "a" * 11
specs = sorted(typing.get_args(pm.Specialite), key=len, reverse=True)[:4]
p = dict(
    statut=plus_long(pm.Statut), niveau_actuel=plus_long(pm.NiveauE5), voie_bac=plus_long(pm.VoieBac),
    specialite_bac_pro=X * 80, specialites=specs, moyenne=19.75, moyenne_detail=X * 80,
    commune=X * 80, code_insee="2A004", mobilite_km=300, pret_a_partir=False,
    zone_visee=[{"commune": X * 80, "code_insee": "2A004"} for _ in range(10)],
    budget="indifferent", alternance="indifferente",
    interets=[X * 60] * 10, a_eviter=[X * 60] * 10,
    formations_citees=[id_max] * n_citees,
)
pm.Profil(**p)
p.update(projet=X * 120, voeux=[X * 120] * 10)
champ_long = max(list(pm.Profil.model_fields) + ["projet", "voeux"], key=len)
prop = {"n": 3, "champ": champ_long, "type": "retrait", "valeur": X * 120, "lies": {"code_insee": "2A004"}}
compact = lambda d: len(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
bloc = {"le": "2026-11-14T15:02:11Z", "tour_id": "a" * 64, "profil": p, "propositions": [prop] * n_prop}
print(f"formations_citees={n_citees} propositions={n_prop} : reprise {compact(bloc)} caracteres ;"
      f" une proposition {compact(prop)} ; champ le plus long {champ_long!r}")
