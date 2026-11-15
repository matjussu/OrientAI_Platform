"""CONTRAT v1.3 : taille de la part de `memoire` que le site ne coupe jamais (3.3) : `v`, `reprise` à ses bornes (même
construction que reprise_max_v12.py), `reponses` (D2) à ses bornes, `allumee` et `liste_pleine` (D5, jamais coupés), sans `oubli_le` (QS-12 tranchée A par Matteo, 15392 : pas de drapeau). Le reste (`compte`, `profil`,
`liste`, `liste_pleine`, `resumes`, `echeances`) se coupe. Lancé avec -I."""
import importlib.util, json, sys, typing, runpy
ns = {}
spec = importlib.util.spec_from_file_location("profil_main", sys.argv[1])
pm = importlib.util.module_from_spec(spec); sys.modules["profil_main"] = pm; spec.loader.exec_module(pm)
def plus_long(lit): return max(typing.get_args(lit), key=len)
X = "é"; n_citees = int(sys.argv[2]); n_prop = int(sys.argv[3])
specs = sorted(typing.get_args(pm.Specialite), key=len, reverse=True)[:4]
p = dict(statut=plus_long(pm.Statut), niveau_actuel=plus_long(pm.NiveauE5), voie_bac=plus_long(pm.VoieBac),
    specialite_bac_pro=X*80, specialites=specs, moyenne=19.75, moyenne_detail=X*80, commune=X*80, code_insee="2A004",
    mobilite_km=300, pret_a_partir=False, zone_visee=[{"commune": X*80, "code_insee": "2A004"} for _ in range(10)],
    budget="indifferent", alternance="indifferente", interets=[X*60]*10, a_eviter=[X*60]*10,
    formations_citees=["univ:" + "a"*11]*n_citees)
pm.Profil(**p); p.update(projet=X*120, voeux=[X*120]*10)
champ_long = max(list(pm.Profil.model_fields) + ["projet", "voeux"], key=len)
prop = {"n": 3, "champ": champ_long, "type": "retrait", "valeur": X*120, "lies": {"code_insee": "2A004"}}
reprise = {"le": "2026-11-14T15:02:11Z", "tour_id": "a"*64, "profil": p, "propositions": [prop]*n_prop}
reponses = {"tour_id": "a"*64, "items": [{"n": 3, "reponse": "non"}]*3}
m = {"v": 1, "allumee": True, "liste_pleine": True, "reprise": reprise, "reponses": reponses}
if len(sys.argv) > 4 and sys.argv[4] == "oubli":   # variante QS-12 B, écartée (Matteo 15392), gardée pour la section 9
    m["oubli_le"] = "2026-11-14T15:02:11Z"
c = lambda d: len(json.dumps(d, ensure_ascii=False, separators=(",", ":")))
print(f"{'avec oubli_le ' if 'oubli_le' in m else ''}citees={n_citees} propositions={n_prop} : incoupable {c(m)} ; reprise {c(reprise)} ; reponses {c(reponses)} ; reste {c(m)-c(reprise)}")
