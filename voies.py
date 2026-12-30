"""Relève les voies publiées par la SNCF et estime celles qui ne le sont pas encore.

Usage : python voies.py <dossier des données>
Sources ouvertes, sans clé : flux temps réel SIRI Lite et horaires GTFS de la SNCF (licence ODbL).
"""
import csv, http.client, io, json, re, sys, time, urllib.request, zipfile
import xml.etree.ElementTree as ET
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

# dossier des données : (nom affiché, codes UIC de la gare)
GARES = {
    "87481002": ("Nantes", ("87481002",)),
    "87484006": ("Angers Saint-Laud", ("87484006",)),
    "87396002": ("Le Mans", ("87396002",)),
    "87391003": ("Paris Montparnasse", ("87391003", "87391102")),
    "87393702": ("Massy TGV", ("87393702",)),
    "87111849": ("Marne-la-Vallée Chessy TGV", ("87111849",)),
    "87271494": ("Aéroport Charles de Gaulle 2 TGV", ("87271494",)),
    "87212027": ("Strasbourg", ("87212027",)),
}
VERS = {u: g for g, (_, uics) in GARES.items() for u in uics}
DIRECT = "https://proxy.transport.data.gouv.fr/resource/sncf-siri-lite-estimated-timetable"
HORAIRES = "https://eu.ftp.opendatasoft.com/sncf/plandata/Export_OpenData_SNCF_GTFS_NewTripId.zip"
ALERTES = "https://proxy.transport.data.gouv.fr/resource/sncf-gtfs-rt-service-alerts"  # motifs des retards et suppressions (GTFS-RT Service Alerts)
# autres compagnies (horaires théoriques ouverts, transport.data.gouv.fr, Licence Ouverte 2.0)
AUTRES = [
    ("https://integration-storage.dm.eurostar.com/gtfs-prod/gtfs_static_commercial_v2.zip", "Eurostar"),
    ("https://thello.axelor.com/public/gtfs/gtfs.zip", "Trenitalia"),
    ("https://ssl.renfe.com/gtransit/Fichero_AV_INT/Renfe_AVE_Int.zip", "Renfe AVE"),
    ("https://jbb.ghsq.de/gtfs/eu-es.gtfs.zip", "European Sleeper"),  # flux communautaire (Transitous)
    # Suisse (opentransportdata.swiss) : très gros fichier, on ne garde que les trains qui passent en France
    (["https://data.opentransportdata.swiss/dataset/timetable-2027-gtfs2020/permalink",
      "https://data.opentransportdata.swiss/dataset/timetable-2026-gtfs2020/permalink"], "CFF"),
]
# GoVolta (Amsterdam – Paris Nord) : pas encore de données ouvertes connues
JOURS_GARDES = 60
RETARD = 10  # à partir de combien de minutes un train compte comme « en retard »
PARIS = ZoneInfo("Europe/Paris")
NS = "{http://www.siri.org.uk/siri}"


def telecharge(url, essais=4):
    for i in range(essais):
        try:
            r = urllib.request.Request(url, headers={"User-Agent": "panneau-voies (projet personnel)"})
            with urllib.request.urlopen(r, timeout=120) as f:
                return f.read()
        except (OSError, http.client.HTTPException):  # dont un téléchargement coupé en route
            if i == essais - 1:
                raise
            time.sleep((10, 30, 60)[min(i, 2)])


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
    if "CLASSIQUE" in b:
        return "OUIGO Classique"
    for cle, v in (("OUIGO", "OUIGO"), ("INOUI", "TGV INOUI"), ("TGV", "TGV"), ("INTERCIT", "Intercités"), ("TER", "TER")):
        if cle in b:
            return v
    return "Train"


CATEGORIES = {"highSpeedRail": "TGV", "longDistance": "Intercités", "tramTrain": "Tram-train",
              "regionalRail": "TER", "interregionalRail": "TER", "suburbanRailway": "Transilien", "local": "Transilien"}


