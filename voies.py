"""Relève les voies publiées par la SNCF et estime celles qui ne le sont pas encore.

Usage : python voies.py <dossier des données>
Sources ouvertes, sans clé : flux temps réel SIRI Lite et horaires GTFS de la SNCF (licence ODbL).
"""
import csv, io, json, re, sys, time, urllib.request, zipfile
import xml.etree.ElementTree as ET
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

GARE, UIC = "Nantes", "87481002"
DIRECT = "https://proxy.transport.data.gouv.fr/resource/sncf-siri-lite-estimated-timetable"
HORAIRES = "https://eu.ftp.opendatasoft.com/sncf/plandata/Export_OpenData_SNCF_GTFS_NewTripId.zip"
JOURS_GARDES = 60
PARIS = ZoneInfo("Europe/Paris")
NS = "{http://www.siri.org.uk/siri}"


def telecharge(url, essais=3):
    for i in range(essais):
        try:
            r = urllib.request.Request(url, headers={"User-Agent": "voies-nantes (projet personnel)"})
            with urllib.request.urlopen(r, timeout=120) as f:
                return f.read()
        except OSError:
            if i == essais - 1:
                raise
            time.sleep(5 * (i + 1))


def lire(p, defaut):
    return json.loads(p.read_text("utf-8")) if p.exists() else defaut


def ecrire(p, v):
    p.write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), "utf-8")


def nom(s):
    s = re.sub(r"\s*-?\s*Hall.*$", "", (s or "").strip())
    return re.sub(r"^Paris - ", "Paris ", s)


def marque(s):
    b = s.upper()
    if "TRAMTRAIN" in b.replace("-", "").replace(" ", ""):
        return "Tram-train"
    for cle, v in (("OUIGO", "OUIGO"), ("INOUI", "TGV INOUI"), ("TGV", "TGV"), ("INTERCIT", "Intercités"), ("TER", "TER")):
        if cle in b:
            return v
    return "Train"


CATEGORIES = {"highSpeedRail": "TGV", "longDistance": "Intercités", "tramTrain": "Tram-train",
              "regionalRail": "TER", "interregionalRail": "TER"}


# ---------- flux en direct ----------
def lire_direct(xml):
    """Passages à la gare dans le flux : [{j, n, s, h, hr, v, d, t, sup}], s vaut D (départ) ou A (arrivée)."""
    out = []
    for _, e in ET.iterparse(io.BytesIO(xml)):
        if e.tag != NS + "EstimatedVehicleJourney":
            continue
        g = lambda x, k: x.findtext(NS + k)
        cat = (g(e, "ProductCategoryRef") or "").split("::")
        cat = cat[1] if len(cat) > 1 else ""
        num = e.findtext(f"{NS}TrainNumbers/{NS}TrainNumberRef")
        if num and "oach" not in cat and "Bus" not in cat:
            annule = g(e, "Cancellation") == "true"
            for c in list(e.iter(NS + "EstimatedCall")) + list(e.iter(NS + "RecordedCall")):
                if not (g(c, "StopPointRef") or "").endswith(UIC):
                    continue
                for s, k, bout in (("D", "Departure", "Destination"), ("A", "Arrival", "Origin")):
                    prevu = g(c, f"Aimed{k}Time")
                    # au terminus, pas de départ ; à l'origine, pas d'arrivée
                    if not prevu or (g(e, bout + "Ref") or "").endswith(UIC):
                        continue
                    p = datetime.fromisoformat(prevu).astimezone(PARIS)
                    reel = datetime.fromisoformat(g(c, f"Expected{k}Time") or prevu).astimezone(PARIS)
                    out.append({"j": p.date().isoformat(), "n": num, "s": s, "h": p.strftime("%H:%M"), "hr": reel.strftime("%H:%M"),
                                "v": (g(c, f"{k}PlatformName") or "").strip() or None, "d": nom(g(e, bout + "Name")),
                                "t": CATEGORIES.get(cat, "Train"), "sup": annule or g(c, "Cancellation") == "true"})
        e.clear()
    return out


# ---------- horaires de la journée ----------
def lire_horaires(z, debut, nb=3):
    """Trains de la gare pour les jours à venir, avec leurs arrêts."""
    z = zipfile.ZipFile(io.BytesIO(z))
    noms = set(z.namelist())

    def table(f):
        return csv.DictReader(io.TextIOWrapper(z.open(f), "utf-8-sig")) if f in noms else iter(())

    # un jour de marge avant : un train de la veille peut passer après minuit
    jours = [debut + timedelta(days=i) for i in range(-1, nb)]
    cles = {d.strftime("%Y%m%d"): d for d in jours}
    actifs = defaultdict(set)
    semaine = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
    for r in table("calendar.txt"):
        for k, d in cles.items():
            if r["start_date"] <= k <= r["end_date"] and r[semaine[d.weekday()]] == "1":
                actifs[r["service_id"]].add(d)
    for r in table("calendar_dates.txt"):
        if r["date"] in cles:
            (actifs[r["service_id"]].add if r["exception_type"] == "1" else actifs[r["service_id"]].discard)(cles[r["date"]])
    courses = {r["trip_id"]: (r["service_id"], r.get("trip_headsign") or "") for r in table("trips.txt") if actifs.get(r["service_id"])}
    ici = {r["trip_id"] for r in table("stop_times.txt") if r["trip_id"] in courses and r["stop_id"].endswith(UIC)}
    arrets = {r["stop_id"]: r["stop_name"] for r in table("stops.txt")}
    suites = defaultdict(list)
    for r in table("stop_times.txt"):
        if r["trip_id"] in ici:
            suites[r["trip_id"]].append((int(r["stop_sequence"]), r["stop_id"], r["arrival_time"], r["departure_time"]))

    def quand(d, h):
        a, b = h.split(":")[:2]
        return datetime.combine(d, datetime.min.time()) + timedelta(hours=int(a), minutes=int(b))

    vus, out = set(), []
    for tid, st in suites.items():
        st.sort()
        i = next(k for k, x in enumerate(st) if x[1].endswith(UIC))
        if re.search(r"(OCE|\b)(auto)?car\b|\bbus\b", st[i][1], re.I):
            continue
        service, tete = courses[tid]
        m = re.fullmatch(r"\d+", tete.strip()) or re.match(r"OCES[A-Z](\d+)", tid)
        if not m:
            continue
        num = m.group(1) if m.lastindex else m.group(0)
        for d in actifs[service]:
            for s, reste, k in (("D", st[i + 1:], 3), ("A", st[:i], 2)):
                if not reste:
                    continue
                t = quand(d, st[i][k])
                if not debut <= t.date() < debut + timedelta(days=nb) or (t.date(), num, s) in vus:
                    continue
                vus.add((t.date(), num, s))
                bout, via = (reste[-1], reste[:-1]) if s == "D" else (reste[0], reste[1:])
                out.append({"j": t.date().isoformat(), "n": num, "s": s, "h": t.strftime("%H:%M"), "d": nom(arrets.get(bout[1], "")),
                            "t": marque(st[i][1]), "st": [[nom(arrets.get(x[1], "")), quand(d, x[2] or x[3]).strftime("%H:%M")] for x in via]})
    return out


