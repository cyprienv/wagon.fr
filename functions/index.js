// Alertes du train suivi, envoyées au téléphone même site fermé (iPhone : site ajouté à l'écran d'accueil).
// Chaque minute : lit les abonnements (collection « abos »), regarde le train dans les données Train Nomade
// et envoie les mêmes alertes que le site et l'appli Android, selon le mode choisi au moment de suivre :
//  - Voyageur : départ de la gare de montée 10 min avant (redit quand la voie est annoncée), arrivée à la gare de descente 10 min avant ;
//  - Junior & Cie et Cheminot : réveil 1 h avant le départ, puis chaque gare 20 min avant ;
//  - Expert : chaque gare 20 min avant, sans réveil ;
//  - tous : changement de voie, et train supprimé.
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const webpush = require('web-push');

admin.initializeApp();
const db = admin.firestore();
const VAPID_PRIVE = defineSecret('VAPID_PRIVE');
const VAPID_PUBLIC = 'BHQY__pudJK2BO11j5A0aWWMUVtosTw90QAP1QiT16h5veV2kgO_UlIXsgjd5g1mBK3zwlr-s1wCotqDIJbH8Ys';

let noms = null, nomsQuand = 0;
async function chargeNoms() {
  if (noms && Date.now() - nomsQuand < 6 * 3600e3) return noms;
  try { const r = await fetch('https://raw.githubusercontent.com/cyprienv/wagon.fr/donnees/noms.json'); if (r.ok) { noms = await r.json(); nomsQuand = Date.now(); } } catch {}
  return noms || {};
}
const nomGare = (u) => { const p = noms?.[u]; return (Array.isArray(p) ? p[0] : p) || 'la gare'; };
// heure de Paris, en minutes depuis minuit, et date du jour
function maintenant() {
  const f = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { jour: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
const H = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const dans = (m) => (m < 1 ? 'Maintenant' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`);
const nom = (s) => String(s || '').replace(/\s*-?\s*Hall.*$/, '').replace(/^Paris - /, 'Paris ').trim();
const AVANT = 20; // Expert, Junior & Cie, Cheminot : alerte 20 min avant chaque gare

exports.alertes = onSchedule({ schedule: 'every 1 minutes', region: 'europe-west1', timeZone: 'Europe/Paris', secrets: [VAPID_PRIVE], memory: '256MiB', timeoutSeconds: 50 }, async () => {
  const abos = await db.collection('abos').get();
  if (abos.empty) return;
  webpush.setVapidDetails('https://wagon.cyprienvincent.fr', VAPID_PUBLIC, VAPID_PRIVE.value());
  const r = await fetch('https://api.trainnomade.fr/sncf.json');
  if (!r.ok) return;
  const tous = await r.json();
  await chargeNoms();
  const ici = maintenant();
  const jourFlux = tous.jour || ici.jour;
  const n = ici.min + (ici.jour > jourFlux ? 1440 : 0); // minutes depuis le minuit du jour des données

  await Promise.all(abos.docs.map(async (doc) => {
    const a = doc.data();
    if (!a.sub || !a.n) return doc.ref.delete();
    if (a.j && a.j < jourFlux) return doc.ref.delete(); // train d'un jour passé
    const t = tous.trains?.[a.n];
    if (!t || (t.jt ? t.jt !== a.j : a.j && a.j !== jourFlux)) return; // pas encore dans les données
    const ar = t.ar || [];
    const e0 = a.etat || {}, e = { dit: [...(e0.dit || [])], vu: { ...(e0.vu || {}) }, sup: !!e0.sup };
    const msgs = [], dit = (k) => e.dit.includes(k) || (e.dit.push(k), false);
    const ligne = `${nom(t.on)} – ${nom(t.dn)}`;
    if (ar.length && ar.every((x) => x.x)) {
      if (!e.sup) msgs.push({ title: `❌ Train ${a.n} supprimé`, body: `${ligne} : le train ne circule pas.` });
      e.sup = true;
    } else {
      // arrêts desservis, heures en minutes avec le retard prévu (comme etat() sur le site)
      const st = ar.filter((x) => !x.x).map((x) => ({ u: String(x.s), v: x.v ? String(x.v) : '', p: x.p,
        a: Math.floor(((x.a ?? x.d) + (x.ra ?? (x.a == null ? x.rd : 0) ?? 0)) / 60),
        d: Math.floor(((x.d ?? x.a) + (x.rd ?? x.ra ?? 0)) / 60) }));
      if (st.length < 2) return;
      const gare = (u) => { const p = noms?.[u]; return (Array.isArray(p) ? p[0] : null) || (u == String(t.o) ? nom(t.on) : u == String(t.de) ? nom(t.dn) : 'Arrêt suivant'); };
      let i = st.findIndex((x) => x.a > n && !x.p); if (i < 0) i = st.length;
      const mode = a.mode || 'voyageur', voy = mode == 'voyageur';
      const im = Math.max(0, st.findIndex((x) => x.u == (a.mo || st[0].u)));
      const ide = (() => { const k = st.findIndex((x) => x.u == (a.de || st.at(-1).u)); return k < 0 ? st.length - 1 : k; })();
      const arrivee = (x, m) => ({ title: `${gare(x.u)} dans ${dans(m)}`, body: `Arrivée à ${H(x.a)}${x.v ? `, voie ${x.v}` : ''}. ${ligne}` });
      if (!voy) {
        const d = st[0].d - n;
        if (mode != 'expert' && d <= 60 && d > AVANT && !dit('reveil')) msgs.push({ title: `Réveil : départ dans ${dans(Math.ceil(d))}`, body: `${ligne}, départ à ${H(st[0].d)}${st[0].v ? `, voie ${st[0].v}` : ''}.` });
        const x = st[i], reste = x ? Math.max(0, Math.ceil(x.a - n)) : 0;
        if (x && i > 0 && reste <= AVANT && !dit(x.u)) msgs.push(arrivee(x, reste));
      } else {
        const M = st[im], rr = M.d - n, kM = M.v ? 'mov' : 'mo';
        if (rr > 0 && rr <= 10 && !e.dit.includes(kM) && (dit(kM), M.v && dit('mo'), true))
          msgs.push({ title: `Départ de ${gare(M.u)} dans ${dans(Math.ceil(rr))}`, body: `${M.v ? `Voie ${M.v}` : 'Voie pas encore annoncée'}, départ à ${H(M.d)}. ${ligne}` });
        if (ide > im && n > M.d) { const D = st[ide], ad = D.a - n; if (ad <= 10 && ad > -2 && !dit('de')) msgs.push(arrivee(D, Math.max(0, Math.ceil(ad)))); }
      }
      // changement de voie : la première voie annoncée est gardée ; si elle change ensuite, alerte
      st.forEach((x, j) => {
        if (!x.v) return;
        const fin = j == st.length - 1 ? x.a : x.d;
        if (n > fin) return;
        if (voy && j != im && j != ide) return;
        if (e.vu[x.u] == null) { e.vu[x.u] = x.v; return; }
        if (e.vu[x.u] == x.v) return;
        const dep = j == 0 || (voy && j == im), h = dep ? x.d : x.a;
        msgs.push({ title: `⚠️ Attention, changement de voie${fin - n <= 30 ? ' de dernière minute' : ''}`, body: `${gare(x.u)} dans ${dans(Math.max(0, Math.ceil(h - n)))} : ${dep ? 'départ' : 'arrivée'} à ${H(h)}, voie ${x.v} (au lieu de la voie ${e.vu[x.u]}). ${ligne}` });
        e.vu[x.u] = x.v;
      });
      var fini = n > (voy ? st[ide].a : st.at(-1).a) + 10;
    }
    for (const m of msgs) {
      try { await webpush.sendNotification(a.sub, JSON.stringify({ ...m, tag: 'trajet', url: './#train-' + a.n }), { TTL: 600, urgency: 'high' }); }
      catch (err) { if (err.statusCode == 404 || err.statusCode == 410) return doc.ref.delete(); console.warn('envoi', a.n, err.statusCode, err.body); }
    }
    if (e.sup || fini) return doc.ref.delete();
    if (JSON.stringify(e) !== JSON.stringify(e0)) await doc.ref.update({ etat: e });
  }));
});
