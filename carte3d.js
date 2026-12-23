// Vraie carte de la page d'un train : vue satellite sombre (MapLibre + images Esri), trajet, arrêts,
// et le train en 3D (three.js) qui roule dessus. Chargée seulement à la première ouverture d'un train.
// Si le téléphone ne sait pas l'afficher (pas de WebGL, pas de réseau), la carte 2D reste en place.
(() => {
  const ML = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/';
  const ICI = new URL('.', document.currentScript.src).href;
  const charge = (u) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  const css = (u) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = u; document.head.appendChild(l); };
  let pret = null, map = null, hote = null, etat = null, couche = null, marqueurs = [], dernier = null, cadre = '';

  // longueur du train à l'écran (px) : il garde la même taille quel que soit le zoom, comme une icône
  const LPX = 92, HPX = 10, WPX = 8;
  const versLngLat = (c) => [c[0] / 68.8, -c[1] / 100]; // inverse de X() dans index.html
  const long = (l) => { const d = [0]; for (let i = 1; i < l.length; i++) d.push(d[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); return d; };
  const surTrajet = (l, d, f) => { const s = Math.max(0, Math.min(1, f)) * d.at(-1); let i = d.findIndex((x) => x >= s); if (i < 1) i = 1; const k = (s - d[i - 1]) / ((d[i] - d[i - 1]) || 1); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k]; };

  // texture du flanc : la tête et les premières voitures du dessin de la rame (tête à gauche dans les dessins)
  const flanc = async (src) => {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.src = src; await im.decode();
    const ratio = Math.min(im.width / im.height, 9), w = Math.round(im.height * ratio);
    const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 / ratio);
    const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, im.height, 0, 0, c.width, c.height);
    return { c, ratio };
  };

  function coucheTrain() {
    const T3 = window.THREE;
    let cam, sc, rd, mesh = null, src = '';
    const gris = new T3.MeshBasicMaterial({ color: 0x9aa0a6 }), toit = new T3.MeshBasicMaterial({ color: 0x6e737a });
    const fabrique = async (s) => {
      if (s === src) return; src = s;
      let f; try { f = await flanc(s); } catch { return; }
      if (s !== src) return;
      const tx = new T3.CanvasTexture(f.c); tx.colorSpace = T3.SRGBColorSpace; tx.anisotropy = 4;
      const tx2 = tx.clone(); tx2.needsUpdate = true; tx2.wrapS = T3.RepeatWrapping; tx2.repeat.x = -1; // la tête devant, des deux côtés
      const h = 1 / f.ratio;
      const g = new T3.BoxGeometry(1, h, h * WPX / HPX);
      const m = new T3.Mesh(g, [gris, gris, toit, gris, new T3.MeshBasicMaterial({ map: tx2, transparent: true, alphaTest: .3 }), new T3.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: .3 })]);
      m.position.y = h / 2;
      const grp = new T3.Group(); grp.add(m);
      // ombre douce sous le train
      const o = new T3.Mesh(new T3.PlaneGeometry(1.06, h * 1.6).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .35, depthWrite: false }));
      o.position.y = .001; grp.add(o);
      if (mesh) sc.remove(mesh); mesh = grp; sc.add(mesh); map?.triggerRepaint();
    };
    return {
      id: 'train3d', type: 'custom', renderingMode: '3d', fabrique,
      onAdd(m, gl) { cam = new T3.Camera(); sc = new T3.Scene(); rd = new T3.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true }); rd.autoClear = false; },
      render(gl, matrix) {
        if (!mesh || !etat) return;
        const p = etat.pos, a = etat.cap, z = map.getZoom();
        const mc = maplibregl.MercatorCoordinate.fromLngLat(p, 0), u = mc.meterInMercatorCoordinateUnits();
        const mpp = 40075016.686 * Math.cos(p[1] * Math.PI / 180) / (512 * 2 ** z), L = LPX * mpp; // mètres pour LPX pixels
        const M = new T3.Matrix4().fromArray(matrix);
        const l = new T3.Matrix4().makeTranslation(mc.x, mc.y, mc.z).scale(new T3.Vector3(u * L, -u * L, u * L))
          .multiply(new T3.Matrix4().makeRotationX(Math.PI / 2)).multiply(new T3.Matrix4().makeRotationY(a));
        cam.projectionMatrix = M.multiply(l); rd.resetState(); rd.render(sc, cam);
      },
    };
  }

  async function prepare() {
    if (pret) return pret;
    pret = (async () => {
      const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('webgl');
      css(ML + 'maplibre-gl.css');
      await Promise.all([window.maplibregl ? 0 : charge(ML + 'maplibre-gl.js'), window.THREE ? 0 : charge(ICI + '3d/three.min.js')]);
    })();
    return pret;
  }

  function cree(el) {
    hote = el;
    map = new maplibregl.Map({
      container: el, attributionControl: false, pitchWithRotate: true, maxPitch: 70, dragRotate: true, fadeDuration: 0,
      style: { version: 8, sources: { sat: { type: 'raster', tileSize: 256, maxzoom: 18,
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
        attribution: 'Images © Esri, Maxar, Earthstar Geographics' } },
        layers: [{ id: 'fond', type: 'background', paint: { 'background-color': '#0d1115' } },
          { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': -.55, 'raster-brightness-max': .62, 'raster-contrast': .12, 'raster-fade-duration': 0 } }] },
      center: [2.4, 46.6], zoom: 5, pitch: 45,
    });
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
    map.on('load', () => {
      map.addSource('trajet', { type: 'geojson', data: vide() });
      map.addSource('fait', { type: 'geojson', data: vide() });
      map.addSource('arrets', { type: 'geojson', data: vide() });
      map.addLayer({ id: 'trajet-ombre', type: 'line', source: 'trajet', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#000', 'line-opacity': .35, 'line-width': 7, 'line-blur': 3 } });
      map.addLayer({ id: 'trajet', type: 'line', source: 'trajet', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#fff', 'line-opacity': .85, 'line-width': 2.6, 'line-dasharray': [1.2, 1.4] } });
      map.addLayer({ id: 'fait', type: 'line', source: 'fait', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#fff', 'line-width': 4 } });
      map.addLayer({ id: 'arrets', type: 'circle', source: 'arrets', paint: { 'circle-radius': ['case', ['get', 'gros'], 6, 4], 'circle-color': ['case', ['get', 'gros'], '#fff', '#2b3036'], 'circle-stroke-color': ['case', ['get', 'gros'], '#2b3036', '#fff'], 'circle-stroke-width': 2 } });
      couche = coucheTrain(); map.addLayer(couche);
      map.on('zoom', etiquettes);
      map._wagonPret = true;
      if (dernier) maj(dernier);
    });
    // toucher un arrêt : on s'en approche
    map.on('click', 'arrets', (e) => { const f = e.features?.[0]; if (f) map.easeTo({ center: f.geometry.coordinates, zoom: Math.max(map.getZoom() + 2, 11), duration: 700 }); });
  }
  const vide = () => ({ type: 'FeatureCollection', features: [] });

  function etiquettes() {
    const z = map.getZoom();
    for (const m of marqueurs) m.getElement().style.display = m._gros || z >= 8 ? '' : 'none';
  }

  // d = { cle, tout:[[x,y]…], f, pts:[{c,nom,gros}], img, pad:{top,bottom,left,right} }
  function maj(d) {
    dernier = d;
    if (!map || !map._wagonPret) return;
    const L = d.tout.map(versLngLat), D = long(L);
    const ligne = (l) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: l } });
    map.getSource('trajet').setData(ligne(L));
    map.getSource('arrets').setData({ type: 'FeatureCollection', features: d.pts.map((p) => ({ type: 'Feature', properties: { gros: !!p.gros }, geometry: { type: 'Point', coordinates: versLngLat(p.c) } })) });
    // noms des arrêts (le départ et le terminus toujours, les autres de plus près)
    if (cadre !== d.cle) {
      marqueurs.forEach((m) => m.remove()); marqueurs = d.pts.filter((p) => p.nom).map((p) => {
        const e = document.createElement('span'); e.className = 'eti' + (p.gros ? '' : ' pt'); e.innerHTML = p.nom;
        const m = new maplibregl.Marker({ element: e, anchor: 'top', offset: [0, 12] }).setLngLat(versLngLat(p.c)).addTo(map); m._gros = p.gros; return m;
      });
      etiquettes();
      const b = L.reduce((b, c) => [[Math.min(b[0][0], c[0]), Math.min(b[0][1], c[1])], [Math.max(b[1][0], c[0]), Math.max(b[1][1], c[1])]], [[180, 90], [-180, -90]]);
      map.fitBounds(b, { padding: d.pad, pitch: 45, bearing: 0, duration: cadre ? 900 : 0, maxZoom: 11 });
      cadre = d.cle;
    }
    couche?.fabrique(d.img);
    // le train glisse de sa position précédente à la nouvelle
    const de = etat && etat.cle === d.cle ? etat.f : 0, t0 = performance.now(), duree = Math.abs(d.f - de) < 1e-5 ? 0 : 900 + 1900 * Math.abs(d.f - de);
    const pas = (h) => {
      const x = duree ? Math.min(1, (h - t0) / duree) : 1, f = de + (d.f - de) * (x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2);
      const p = surTrajet(L, D, f), a = surTrajet(L, D, Math.max(0, f - .004)), b = surTrajet(L, D, Math.min(1, f + .004));
      // cap : angle dans le plan Mercator (est = 0, nord = +)
      const k = Math.cos(p[1] * Math.PI / 180), cap = Math.atan2(b[1] - a[1], (b[0] - a[0]) * k);
      etat = { cle: d.cle, f, pos: p, cap };
      const s = D.at(-1) * f, i = D.findIndex((v) => v > s);
      map.getSource('fait').setData(ligne([...L.slice(0, i < 0 ? L.length : Math.max(1, i)), p]));
      map.triggerRepaint();
      if (x < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }

  window.VraieCarte = {
    async montre(el, d) {
      dernier = d;
      try { await prepare(); } catch (e) { window.VraieCarte.ko = true; throw e; }
      if (!map || hote !== el) cree(el);
      maj(d); return true;
    },
    taille() { map?.resize(); },
    get carte() { return map; },
    recentre() { cadre = ''; if (dernier) maj(dernier); },
  };
})();
