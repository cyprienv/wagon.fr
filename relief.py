# Relief de la France pour la vue 3D de Wagon.
# Télécharge les altitudes (tuiles « terrarium » publiques d'AWS, issues notamment des données SRTM)
# et produit une grille d'altitudes dans le repère de la carte de Wagon (1 unité = 352,85 m) :
#   sortie/relief.png  : altitude + 500 m, codée sur rouge (x256) et vert, une case = CASE unités
#   sortie/relief.json : position et taille de la grille
import io, json, math, os, urllib.request
import numpy as np
from PIL import Image

Z = 8            # niveau des tuiles (environ 600 m par pixel en France)
CASE = 4         # taille d'une case de la grille, en unités de la carte (environ 1,4 km)
OFF = 500        # décalage pour garder les altitudes négatives (mer) positives

# repère de la carte de Wagon (même formule que plan() dans 3d/scene.js), aller et retour
K = 2834.095833154667
def vers_l93(px, py):
    return (px + 2000 - 308.6156254984671) * 1e6 / K, (20190.450749559335 - 1400 - py) * 1e6 / K

N, C, XS, YS, E, L0 = .7256077650, 11754255.426, 700000., 12655612.050, .0818191910428158, math.radians(3)
def l93_vers_lonlat(X, Y):
    dx, dy = X - XS, YS - Y
    R = np.hypot(dx, dy); g = np.arctan2(dx, dy)
    lon = L0 + g / N; L = -np.log(R / C) / N
    lat = 2 * np.arctan(np.exp(L)) - math.pi / 2
    for _ in range(8):
        s = np.sin(lat)
        lat = 2 * np.arctan(((1 + E * s) / (1 - E * s)) ** (E / 2) * np.exp(L)) - math.pi / 2
    return np.degrees(lon), np.degrees(lat)

def plan(lon, lat):
    a = math.radians(lat); l = math.log(math.tan(math.pi / 4 + a / 2) * ((1 - E * math.sin(a)) / (1 + E * math.sin(a))) ** (E / 2))
    r = C * math.exp(-N * l); g = N * math.radians(lon - 3)
    return K * (7e5 + r * math.sin(g)) / 1e6 + 308.6156254984671 - 2000, 20190.450749559335 - K * (12655612.05 - r * math.cos(g)) / 1e6 - 1400

# emprise : France métropolitaine et Corse, avec une marge (Alpes suisses et italiennes, Pyrénées espagnoles)
coins = [plan(lo, la) for lo in (-5.6, 10.2) for la in (41.2, 51.4)] + [plan(2.3, 41.2), plan(2.3, 51.4)]
x0 = math.floor(min(c[0] for c in coins)); x1 = math.ceil(max(c[0] for c in coins))
z0 = math.floor(min(c[1] for c in coins)); z1 = math.ceil(max(c[1] for c in coins))
W = (x1 - x0) // CASE + 1; H = (z1 - z0) // CASE + 1
print('grille', W, 'x', H, 'cases')

xs = x0 + np.arange(W) * CASE; zs = z0 + np.arange(H) * CASE
PX, PZ = np.meshgrid(xs, zs)
lon, lat = l93_vers_lonlat(*vers_l93(PX, PZ))

# coordonnées en pixels Web Mercator au niveau Z
n = 2 ** Z
mx = (lon + 180) / 360 * n * 256
my = (1 - np.log(np.tan(np.radians(lat)) + 1 / np.cos(np.radians(lat))) / math.pi) / 2 * n * 256
tx0, tx1 = int(mx.min() // 256), int(mx.max() // 256); ty0, ty1 = int(my.min() // 256), int(my.max() // 256)
print('tuiles', (tx1 - tx0 + 1) * (ty1 - ty0 + 1))
mos = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256), np.float32)
for ty in range(ty0, ty1 + 1):
    for tx in range(tx0, tx1 + 1):
        url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{tx}/{ty}.png'
        for essai in range(4):
            try:
                with urllib.request.urlopen(url, timeout=60) as r: im = np.asarray(Image.open(io.BytesIO(r.read())).convert('RGB'), np.float32)
                break
            except Exception as e:
                print('nouvel essai', url, e)
        else:
            raise SystemExit('tuile introuvable ' + url)
        mos[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768

# lecture bilinéaire
u = mx - tx0 * 256 - .5; v = my - ty0 * 256 - .5
i0 = np.clip(np.floor(u).astype(int), 0, mos.shape[1] - 2); j0 = np.clip(np.floor(v).astype(int), 0, mos.shape[0] - 2)
fu = np.clip(u - i0, 0, 1); fv = np.clip(v - j0, 0, 1)
h = (mos[j0, i0] * (1 - fu) * (1 - fv) + mos[j0, i0 + 1] * fu * (1 - fv) + mos[j0 + 1, i0] * (1 - fu) * fv + mos[j0 + 1, i0 + 1] * fu * fv)
h = np.clip(np.round(h + OFF), 0, 65535).astype(np.uint16)
os.makedirs('sortie', exist_ok=True)
rgb = np.zeros((H, W, 3), np.uint8); rgb[..., 0] = h >> 8; rgb[..., 1] = h & 255
Image.fromarray(rgb, 'RGB').save('sortie/relief.png', optimize=True)
json.dump({'x0': x0, 'z0': z0, 'case': CASE, 'l': int(W), 'h': int(H), 'off': OFF, 'max': int(h.max()) - OFF}, open('sortie/relief.json', 'w'))
print('altitude max', int(h.max()) - OFF, 'm ; fichier', os.path.getsize('sortie/relief.png') // 1024, 'Ko')