def minutes(j, h):
    return int(datetime.fromisoformat(f"{j}T{h}").timestamp() // 60)


def retard(h, hr):
    """Minutes entre l'heure prévue et l'heure réelle, même de part et d'autre de minuit."""
    a, b = (int(x[:2]) * 60 + int(x[3:]) for x in (h, hr))
    return (b - a + 720) % 1440 - 720


def lire_historique(p):
    """{jour: {"D5306": {"voie", "dest", "type", "prevu", "retard", "avant"}}}, D pour départ et A pour arrivée."""
    histo = lire(p, {})
    for obs in histo.values():
        for k, o in obs.items():
            if isinstance(o, list):  # ancien format : [voie, destination, type]
                obs[k] = {"voie": o[0], "dest": o[1], "type": o[2], "retard": 0}
    return histo


def ecrire_historique(p, histo):
    """Une ligne par train, pour pouvoir lire le fichier sur GitHub."""
    jours = []
    for j, obs in histo.items():
        lignes = ",\n".join(f"  {json.dumps(k)}: {json.dumps(o, ensure_ascii=False)}" for k, o in sorted(obs.items(), key=lambda x: (x[1].get("prevu", ""), x[0])))
        jours.append(f"{json.dumps(j)}: {{\n{lignes}\n}}")
    p.write_text("{\n" + ",\n".join(jours) + "\n}\n", "utf-8")


# ---------- flux en direct ----------
def lire_direct(xml):
    """Passages aux gares suivies dans le flux : [{g, j, n, s, h, hr, v, d, t, sup}], s vaut D (départ) ou A (arrivée)."""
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
                gare = VERS.get((g(c, "StopPointRef") or "")[-8:])
                if not gare:
                    continue
                for s, k, bout in (("D", "Departure", "Destination"), ("A", "Arrival", "Origin")):
                    prevu = g(c, f"Aimed{k}Time")
                    # au terminus, pas de départ ; à l'origine, pas d'arrivée
                    if not prevu or VERS.get((g(e, bout + "Ref") or "")[-8:]) == gare:
                        continue
                    p = datetime.fromisoformat(prevu).astimezone(PARIS)
                    reel = datetime.fromisoformat(g(c, f"Expected{k}Time") or prevu).astimezone(PARIS)
                    voie = (g(c, f"{k}PlatformName") or "").strip()
                    out.append({"g": gare, "j": p.date().isoformat(), "n": num, "s": s, "h": p.strftime("%H:%M"), "hr": reel.strftime("%H:%M"),
                                "v": None if voie.lower().startswith("hall") else voie or None, "d": nom(g(e, bout + "Name")),
                                "t": CATEGORIES.get(cat, "Train"), "sup": annule or g(c, "Cancellation") == "true"})
        e.clear()
    return out


# ---------- motifs des retards (alertes SNCF) ----------
def _pb(b):
    """Lecture minimale d'un message protobuf : [(numéro de champ, valeur)], valeur = entier ou octets."""
    i, out = 0, []
    while i < len(b):
        k = 0; sh = 0
        while True:
            x = b[i]; i += 1; k |= (x & 127) << sh; sh += 7
            if x < 128: break
        f, t = k >> 3, k & 7
        if t == 0:
            v = 0; sh = 0
            while True:
                x = b[i]; i += 1; v |= (x & 127) << sh; sh += 7
                if x < 128: break
        elif t == 2:
            n = 0; sh = 0
            while True:
                x = b[i]; i += 1; n |= (x & 127) << sh; sh += 7
                if x < 128: break
            v = b[i:i + n]; i += n
        elif t == 1:
            v = b[i:i + 8]; i += 8
        elif t == 5:
            v = b[i:i + 4]; i += 4
        else:
            break
        out.append((f, v))
    return out


def _texte(b):
    """TranslatedString : la traduction française, sinon la première."""
    tr = [dict((f, v) for f, v in _pb(t)) for f, t in _pb(b) if f == 1]
    for t in tr:
        if t.get(2, b"").decode("utf-8", "replace").lower().startswith("fr"):
            return t.get(1, b"").decode("utf-8", "replace").strip()
    return tr[0].get(1, b"").decode("utf-8", "replace").strip() if tr else ""


# libellé court tiré du texte de l'alerte (la SNCF laisse souvent la cause « inconnue » dans le champ prévu)
MOTIFS = [
    (r"équipage|membre de l.équipe|conducteur .{0,20}retardé", "Équipage retardé sur sa mission précédente"),
    (r"formation du train", "Difficultés lors de la formation du train"),
    (r"distance de sécurité", "Ralentissement pour garder la distance de sécurité"),
    (r"intervention de maintenance|opération de maintenance|maintenance", "Intervention de maintenance sur le train"),
    (r"réseau ferré (?:allemand|suisse|italien|espagnol|belge)|réseau étranger", "Incident sur le réseau étranger"),
    (r"comportement inadapté|trouble le voyage", "Comportement inadapté d’un voyageur"),
    (r"panne d.un autre train|train de fret", "Panne d’un autre train sur la ligne"),
    (r"incident sur un (?:autre )?train", "Incident sur un autre train"),
    (r"animaux (?:ont été )?repérés|animal (?:a été )?repéré|présence d.animaux", "Animaux près des voies"),
    (r"barrières? d.un passage à niveau", "Vérification d’un passage à niveau"),
    (r"voyageur malade|malaise|prise en charge d.un voyageur|secours", "Prise en charge d’un voyageur malade"),
    (r"personnes? (?:sur|aux abords|à proximité) des voies|intrusion", "Personnes sur les voies"),
    (r"heurt d.un animal|animal|animaux|gibier", "Heurt d’un animal"),
    (r"heurt|accident", "Accident"),
    (r"obstacle", "Obstacle sur la voie"),
    (r"incident (?:affectant|sur) la voie|affecté la voie", "Incident sur la voie"),
    (r"incendie|feu (?:aux|à proximité|de)", "Incendie aux abords des voies"),
    (r"colis|bagage", "Bagage abandonné"),
    (r"forces de l.ordre|police|gendarmerie|acte de malveillance|malveillance", "Intervention des forces de l’ordre"),
    (r"signalisation", "Panne de signalisation"),
    (r"caténaire|alimentation électrique|courant", "Panne d’alimentation électrique"),
    (r"aiguillage", "Panne d’aiguillage"),
    (r"passage à niveau", "Incident sur un passage à niveau"),
    (r"(?:incident|problème|défaillance|panne) technique|panne|avarie", "Incident technique"),
    (r"météo|intempéries|neige|verglas|tempête|vent|orage|inondation|crue|chaleur|givre", "Conditions météo"),
    (r"travaux|chantier", "Travaux"),
    (r"grève|mouvement social", "Mouvement social"),
    (r"affluence", "Forte affluence"),
    (r"retard (?:au départ|initial)|arrivée tardive|correspondance|retard d.un (?:autre )?train", "Arrivée tardive d’un autre train"),
    (r"régulation|trafic perturbé|densité", "Régulation du trafic"),
    (r"conducteur|personnel|équipe|contrôleur", "Absence de personnel"),
    (r"matériel|rame", "Problème de matériel"),
]
CAUSES = {3: "Incident technique", 4: "Mouvement social", 5: "Manifestation", 6: "Accident", 8: "Conditions météo",
          9: "Travaux", 10: "Travaux", 11: "Intervention des forces de l’ordre", 12: "Prise en charge d’un voyageur malade"}


def _propre(h):
    """Texte des alertes : sans balises HTML ni liens, espaces nettoyés."""
    import html as _h
    t = re.sub(r"<br\s*/?>|</p>", "\n", h or "", flags=re.I)
    t = _h.unescape(re.sub(r"<[^>]+>", "", t))
    t = "\n".join(re.sub(r"\s+", " ", l).strip() for l in t.split("\n"))
    t = re.sub(r"[^.\n]*(?:veuillez cliquer|cliquez sur|ce lien)[^.\n]*[.:]?", "", t, flags=re.I)
    return re.sub(r"\n{2,}", "\n", t).strip()


def _villes(t):
    """« à BORDEAUX ST JEAN » devient « à Bordeaux St Jean »."""
    sigles = {"TGV", "TER", "SNCF", "RER", "OUIGO", "INOUI", "REMI", "LGV", "TMR", "SNCB", "CFF", "DB"}
    def f(m):
        x = m.group(0)
        return x if x in sigles or not re.search(r"[A-ZÀ-Ý]{3}", x) else " ".join(w if w in sigles else w.title() for w in x.split(" "))
    return re.sub(r"\b[A-ZÀ-Ý][A-ZÀ-Ý'’-]+(?: [A-ZÀ-Ý][A-ZÀ-Ý'’-]+)*\b", f, t)


TRAFIC = []
AVENIR = []   # titres des alertes annoncées pour plus tard, affichées repliées sur la page Trafic

# une alerte publiée à l'avance (« tempête le 1er janvier ») ne doit s'afficher que le jour concerné
_MOIS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()
_DATES = re.compile(r"\b(\d{1,2})(?:er)?(?:\s*(?:,|et|au|-)\s*\d{1,2}(?:er)?)*\s+(" + "|".join(_MOIS) + r")\b|\b(\d{1,2})(?:\s*(?:,|et|au|-)\s*\d{1,2})*/(0[1-9]|1[0-2])\b", re.I)
_DEJA = re.compile(r"aujourd.hui|ce jour|depuis|jusqu|actuellement|en cours|reprise", re.I)


def pour_plus_tard(titre, detail, jour):
    """Vrai si l'alerte ne parle que de jours à venir. Le titre compte d'abord, le détail s'il ne donne aucune date."""
    for texte in (titre, detail):
        dates = []
        for m in _DATES.finditer(texte):
            j, mois = (int(m[1]), _MOIS.index(m[2].lower()) + 1) if m[1] else (int(m[3]), int(m[4]))
            for an in (jour.year - 1, jour.year, jour.year + 1):
                try:
                    d = jour.replace(year=an, month=mois, day=j)
                except ValueError:
                    continue
                if abs((d - jour).days) <= 180:
                    dates.append(d)
        if dates:
            return min(dates) > jour and not _DEJA.search(f"{titre} {detail}")
    return False


def lire_alertes(b, now):
    """Alertes en cours, par numéro de train : {n: {"m": motif court, "t": titre, "d": détail}}."""
    ts = int(now.timestamp())
    out = {}
    for f, ent in _pb(b):
        if f != 2:
            continue
        al = next((v for ff, v in _pb(ent) if ff == 5), None)
        if al is None:
            continue
        champs = _pb(al)
        periodes = [dict(_pb(v)) for ff, v in champs if ff == 1]
        if periodes and not any(p.get(1, 0) <= ts + 1800 and (not p.get(2) or p[2] >= ts - 3600) for p in periodes):
            continue
        titre = _propre(next((_texte(v) for ff, v in champs if ff == 10), ""))
        detail = _propre(next((_texte(v) for ff, v in champs if ff == 11), ""))
        cause = next((v for ff, v in champs if ff == 6), 0)
        if pour_plus_tard(titre, detail, now.date()):
            if titre[:160] not in AVENIR and re.search(r"retard|supprim|ralenti|perturb|interromp|modifi|météo|tempête|neige|verglas|vent|orage|inondation", titre, re.I):
                AVENIR.append(titre[:160])
            continue
        # « Cause : … » : l'explication donnée par la SNCF pour ce train
        mc = re.search(r"cause\s*:\s*([^\n]+)", detail, re.I)
        pourquoi = _villes(mc.group(1).strip().rstrip(".")) if mc else ""
        # on ne garde que les perturbations du train (pas les annonces générales : travaux à venir, service annuel, bagages…)
        if not pourquoi and (not re.search(r"retard|supprim|ralenti|perturb|interromp|modifi", titre, re.I) or re.search(r"conditions de vente", titre, re.I)):
            continue
        txt = (pourquoi or f"{titre} {detail}").lower()
        motif = next((m for r, m in MOTIFS if re.search(r, txt)), CAUSES.get(cause, ""))
        if pourquoi:
            pourquoi = pourquoi[0].upper() + pourquoi[1:] + "."
            reste = _villes(re.sub(r"cause\s*:\s*[^\n]+", "", detail, flags=re.I).strip())
            detail = (pourquoi + ("\n" + reste if reste else ""))
            motif = motif or (pourquoi if len(pourquoi) < 60 else "")
        nums, gares = set(), set()
        effet = next((v for ff, v in champs if ff == 7), 0)
        for ff, v in champs:
            if ff != 5:
                continue
            for f2, v2 in _pb(v):
                if f2 == 5 and isinstance(v2, bytes):  # gare visée
                    m = re.search(r"(\d{8})$", v2.decode("utf-8", "replace"))
                    if m:
                        gares.add(m.group(1))
                if f2 == 4:  # trajet visé
                    for f3, v3 in _pb(v2):
                        if f3 in (1, 5) and isinstance(v3, bytes):
                            m = re.search(r"(?:OCE)?SN(\d{2,6})|^(\d{2,6})(?:F|:|$)", v3.decode("utf-8", "replace"))
                            if m:
                                nums.add(str(int(m.group(1) or m.group(2))))
        if not nums:  # sinon, les numéros cités dans le titre (« Train 8827 », « TER 859503 »…)
            nums = {str(int(x)) for x in re.findall(r"(?:train|tgv|ter|ouigo|intercités|n°)\s*(?:inoui\s*)?(\d{3,6})", txt)}
        # pour la carte du trafic : gravité de l'alerte et gares concernées
        coupe = bool(re.search(r"interromp|aucune circulation|plus de circulation|plus aucun train|trafic (?:est )?(?:totalement )?interrompu|ligne (?:est )?fermée", f"{titre} {detail}", re.I))
        TRAFIC.append({"g": sorted(gares), "n": sorted(nums), "r": coupe, "l": not nums or len(nums) > 2 or bool(re.search(r"trafic|circulation", titre, re.I)),
                       "t": titre[:160], "m": motif})
        for n in nums:
            # priorité à l'alerte qui donne la cause du retard de ce train
            if n not in out or (pourquoi and not out[n].get("c")) or (motif and not out[n]["m"] and not out[n].get("c")):
                out[n] = {"m": motif, "t": titre[:200], "d": detail[:600], "c": 1 if pourquoi else 0}
    return out


# ---------- carte du trafic : état par région ----------
def _dans(x, y, anneau):
    c = False
    for i in range(len(anneau)):
        x1, y1 = anneau[i - 1]; x2, y2 = anneau[i]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1 + 1e-12) + x1:
            c = not c
    return c


