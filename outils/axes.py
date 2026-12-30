"""Fabrique geo/lgv.json : les axes TGV (lignes à grande vitesse et lignes classiques empruntées par les TGV)."""
import json,re,sys,unicodedata
n=json.load(open(sys.argv[1]))
def plat(s):return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
best={}
for k,v in n.items():
    if k.startswith('87') and len(v)>=3:
        p=plat(v[0]);c=v[3] if len(v)>3 else 0
        if p not in best or c>best[p][1]:best[p]=(k,c)
def U(nm):
    p=plat(nm)
    if p in best:return best[p][0]
    raise SystemExit('gare inconnue : '+nm)
def C(u):v=n[u];return [round(v[2],3),round(v[1],3)]
# (id, nom, sous-titre, branches [liste de gares dans l'ordre], gares clés propres à l'axe)
AX=[
 ("nantes","Paris – Nantes – Le Croisic","Le Mans, Angers, Saint-Nazaire",[["Paris Montparnasse","Massy TGV","Le Mans","Sablé-sur-Sarthe","Angers Saint-Laud","Nantes","Saint-Nazaire","La Baule Escoublac","Le Croisic"]],["Angers Saint-Laud","Nantes","Saint-Nazaire","La Baule Escoublac","Le Croisic"]),
 ("sables","Nantes – Les Sables-d'Olonne","La Roche-sur-Yon",[["Nantes","La Roche-sur-Yon","Les Sables-d'Olonne"]],["La Roche-sur-Yon","Les Sables-d'Olonne"]),
 ("bretagne","Paris – Rennes – Brest","Le Mans, Laval, Saint-Brieuc",[["Paris Montparnasse","Massy TGV","Le Mans","Laval","Rennes","Saint-Brieuc","Morlaix","Brest"]],["Laval","Rennes","Saint-Brieuc","Morlaix","Brest"]),
 ("bretsud","Rennes – Quimper","Redon, Vannes, Lorient",[["Rennes","Redon","Vannes","Lorient","Quimper"]],["Redon","Vannes","Lorient","Quimper"]),
 ("malo","Rennes – Saint-Malo","",[["Rennes","Saint-Malo"]],["Saint-Malo"]),
 ("sudouest","Paris – Bordeaux","Tours, Poitiers, Angoulême",[["Paris Montparnasse","Massy TGV","Saint-Pierre-des-Corps","Poitiers","Angoulême","Bordeaux Saint-Jean"]],["Saint-Pierre-des-Corps","Poitiers","Angoulême","Bordeaux Saint-Jean"]),
 ("rochelle","Poitiers – La Rochelle","Niort",[["Poitiers","Niort","La Rochelle"]],["Niort","La Rochelle"]),
 ("toulouse","Bordeaux – Toulouse","Agen, Montauban",[["Bordeaux Saint-Jean","Agen","Montauban Ville Bourbon","Toulouse Matabiau"]],["Agen","Montauban Ville Bourbon","Toulouse Matabiau"]),
 ("basque","Bordeaux – Hendaye et Tarbes","Dax, Bayonne, Pau",[["Bordeaux Saint-Jean","Dax","Bayonne","Hendaye"],["Dax","Pau","Tarbes"]],["Dax","Bayonne","Hendaye","Pau","Tarbes"]),
 ("sudest","Paris – Lyon","Le Creusot, Mâcon",[["Paris Gare de Lyon","Le Creusot-TGV","Mâcon - Loché TGV","Lyon Part Dieu"]],["Le Creusot-TGV","Mâcon - Loché TGV","Lyon Part Dieu","Lyon Saint-Exupéry TGV","Valence TGV Rhône-Alpes Sud","Avignon TGV","Aix-en-Provence TGV","Marseille Saint-Charles","Montpellier Sud de France","Nîmes Pont du Gard","Grenoble","Chambéry Challes-les-Eaux","Annecy","Toulon","Nice-Ville"]),
 ("med","Lyon – Marseille – Nice","Valence, Avignon, Toulon",[["Lyon Part Dieu","Valence TGV Rhône-Alpes Sud","Avignon TGV","Aix-en-Provence TGV","Marseille Saint-Charles","Toulon","Cannes","Nice-Ville"]],["Valence TGV Rhône-Alpes Sud","Avignon TGV","Aix-en-Provence TGV","Marseille Saint-Charles","Toulon","Cannes","Nice-Ville"]),
 ("languedoc","Valence – Montpellier – Perpignan","Nîmes, Béziers, Narbonne",[["Valence TGV Rhône-Alpes Sud","Nîmes Pont du Gard","Montpellier Sud de France","Béziers","Narbonne","Perpignan"]],["Nîmes Pont du Gard","Nîmes Centre","Montpellier Sud de France","Montpellier Saint-Roch","Béziers","Narbonne","Perpignan"]),
 ("alpes","Lyon – Grenoble et Annecy","Chambéry, Aix-les-Bains",[["Lyon Part Dieu","Grenoble"],["Lyon Part Dieu","Chambéry Challes-les-Eaux","Aix-les-Bains Le Revard","Annecy"]],["Grenoble","Chambéry Challes-les-Eaux","Aix-les-Bains Le Revard","Annecy"]),
 ("est","Paris – Strasbourg","Reims, Metz, Nancy",[["Paris Est","Champagne-Ardenne TGV","Meuse TGV","Lorraine TGV","Strasbourg"],["Champagne-Ardenne TGV","Reims"],["Lorraine TGV","Metz"],["Lorraine TGV","Nancy"]],["Champagne-Ardenne TGV","Meuse TGV","Lorraine TGV","Strasbourg","Reims","Metz","Nancy"]),
 ("nord","Paris – Lille","Arras, Dunkerque, Valenciennes",[["Paris Gare du Nord","TGV Haute Picardie","Arras","Lille Europe"],["Arras","Douai","Valenciennes"],["Lille Europe","Dunkerque"]],["TGV Haute Picardie","Arras","Lille Europe","Lille Flandres","Douai","Valenciennes","Dunkerque"]),
 ("rhin","Dijon – Besançon – Mulhouse","Belfort",[["Paris Gare de Lyon","Dijon","Besançon Franche-Comté TGV","Belfort - Montbéliard TGV","Mulhouse"]],["Dijon","Besançon Franche-Comté TGV","Belfort - Montbéliard TGV","Mulhouse"]),
]
PARIS=["Paris Montparnasse","Paris Gare de Lyon","Paris Gare du Nord","Paris Est","Massy TGV","Marne-la-Vallée Chessy","Aéroport Charles de Gaulle 2 TGV"]
out=[]
for i,nm,ss,br,cles in AX:
    gares={U(g) for b in br for g in b}
    B=[U(g) for g in cles]
    A=sorted((gares-set(B))|{U(p) for p in PARIS})
    out.append({"id":i,"n":nm,"s":ss,"p":[[C(U(g)) for g in b] for b in br],"a":A,"b":B})
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,separators=(",",":"))
print(len(out),'axes')