# ---------- estimation ----------
def estime(train, histo, aujourdhui):
    """Voie probable : d'abord le même train les jours passés, puis les trains de même destination."""
    poids, vues, lignes = defaultdict(float), defaultdict(int), defaultdict(int)
    j = date.fromisoformat(train["j"])
    cle = train["s"] + train["n"]
    for jour, obs in histo.items():
        d = date.fromisoformat(jour)
        recul = (aujourdhui - d).days
        if d > j:
            continue
        frais = 0.5 ** (max(recul, 0) / 21)
        for k, (voie, dest, typ) in obs.items():
            if k == cle and d < j:
                poids[voie] += frais * (1.5 if (d.weekday() >= 5) == (j.weekday() >= 5) else 1)
                vues[voie] += 1
            elif k[0] == train["s"] and dest == train["d"]:
                poids[voie] += frais * 0.1
                lignes[voie] += 1
    n, m = sum(vues.values()), sum(lignes.values())
    if not n and m < 3:
        return None
    total = sum(poids.values())
    rang = sorted(poids, key=lambda v: (-poids[v], v))
    part = poids[rang[0]] / total
    if n >= 4 and part >= 0.75:
        f = "bonne"
    elif (n >= 2 and part >= 0.6) or (not n and m >= 10 and part >= 0.75):
        f = "moyenne"
    else:
        f = "faible"
    compte = vues if n else lignes
    return {"v": rang[0], "f": f, "src": "train" if n else "ligne", "n": n or m,
            "top": [[v, compte[v]] for v in rang if compte.get(v)][:4]}


def main(dossier):
    dossier = Path(dossier)
    dossier.mkdir(exist_ok=True)
    now = datetime.now(PARIS)
    auj = now.date()
    histo = lire(dossier / "historique.json", {})
    plan = lire(dossier / "horaires.json", {"fait": "", "trains": []})

    if plan["fait"] != auj.isoformat():
        try:
            trains = lire_horaires(telecharge(HORAIRES), auj)
            if not trains:
                raise ValueError("aucun train trouvé pour la gare")
            plan = {"fait": auj.isoformat(), "trains": trains}
            ecrire(dossier / "horaires.json", plan)
            print(len(trains), "trains aux horaires")
        except Exception as e:  # les horaires ne doivent jamais bloquer le relevé des voies
            print("Horaires non mis à jour :", repr(e))

    direct = lire_direct(telecharge(DIRECT))
    print(len(direct), "passages en direct,", sum(bool(x["v"]) for x in direct), "voies publiées")

    tout = {(t["j"], t["s"], t["n"]): dict(t) for t in plan["trains"]}
    for x in direct:
        k = (x["j"], x["s"], x["n"])
        t = tout.setdefault(k, {"st": [], **x})
        t.update(h=x["h"], hr=x["hr"], v=x["v"], sup=x["sup"])
        if x["v"] and not x["sup"]:
            histo.setdefault(x["j"], {})[x["s"] + x["n"]] = [x["v"], t["d"], t["t"]]
    # une voie déjà relevée reste affichée même si le flux ne la donne plus
    for (j, s, n), t in tout.items():
        if not t.get("v") and s + n in histo.get(j, {}):
            t["v"] = histo[j][s + n][0]

    limite = (auj - timedelta(days=JOURS_GARDES)).isoformat()
    histo = {j: o for j, o in sorted(histo.items()) if j >= limite}
    ecrire(dossier / "historique.json", histo)

    local = now.replace(tzinfo=None)
    trains = []
    for t in tout.values():
        q = datetime.fromisoformat(f"{t['j']}T{t['h']}")
        if not local - timedelta(hours=3) <= q <= local + timedelta(hours=30):
            continue
        if not t.get("v"):
            p = estime(t, histo, auj)
            if p:
                t["p"] = p
        trains.append({k: v for k, v in t.items() if v not in (None, False, [])})
    trains.sort(key=lambda t: (t["j"], t["h"], t["n"]))
    ecrire(dossier / "panneau.json", {"gare": GARE, "maj": now.isoformat(timespec="seconds"), "jours": len(histo), "trains": trains})
    print(len(trains), "trains au panneau,", sum("p" in t for t in trains), "voies estimées,", len(histo), "jours appris")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "data")
