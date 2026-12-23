// Alertes du train suivi, envoyées au téléphone même site fermé (iPhone : site ajouté à l'écran d'accueil).
// Chaque minute : lit les abonnements (collection « abos »), regarde le train dans les données Train Nomade
// et envoie une notification si la voie s'affiche, si elle change, si le train prend du retard ou est supprimé.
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
const nomType = (t) => ({ highSpeedRail: 'TGV', longDistance: 'Intercités', regionalRail: 'TER' }[t.p] || 'Train');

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
  // minutes écoulées depuis le minuit du jour du flux (le flux peut déborder après minuit)
  const n = ici.min + (ici.jour > jourFlux ? 1440 : 0);

  await Promise.all(abos.docs.map(async (doc) => {
    const a = doc.data();
    if (!a.sub || !a.n) return doc.ref.delete();
    if (a.j && a.j < jourFlux) return doc.ref.delete(); // train d'un jour passé
    const t = tous.trains?.[a.n];
    if (!t || (t.jt ? t.jt !== a.j : a.j && a.j !== jourFlux)) return; // pas encore dans les données
    const ar = t.ar || [];
    const tous_sup = ar.length > 0 && ar.every((x) => x.x);
    const st = ar.filter((x) => !x.x);
    if (!st.length && !tous_sup) return;
    // gares à surveiller : montée et descente choisies, sinon départ et terminus
    const im = a.mo ? st.findIndex((x) => String(x.s) == String(a.mo)) : 0;
    const id = a.de ? st.findIndex((x) => String(x.s) == String(a.de)) : st.length - 1;
    const mo = st[im >= 0 ? im : 0], de = st[id >= 0 ? id : st.length - 1];
    const minute = (x, cle) => Math.floor(((x[cle] ?? x.a ?? x.d) + ((cle == 'd' ? x.rd ?? x.ra : x.ra ?? x.rd) ?? 0)) / 60);
    const retard = (x) => (x?.ra != null || x?.rd != null ? Math.round(Math.max(x.ra ?? -1e9, x.rd ?? -1e9) / 60) : 0);
    const titreT = `${nomType(t)} ${a.n}`, vers = t.dn ? ` vers ${t.dn}` : '';
    const e0 = a.etat || {}, e = { v: { ...(e0.v || {}) }, r: e0.r || 0, sup: !!e0.sup };
    const msgs = [];

    if (tous_sup && !e.sup) { msgs.push({ title: `❌ ${titreT} supprimé`, body: `Le train${vers} ne circule pas.` }); e.sup = true; }
    if (!tous_sup) {
      for (const [x, quoi] of [[mo, 'départ'], [de, 'arrivée']]) {
        if (!x || (quoi == 'arrivée' && x === mo)) continue;
        if (quoi == 'arrivée' && n < minute(mo, 'd')) continue; // la voie d'arrivée seulement une fois parti
        const u = String(x.s), v = x.v ? String(x.v) : '', avant = e.v[u] || '';
        const h = H(minute(x, quoi == 'départ' ? 'd' : 'a')), g = nomGare(u);
        if (v && !avant) msgs.push({ title: `${titreT} : voie ${v}`, body: `${g}, ${quoi} à ${h}${vers}.` });
        else if (v && avant && v !== avant) msgs.push({ title: `⚠️ Changement de voie : voie ${v}`, body: `${titreT}, ${g} : ${quoi} à ${h}, voie ${v} (au lieu de la voie ${avant}).` });
        if (v) e.v[u] = v;
      }
      const rt = retard(n < minute(mo, 'd') ? mo : de);
      if ((rt >= 5 && Math.abs(rt - e.r) >= 5) || (rt < 5 && e.r >= 5)) {
        msgs.push(rt >= 5 ? { title: `⏱️ ${titreT} : retard de ${rt} min`, body: `${nomGare(String((n < minute(mo, 'd') ? mo : de).s))} : ${n < minute(mo, 'd') ? 'départ' : 'arrivée'} prévu à ${H(minute(n < minute(mo, 'd') ? mo : de, n < minute(mo, 'd') ? 'd' : 'a'))}.` } : { title: `✅ ${titreT} : retard résorbé`, body: `Le train${vers} roule de nouveau à l'heure.` });
        e.r = rt;
      }
    }
    // fini : supprimé, ou arrivé à la gare de descente depuis 10 min
    const fini = tous_sup || (de && n > minute(de, 'a') + 10);
    for (const m of msgs) {
      try { await webpush.sendNotification(a.sub, JSON.stringify({ ...m, tag: 'train-' + a.n, url: './#train-' + a.n }), { TTL: 600, urgency: 'high' }); }
      catch (err) { if (err.statusCode == 404 || err.statusCode == 410) return doc.ref.delete(); console.warn('envoi', a.n, err.statusCode, err.body); }
    }
    if (fini) return doc.ref.delete();
    if (JSON.stringify(e) !== JSON.stringify(e0)) await doc.ref.update({ etat: e });
  }));
});
