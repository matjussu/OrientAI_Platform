"""Taille de la reprise (profil plat, forme de Profil.pour_le_modele) aux bornes du schéma de src/v2/profil.py (origin/main
f33b71b8), plus les champs nouveaux du CONTRAT v1 (projet 120, voeux 10 x 120). Lancé avec -I : profil_main.py est lu par
chemin explicite."""
import importlib.util, json, sys, typing
spec = importlib.util.spec_from_file_location("profil_main", sys.argv[1])
pm = importlib.util.module_from_spec(spec); sys.modules["profil_main"] = pm; spec.loader.exec_module(pm)
def plus_long(lit):
    return max(typing.get_args(lit), key=len)
X = "é"  # un caractère accentué : JSON compact sans échappement (ensure_ascii=False), compté en caractères
n_citees = int(sys.argv[2])
id_max = "univ:" + "a" * 11          # 16 caractères, la longueur maximale mesurée sur la base v2t (ids.txt)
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
pm.Profil(**p)   # le schéma actuel accepte ces valeurs (preuve que ce sont bien ses bornes, pas les miennes)
p.update(projet=X * 120, voeux=[X * 120] * 10)
compact = lambda d: len(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
bloc = {"le": "2026-11-14T15:02:11Z", "profil": p}
print(f"formations_citees={n_citees} : reprise {compact(bloc)} caracteres ;"
      f" dont zone_visee {compact(p['zone_visee'])}, voeux {compact(p['voeux'])}, citees {compact(p['formations_citees'])}")
