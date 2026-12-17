[# Voies](https://cyprienv.github.io/wagon.fr/)

Les prochains trains de 8 gares (Nantes, Angers, Le Mans, Paris Montparnasse, Massy TGV, Marne-la-Vallée, Charles de Gaulle TGV, Strasbourg), avec leur voie officielle ou estimée, le côté du quai et le suivi d'un train sur la carte.

- `index.html`, `sw.js`, `manifest.json`, `icon-*.png` : le site
- `3d/` : la vue 3D du train (TGV INOUI et OUIGO), chargée seulement quand on appuie sur « 3D »
- `voies.py` : relève les voies et estime les suivantes
- `.github/workflows/voies.yml` : lance `voies.py` toutes les 10 minutes
- branche `donnees` : créée toute seule, contient l'historique des voies et des retards

Données : SNCF (ODbL), via transport.data.gouv.fr et Train Nomade. Lignes : carte SNCF Réseau, mars 2026. Quais : © les contributeurs OpenStreetMap. Site personnel, sans lien avec la SNCF.
