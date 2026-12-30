# Relevé du trafic sur l'Aorus

Le site lit la page Trafic et les causes de retard sur l'Aorus (`https://aorus.tail77d4d9.ts.net/`), mis à jour chaque minute. S'il ne répond pas, il reprend les fichiers de la branche `donnees`.

- `trafic_aorus.py` : lit les alertes SNCF chaque minute avec `outils/voies.py` et sert seulement `trafic.json` et `alertes.json` (port 8787, publié par Tailscale Funnel).
- `installer.bat` : à lancer sur l'Aorus depuis une copie du dépôt (ou après une modification de `voies.py`, `geo/regions.json` ou `geo/lgv.json`). Installe dans `%LOCALAPPDATA%\WagonTrafic`, démarre avec Windows.

Pour arrêter : `tailscale funnel reset`, puis supprimer « Wagon trafic.vbs » dans `shell:startup`.
