// Vraie carte de la page d'un train : vue satellite sombre (MapLibre + images Esri), trajet, arrêts,
// et le train en 3D (three.js) qui roule dessus. Chargée seulement à la première ouverture d'un train.
// Onglet « 3D » : la caméra suit le train de près, inclinée derrière lui (ligne de suivi derrière), et glisser le doigt
// la fait tourner autour du train ; onglet « Suivi satellite » : la vue satellite d'en haut qui suit le train.
// Si le téléphone ne sait pas l'afficher (pas de WebGL, pas de réseau), la carte 2D reste en place.
(() => {
  const ML = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/';
  const ICI = new URL('.', document.currentScript.src).href;
  const charge = (u) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  const css = (u) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = u; document.head.appendChild(l); };
  let avec3D = false, repere = null, pret = null, map = null, hote = null, etat = null, couche = null, marqueurs = [], dernier = null, cadre = '';
  let vue3 = true; // true : onglet « 3D » (caméra inclinée derrière le train) ; false : « Suivi satellite » (vue d'en haut, nord en haut)
  let rot = null, suivi = false, tour = 0, boucle = 0, roule = 0; // vue suivi ; tour : angle ajouté au doigt autour du train

  // le train en 3D à partir du zoom Z3D (de loin : le repère) ; longueur réelle, section grossie (EXA) comme la voie
  const Z3D = 9.5, LMIN = 150, EXA = 2.2, ZSUIVI = 16.8, PSUIVI = 62, BIAIS = 32;
  const versLngLat = (c) => [c[0] / 68.8, -c[1] / 100]; // inverse de X() dans index.html
  // courbes lissées (Chaikin) : la ligne et le train ne font plus d'angles
  const lisse = (l, n = 3) => { for (let k = 0; k < n && l.length > 2; k++) { const r = [l[0]]; for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1]; r.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } r.push(l.at(-1)); l = r; } return l; };
  // avant le lissage : points tous les ~200 m, puis moyenne glissante sur ~2 km (rayons de courbe réalistes)
  const reechant = (l, pas = .2) => { const r = [l[0]]; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / pas)); for (let k = 1; k <= n; k++) r.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return r; };
  const moyenne = (l, w = 5) => l.map((p, i) => { if (i < 1 || i >= l.length - 1) return p; const k = Math.min(w, i, l.length - 1 - i); let x = 0, y = 0; for (let j = i - k; j <= i + k; j++) { x += l[j][0]; y += l[j][1]; } return [x / (2 * k + 1), y / (2 * k + 1)]; });
  const dedouble = (l) => l.filter((p, i) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 1e-7);


  // chemin en mètres (Mercator) : position et cap à une distance donnée, prolongé avant le départ
  function chemin(L) {
    const P = L.map((p) => maplibregl.MercatorCoordinate.fromLngLat(p, 0)), d = [0];
    for (let i = 1; i < P.length; i++) { const u = P[i].meterInMercatorCoordinateUnits(); d.push(d[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y) / u); }
    const en = (s) => {
      if (P.length < 2) return { x: P[0].x, y: P[0].y, u: P[0].meterInMercatorCoordinateUnits() };
      if (s <= 0) { const a = P[0], b = P[1], k = s / (d[1] || 1); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, u: a.meterInMercatorCoordinateUnits() }; }
      if (s >= d.at(-1)) { const a = P.at(-1); return { x: a.x, y: a.y, u: a.meterInMercatorCoordinateUnits() }; }
      let i = d.findIndex((v) => v >= s); if (i < 1) i = 1; const k = (s - d[i - 1]) / ((d[i] - d[i - 1]) || 1), a = P[i - 1], b = P[i];
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, u: a.meterInMercatorCoordinateUnits() };
    };
    // cap : angle dans le plan (est = 0, nord = +)
    const cap = (s, w = 30) => { const a = en(Math.min(s - w, d.at(-1) - 2 * w)), b = en(Math.min(s + w, d.at(-1))); return Math.atan2(-(b.y - a.y), b.x - a.x); };
    return { P, d, tot: d.at(-1), en, cap };
  }


  // ---- soleil et lune à l'heure réelle (formules de SunCalc, V. Agafonkin) : lumières du train et teinte de la carte
  const rad = Math.PI / 180, J = (t) => t / 864e5 - .5 + 2440588 - 2451545, oblq = rad * 23.4397;
  const decl = (l, b) => Math.asin(Math.sin(b) * Math.cos(oblq) + Math.cos(b) * Math.sin(oblq) * Math.sin(l));
  const ascd = (l, b) => Math.atan2(Math.sin(l) * Math.cos(oblq) - Math.tan(b) * Math.sin(oblq), Math.cos(l));
  const sid = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;
  const posCiel = (H, phi, dec) => ({ az: Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)), alt: Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) });
  const soleil = (t, lat, lng) => { const d = J(t), M = rad * (357.5291 + .98560028 * d), C = rad * (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M) + .0003 * Math.sin(3 * M)), L = M + C + rad * 102.9372 + Math.PI, lw = -rad * lng; return posCiel(sid(d, lw) - ascd(L, 0), rad * lat, decl(L, 0)); };
  const lune = (t, lat, lng) => { const d = J(t), L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.22935 * d), l = L + rad * 6.289 * Math.sin(M), b = rad * 5.128 * Math.sin(F), lw = -rad * lng;
    const p = posCiel(sid(d, lw) - ascd(l, b), rad * lat, decl(l, b));
    const s = (() => { const M2 = rad * (357.5291 + .98560028 * d), C = rad * (1.9148 * Math.sin(M2) + .02 * Math.sin(2 * M2)); return M2 + C + rad * 102.9372 + Math.PI; })();
    p.clarte = (1 - Math.cos(l - s)) / 2; return p; }; // part éclairée de la lune (0 nouvelle, 1 pleine)
  // direction d'un astre dans le repère de la carte (x est, y sud, z haut)
  const versAstre = (p) => [-Math.sin(p.az) * Math.cos(p.alt), Math.cos(p.az) * Math.cos(p.alt), Math.sin(p.alt)];
  let ciel = null;
  function eclaire() {
    if (!map || !etat?.ch) return;
    const c = map.getCenter(), t = Date.now(), so = soleil(t, c.lat, c.lng), lu = lune(t, c.lat, c.lng);
    const jour = Math.max(0, Math.min(1, (so.alt / rad + 6) / 12)); // 0 la nuit, 1 dès que le soleil est à 6° au-dessus de l'horizon
    const nuit = 1 - jour, lumLune = lu.alt > 0 ? .35 * lu.clarte : 0;
    const cle = Math.round(jour * 50) + ':' + Math.round(lumLune * 50); if (ciel && ciel.cle === cle) { ciel = { ...ciel, soleil: so, lune: lu }; couche?.lumiere(ciel); return; }
    ciel = { jour, nuit, soleil: so, lune: lu, cle };
    // carte : plus sombre et un peu bleutée la nuit (davantage sans lune)
    map.setPaintProperty('sat', 'raster-brightness-max', .26 + .38 * jour + .08 * lumLune * nuit);
    map.setPaintProperty('sat', 'raster-saturation', -.55 - .25 * nuit);
    map.setPaintProperty('sat', 'raster-hue-rotate', 18 * nuit);
    couche?.lumiere(ciel);
    map.triggerRepaint();
  }

  // TGV en volume (les trois rames 3D de Wagon) ; les autres trains : un repère au-dessus de leur position
  function coucheTrain() {
    const T3 = window.THREE;
    let cam, sc, rd, R3, veh = [], cle = '', O = { x: 0, y: 0 }; // O : origine locale (précision du GPU)
    const pose = (obj, p, cap, sx, sy, sz) => {
      obj.matrix.makeTranslation(p.x - O.x, p.y - O.y, 0).multiply(new T3.Matrix4().makeScale(p.u, p.u, p.u))
        .multiply(new T3.Matrix4().makeRotationX(Math.PI / 2)).multiply(new T3.Matrix4().makeRotationY(-cap))
        .multiply(new T3.Matrix4().makeScale(sx, sy, sz));
      obj.matrixWorldNeedsUpdate = true;
    };
    const fabrique = async (k) => {
      if (k === cle) return; cle = k;
      veh.forEach((v) => (v.g.visible = false)); veh = [];
      if (!k) { map?.triggerRepaint(); return; }
      try { await R3.prepare(k); } catch (e) { console.warn('rame 3D', e); couche.ko = true; vuRepere(); return; }
      if (k !== cle) return;
      if (ciel) lumiere(ciel);
      veh = R3.RAME[k]; veh.forEach((v) => { v.g.visible = true; v.g.matrixAutoUpdate = false; v.g.traverse((q) => (q.frustumCulled = false)); });
      map?.triggerRepaint();
    };
    // soleil le jour, lune la nuit ; la nuit, phares et vitres allumés comme dans la vue 3D
    const lumiere = (k) => {
      if (!sc) return;
      const so = k.soleil, lu = k.lune, nu = k.nuit, astre = so.alt > -.05 || lu.alt <= 0 ? so : lu, v = versAstre(astre);
      sc.children.forEach((q) => {
        if (q.isHemisphereLight) { q.intensity = .75 + .23 * k.jour; q.color.set(nu > .5 ? '#a9b9dc' : '#ffffff'); q.groundColor.set(nu > .5 ? '#5a5448' : '#dcd4c9'); }
        if (q.isDirectionalLight) { q.position.set(v[0], v[1], Math.max(.08, v[2])); q.intensity = astre === so ? .2 + .5 * k.jour : .25 * lu.clarte; q.color.set(astre === so ? (so.alt < .17 ? '#ffd2a0' : '#fff6e8') : '#9fb4e6'); }
      });
      if (R3) { R3.UN.value = nu; for (const m of R3.vitres) m.emissiveIntensity = nu; for (const [m, a] of R3.lueurs) { m.opacity = a * nu; m.visible = nu > .02; } }
    };
    return {
      id: 'train3d', type: 'custom', renderingMode: '3d', fabrique, lumiere,
      onAdd(m) {
        // le train est dessiné dans sa propre toile, posée au-dessus de la carte (plus sûr que de partager celle de la carte, surtout sur Safari)
        const cv = document.createElement('canvas'); cv.className = 'vcTrain'; m.getCanvasContainer().appendChild(cv);
        cam = new T3.Camera(); sc = new T3.Scene(); rd = new T3.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, premultipliedAlpha: true }); rd.setClearColor(0, 0);
        const taille = () => { const c = m.getCanvas(); rd.setPixelRatio(window.devicePixelRatio || 1); rd.setSize(c.clientWidth, c.clientHeight, false); cv.style.width = c.clientWidth + 'px'; cv.style.height = c.clientHeight + 'px'; };
        taille(); m.on('resize', taille);
        R3 = window.Rame3D(T3, sc);
        // dans le repère de la carte, le haut est l'axe z
        sc.children.forEach((q) => { if (q.isHemisphereLight) q.position.set(0, 0, 1); });
        if (ciel) lumiere(ciel);
      },
      render(gl, matrix) {
        if (!rd) return;
        if (!veh.length || !etat?.ch || map.getZoom() < Z3D) { rd.clear(); return; }
        try {
        const ch = etat.ch, z = map.getZoom(), mpp = 40075016.686 * Math.cos(etat.lat * Math.PI / 180) / (512 * 2 ** z), MT = R3.MT;
        // de près : taille réelle ; en dézoomant, il ne rapetisse pas à l'écran
        const reel = veh.reduce((a, v) => a + v.L, 0) * MT, kL = Math.max(1, 2 ** (ZSUIVI - z)), kC = kL; // en dézoomant, le train garde la taille qu'il a en suivi (proportions réelles) // mêmes proportions que la vraie rame
        let s = ch.tot * etat.f;
        { const q = ch.en(s); O = { x: q.x, y: q.y }; }
        for (const v of veh) {
          const l = v.L * MT * kL, c = s - l / 2, p = ch.en(c), cap = ch.cap(c, Math.max(l * .5, 4));
          pose(v.g, p, cap + Math.PI, MT * kL, MT * kC, MT * kC); s -= l;
        }
        cam.projectionMatrix = new T3.Matrix4().fromArray(matrix).multiply(new T3.Matrix4().makeTranslation(O.x, O.y, 0)); rd.render(sc, cam);
        } catch (e) { if (!this.ko) console.warn('train 3D', e); this.ko = true; vuRepere(); }
      },
    };
  }

  async function prepare() {
    if (pret) return pret;
    pret = (async () => {
      const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('webgl');
      css(ML + 'maplibre-gl.css');
      await Promise.all([window.maplibregl ? 0 : charge(ML + 'maplibre-gl.js'), window.THREE ? 0 : charge(ICI + '3d/three.min.js')]);
      if (!window.Rame3D) await charge(ICI + '3d/rame3d.js?v=1');
    })();
    return pret;
  }

  const vide = () => ({ type: 'FeatureCollection', features: [] });
  function cree(el) {
    hote = el;
    map = new maplibregl.Map({
      container: el, attributionControl: false, maxPitch: 75, fadeDuration: 0,
      style: { version: 8, sources: { sat: { type: 'raster', tileSize: 256, maxzoom: 18,
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
        attribution: 'Images © Esri, Maxar, Earthstar Geographics' } },
        layers: [{ id: 'fond', type: 'background', paint: { 'background-color': '#0d1115' } },
          { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': -.55, 'raster-brightness-max': .62, 'raster-contrast': .12, 'raster-fade-duration': 0 } }] },
      center: [2.4, 46.6], zoom: 5, pitch: vue3 ? 45 : 0,
    });
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
    map.on('load', () => {
      for (const s of ['trajet', 'fait', 'arrets']) map.addSource(s, { type: 'geojson', data: vide() });
      const lay = { 'line-join': 'round', 'line-cap': 'round' };
      // pointillés blancs pour la suite, trait plein derrière le train (la ligne de suivi)
      map.addLayer({ id: 'trajet-ombre', type: 'line', source: 'trajet', layout: lay, paint: { 'line-color': '#000', 'line-opacity': .35, 'line-width': 7, 'line-blur': 3 } });
      map.addLayer({ id: 'trajet', type: 'line', source: 'trajet', layout: lay, paint: { 'line-color': '#fff', 'line-opacity': .85, 'line-width': 2.6, 'line-dasharray': [1.2, 1.4] } });
      map.addLayer({ id: 'fait', type: 'line', source: 'fait', layout: lay, paint: { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 4, 17, 7] } });
      map.addLayer({ id: 'arrets', type: 'circle', source: 'arrets', paint: { 'circle-radius': ['case', ['get', 'gros'], 6, 4], 'circle-color': ['case', ['get', 'gros'], '#fff', '#2b3036'], 'circle-stroke-color': ['case', ['get', 'gros'], '#2b3036', '#fff'], 'circle-stroke-width': 2 } });
      couche = coucheTrain(); map.addLayer(couche);
      map.on('zoom', etiquettes);
      map._wagonPret = true; setInterval(eclaire, 6e4);
      if (dernier) maj(dernier);
    });
    // toucher un arrêt : on s'en approche (hors suivi)
    map.on('click', 'arrets', (e) => { const f = e.features?.[0]; if (!f || suivi) return; map.easeTo({ center: f.geometry.coordinates, zoom: Math.max(map.getZoom() + 2, 12), duration: 700 }); });
    // en suivi : glisser le doigt fait tourner la caméra autour du train (gauche-droite) et l'incline (haut-bas) ;
    // pincer ou la molette zooment, toujours centré sur le train
    { let p0 = null, n = 0;
      el.addEventListener('pointerdown', (e) => { n++; p0 = n == 1 ? [e.clientX, e.clientY] : null; }, true);
      el.addEventListener('pointermove', (e) => {
        if (!suivi || !p0 || n != 1) return;
        const dx = e.clientX - p0[0], dy = e.clientY - p0[1]; p0 = [e.clientX, e.clientY];
        if (!vue3) return;
        tour += dx * .35; map.setPitch(Math.max(0, Math.min(75, map.getPitch() - dy * .25)));
      }, true);
      const fin = () => { n = Math.max(0, n - 1); if (!n) p0 = null; };
      el.addEventListener('pointerup', fin, true); el.addEventListener('pointercancel', fin, true); }
    gestes();
  }

  function vuRepere() { if (repere) repere.getElement().style.visibility = avec3D && !couche?.ko && map.getZoom() >= Z3D ? 'hidden' : ''; } // si la 3D échoue, le repère reste
  function etiquettes() { vuRepere(); const z = map.getZoom(); for (const m of marqueurs) m.getElement().style.display = (m._gros || z >= 8) && z < 14.5 ? '' : 'none'; }

  // gestes de la carte : libres en vue d'ensemble ; en suivi, nos propres gestes (tourner autour du train)
  function gestes() {
    const libre = !suivi;
    for (const g of [map.dragPan, map.dragRotate, map.touchPitch]) libre ? g.enable() : g.disable();
    libre ? map.touchZoomRotate.enableRotation() : map.touchZoomRotate.disableRotation();
    map.scrollZoom.disable(); map.scrollZoom.enable(libre ? undefined : { around: 'center' });
    map.touchZoomRotate.disable(); map.touchZoomRotate.enable(libre ? undefined : { around: 'center' }); if (!libre) map.touchZoomRotate.disableRotation();
  }
  const capCam = (p) => (vue3 ? 90 - p.cap * 180 / Math.PI - BIAIS + tour : 0);
  // passe d'une vue à l'autre (rester sur place : quand on quitte le suivi par un geste)
  function mode(s) {
    suivi = s; cancelAnimationFrame(boucle); gestes();
    if (!dernier) return;
    if (s) { const p = tete(); if (p) map.easeTo({ center: p.ll, zoom: vue3 ? ZSUIVI : 11.5, pitch: vue3 ? PSUIVI : 10, bearing: capCam(p), padding: vue3 ? padSuivi() : padPlat(), duration: 1600 }); suit(); }
    else ensemble(900);
  }
  const padPlat = () => { const p = dernier.pad; return { top: p.top, bottom: p.bottom, left: 0, right: 0 }; };
  const padSuivi = () => { const p = dernier.pad, h = hote.clientHeight; return { top: p.top + (h - p.top - p.bottom) * .3, bottom: p.bottom, left: 0, right: 0 }; };
  function ensemble(duree) {
    const L = etat?.L; if (!L) return;
    map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    const b = L.reduce((b, c) => [[Math.min(b[0][0], c[0]), Math.min(b[0][1], c[1])], [Math.max(b[1][0], c[0]), Math.max(b[1][1], c[1])]], [[180, 90], [-180, -90]]);
    map.fitBounds(b, { padding: dernier.pad, pitch: vue3 ? 45 : 0, bearing: 0, duration: duree, maxZoom: 11 });
  }
  const tete = () => { if (!etat?.ch) return null; const s = etat.ch.tot * etat.f, p = etat.ch.en(s), ll = new maplibregl.MercatorCoordinate(p.x, p.y, 0).toLngLat(); return { ll: [ll.lng, ll.lat], cap: etat.ch.cap(s, 80) }; };
  // en suivi : la caméra reste derrière le train et tourne doucement avec la voie
  function suit() {
    cancelAnimationFrame(boucle);
    // la caméra est recalée dans la même image que le train (voir maj) : pas de décalage d'une image à l'autre
  }

  // d = { cle, tout:[[x,y]…], f, pts:[{c,nom,gros}], k3 (rame 3D ou rien), col, pad:{…}, suivi }
  function maj(d) {
    dernier = d;
    if (!map || !map._wagonPret) return;
    const neuf = cadre !== d.cle;
    if (neuf) tour = 0;
    const L = dedouble(d.tout.map(versLngLat)), ch = chemin(L); // tracé réel des lignes : pas de lissage, il décalerait le train des voies
    const ligne = (l) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: l } });
    const sig = d.cle + ':' + d.tout.length + ':' + d.pts.length;
    if (sig !== maj.sig) { maj.sig = sig; map.getSource('trajet').setData(ligne(L));
    map.getSource('arrets').setData({ type: 'FeatureCollection', features: d.pts.map((p) => ({ type: 'Feature', properties: { gros: !!p.gros }, geometry: { type: 'Point', coordinates: versLngLat(p.c) } })) }); }
    if (neuf) {
      marqueurs.forEach((m) => m.remove()); marqueurs = d.pts.filter((p) => p.nom).map((p) => {
        const e = document.createElement('span'); e.className = 'eti' + (p.gros ? '' : ' pt'); e.innerHTML = p.nom;
        const m = new maplibregl.Marker({ element: e, anchor: 'top', offset: [0, 12] }).setLngLat(versLngLat(p.c)).addTo(map); m._gros = p.gros; return m;
      });
      etiquettes();
    }
    couche?.fabrique(d.k3 || '');
    { if (!repere) { const e = document.createElement('div'); e.className = 'vcNav';
        // repère de navigation : posé à plat sur la carte, cercle en pointillés et pastille dépolie, flèche dans le sens de la marche
        e.innerHTML = '<i></i><u></u><u></u><b><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3.5 19 19.5 12 15.6 5 19.5z" fill="#fff"/></svg></b>';
        repere = new maplibregl.Marker({ element: e, anchor: 'center', rotationAlignment: 'map', pitchAlignment: 'map' }).setLngLat([0, 0]).addTo(map); } repere.getElement().style.setProperty('--c', d.col || '#0077be'); avec3D = !!d.k3; vuRepere(); }
    // position du train : calculée en continu d'après l'horaire (entre le départ du dernier arrêt et l'arrivée au suivant),
    // pas seulement à chaque relevé ; quand un relevé corrige la position, on y glisse en une seconde
    const posA = (t) => { const m = d.mv; if (!m) return d.f; const n = m.n + (t - m.t) / 6e4, u = Math.max(0, Math.min(1, (n - m.d) / Math.max(1e-3, m.a - m.d))); return m.fa + (m.fb - m.fa) * u; };
    const deF = etat && etat.cle === d.cle ? etat.f : null, t0 = Date.now();
    let dernierFait = 0;
    const pas = () => {
      const t = Date.now(), cible = posA(t), x = deF == null ? 1 : Math.min(1, (t - t0) / 1000), f = deF == null ? cible : deF + (cible - deF) * (1 - (1 - x) ** 3);
      etat = { cle: d.cle, f, ch, L, lat: L[0][1] };
      const s = ch.tot * f, p = ch.en(s), ll = new maplibregl.MercatorCoordinate(p.x, p.y, 0).toLngLat();
      if (suivi && !map.isEasing()) { const b = capCam({ cap: ch.cap(s, 80) }), cur = map.getBearing(), dB = ((b - cur + 540) % 360) - 180; map.jumpTo({ center: [ll.lng, ll.lat], bearing: Math.abs(dB) < .05 ? b : cur + dB * .05 }); }
      if (t - dernierFait > 1000) { dernierFait = t; const i = ch.d.findIndex((v) => v > s); map.getSource('fait').setData(ligne([...L.slice(0, i < 0 ? L.length : Math.max(1, i)), [ll.lng, ll.lat]])); }
      { const vise = 90 - ch.cap(s, 150) * 180 / Math.PI; rot = rot == null ? vise : rot + ((((vise - rot) % 360) + 540) % 360 - 180) * .12; repere?.setLngLat([ll.lng, ll.lat]).setRotation(rot); } // flèche lissée : pas de sautes
      map.triggerRepaint();
    };
    cancelAnimationFrame(roule); const boucleT = () => { if (dernier !== d) return; if (!document.hidden) pas(); roule = requestAnimationFrame(boucleT); };
    pas(); roule = requestAnimationFrame(boucleT); eclaire();
    // vue : le choix fait au doigt l'emporte, sinon suivi quand on suit ce train
    const veut = !!d.suivi, v3 = d.vue3 !== false;
    if (neuf || veut !== suivi || v3 !== vue3) {
      vue3 = v3;
      cadre = d.cle;
      if (veut) { if (neuf) ensemble(0); mode(true); }
      else { suivi = false; cancelAnimationFrame(boucle); gestes(); ensemble(neuf ? 0 : 900); }
    }
  }

  window.VraieCarte = {
    async montre(el, d) {
      try { await prepare(); } catch (e) { window.VraieCarte.ko = true; throw e; }
      if (!map || hote !== el) { cadre = ''; cree(el); }
      maj(d); return true;
    },
    taille() { map?.resize(); },
    get carte() { return map; },
  };
})();