def trafic_regions(noms, now, dossier=None):
    """Vert : rien de signalé ; orange : perturbations (trains en retard ou supprimés, trafic perturbé) ; rouge : circulation interrompue."""
    regions = json.loads((Path(__file__).parent / "regions.json").read_text())
    def region(u):
        g = noms.get(u)
        if not g or len(g) < 3:
            return None
        for r in regions:
            if any(_dans(g[2], g[1], a) for a in r["p"]):
                return r["c"]
        return None
    # arrêts de chaque train du jour (trajets/*.json), pour placer les alertes qui ne citent que des trains
    arrets = {}
    if dossier:
        jour = now.strftime("%Y-%m-%d")
        for f in Path(dossier, "trajets").glob("*.json"):
            try:
                for n, st in json.loads(f.read_text()).get(jour, {}).items():
                    arrets[str(int(n))] = [x[0] for x in st]
            except Exception:
                pass
    cache = {}
    def reg(u):
        if u not in cache:
            cache[u] = region(u)
        return cache[u]
    # type de chaque train : TGV (INOUI, OUIGO, Eurostar…), Intercités (et OUIGO Classique), sinon TER
    marques = {}
    if dossier:
        try:
            marques = json.loads(Path(dossier, "marques.json").read_text())
        except Exception:
            pass
    def cat(n):
        m = marques.get(n, "")
        if m in ("Intercités", "OUIGO Classique"):
            return "ic"
        if m in ("TGV INOUI", "OUIGO", "TGV", "Eurostar", "Trenitalia", "Renfe"):
            return "tgv"
        return "ter"
    vide = lambda: {r["c"]: {"e": 0, "trains": set(), "lignes": 0, "msg": []} for r in regions}
    out, parts = vide(), {"tgv": vide(), "ic": vide(), "ter": vide()}
    morceaux = []
    for a in TRAFIC:
        if a["n"]:
            par = defaultdict(list)
            for n in a["n"]:
                par[cat(n)].append(n)
            morceaux += [(k, dict(a, n=v)) for k, v in par.items()]
        else:
            t = a["t"].upper()
            morceaux.append(("tgv" if re.search(r"TGV|INOUI|OUIGO", t) else "ic" if "INTERCIT" in t else "ter", a))
    gares = {}
    for k, a in morceaux:
        # gares touchées : celles de l'alerte, sinon tous les arrêts de ses trains
        if a["g"]:
            ici = {u: set(a["n"]) for u in a["g"]}
        else:  # seulement les trains qui s'arrêtent dans cette gare
            ici = defaultdict(set)
            for n in a["n"]:
                for u in arrets.get(n, []):
                    ici[u].add(n)
        for u, ns in ici.items():
            if u not in noms or len(noms[u]) < 3:
                continue
            o = gares.setdefault(u, {"n": noms[u][0], "y": noms[u][1], "x": noms[u][2], "e": 0, "c": defaultdict(set), "r": set(), "m": []})
            o["c"][k].update(ns)
            if a["r"]:
                o["r"].add(k)
            if len(o["m"]) < 4 and a["t"] not in o["m"] and (a["l"] or a["r"]):
                o["m"].append(a["t"])
        if a["g"]:
            rs = {x for x in (reg(u) for u in a["g"]) if x}
        else:
            # alerte qui ne cite que des trains : régions où se trouvent au moins un quart de leurs arrêts
            poids = {}
            for n in a["n"]:
                for u in arrets.get(n, []):
                    x = reg(u)
                    if x:
                        poids[x] = poids.get(x, 0) + 1
            tot = sum(poids.values())
            rs = {x for x, p in poids.items() if p >= .25 * tot}
        for c in rs:
            for o in (out[c], parts[k][c]):
                o["trains"].update(a["n"])
                if a["l"] and a["t"] not in [m["t"] for m in o["msg"]]:
                    o["lignes"] += 1
                if a["r"]:
                    o["e"] = 2
                if len(o["msg"]) < 8 and a["t"] not in [m["t"] for m in o["msg"]] and (a["l"] or a["r"]):
                    o["msg"].append({"t": a["t"], "m": a["m"], "r": a["r"]})
    for groupe in (out, *parts.values()):
        for c, o in groupe.items():
            if o["e"] < 2 and (o["lignes"] or len(o["trains"]) >= 3):
                o["e"] = 1
            o["trains"] = len(o["trains"])
    # lignes à grande vitesse : un TGV y passe s'il s'arrête de part et d'autre de la ligne
    lgv = []
    try:
        for l in json.loads((Path(__file__).parent / "lgv.json").read_text()):
            A, B = set(l["a"]), set(l["b"])
            o = {"id": l["id"], "e": 0, "trains": set(), "lignes": 0, "msg": []}
            for k, a in morceaux:
                if k != "tgv":
                    continue
                if a["n"]:
                    ns = {n for n in a["n"] if A & set(arrets.get(n, [])) and B & set(arrets.get(n, []))}
                elif A & set(a["g"]) or B & set(a["g"]):
                    ns = set()
                else:
                    continue
                if not ns and a["n"]:
                    continue
                o["trains"] |= ns
                if a["r"]:
                    o["e"] = 2
                if a["t"] not in [m["t"] for m in o["msg"]] and (a["l"] or a["r"]):
                    o["lignes"] += 1
                    if len(o["msg"]) < 8:
                        o["msg"].append({"t": a["t"], "m": a["m"], "r": a["r"]})
            if o["e"] < 2 and (o["lignes"] or len(o["trains"]) >= 3):
                o["e"] = 1
            o["trains"] = len(o["trains"])
            lgv.append(o)
    except Exception as e:
        print("::warning::LGV non calculées :", repr(e))
    liste = []
    for u, o in gares.items():
        c = {k: len(v) for k, v in o["c"].items()}
        if not o["r"] and sum(c.values()) < 2:
            continue
        liste.append((bool(o["r"]), sum(c.values()), u, {"n": o["n"], "y": o["y"], "x": o["x"], "c": c, "r": sorted(o["r"]), "m": o["m"]}))
    liste.sort(reverse=True)
    return out, parts, {u: o for _, _, u, o in liste[:400]}, lgv


