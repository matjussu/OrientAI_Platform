#!/usr/bin/env python3
"""Dix fonds pour le bloc du haut de la V3 (ordre 2026-11-05-2015). Même vocabulaire que le récent : aplats, arbres à
nervures de gen_foret6.py (par offres_a.py), soleil plein ; palette de la V3. Chaque scène est découpée en plans
superposés, dessinés dans le même cadre 1600 x 800 et calés en bas (xMidYMax slice) : la parallaxe et le lever du
soleil de la V3 s'y appliquent tels quels.

Zone calme : titre, champ et suggestions occupent x 340-1260, y 270-725 du cadre en 1536 x 695, et x 470-1130,
y 240-565 en 1920 x 1080 (mesuré sur les captures du 05/11). Rien de contrasté n'y entre ; le soleil reste dehors.

Usage : python3 scripts/clairiere-v3/gen_fond_v3.py ~/projets/_orientai-ref/comptes-abonnements-2026-11-03
(offres_a.py, hors du dépôt, porte les arbres de l'atelier ; la sortie, elle, est versionnée.)
"""
import json
import pathlib
import random
import sys

REF = pathlib.Path(sys.argv[1]).expanduser()
sys.path.insert(0, str(REF))
sys.argv = [sys.argv[0], "/tmp"]
import offres_a as o  # noqa: E402

ICI = pathlib.Path(__file__).resolve().parents[2]
W, H = 1600, 800
SOLEIL = "#F6C445"
# Plans de la V3, du plus loin au plus près, et les arbres de chacun (ombre, ton moyen, nervure, tronc).
LOIN, MILIEU, PRES = "#2E8C5B", "#0E6A3E", "#0B5733"
A_LOIN = ("#287F52", "#3A9666", "#5DB386", "#226F47")
A_MILIEU = ("#0B5D37", "#0E6A3E", "#2F8A5A", "#0A4A2C")
A_PRES = ("#083F26", "#0A4A2C", "#2F8A5A", "#062F1C")
EAU, EAU_2 = "#4FAE7D", "#6BC292"
CHEMIN = "#E9D48C"


def f(v):
    return f"{v:.1f}"


