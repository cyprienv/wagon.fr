"""Wagon – relevé du trafic en direct sur l'Aorus.

Chaque minute : lit les alertes SNCF, calcule la carte du trafic (lignes LGV, gares, régions)
et la sert sur http://127.0.0.1:8787/trafic.json (et /alertes.json).
Tailscale Funnel publie ce petit serveur en https pour le site et l'appli Wagon.
Aucune IA, aucun accès au reste du PC : seuls ces deux fichiers sont servis.
"""
import json, sys, threading, time, traceback, urllib.request
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))
import voies  # même code que le site (voies.py, regions.json, lgv.json à côté)

PORT = 8787
DONNEES = "https://raw.githubusercontent.com/cyprienv/wagon.fr/donnees/"
CACHE = ICI / "cache"
SORTIE = {"trafic.json": b"{}", "alertes.json": b"{}"}
ETAT = {"maj": None, "erreur": None, "socle": 0}


JOURNAL = ICI / "journal.txt"


def journal(*a):
    ligne = " ".join(str(x) for x in (datetime.now().strftime("%d/%m %H:%M:%S"),) + a)
    try:
        print(ligne, flush=True)
    except Exception:  # lancé sans fenêtre (pythonw)
        pass
    try:
        if JOURNAL.exists() and JOURNAL.stat().st_size > 500_000:
            JOURNAL.write_text("")
        with JOURNAL.open("a", encoding="utf-8") as f:
            f.write(ligne + "\n")
    except OSError:
        pass


def socle():
    """Noms et positions des gares, marques et trajets des trains : une fois par heure depuis GitHub."""
    (CACHE / "trajets").mkdir(parents=True, exist_ok=True)
    for f in ["noms.json", "marques.json"] + [f"trajets/{k:02d}.json" for k in range(100)]:
        (CACHE / f).write_bytes(voies.telecharge(DONNEES + f, essais=2))
    ETAT["socle"] = time.time()
    journal("Gares et trajets mis à jour")


def releve():
    now = datetime.now(voies.PARIS)
    voies.TRAFIC.clear()
    if hasattr(voies, "AVENIR"):
        voies.AVENIR.clear()
    al = voies.lire_alertes(voies.telecharge(voies.ALERTES, essais=2), now)
    noms = json.loads((CACHE / "noms.json").read_text("utf-8"))
    r = voies.trafic_regions(noms, now, CACHE)
    r = list(r) + [[]] * (5 - len(r))
    tous, parts, gares, lgv, lgv_tous = r[:5]
    maj = now.isoformat(timespec="seconds")
    t = {"maj": maj, "regions": tous, "types": parts, "gares": gares, "lgv": lgv, "lgvTous": lgv_tous, "source": "aorus"}
    if hasattr(voies, "AVENIR"):
        t["avenir"] = voies.AVENIR[:20]
    SORTIE["trafic.json"] = json.dumps(t, ensure_ascii=False, separators=(",", ":")).encode()
    SORTIE["alertes.json"] = json.dumps({"maj": maj, "trains": al}, ensure_ascii=False, separators=(",", ":")).encode()
    ETAT["maj"], ETAT["erreur"] = maj, None
    journal(len(al), "trains avec une alerte")


def boucle():
    while True:
        try:
            if time.time() - ETAT["socle"] > 3600:
                socle()
            releve()
        except Exception as e:
            ETAT["erreur"] = repr(e)
            journal("Erreur :", repr(e))
        time.sleep(60)


class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        nom = self.path.split("?")[0].lstrip("/")
        if nom == "etat":
            corps, type_ = json.dumps(ETAT).encode(), "application/json"
        elif nom in SORTIE and ETAT["maj"]:
            corps, type_ = SORTIE[nom], "application/json; charset=utf-8"
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", type_)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(corps)))
        self.end_headers()
        self.wfile.write(corps)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    threading.Thread(target=boucle, daemon=True).start()
    journal(f"Wagon trafic : http://127.0.0.1:{PORT}/trafic.json")
    ThreadingHTTPServer(("127.0.0.1", PORT), Page).serve_forever()