# ---------- horaires de la journée ----------
def numero(tete, course):
    """Numéro commercial du train, lu dans trip_headsign ou à défaut dans l'identifiant de course."""
    m = re.fullmatch(r"\d+", tete.strip()) or re.match(r"OCES[A-Z](\d+)", course)
    return (m.group(1) if m.lastindex else m.group(0)) if m else None


def lire_horaires(z, debut, nb=3):
    """Trains des gares suivies pour les jours à venir avec leurs arrêts, et noms de toutes les gares."""
    z = zipfile.ZipFile(io.BytesIO(z))
    fichiers = set(z.namelist())

    def table(f):
        return csv.DictReader(io.TextIOWrapper(z.open(f), "utf-8-sig")) if f in fichiers else iter(())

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
    ici, marques = set(), {}
    for r in table("stop_times.txt"):
        t = r["trip_id"]
        if t in courses:
            if r["stop_id"][-8:] in VERS:
                ici.add(t)
            num = numero(courses[t][1], t)
            if num and num not in marques:
                marques[num] = marque(r["stop_id"])
    # la page devine déjà les TER ; on ne garde que les trains à marque
    marques = {n: m for n, m in marques.items() if m in ("OUIGO", "OUIGO Classique", "TGV INOUI", "Intercités")}
    arrets, noms = {}, {}
    for r in table("stops.txt"):
        arrets[r["stop_id"]] = r["stop_name"]
        if r["stop_id"][-8:].isdigit() and len(noms.get(r["stop_id"][-8:], [])) < 3:  # nom et position de chaque gare, pour la carte du train
            noms[r["stop_id"][-8:]] = [nom(r["stop_name"])] + [round(float(r[k]), 4) for k in ("stop_lat", "stop_lon") if r.get(k)]
    suites = defaultdict(list)
    for r in table("stop_times.txt"):  # toutes les courses : leur trajet complet sert à la page d'un train pas encore en circulation
        if r["trip_id"] in courses:
            suites[r["trip_id"]].append((int(r["stop_sequence"]), r["stop_id"], r["arrival_time"], r["departure_time"]))

    def quand(d, h):
        a, b = h.split(":")[:2]
        return datetime.combine(d, datetime.min.time()) + timedelta(hours=int(a), minutes=int(b))

    vus, out = set(), []
    for tid, st in suites.items():
        st.sort()
        service, tete = courses[tid]
        num = numero(tete, tid)
        if not num:
            continue
        ici = {}
        for i, x in enumerate(st):
            if x[1][-8:] in VERS and not re.search(r"(OCE|\b)(auto)?car\b|\bbus\b", x[1], re.I):
                ici.setdefault(VERS[x[1][-8:]], i)
        for g, i in ici.items():
            for d in actifs[service]:
                for s, reste, k in (("D", st[i + 1:], 3), ("A", st[:i], 2)):
                    if not reste:
                        continue
                    t = quand(d, st[i][k])
                    if not debut <= t.date() < debut + timedelta(days=nb) or (g, t.date(), num, s) in vus:
                        continue
                    vus.add((g, t.date(), num, s))
                    bout, via = (reste[-1], reste[:-1]) if s == "D" else (reste[0], reste[1:])
                    out.append({"g": g, "j": t.date().isoformat(), "n": num, "s": s, "h": t.strftime("%H:%M"), "d": nom(arrets.get(bout[1], "")),
                                "t": marque(st[i][1]), "st": [[nom(arrets.get(x[1], "")), quand(d, x[2] or x[3]).strftime("%H:%M")] for x in via]})
    # trajet complet de chaque train d'aujourd'hui et de demain : [gare, arrivée, départ] en minutes depuis minuit
    trajets = {}
    mn = lambda h: int(h.split(":")[0]) * 60 + int(h.split(":")[1]) if h else None
    for tid, st in suites.items():
        service, tete = courses[tid]
        num = numero(tete, tid)
        if not num:
            continue
        arr = [[x[1][-8:], mn(x[2]), mn(x[3])] for x in st if x[1][-8:].isdigit() and not re.search(r"(OCE|\b)(auto)?car\b|\bbus\b", x[1], re.I)]
        if len(arr) < 2:
            continue
        for d in actifs[service]:
            if debut <= d < debut + timedelta(days=2):
                jour = trajets.setdefault(d.isoformat(), {})
                if len(arr) > len(jour.get(num, [])):
                    jour[num] = arr
    return out, noms, marques, trajets


