# [Wagon](https://wagon.cyprienvincent.fr/)

Les trains en direct : départs et arrivées de chaque gare avec leur voie, le suivi d'un train sur la carte, sa rame, les causes de retard et l'état du trafic (lignes LGV, gares, régions).

## Dossiers

- `index.html`, `sw.js`, `manifest.json`, `carte.js` : le site (une seule page)
- `img/` : icônes et logos
- `rames/`, `quais/`, `polices/` : dessins des trains, pictos de quai, polices
- `geo/` : contours des régions et tracés des LGV (page Trafic)
- `outils/voies.py` : horaires du jour, alertes SNCF et carte du trafic, lancé par `.github/workflows/voies.yml` toutes les 30 minutes environ (secours de l’Aorus)
- `outils/aorus/` : la même carte du trafic, chaque minute, sur l'Aorus
- `Wagon.apk` : l'appli Android
- branche `donnees` : créée toute seule par le relevé (horaires, trajets, alertes, trafic)
- branche `reserve-3d` : les modèles 3D des trains, mis de côté

Données : SNCF (ODbL), via transport.data.gouv.fr et Train Nomade. Lignes : carte SNCF Réseau. Quais : © les contributeurs OpenStreetMap. Site personnel, sans lien avec la SNCF.