def courbe(points, bas=H + 2):
    """Une crête lisse par les points (Catmull-Rom), fermée jusqu'au bas du cadre."""
    p = [points[0]] + points + [points[-1]]
    d = f"M{f(points[0][0])} {f(bas)} L{f(points[0][0])} {f(points[0][1])}"
    for i in range(1, len(p) - 2):
        (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p[i - 1], p[i], p[i + 1], p[i + 2]
        d += f" C{f(x1 + (x2 - x0) / 6)} {f(y1 + (y2 - y0) / 6)} {f(x2 - (x3 - x1) / 6)} {f(y2 - (y3 - y1) / 6)} {f(x2)} {f(y2)}"
    return d + f" L{f(points[-1][0])} {f(bas)}Z"


def hauteur(points, x):
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        if x0 <= x <= x1:
            t = (x - x0) / (x1 - x0) if x1 != x0 else 0
            return y0 + (y1 - y0) * t
    return points[0][1] if x < points[0][0] else points[-1][1]


class Couche:
    def __init__(self, nom, w=W, h=H):
        # w, h : cadre portrait du téléphone (chemins_portrait) ; l'ordinateur garde 1600 x 800.
        self.d = o.Dessin(w, h, fond=None)
        self.nom = nom
        self.w = w

    def forme(self, chemin, couleur):
        self.d.add(f'<path d="{chemin}" fill="{couleur}"/>')

    def soleil(self, cx, cy, r):
        self.d.add(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" fill="{SOLEIL}"/>')

    def arbres(self, liste, ton, graine, vent=False):
        """liste : (x, sol, hauteur, espèce). Les plus hauts d'abord ; au premier plan, chacun dans le vent de la V3."""
        rng = random.Random(graine)
        for i, (x, sol, h, espece) in enumerate(sorted(liste, key=lambda a: -a[2])):
            avant = len(self.d.corps)
            o.arbre(self.d, espece, x, sol, h, ton, 1 if x < self.w / 2 else -1, rng)
            if vent:
                groupe = "".join(self.d.corps[avant:])
                del self.d.corps[avant:]
                self.d.add(f'<g class="of-ar" style="--a: {2.4 + (i % 3) * .6:.1f}deg; animation-duration: {3.0 + (i % 4) * .4:.1f}s; animation-delay: -{i * .6:.1f}s">{groupe}</g>')

    def svg(self, prefixe):
        s = self.d.svg().replace('id="c', f'id="{prefixe}c').replace("url(#c", f"url(#{prefixe}c")
        return o._ferme(s).replace("<svg ", '<svg aria-hidden="true" ', 1)


def le_long(points, xs, decale, hmin, hmax, rng, especes=("feuillu", "sapin", "feuille", "elance")):
    return [(x, hauteur(points, x) + decale, rng.uniform(hmin, hmax), rng.choice(especes)) for x in xs]


def pas(a, b, n):
    return [a + (b - a) * (i + .5) / n for i in range(n)]


SCENES = []


def scene(phrase, ciel_clair=False):
    def deco(fn):
        SCENES.append((phrase, fn, ciel_clair))
        return fn
    return deco


@scene("Vallon et rivière : deux pentes boisées descendent vers le centre, une rivière claire en sort au premier plan.")
def s1(rng):
    loin, sol, milieu, pres = Couche("loin"), Couche("soleil"), Couche("milieu"), Couche("pres")
    pl = [(-20, 520), (300, 560), (800, 640), (1300, 560), (1620, 500)]
    loin.forme(courbe(pl), LOIN)
    sol.soleil(1345, 255, 84)
    pm = [(-20, 250), (220, 320), (420, 560), (640, 760), (960, 760), (1180, 560), (1380, 330), (1620, 260)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.forme(f"M720 802 C760 760 820 730 800 700 C790 680 820 664 840 660 L860 660 C850 680 830 700 860 730 C890 760 900 790 930 802Z", EAU)
    milieu.arbres(le_long(pm, pas(-10, 330, 6), 4, 120, 300, rng) + le_long(pm, pas(1290, 1610, 6), 4, 120, 300, rng), A_MILIEU, 11)
    pp = [(-20, 640), (160, 690), (330, 790), (1270, 790), (1440, 690), (1620, 630)]
    pres.forme(courbe(pp), PRES)
    pres.arbres(le_long(pp, pas(-20, 230, 4), 2, 200, 420, rng) + le_long(pp, pas(1370, 1620, 4), 2, 200, 420, rng), A_PRES, 12, vent=True)
    return [(loin, 6), (sol, 10), (milieu, 14), (pres, 24)]


@scene("Le lac : un horizon bas, l'eau sur toute la largeur, le soleil posé sur la rive gauche et son reflet en bandes.")
def s2(rng):
    loin, sol, eau, pres = Couche("loin"), Couche("soleil"), Couche("milieu"), Couche("pres")
    sol.soleil(250, 640, 104)
    pl = [(-20, 650), (420, 630), (700, 668), (1100, 668), (1340, 610), (1620, 600)]
    loin.forme(courbe(pl), LOIN)
    eau.forme(f"M-20 668 L1620 668 L1620 802 L-20 802Z", EAU)
    for i, (y, l) in enumerate([(684, 170), (704, 120), (726, 84), (750, 50)]):
        eau.forme(f"M{f(250 - l / 2)} {y} h{l} v6 h{-l}Z", SOLEIL)
    for y, x0, l in [(694, 900, 260), (716, 1040, 180), (742, 760, 220), (770, 1120, 160)]:
        eau.forme(f"M{x0} {y} h{l} v5 h{-l}Z", EAU_2)
    pd = [(1280, 802), (1330, 640), (1460, 600), (1620, 580)]
    pres.forme(courbe(pd), PRES)
    pres.arbres(le_long(pd, pas(1310, 1620, 7), 6, 260, 560, rng), A_PRES, 21, vent=True)
    pg = [(-20, 668), (140, 662), (320, 668)]
    pres.forme(courbe(pg, 670), MILIEU)
    pres.arbres(le_long(pg, pas(-10, 160, 3), 2, 60, 130, rng), A_MILIEU, 22)
    return [(sol, 4), (loin, 6), (eau, 12), (pres, 24)]


@scene("Les montagnes : deux massifs nets à deux faces encadrent le bloc, le soleil se glisse derrière celui de droite.")
def s3(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(1290, 300, 78)
    loin.forme("M-40 802 L-40 330 L170 110 L360 470 L420 802Z", LOIN)
    loin.forme("M170 110 L360 470 L420 802 L250 802 Z", "#258050")
    loin.forme("M1180 802 L1260 520 L1440 80 L1650 430 L1650 802Z", LOIN)
    loin.forme("M1440 80 L1650 430 L1650 802 L1480 802 Z", "#258050")
    pm = [(-20, 690), (400, 740), (800, 770), (1200, 740), (1620, 680)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.arbres(le_long(pm, pas(-10, 330, 5), 4, 90, 200, rng) + le_long(pm, pas(1270, 1610, 5), 4, 90, 200, rng), A_MILIEU, 31)
    pp = [(-20, 760), (300, 790), (1300, 790), (1620, 750)]
    pres.forme(courbe(pp), PRES)
    pres.arbres(le_long(pp, pas(-20, 200, 3), 2, 160, 300, rng, ("sapin",)) + le_long(pp, pas(1410, 1620, 3), 2, 160, 300, rng, ("sapin",)), A_PRES, 32, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("La futaie : de grands arbres sur toute la hauteur des deux côtés, la clairière ouverte au milieu, le soleil entre les cimes.")
def s4(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(1345, 330, 76)
    pl = [(-20, 700), (500, 720), (1100, 720), (1620, 690)]
    loin.forme(courbe(pl), LOIN)
    loin.arbres(le_long(pl, pas(-10, 1610, 22), 4, 60, 150, rng), A_LOIN, 41)
    pm = [(-20, 760), (800, 790), (1620, 760)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.arbres(le_long(pm, pas(-10, 340, 4), 2, 420, 620, rng) + le_long(pm, pas(1260, 1610, 4), 2, 420, 620, rng), A_MILIEU, 42)
    pp = [(-20, 790), (1620, 790)]
    pres.forme(courbe(pp), PRES)
    pres.arbres([(40, 800, 760, "elance"), (190, 800, 690, "sapin"), (1440, 800, 740, "elance"), (1570, 800, 680, "feuillu")], A_PRES, 43, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("Les terrasses : des gradins plats montent des deux côtés, chaque marche bordée de petits arbres, le soleil en haut à gauche.")
def s5(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(180, 300, 92)
    for y, x1, x2, couche, teinte, ton in [(370, 330, 1270, loin, LOIN, A_LOIN), (510, 300, 1300, milieu, MILIEU, A_MILIEU), (650, 250, 1350, pres, PRES, A_PRES)]:
        couche.forme(f"M-20 802 L-20 {y} L{x1 - 60} {y} L{x1} {y + 120} L{x2} {y + 120} L{x2 + 60} {y} L1620 {y} L1620 802Z", teinte)
        xs = pas(-10, x1 - 70, 4) + pas(x2 + 70, 1610, 4)
        couche.arbres([(x, y + 2, rng.uniform(50, 110), rng.choice(("sapin", "feuille", "feuillu"))) for x in xs], ton, int(y), vent=couche is pres)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("Le chemin : une allée claire part du premier plan et rejoint l'horizon à droite, où le soleil se couche.")
def s6(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(1380, 610, 82)
    pl = [(-20, 590), (500, 640), (1000, 640), (1300, 612), (1620, 590)]
    loin.forme(courbe(pl), LOIN)
    pm = [(-20, 650), (600, 690), (1300, 640), (1620, 650)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.forme("M140 802 C420 760 700 740 1000 700 C1180 676 1300 650 1372 640 L1392 640 C1330 660 1210 690 1060 720 C820 766 600 790 470 802Z", CHEMIN)
    milieu.arbres(le_long(pm, pas(1440, 1610, 3), 2, 80, 180, rng), A_MILIEU, 61)
    pp = [(-20, 330), (120, 360), (300, 620), (330, 802)]
    pres.forme(courbe(pp + [(330, 802)]), PRES)
    pres.arbres([(30, 360, 330, "elance"), (150, 400, 300, "sapin"), (240, 560, 240, "feuillu")], A_PRES, 62, vent=True)
    pd = [(1450, 802), (1500, 700), (1620, 660)]
    pres.forme(courbe(pd), PRES)
    pres.arbres([(1530, 700, 380, "sapin"), (1590, 690, 460, "elance")], A_PRES, 63, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("Le grand soleil : un disque immense à droite, coupé par une seule crête où se dressent quelques arbres.")
def s7(rng):
    sol, milieu, pres = Couche("soleil"), Couche("milieu"), Couche("pres")
    sol.soleil(1440, 640, 230)
    pm = [(-20, 700), (500, 730), (1000, 700), (1300, 600), (1620, 560)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.arbres(le_long(pm, [1290, 1360, 1470, 1560], 4, 120, 260, rng, ("sapin", "elance")), A_MILIEU, 71)
    pp = [(-20, 300), (150, 420), (330, 760), (360, 802)]
    pres.forme(courbe(pp), PRES)
    pres.arbres([(40, 340, 300, "feuillu"), (170, 470, 260, "sapin"), (260, 640, 200, "feuille")], A_PRES, 72, vent=True)
    return [(sol, 8), (milieu, 14), (pres, 24)]


@scene("Le plateau : une table haute et droite à gauche, boisée sur le dessus, une plaine basse à droite sous le soleil.")
def s8(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(1470, 500, 84)
    pl = [(-20, 650), (700, 690), (1300, 600), (1620, 580)]
    loin.forme(courbe(pl), LOIN)
    milieu.forme("M-20 802 L-20 330 L300 330 L330 380 L345 700 L380 802Z", MILIEU)
    milieu.forme("M300 330 L330 380 L345 700 L380 802 L300 802Z", "#0B5D37")
    milieu.arbres([(x, 332, rng.uniform(90, 200), rng.choice(("sapin", "feuillu", "feuille"))) for x in pas(-10, 290, 6)], A_MILIEU, 81)
    pp = [(-20, 780), (600, 790), (1250, 760), (1620, 720)]
    pres.forme(courbe(pp), PRES)
    pres.arbres(le_long(pp, pas(1290, 1610, 5), 2, 120, 260, rng), A_PRES, 82, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("La pente : un seul versant monte de gauche à droite et se couvre de forêt vers le haut, le ciel ouvert à gauche.")
def s9(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(200, 610, 96)
    pl = [(-20, 660), (300, 640), (700, 690), (1620, 720)]
    loin.forme(courbe(pl), LOIN)
    pm = [(-20, 790), (500, 760), (1000, 690), (1300, 520), (1620, 300)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.arbres(le_long(pm, pas(1270, 1610, 9), 6, 120, 260, rng), A_MILIEU, 91)
    pp = [(-20, 802), (1100, 790), (1400, 700), (1620, 620)]
    pres.forme(courbe(pp), PRES)
    pres.arbres(le_long(pp, pas(1380, 1610, 4), 2, 220, 420, rng), A_PRES, 92, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("La prairie : un horizon très bas, deux bosquets francs aux bords, des bandes de prairie, un arbre seul devant le soleil.")
def s10(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(1410, 330, 80)
    pl = [(-20, 700), (800, 712), (1620, 698)]
    loin.forme(courbe(pl), LOIN)
    for y, l in [(730, LOIN), (760, MILIEU)]:
        milieu.forme(f"M-20 {y} C400 {y - 6} 1200 {y + 6} 1620 {y - 4} L1620 802 L-20 802Z", l)
    pres.forme(courbe([(-20, 790), (1620, 790)]), PRES)
    pres.arbres([(40, 792, 420, "feuillu"), (150, 792, 560, "elance"), (260, 792, 300, "feuillu"), (1350, 792, 600, "feuille"), (1480, 792, 360, "feuillu"), (1570, 792, 300, "feuillu")], A_PRES, 101, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


# ---------------------------------------------------------------------------------------------------------------
# Fonds ouverts 11 à 15 (avenants, Matteo 14477 puis 14484) : moins de vert (ciel clair, matin ou fin de journée, le
# vert en plans), un lien visible avec l'app (choisir sa voie), trait plus fin et petits éléments. Les plans clairs
# reprennent les tons de la clairière d'inscription retenue le 03/11 (TONS de gen_foret6.py). Titre à l'encre.
NUAGE = "#2A9160"
BOIS, BOIS_2 = "#E9D48C", "#C9AE62"
ROCHE, ROCHE_2 = "#5F8F73", "#4A7A5E"
PLANS = ["#3F9C69", "#2E8C5B", "#1E7D4E", "#0E6A3E", "#0B5D37", "#0B5733"]


def nuage(c, x, y, l):
    h = l * .26
    c.d.add(f'<path d="M{f(x)} {f(y)} h{f(l)} a{f(h * .9)} {f(h * .9)} 0 0 0 {f(-h * 1.1)} {f(-h * .9)} a{f(h * 1.3)} {f(h * 1.3)} 0 0 0 {f(-l * .42)} {f(-h * .5)} a{f(h)} {f(h)} 0 0 0 {f(-(l - h * 1.1 - l * .42))} {f(h * 1.4)}Z" fill="{NUAGE}"/>')


def oiseaux(c, liste, couleur="#0B5733"):
    s = "".join(f'<path d="M{f(x - t)} {f(y - t * .35)} Q{f(x - t * .45)} {f(y - t * .55)} {f(x)} {f(y)} Q{f(x + t * .45)} {f(y - t * .55)} {f(x + t)} {f(y - t * .35)}"/>' for x, y, t in liste)
    c.d.add(f'<g fill="none" stroke="{couleur}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">{s}</g>')


def rocher(c, x, sol, l, h):
    c.forme(f"M{f(x - l / 2)} {f(sol)} L{f(x - l * .32)} {f(sol - h * .7)} L{f(x - l * .05)} {f(sol - h)} L{f(x + l * .38)} {f(sol - h * .55)} L{f(x + l / 2)} {f(sol)}Z", ROCHE)
    c.forme(f"M{f(x - l * .05)} {f(sol - h)} L{f(x + l * .38)} {f(sol - h * .55)} L{f(x + l / 2)} {f(sol)} L{f(x + l * .08)} {f(sol)}Z", ROCHE_2)


def herbes(c, rng, nb, zone, couleur="#2F8A5A", taille=16):
    """Touffes d'herbe, même tracé que touffes() de gen_foret6.py (offres_a.py n'en charge pas cette partie)."""
    x0, x1, y0, y1 = zone
    t_ = ""
    for _ in range(nb):
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
        t = taille * rng.uniform(.7, 1.3) * (0.6 + .6 * (y - y0) / max(1, y1 - y0))
        t_ += f'<path d="M{f(x - t * .55)} {f(y - t * .8)} Q{f(x - t * .2)} {f(y - t * .25)} {f(x)} {f(y)} Q{f(x + t * .1)} {f(y - t * .6)} {f(x + t * .1)} {f(y - t * 1.1)} M{f(x)} {f(y)} Q{f(x + t * .3)} {f(y - t * .3)} {f(x + t * .6)} {f(y - t * .7)}"/>'
    c.d.add(f'<g fill="none" stroke="{couleur}" stroke-width="{f(max(1.1, taille * .13))}" stroke-linecap="round">{t_}</g>')


def plan_boise(c, points, teinte, ton, rng, nb, hmin, hmax, xs=None, vent=False, graine=0):
    c.forme(courbe(points), teinte)
    xs = xs or pas(points[0][0], points[-1][0], nb)
    c.arbres(le_long(points, xs, 3, hmin, hmax, rng), ton, graine, vent=vent)


A_FIN = [("#36945F", "#45A271", "#6DBB8E", "#2E8C5B"), ("#258050", "#2E8C5B", "#55AB7C", "#1E7347"),
         ("#16724A", "#1E7D4E", "#46A06F", "#146841"), ("#0B5D37", "#0E6A3E", "#2F8A5A", "#0A4A2C")]


CREME, MATIN, SOIR, SOIR_SOLEIL = "#FBF4E2", "#FFF3C4", "#F6C445", "#FFF3C4"
CLAIRS = ["#E6EDDE", "#CEE0C5", "#A2C89B", "#6AA675", "#3A7A56", "#1B4535"]
CHEMIN_C, EAU_C, EAU_C2 = "#EFD99A", "#A9D8C0", "#CBEBDB"
NUAGE_C = "#FFFDF4"


def ciel(c, teinte):
    c.forme(f"M-40 -40 L1640 -40 L1640 840 L-40 840Z", teinte)


def nuage_c(c, x, y, l, teinte=NUAGE_C, nom=""):
    # Classes v3f-nuage et v3f-nuage-<nom> (ordre 2026-11-07-1603) : AccueilV3.tsx masque un nuage que le haut du bloc couperait.
    h = l * .26
    c.d.add(f'<path d="M{f(x)} {f(y)} h{f(l)} a{f(h * .9)} {f(h * .9)} 0 0 0 {f(-h * 1.1)} {f(-h * .9)} a{f(h * 1.3)} {f(h * 1.3)} 0 0 0 {f(-l * .42)} {f(-h * .5)} a{f(h)} {f(h)} 0 0 0 {f(-(l - h * 1.1 - l * .42))} {f(h * 1.4)}Z" fill="{teinte}" class="v3f-nuage{f" v3f-nuage-{nom}" if nom else ""}"/>')


def plan_c(c, points, k, rng, xs, hmin, hmax, graine, vent=False):
    c.forme(courbe(points), CLAIRS[k])
    c.arbres(le_long(points, xs, 3, hmin, hmax, rng), o.TONS[k], graine, vent=vent)


def soleil_c(c, cx, cy, r, teinte=SOLEIL):
    c.d.add(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" fill="{teinte}"/>')


def oiseaux_vol(c, liste, couleur):
    """Oiseaux qui volent (ordre 2026-11-06-1418) : le groupe dérive lentement, chaque oiseau bat des ailes. Placés à
    droite du titre, sous le bord haut du bloc en 1536 ; la dérive (accueil-v3.css, v3f-vol) les garde hors de la zone calme."""
    s = "".join(f'<g class="v3f-oiseau" style="--o: {i}"><path d="M{f(x - t)} {f(y - t * .35)} Q{f(x - t * .45)} {f(y - t * .55)} {f(x)} {f(y)} Q{f(x + t * .45)} {f(y - t * .55)} {f(x + t)} {f(y - t * .35)}"/></g>' for i, (x, y, t) in enumerate(liste))
    c.d.add(f'<g class="v3f-vol" fill="none" stroke="{couleur}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">{s}</g>')


def chemins(rng, vert):
    """Plusieurs chemins, en clair (fond 11) ou en vert (fond 11v) : même composition, mêmes tirages, seules les teintes
    changent. En vert : palette des fonds 1 à 10 (LOIN, MILIEU, PRES et leurs arbres)."""
    fond, sol, loin, milieu, pres = Couche("ciel"), Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    if not vert:
        ciel(fond, CREME)
    nuage_c(fond, 90, 190, 200, NUAGE if vert else NUAGE_C, "1"); nuage_c(fond, 1320, 140, 240, NUAGE if vert else NUAGE_C, "2")
    oiseaux_vol(fond, [(1300, 330, 12), (1338, 310, 9), (1370, 336, 10), (1322, 296, 7)], "#CFEBD9" if vert else "#3A7A56")
    soleil_c(sol, 1450, 560, 82)
    if vert:
        loin.forme(courbe([(-20, 560), (420, 590), (900, 610), (1300, 580), (1620, 560)]), LOIN)
        loin.arbres(le_long([(-20, 560), (420, 590), (900, 610), (1300, 580), (1620, 560)], pas(-10, 1610, 30), 3, 24, 60, rng), A_LOIN, 111)
        milieu.forme(courbe([(-20, 640), (500, 680), (1100, 690), (1620, 640)]), MILIEU)
        milieu.arbres(le_long([(-20, 640), (500, 680), (1100, 690), (1620, 640)], pas(-10, 330, 7) + pas(1280, 1610, 6), 3, 110, 260, rng), A_MILIEU, 112)
    else:
        plan_c(loin, [(-20, 560), (420, 590), (900, 610), (1300, 580), (1620, 560)], 1, rng, pas(-10, 1610, 30), 24, 60, 111)
        plan_c(milieu, [(-20, 640), (500, 680), (1100, 690), (1620, 640)], 2, rng, pas(-10, 330, 7) + pas(1280, 1610, 6), 110, 260, 112)
    voie = CHEMIN if vert else CHEMIN_C
    herbe = "#2F8A5A" if vert else "#558E62"
    pres.forme(courbe([(-20, 730), (800, 760), (1620, 730)]), PRES if vert else CLAIRS[3])
    if vert:
        # Retouches du 11v (ordre 2026-11-06-1440, capture annotée de Matteo). Les herbes passent sous les chemins : mêmes
        # tirages, mêmes places, mais plus aucune touffe posée sur l'allée.
        herbes(pres, rng, 24, (360, 1260, 776, 800), herbe); herbes(pres, rng, 14, (-10, 330, 742, 798), herbe, 20)
    pres.forme("M740 802 C760 776 790 760 800 748 C700 738 520 722 300 700 L-20 676 L-20 690 C260 712 560 736 690 748 C740 754 720 780 700 802Z", voie)
    if vert:
        # Le chemin du milieu monte jusqu'à l'horizon (crête du plan lointain, y 606 vers x 846) en s'amincissant : il passe
        # sous le champ au lieu de s'arrêter à son bord, quelle que soit la hauteur du bloc.
        pres.forme("M780 802 C790 770 800 756 806 748 C816 716 830 662 845 608 L849 608 C840 662 834 716 826 752 C820 768 822 786 830 802Z", voie)
        # Celui de droite s'amincit en s'éloignant (perspective), passe devant le pied des arbres du plan du milieu et
        # finit derrière le grand sapin de droite (x 1490), au lieu de s'arrêter net devant lui.
        pres.forme("M856 802 C850 776 830 760 812 750 C900 734 1060 708 1230 686 C1330 674 1420 668 1492 664 L1494 669 C1420 673 1330 682 1240 696 C1080 722 940 744 900 756 C880 764 890 784 900 802Z", voie)
        # La jonction : plus de pointes vertes entre l'allée et le chemin du milieu.
        pres.forme("M722 803 L800 748.5 L806 747 L828 752 L874 803Z", voie)
    else:
        pres.forme("M780 802 C790 770 800 756 806 748 C812 730 820 700 840 640 L854 640 C842 700 832 732 826 752 C820 768 822 786 830 802Z", voie)
        pres.forme("M856 802 C850 776 830 760 812 750 C900 734 1100 704 1380 650 L1430 642 L1436 654 C1150 712 940 744 900 756 C880 764 890 784 900 802Z", voie)
    rocher(pres, 1180, 772, 64, 30); rocher(pres, 1224, 778, 36, 18)
    if not vert:
        herbes(pres, rng, 24, (360, 1260, 776, 800), herbe); herbes(pres, rng, 14, (-10, 330, 742, 798), herbe, 20)
    pres.arbres([(1490, 760, 330, "sapin"), (1570, 770, 420, "elance"), (60, 756, 370, "feuillu")], A_PRES if vert else o.TONS[4], 113, vent=True)
    return [(fond, 0), (sol, 5), (loin, 8), (milieu, 14), (pres, 24)]


@scene("Plusieurs chemins : au premier plan, l'allée se divise en trois vers trois horizons, comme les voies possibles après le lycée.", ciel_clair=True)
def s11(rng):
    return chemins(rng, vert=False)


@scene("Le pont : en fin de journée, un pont de bois franchit la rivière et le chemin repart vers l'autre rive, le passage d'une étape à la suivante.", ciel_clair=True)
def s12(rng):
    fond, sol, loin, milieu, pres = Couche("ciel"), Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    ciel(fond, SOIR); nuage_c(fond, 1180, 180, 220, "#F9D772"); nuage_c(fond, 40, 130, 240, "#F9D772")
    oiseaux(fond, [(300, 230, 10), (330, 216, 7)], "#1B4535")
    soleil_c(sol, 210, 520, 96, SOIR_SOLEIL)
    plan_c(loin, [(-20, 560), (300, 540), (800, 600), (1300, 560), (1620, 530)], 2, rng, pas(-10, 1610, 28), 30, 70, 121)
    plan_c(milieu, [(-20, 640), (600, 700), (1200, 660), (1620, 620)], 3, rng, pas(1300, 1610, 6) + pas(-10, 320, 5), 130, 280, 122)
    milieu.forme("M1290 802 C1320 740 1360 700 1420 664 L1446 664 C1400 704 1370 744 1352 802Z", CHEMIN_C)
    pres.forme(courbe([(-20, 730), (1620, 730)]), CLAIRS[4])
    pres.forme("M-20 746 C400 740 800 762 1200 748 C1400 742 1520 736 1620 738 L1620 790 C1300 796 800 786 400 798 L-20 794Z", EAU_C)
    for y, x0, l in [(760, 200, 180), (774, 560, 240), (768, 900, 160)]:
        pres.forme(f"M{x0} {y} h{l} v4 h{-l}Z", EAU_C2)
    pres.forme("M1250 742 Q1340 700 1430 742 L1430 754 Q1340 716 1250 754Z", BOIS_2)
    pres.forme("M1236 724 L1444 724 L1444 736 L1236 736Z", BOIS)
    for x in (1250, 1290, 1330, 1370, 1410, 1430):
        pres.forme(f"M{x} 704 L{x + 5} 704 L{x + 5} 724 L{x} 724Z", BOIS_2)
    pres.forme("M1240 704 L1440 704 L1440 709 L1240 709Z", BOIS_2)
    herbes(pres, rng, 18, (-10, 330, 722, 744), "#1B4535", 18); herbes(pres, rng, 10, (1460, 1610, 722, 744), "#1B4535", 18)
    pres.arbres([(60, 730, 360, "sapin"), (170, 734, 300, "feuillu"), (1560, 732, 380, "elance")], o.TONS[5], 123, vent=True)
    return [(fond, 0), (sol, 5), (loin, 8), (milieu, 14), (pres, 24)]


@scene("Le belvédère : d'une plateforme sur l'éperon, on voit la vallée entière et les routes qui partent dans plusieurs directions.", ciel_clair=True)
def s13(rng):
    fond, sol, p1, p2, p3, pres = (Couche(n) for n in ("ciel", "soleil", "plan1", "plan2", "plan3", "pres"))
    ciel(fond, MATIN); nuage_c(fond, 1260, 150, 250); nuage_c(fond, 560, 110, 180)
    oiseaux(fond, [(1120, 260, 12), (1150, 244, 8), (1180, 268, 9)], "#3A7A56")
    soleil_c(sol, 1450, 470, 76)
    plan_c(p1, [(-20, 560), (500, 520), (1000, 580), (1620, 520)], 0, rng, pas(-10, 1610, 40), 16, 36, 131)
    plan_c(p2, [(-20, 620), (600, 640), (1100, 610), (1620, 600)], 1, rng, pas(-10, 1610, 32), 24, 52, 132)
    p3.forme(courbe([(-20, 690), (500, 680), (1000, 700), (1620, 670)]), CLAIRS[2])
    for chemin in ("M790 806 C760 782 600 762 360 744 C260 736 210 724 170 704", "M790 806 C830 780 1000 756 1240 734 C1330 724 1380 694 1420 644",
                   "M1240 734 C1340 744 1440 724 1580 692", "M1240 734 C1250 712 1262 690 1290 664"):
        p3.d.add(f'<path d="{chemin}" fill="none" stroke="{CHEMIN_C}" stroke-width="9" stroke-linecap="round"/>')
    p3.arbres(le_long([(-20, 690), (1620, 670)], pas(1280, 1610, 8), 3, 40, 90, rng), o.TONS[2], 133)
    pres.forme("M-20 802 L-20 420 L180 400 L300 430 L330 520 L300 640 L340 802Z", "#558E62")
    pres.forme("M-20 420 L180 400 L300 430 L330 520 L240 500 L-20 470Z", "#6AA675")
    pres.forme("M120 404 L320 404 L320 414 L120 414Z", BOIS_2)
    for x in (130, 190, 250, 310):
        pres.forme(f"M{x} 366 L{x + 5} 366 L{x + 5} 404 L{x} 404Z", BOIS)
    pres.forme("M126 366 L320 366 L320 372 L126 372Z", BOIS)
    pres.forme("M126 384 L320 384 L320 388 L126 388Z", BOIS)
    pres.arbres([(40, 420, 300, "sapin"), (90, 412, 230, "elance")], o.TONS[4], 135, vent=True)
    pres.arbres([(1520, 800, 420, "sapin"), (1590, 800, 340, "feuille")], o.TONS[4], 136, vent=True)
    return [(fond, 0), (sol, 4), (p1, 6), (p2, 9), (p3, 14), (pres, 24)]


@scene("La ville d'études : au bout du chemin, une petite ville universitaire se dessine sur l'horizon, toits et grand bâtiment.", ciel_clair=True)
def s14(rng):
    fond, sol, ville, milieu, pres = Couche("ciel"), Couche("soleil"), Couche("ville"), Couche("milieu"), Couche("pres")
    ciel(fond, CREME); nuage_c(fond, 160, 170, 220); nuage_c(fond, 1350, 120, 200)
    soleil_c(sol, 1470, 500, 84)
    ville.forme(courbe([(-20, 610), (600, 630), (1100, 600), (1620, 590)]), CLAIRS[1])
    bat = [(1220, 34, 70), (1258, 26, 96), (1288, 40, 64), (1332, 70, 120), (1406, 30, 84), (1440, 36, 58), (1480, 28, 76)]
    for x, l, h in bat:
        ville.forme(f"M{x} 602 L{x} {602 - h} L{x + l} {602 - h} L{x + l} 602Z", "#8CB786")
        if h < 90:
            ville.forme(f"M{x - 3} {602 - h} L{x + l / 2} {602 - h - l * .45} L{x + l + 3} {602 - h}Z", "#558E62")
    ville.forme("M1332 482 L1367 456 L1402 482Z", "#558E62")
    for k in range(4):
        ville.forme(f"M{1340 + k * 15} 500 L{1346 + k * 15} 500 L{1346 + k * 15} 602 L{1340 + k * 15} 602Z", "#6AA675")
    ville.arbres(le_long([(-20, 610), (1200, 604)], pas(-10, 320, 10), 3, 30, 70, rng), o.TONS[1], 141)
    plan_c(milieu, [(-20, 670), (700, 700), (1300, 670), (1620, 660)], 2, rng, pas(-10, 330, 8) + pas(1530, 1610, 2), 90, 220, 142)
    milieu.forme("M1240 802 C1250 750 1290 700 1340 640 C1352 626 1360 614 1366 604 L1378 604 C1372 618 1362 634 1352 650 C1310 710 1290 760 1300 802Z", CHEMIN_C)
    pres.forme(courbe([(-20, 740), (800, 770), (1620, 740)]), CLAIRS[3])
    herbes(pres, rng, 28, (-10, 1610, 770, 800), "#558E62", 16)
    pres.arbres([(70, 744, 360, "feuillu"), (170, 750, 280, "sapin"), (1560, 748, 400, "elance")], o.TONS[4], 143, vent=True)
    return [(fond, 0), (sol, 4), (ville, 8), (milieu, 14), (pres, 24)]


@scene("Les jalons : un chemin monte vers l'horizon, ponctué de bornes à tête jaune, comme les dates de la frise juste en dessous.", ciel_clair=True)
def s15(rng):
    fond, sol, loin, milieu, pres = Couche("ciel"), Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    ciel(fond, MATIN); nuage_c(fond, 80, 200, 220); nuage_c(fond, 1250, 120, 260)
    oiseaux(fond, [(250, 300, 11), (282, 284, 8)], "#3A7A56")
    soleil_c(sol, 1440, 540, 78)
    plan_c(loin, [(-20, 560), (500, 590), (1100, 560), (1620, 550)], 1, rng, pas(-10, 1610, 34), 22, 56, 151)
    plan_c(milieu, [(-20, 650), (700, 690), (1300, 660), (1620, 650)], 2, rng, pas(-10, 330, 8) + pas(1300, 1610, 6), 90, 220, 152)
    pres.forme(courbe([(-20, 730), (800, 760), (1620, 730)]), CLAIRS[3])
    pres.forme("M120 802 C380 772 680 752 960 726 C1150 708 1300 680 1420 640 L1440 650 C1320 694 1180 724 1000 746 C740 772 480 790 360 802Z", CHEMIN_C)
    for x, y, h in [(330, 778, 40), (680, 748, 34), (1000, 722, 28), (1300, 684, 22)]:
        pres.forme(f"M{x - 3} {y} L{x + 3} {y} L{x + 3} {y - h} L{x - 3} {y - h}Z", "#1B4535")
        pres.d.add(f'<circle cx="{x}" cy="{f(y - h)}" r="{f(h * .26)}" fill="{SOLEIL}"/>')
    herbes(pres, rng, 26, (-10, 1610, 774, 800), "#558E62", 16)
    pres.arbres([(60, 744, 340, "feuillu"), (1520, 742, 360, "sapin"), (1590, 748, 300, "feuillu")], o.TONS[4], 153, vent=True)
    return [(fond, 0), (sol, 5), (loin, 8), (milieu, 14), (pres, 24)]


# Fond 11v (ordre 2026-11-06-1418) : le 11 en vert, servi à l'adresse fond=11v (16e entrée de la liste).
@scene("Plusieurs chemins, en vert : la même allée qui se divise en trois, dans la palette des fonds 1 à 10.")
def s11v(rng):
    return chemins(rng, vert=True)


# ---------------------------------------------------------------------------------------------------------------
# Cadre portrait du téléphone (ordre 2026-11-07-2016, décision Matteo 14631 : soleil et oiseaux dans le cadre de l'accueil
# au téléphone, « on modifie l'illustration pour la mettre à la bonne dimension »). Mêmes éléments que le 11v (allée qui
# se divise en trois, plans lointain, du milieu et proche avec leurs arbres, rochers, herbes, soleil, vol d'oiseaux, et un
# des deux nuages), mêmes primitives, mêmes couleurs, mêmes couches (vent au premier plan, lever du soleil, ciel jugé par
# useCielEntier), recomposés dans un cadre 600 x 900 calé en bas (xMidYMax slice). Au téléphone, le cadre va du bas de
# l'en-tête au haut des suggestions (390 x 580 à 390 x 844, 375 x 548, 430 x 668 : proportions 0,64 à 0,68, celle du cadre
# 0,67). Composition (consignes de Jarvis) : en haut, le titre à gauche (x 28 à 460, y 50 à 250 du cadre à 390 de large),
# rien à sa droite ; sous le titre, une bande calme (la carte de date d'un élève connecté y passe, y 300 à 390) ; plus
# bas, à droite, le vol d'oiseaux puis le soleil posé sur l'horizon, un nuage à gauche ; la fourche des trois chemins au
# pied du cadre, juste au-dessus des suggestions. Le sol et les chemins du 11v sont repris par une affinité (centre du
# dessin, x 200 à 1400, ramené sur la largeur ; hauteur du sol étirée de 1,2), les arbres et le ciel posés à leur échelle.
PW, PH = 600, 900


def vers_portrait(x, y):
    """Affinité du sol du 11v vers le cadre portrait : x 800 au milieu (300), pas de 0,5 ; bas du cadre au bas, pas de 1,2."""
    return 300 + (x - 800) * .5, PH - (H - y) * 1.2


def chemin_portrait(d):
    """Chemin SVG absolu (M, C, L, Z) du 11v, ses points passés par vers_portrait."""
    import re
    nombres = [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", d)]
    lettres = re.findall(r"[MCLZ]", d)
    paires = iter([vers_portrait(nombres[i], nombres[i + 1]) for i in range(0, len(nombres), 2)])
    out = ""
    for c in lettres:
        if c == "Z":
            out += "Z"
            continue
        n = {"M": 1, "L": 1, "C": 3}[c]
        out += c + " ".join(f"{f(x)} {f(y)}" for x, y in (next(paires) for _ in range(n))) + " "
    return out.strip()


def chemins_portrait(rng):
    fond, sol, loin, milieu, pres = (Couche(n, PW, PH) for n in ("ciel", "soleil", "loin", "milieu", "pres"))
    # Un seul nuage, à gauche sous la bande de la carte : le second du 11v, essayé en haut à droite (x 470 à 590, y 50 à
    # 98), touchait la fin de « Bonjour Camille. » à 375 de large (essai statique du 08/11, travail/essais).
    nuage_c(fond, 22, 470, 104, NUAGE, "1")
    # Le vol du 11v (mêmes oiseaux, mêmes écarts entre eux), posé à droite sous la bande de la carte de date.
    oiseaux_vol(fond, [(x - 1300 + 420, y - 330 + 500, t) for x, y, t in [(1300, 330, 12), (1338, 310, 9), (1370, 336, 10), (1322, 296, 7)]], "#CFEBD9")
    soleil_c(sol, 470, 610, 58)
    pl = [vers_portrait(x, y) for x, y in [(-20, 560), (420, 590), (900, 610), (1300, 580), (1620, 560)]]
    loin.forme(courbe(pl, PH + 2), LOIN)
    loin.arbres(le_long(pl, pas(-10, 610, 14), 3, 24, 60, rng), A_LOIN, 111)
    pm = [vers_portrait(x, y) for x, y in [(-20, 640), (500, 680), (1100, 690), (1620, 640)]]
    milieu.forme(courbe(pm, PH + 2), MILIEU)
    milieu.arbres(le_long(pm, pas(-10, 120, 3) + pas(500, 610, 3), 3, 90, 200, rng), A_MILIEU, 112)
    pres.forme(courbe([vers_portrait(x, y) for x, y in [(-20, 730), (800, 760), (1620, 730)]], PH + 2), PRES)
    herbes(pres, rng, 10, (135, 470, 871, 900), "#2F8A5A"); herbes(pres, rng, 6, (-10, 110, 832, 898), "#2F8A5A", 20)
    for d in ("M740 802 C760 776 790 760 800 748 C700 738 520 722 300 700 L-20 676 L-20 690 C260 712 560 736 690 748 C740 754 720 780 700 802Z",
              "M780 802 C790 770 800 756 806 748 C816 716 830 662 845 608 L849 608 C840 662 834 716 826 752 C820 768 822 786 830 802Z",
              "M856 802 C850 776 830 760 812 750 C900 734 1060 708 1230 686 C1330 674 1420 668 1492 664 L1494 669 C1420 673 1330 682 1240 696 C1080 722 940 744 900 756 C880 764 890 784 900 802Z",
              "M722 803 L800 748.5 L806 747 L828 752 L874 803Z"):
        pres.forme(chemin_portrait(d), CHEMIN)
    rocher(pres, *vers_portrait(1180, 772), 46, 24); rocher(pres, *vers_portrait(1224, 778), 26, 14)
    pres.arbres([(560, 852, 250, "sapin"), (600, 864, 310, "elance"), (14, 846, 270, "feuillu")], A_PRES, 113, vent=True)
    return [(fond, 0), (sol, 5), (loin, 8), (milieu, 14), (pres, 24)]


# Prod (ordre 2026-11-07-1603) : seul le fond retenu par Matteo, le 11 en vert (16e scène, graine 1016), part dans le
# site. Les quinze autres scènes restent ici, essais de l'ordre 2026-11-05-2015 dont il partage les outils de dessin ; elles
# ne sont plus écrites nulle part. Graine et préfixe d'identifiants inchangés : le dessin est celui de la maquette validée.
RETENU = 16
phrase, fn, ciel_clair = SCENES[RETENU - 1]
couches = fn(random.Random(1000 + RETENU))
fond = {"phrase": phrase, "ciel": "clair" if ciel_clair else "vert", "couches": [{"role": c.nom, "profondeur": p, "svg": c.svg(f"f{RETENU}k{j}")} for j, (c, p) in enumerate(couches)]}
sortie = ICI / "src/components/clairiere/accueil-v3/fond-v3.gen.ts"
sortie.write_text("// Généré par scripts/clairiere-v3/gen_fond_v3.py. Ne pas modifier à la main.\nexport const FOND_V3: { phrase: string; ciel: string; couches: { role: string; profondeur: number; svg: string }[] } = "
                  + json.dumps(fond, ensure_ascii=False) + "\n", encoding="utf-8")
print("fond", RETENU, ",", sortie.stat().st_size // 1024, "Ko")

# Cadre portrait (téléphone), dans un fichier à part : la sortie de l'ordinateur ci-dessus ne change pas d'un octet.
portrait = {"phrase": phrase + " Cadre portrait du téléphone.", "ciel": "vert", "cadre": [PW, PH],
            "couches": [{"role": c.nom, "profondeur": p, "svg": c.svg(f"p{RETENU}k{j}")} for j, (c, p) in enumerate(chemins_portrait(random.Random(2000 + RETENU)))]}
sortie_p = ICI / "src/components/clairiere/accueil-v3/fond-v3-portrait.gen.ts"
sortie_p.write_text("// Généré par scripts/clairiere-v3/gen_fond_v3.py. Ne pas modifier à la main.\nexport const FOND_V3_PORTRAIT: { phrase: string; ciel: string; cadre: number[]; couches: { role: string; profondeur: number; svg: string }[] } = "
                    + json.dumps(portrait, ensure_ascii=False) + "\n", encoding="utf-8")
print("portrait", sortie_p.stat().st_size // 1024, "Ko")