def lire_autre(z, debut, marque_, noms_sncf, nb=2, france=False):
    """Horaires d'une autre compagnie : trajet de chaque train (aujourd'hui et demain), noms des gares, marque."""
    z = zipfile.ZipFile(io.BytesIO(z))
    fichiers = set(z.namelist())

    def table(f):
        return csv.DictReader(io.TextIOWrapper(z.open(f), "utf-8-sig")) if f in fichiers else iter(())

    jours = [debut + timedelta(days=i) for i in range(nb)]
    cles = {d.strftime("%Y%m%d"): d for d in jours}
    actifs = defaultdict(set)
    semaine = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
    for r in table("calendar.txt"):
        for k, d in cles.items():
            if r["start_date"] <= k <= r["end_date"] and r.get(semaine[d.weekday()]) == "1":
                actifs[r["service_id"]].add(d)
    for r in table("calendar_dates.txt"):
        if r["date"] in cles:
            (actifs[r["service_id"]].add if r["exception_type"] == "1" else actifs[r["service_id"]].discard)(cles[r["date"]])
    # gares : on reprend le code UIC quand il y en a un (mêmes noms et positions que la SNCF), sinon un code à part
    par7 = {k[:7]: k for k in noms_sncf}
    plat_ = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
    par_nom = {plat_(v[0]): k for k, v in noms_sncf.items() if v}
    ids, noms = {}, {}
    for r in table("stops.txt"):
        sid = r["stop_id"]
        u = None
        for c in re.findall(r"\d{7,8}", sid + " " + r.get("stop_code", "")):
            if len(c) == 8 and c in noms_sncf:
                u = c
            elif len(c) >= 7 and c[:7] in par7:
                u = par7[c[:7]]
            if u:
                break
        u = u or par_nom.get(plat_(nom(r.get("stop_name", ""))))
        if not u:
            u = "x" + re.sub(r"[^A-Za-z0-9]", "", marque_)[:3].lower() + re.sub(r"[^A-Za-z0-9]", "", sid)[-10:]
            try:
                noms[u] = [nom(r.get("stop_name", "")), round(float(r["stop_lat"]), 4), round(float(r["stop_lon"]), 4)]
            except (KeyError, ValueError):
                noms[u] = [nom(r.get("stop_name", ""))]
        ids[sid] = u
    parents = {}
    for r in table("stops.txt"):
        if r.get("parent_station"):
            parents[r["stop_id"]] = r["parent_station"]
    for c, pa in parents.items():  # un quai prend le code de sa gare
        if pa in ids:
            ids[c] = ids[pa]
    # trains seulement (pas les bus ni les cars de remplacement)
    def est_train(rt):
        return rt == "2" or (rt.isdigit() and 100 <= int(rt) <= 117)
    rail = {r["route_id"] for r in table("routes.txt") if est_train(r.get("route_type", "2"))}
    garde = None
    if france:  # premier passage : les courses qui touchent une gare française (code UIC 87…)
        fr = {sid for sid in ids if re.match(r"(\D*)87\d{5}", sid) or ids[sid] in noms_sncf}
        garde = set()
        for r in table("stop_times.txt"):
            if r["stop_id"] in fr or r["stop_id"].split(":")[0] in fr:
                garde.add(r["trip_id"])
    courses = {}
    for r in table("trips.txt"):
        if actifs.get(r["service_id"]) and (not rail or r.get("route_id") in rail) and (garde is None or r["trip_id"] in garde):
            num = (r.get("trip_short_name") or "").strip() or (r.get("trip_headsign") or "").strip()
            m = re.search(r"\d{3,6}", num)
            if m:
                courses[r["trip_id"]] = (r["service_id"], m.group(0))
    suites = defaultdict(list)
    for r in table("stop_times.txt"):
        if r["trip_id"] in courses:
            sid = r["stop_id"]
            suites[r["trip_id"]].append((int(r["stop_sequence"]), ids.get(sid) or ids.get(parents.get(sid, "")) or sid, r.get("arrival_time"), r.get("departure_time")))
    mn = lambda h: int(h.split(":")[0]) * 60 + int(h.split(":")[1]) if h else None
    trajets, marques = {}, {}
    for tid, st in suites.items():
        st.sort()
        service, num = courses[tid]
        arr = [[x[1], mn(x[2]), mn(x[3])] for x in st]
        if len(arr) < 2:
            continue
        marques[num] = marque_
        for d in actifs[service]:
            jour = trajets.setdefault(d.isoformat(), {})
            if len(arr) > len(jour.get(num, [])):
                jour[num] = arr
    return trajets, noms, marques


