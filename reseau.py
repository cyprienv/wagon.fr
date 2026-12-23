# Tracé réel des lignes du Réseau Ferré National pour la carte de Wagon.
# Sources (open data SNCF Réseau, licence ODbL) : formes des lignes, lignes électrifiées, lignes LGV.
# Sortie : sortie/reseau.json = {"n": [[lon,lat]…] nœuds, "a": [[i, j, type, "points"]…] arêtes}
#   type : 2 = LGV, 1 = électrifiée, 0 = non électrifiée ; points : coordonnées intermédiaires (delta ×1e5, séparées par des virgules)
# et sortie/rapport.txt (ce qui a été trouvé, pour vérifier sans ouvrir le fichier).
import json, os, sys, urllib.request
from shapely.geometry import shape, LineString, MultiLineString, Point
from shapely.ops import unary_union, linemerge, split, snap, nearest_points
from shapely.strtree import STRtree
from shapely import set_precision

API = "https://ressources.data.sncf.com/api/explore/v2.1/catalog/datasets/{}/exports/geojson"
JEUX = {"formes": "formes-des-lignes-du-rfn", "elec": "liste-des-lignes-electrifiees", "lgv": "lignes-lgv-et-par-ecartement"}
rapport = []
def dit(*a):
    s = " ".join(str(x) for x in a); print(s); rapport.append(s)

def charge(nom):
    if os.environ.get("ESSAI"): d = json.load(open(os.path.join(os.environ["ESSAI"], nom + ".geojson"))); f = d["features"]; dit(nom, len(f)); return f
    req = urllib.request.Request(API.format(JEUX[nom]), headers={"User-Agent": "wagon.fr (outil réseau)"})
    with urllib.request.urlopen(req, timeout=300) as r:
        d = json.load(r)
    f = [x for x in d.get("features", []) if x.get("geometry")]
    dit(f"{JEUX[nom]} : {len(f)} objets ; propriétés : {sorted((f[0].get('properties') or {}).keys()) if f else '—'}")
    return f

def lignes(g):
    g = shape(g)
    if isinstance(g, LineString): return [g]
    if isinstance(g, MultiLineString): return list(g.geoms)
    return [x for x in getattr(g, "geoms", []) if isinstance(x, LineString)]

# 1 m ≈ 1/111000 degré en latitude ; à la latitude de la France, ~1/76000 en longitude : on travaille en degrés « corrigés »
K = 0.68
def vers(l): return LineString([(x * K, y) for x, y in l.coords])
def depuis(l): return [(round(x / K, 5), round(y, 5)) for x, y in l.coords]
M = 1 / 111000  # un mètre

def main():
    formes = charge("formes")
    try: elec = charge("elec")
    except Exception as e: elec = []; dit("électrification indisponible :", e)
    try: lgv = charge("lgv")
    except Exception as e: lgv = []; dit("LGV indisponibles :", e)

    brut = [vers(l) for f in formes for l in lignes(f["geometry"]) if len(l.coords) >= 2]
    dit("tronçons bruts :", len(brut))
    # raccordement : les bouts de ligne à moins de 25 m d'une autre ligne y sont collés, et chaque ligne est coupée à ces points
    reseau = unary_union([set_precision(l, 0.2 * M) for l in brut])  # fusionne et coupe aux croisements exacts
    segs = list(reseau.geoms) if hasattr(reseau, "geoms") else [reseau]
    arbre = STRtree(segs)
    bouts = set()
    for s in segs:
        for p in (s.coords[0], s.coords[-1]): bouts.add(p)
    coupes = {}
    for b in bouts:
        P = Point(b)
        for i in arbre.query(P.buffer(25 * M)):
            s = segs[i]
            if s.distance(P) < 25 * M and P.distance(Point(s.coords[0])) > 25 * M and P.distance(Point(s.coords[-1])) > 25 * M:
                coupes.setdefault(i, []).append(s.interpolate(s.project(P)))
    final = []
    for i, s in enumerate(segs):
        if i in coupes:
            pts = sorted(coupes[i], key=lambda q: s.project(q))
            ds = [0] + [s.project(q) for q in pts] + [s.length]
            for a, b in zip(ds, ds[1:]):
                if b - a > 1 * M:
                    from shapely.ops import substring
                    final.append(substring(s, a, b))
        else: final.append(s)
    dit("tronçons raccordés :", len(final))

    # nœuds : extrémités, fusionnées à 25 m près ; les bouts proches d'une ligne y sont rattachés par un petit lien
    noeuds, idx = [], {}
    grille = {}
    def noeud(p):
        cx, cy = int(p[0] / (25 * M)), int(p[1] / (25 * M))
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for j in grille.get((cx + dx, cy + dy), []):
                    q = noeuds[j]
                    if (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < (25 * M) ** 2: return j
        noeuds.append(p); grille.setdefault((cx, cy), []).append(len(noeuds) - 1); return len(noeuds) - 1

    # type de chaque tronçon : part de sa longueur couverte par les lignes électrifiées / LGV (à 15 m près)
    def zone(fs):
        g = [vers(l) for f in fs for l in lignes(f["geometry"]) if len(l.coords) >= 2]
        return unary_union([x.buffer(15 * M) for x in g]) if g else None
    Ze, Zl = zone(elec), zone(lgv and [f for f in lgv if any(("LGV" in str(v).upper() or "GRANDE VITESSE" in str(v).upper()) for v in (f.get("properties") or {}).values())])
    aretes, km = [], [0, 0, 0]
    for s in final:
        s2 = s.simplify(4 * M)
        if s2.length < 1 * M: continue
        t = 0
        if Zl is not None and s2.intersection(Zl).length > .6 * s2.length: t = 2
        elif Ze is not None and s2.intersection(Ze).length > .6 * s2.length: t = 1
        c = depuis(s2)
        a, b = noeud(s2.coords[0]), noeud(s2.coords[-1])
        if a == b and len(c) < 3: continue
        mil = c[1:-1]; enc = []; px, py = c[0]
        for x, y in mil: enc += [round((x - px) * 1e5), round((y - py) * 1e5)]; px, py = x, y
        aretes.append([a, b, t, ",".join(map(str, enc))])
        km[t] += s2.length / M / 1000
    dit(f"nœuds : {len(noeuds)} ; arêtes : {len(aretes)} ; km LGV {km[2]:.0f}, électrifiés {km[1]:.0f}, non électrifiés {km[0]:.0f}")
    os.makedirs("sortie", exist_ok=True)
    with open("sortie/reseau.json", "w") as f:
        json.dump({"source": "SNCF Réseau, open data (ODbL)", "n": [[round(x / K, 5), round(y, 5)] for x, y in noeuds], "a": aretes}, f, separators=(",", ":"))
    dit("catégories LGV vues :", sorted({str((f.get("properties") or {}).get("catlig")) for f in lgv})[:12])
    dit("taille du fichier :", os.path.getsize("sortie/reseau.json") // 1024, "Ko")
    open("sortie/rapport.txt", "w").write("\n".join(rapport) + "\n")

main()
