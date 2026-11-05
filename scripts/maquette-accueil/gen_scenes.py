#!/usr/bin/env python3
"""Maquette de l'accueil (ordres 2026-11-05-1915 puis 1950) : les lisières du bloc du haut, avec les arbres et les tons du récent.

Réutilise `foret()` de offres_a.py (générateur des cartes d'offres et du mur), sans rien y changer.
Usage : python3 scripts/maquette-accueil/gen_scenes.py ~/projets/_orientai-ref/comptes-abonnements-2026-11-03
Écrit src/components/clairiere/accueil-recent/scene.gen.ts et les variantes du symbole dans public/clairiere/maquette/.
"""
import json
import pathlib
import re
import sys

REF = pathlib.Path(sys.argv[1]).expanduser()
sys.path.insert(0, str(REF))
sys.argv = [sys.argv[0], "/tmp"]
import offres_a as o  # noqa: E402

ICI = pathlib.Path(__file__).resolve().parents[2]

# Bloc du haut en #0E6A3E, un cran sous l'aplat du mur (#127A49) pour que la carte du mur ressorte dessus : les arbres
# descendent d'un cran aussi (ombre, ton moyen, nervure, tronc).
TONS_BLOC = ("#09502F", "#0B5D37", "#2F8A5A", "#083F26")

scenes = {
    # Bloc du haut de l'accueil (ordre 2026-11-05-1950) : une lisière de chaque côté, la clairière au milieu pour le titre et
    # le champ, le soleil derrière la lisière de droite. Tons : TONS_BLOC ci-dessus.
    "gauche": o.foret(400, 470, 51, TONS_BLOC, 6, 170, 430, prefixe="acg", xmin=-.08, xmax=.78),
    "droite": o.foret(460, 470, 52, TONS_BLOC, 7, 180, 450, sol=(250, 150, 92), prefixe="acd", xmin=.18, xmax=1.06),
    # Version 2 : une rangée de forêt sur toute la largeur, au bas d'un bloc jaune, dans les tons de la carte « Gratuit ».
    "v2_rangee": o.foret(1280, 150, 61, o.TONS_F[o.SOLEIL], 30, 26, 96, prefixe="v2r", xmin=-.02, xmax=1.02),
    # Version 3 : de petits sapins et feuillus posés sur la crête la plus proche du vallon.
    "v3_crete": o.foret(1280, 110, 62, ("#0A4A2C", "#0B5733", "#2F8A5A", "#083F26"), 34, 18, 58, prefixe="v3c", xmin=-.02, xmax=1.02),
}
sortie = ICI / "src/components/clairiere/accueil-recent/scene.gen.ts"
corps = "".join(f"export const LISIERE_{k.upper()} = {json.dumps(v, ensure_ascii=False)}\n" for k, v in scenes.items())
sortie.parent.mkdir(parents=True, exist_ok=True)
sortie.write_text("// Généré par scripts/maquette-accueil/gen_scenes.py. Ne pas modifier à la main.\n" + corps, encoding="utf-8")

# Variantes du symbole : la même forme, point pour point. Seules les teintes changent, aucune géométrie n'est touchée.
VARIANTES = {
    "clair": ("symbole-clair.svg", {"#5E8A5A": "#127A49", "#1F3D2B": "#14352A", "#E8B04B": "#F6C445"}),
    "sombre": ("symbole-sombre.svg", {"#7FA176": "#7FD6A4", "#CFDCC6": "#FFFEFA", "#E8B04B": "#F6C445"}),
    "jaune": ("symbole-clair.svg", {"#5E8A5A": "#127A49", "#1F3D2B": "#14352A", "#E8B04B": "#DF3A17"}),
}
for nom, (source, teintes) in VARIANTES.items():
    svg = (ICI / "public/clairiere" / source).read_text(encoding="utf-8")
    geometrie = re.sub(r'fill="#[0-9A-Fa-f]{6}"', "", svg)
    for de, vers in teintes.items():
        svg = svg.replace(f'fill="{de}"', f'fill="@{vers}"')
    svg = svg.replace('fill="@', 'fill="')
    assert re.sub(r'fill="#[0-9A-Fa-f]{6}"', "", svg) == geometrie, "la géométrie a changé"
    (ICI / f"public/clairiere/maquette/symbole-variante-{nom}.svg").write_text(svg, encoding="utf-8")
# Les lockups, même règle : seules les teintes changent, le mot passe à l'encre ou au blanc du récent.
LOCKUPS = {
    "clair": ("lockup-clair.svg", {"#5E8A5A": "#127A49", "#1F3D2B": "#14352A", "#E8B04B": "#F6C445"}),
    "sombre": ("lockup-sombre.svg", {"#7FA176": "#7FD6A4", "#CFDCC6": "#FFFEFA", "#E8B04B": "#F6C445", "#F4F1E8": "#FFFEFA"}),
}
for nom, (source, teintes) in LOCKUPS.items():
    svg = (ICI / "public/clairiere" / source).read_text(encoding="utf-8")
    geometrie = re.sub(r'fill="#[0-9A-Fa-f]{6}"', "", svg)
    for de, vers in teintes.items():
        svg = svg.replace(f'fill="{de}"', f'fill="@{vers}"')
    svg = svg.replace('fill="@', 'fill="')
    assert re.sub(r'fill="#[0-9A-Fa-f]{6}"', "", svg) == geometrie, "la géométrie a changé"
    (ICI / f"public/clairiere/maquette/lockup-variante-{nom}.svg").write_text(svg, encoding="utf-8")
print({k: len(v) for k, v in scenes.items()})