# ---------- estimation ----------
def estime(train, histo, aujourdhui, en_retard=False, prises=()):
    """Voie probable : le même train les jours passés, puis les trains de même destination.

    Les jours où le train était dans la même situation (à l'heure ou en retard) comptent bien plus.
    """
    poids, vues, lignes, pareils = defaultdict(float), defaultdict(int), defaultdict(int), defaultdict(int)
    j = date.fromisoformat(train["j"])
    cle = train["s"] + train["n"]
    for jour, obs in histo.items():
        d = date.fromisoformat(jour)
        if d > j:
            continue
        frais = 0.5 ** (max((aujourdhui - d).days, 0) / 21)
        for k, o in obs.items():
            voie = o.get("voie")
            if not voie:
                continue
            pareil = (o.get("retard", 0) >= RETARD) == en_retard
            situation = 1 if pareil else 0.2
            if k == cle and d < j:
                poids[voie] += frais * situation * (1.5 if (d.weekday() >= 5) == (j.weekday() >= 5) else 1)
                vues[voie] += 1
                if pareil:
                    pareils[voie] += 1
            elif k != cle and k[0] == train["s"] and o["dest"] == train["d"]:
                poids[voie] += frais * situation * 0.1
                lignes[voie] += 1
    n, m = sum(vues.values()), sum(lignes.values())
    if not n and m < 3:
        return None
    for v in prises:  # un autre train part déjà de cette voie au même moment
        if v in poids:
            poids[v] *= 0.3
    total = sum(poids.values())
    rang = sorted(poids, key=lambda v: (-poids[v], v))
    part = poids[rang[0]] / total
    sur = sum(pareils.values()) if en_retard else n
    if sur >= 4 and part >= 0.75:
        f = "bonne"
    elif (sur >= 2 and part >= 0.6) or (not n and not en_retard and m >= 10 and part >= 0.75):
        f = "moyenne"
    else:
        f = "faible"
    compte = vues if n else lignes
    out = {"v": rang[0], "f": f, "src": "train" if n else "ligne", "n": n or m, "top": [[v, compte[v]] for v in rang if compte.get(v)][:4]}
    if en_retard and pareils:
        out["ret"] = [[v, pareils[v]] for v in rang if pareils.get(v)][:4]
    return out


def voies_prises(train, occupees, histo):
    """Voies officielles d'autres trains du même sens à moins de 8 minutes, sauf s'ils partagent souvent leur voie (trains couplés)."""
    q, cle, out = train["q"], train["s"] + train["n"], set()
    for q2, voie, cle2 in occupees:
        if cle2 != cle and cle2[0] == train["s"] and abs(q2 - q) < 8:
            couples = any(cle in o and cle2 in o and o[cle].get("voie") and o[cle].get("voie") == o[cle2].get("voie") for o in histo.values())
            if not couples:
                out.add(voie)
    return out


def une_gare(dossier, gare, plan, direct, now):
    """Met à jour l'historique et le panneau d'une gare."""
    dossier.mkdir(exist_ok=True)
    auj = now.date()
    histo = lire_historique(dossier / "historique.json")
    tout = {(t["j"], t["s"], t["n"]): dict(t) for t in plan if t["g"] == gare}
    for x in direct:
        if x["g"] != gare:
            continue
        t = tout.setdefault((x["j"], x["s"], x["n"]), dict(x))
        t.update(h=x["h"], hr=x["hr"], v=x["v"], sup=x["sup"])
        if x["sup"]:
            histo.get(x["j"], {}).pop(x["s"] + x["n"], None)
            continue
        jour = histo.setdefault(x["j"], {})
        vieux = jour.get(x["s"] + x["n"], {})
        o = {"voie": x["v"] or vieux.get("voie"), "dest": t["d"], "type": t["t"], "prevu": x["h"], "retard": max(0, retard(x["h"], x["hr"]))}
        avant = vieux.get("voie") if vieux.get("voie") not in (None, o["voie"]) else vieux.get("avant")
        if avant and avant != o["voie"]:
            o["avant"] = avant
        jour[x["s"] + x["n"]] = o
    # ce qui a été relevé reste affiché même si le flux ne le donne plus
    for (j, s, n), t in tout.items():
        o = histo.get(j, {}).get(s + n)
        if o:
            t["v"] = t.get("v") or o.get("voie")
            t["av"] = o.get("avant")
            if not t.get("hr") and o.get("retard"):
                t["hr"] = (datetime.fromisoformat(f"{j}T{t['h']}") + timedelta(minutes=o["retard"])).strftime("%H:%M")
        t["q"] = minutes(j, t["h"]) + (retard(t["h"], t["hr"]) if t.get("hr") else 0)
    occupees = [(t["q"], t["v"], s + n) for (j, s, n), t in tout.items() if t.get("v") and not t.get("sup")]

    limite = (auj - timedelta(days=JOURS_GARDES)).isoformat()
    histo = {j: o for j, o in sorted(histo.items()) if j >= limite}
    ecrire_historique(dossier / "historique.json", histo)

    maintenant = minutes(auj.isoformat(), now.strftime("%H:%M"))
    trains = []
    for t in tout.values():
        if not maintenant - 60 <= t["q"] <= maintenant + 30 * 60:
            continue
        if not t.get("v") and not t.get("sup"):
            prises = voies_prises(t, occupees, histo)
            # les deux cas sont préparés : la page choisit selon le retard du moment
            t["p"] = estime(t, histo, auj, False, prises)
            t["pr"] = estime(t, histo, auj, True, prises)
        passes = [o[t["s"] + t["n"]] for j, o in histo.items() if j < t["j"] and t["s"] + t["n"] in o]
        if len(passes) >= 3:
            t["rt"] = [sum(o.get("retard", 0) >= RETARD for o in passes), len(passes)]
        trains.append({k: v for k, v in t.items() if k not in ("q", "g") and v not in (None, False)})
    trains.sort(key=lambda t: (t["j"], t["h"], t["n"]))
    ecrire(dossier / "panneau.json", {"gare": GARES[gare][0], "maj": now.isoformat(timespec="seconds"), "jours": len(histo), "trains": trains})
    print(f"{GARES[gare][0]} : {len(trains)} trains, {sum(bool(t.get('v')) for t in trains)} voies relevées, {sum('p' in t for t in trains)} estimées, {len(histo)} jours appris")


def main(dossier):
    dossier = Path(dossier)
    dossier.mkdir(exist_ok=True)
    now = datetime.now(PARIS)
    auj = now.date()

    # première version du site : l'historique de Nantes était à la racine
    ancien = dossier / "historique.json"
    if ancien.exists():
        (dossier / "87481002").mkdir(exist_ok=True)
        ancien.replace(dossier / "87481002" / "historique.json")
        (dossier / "panneau.json").unlink(missing_ok=True)

    # les horaires théoriques sont refaits une fois par jour
    demi = auj.isoformat()  # horaires théoriques : une fois par jour suffit
    plan = lire(dossier / "horaires.json", {"fait": "", "trains": []})
    if plan["fait"] != demi or not (dossier / "marques.json").exists() or not (dossier / "trajets").exists():
        try:
            trains, noms, marques, trajets = lire_horaires(telecharge(HORAIRES), auj)
            if not trains:
                raise ValueError("aucun train trouvé")
            # trains des autres compagnies : seulement les numéros que la SNCF n'utilise pas ce jour-là
            for url, m in AUTRES:
                try:
                    z2 = None
                    for u in ([url] if isinstance(url, str) else url):
                        try:
                            z2 = telecharge(u)
                            break
                        except Exception as e2:
                            print("::warning::", m, u, repr(e2))
                    if z2 is None:
                        continue
                    tr2, noms2, marques2 = lire_autre(z2, auj, m, noms, france=(m == "CFF"))
                    del z2
                    ajout = 0
                    for jour, tt in tr2.items():
                        dj = trajets.setdefault(jour, {})
                        for n, arr in tt.items():
                            if n not in dj:
                                dj[n] = arr
                                marques.setdefault(n, marques2[n])
                                ajout += 1
                    for k, v in noms2.items():
                        noms.setdefault(k, v)
                    print(m, ":", ajout, "trains ajoutés")
                except Exception as e:  # une compagnie qui ne répond pas ne bloque rien
                    print("::warning::", m, "non lu :", repr(e))
            plan = {"fait": demi, "trains": trains}
            ecrire(dossier / "horaires.json", plan)
            ecrire(dossier / "noms.json", noms)
            ecrire(dossier / "marques.json", marques)
            # trajets rangés par les deux derniers chiffres du numéro : un petit fichier à lire par train
            (dossier / "trajets").mkdir(exist_ok=True)
            paquets = defaultdict(dict)
            for jour, tr in trajets.items():
                for n, arr in tr.items():
                    paquets[int(n) % 100].setdefault(jour, {})[n] = arr
            for k in range(100):
                ecrire(dossier / "trajets" / f"{k:02d}.json", paquets.get(k, {}))
            print(len(trains), "passages aux horaires")
        except Exception as e:  # les horaires ne doivent jamais bloquer le relevé des voies
            print("Horaires non mis à jour :", repr(e))
    prevus = [t for t in plan["trains"] if "g" in t]

    try:
        direct = lire_direct(telecharge(DIRECT))
    except (OSError, http.client.HTTPException, ET.ParseError) as e:
        # la SNCF coupe parfois le flux : on passe ce relevé, sauf si ça dure depuis plus de 3 heures
        maj = lire(dossier / "87481002" / "panneau.json", {}).get("maj", "")
        if maj and (now - datetime.fromisoformat(maj).astimezone(PARIS)) < timedelta(hours=3):
            print("::warning::Flux SNCF coupé, relevé passé :", repr(e))
            return
        raise
    print(len(direct), "passages en direct,", sum(bool(x["v"]) for x in direct), "voies publiées")
    # motifs des retards : jamais bloquant pour le relevé des voies
    try:
        al = lire_alertes(telecharge(ALERTES, essais=2), now)
        ecrire(dossier / "alertes.json", {"maj": now.isoformat(timespec="seconds"), "trains": al})
        try:
            noms_g = json.loads((dossier / "noms.json").read_text())
            tous, parts, gares_t, lgv_t = trafic_regions(noms_g, now, dossier)
            ecrire(dossier / "trafic.json", {"maj": now.isoformat(timespec="seconds"), "regions": tous, "types": parts, "gares": gares_t, "lgv": lgv_t, "avenir": AVENIR[:20]})
        except Exception as e:
            print("::warning::Carte du trafic non calculée :", repr(e))
        print(len(al), "trains avec une alerte,", sum(bool(x["m"]) for x in al.values()), "avec un motif reconnu")
    except Exception as e:
        print("::warning::Alertes non lues :", repr(e))
    for gare in GARES:
        une_gare(dossier / gare, gare, prevus, direct, now)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "data")
