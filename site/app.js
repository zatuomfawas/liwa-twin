/* Liwa Twin: every palm in Liwa, in 3D, with the water its farm loses to the air.
   Built on deck.gl (loaded in index.html). The data comes from site/data/, made by the pipeline:
     meta.json   the area, totals and sources
     farms.json  one entry per farm: outline, palms, water
     palm-context.json  smaller groups and their surrounding water cells
     palms.bin   every palm as four 32-bit floats: longitude, latitude, height (m), farm index
   Open it through a local web server (python -m http.server), not by double-clicking. */
'use strict';
const {Deck, TerrainLayer, ScatterplotLayer, SimpleMeshLayer, PolygonLayer, SolidPolygonLayer, PathLayer, IconLayer, FlyToInterpolator, WebMercatorViewport,
  LightingEffect, AmbientLight, _SunLight: SunLight, _TerrainExtension: TerrainExtension, DataFilterExtension} = deck;

/* ---------- settings you may change ---------- */
const CONFIG = {
  // heights: AWS Terrain Tiles (free, no key), Terrarium encoding
  terrain: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  // picture: Sentinel-2 cloudless 2024 by EOX, free for non-commercial use with credit
  imagery: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg',
  liwa: [53.78, 23.12],                                 // used until data/meta.json gives the real centre
  start: {zoom: 6.3, pitch: 0, bearing: 0},             // the opening: the whole emirate, Liwa marked
  arrive: {zoom: 12.4, pitch: 60, bearing: 18},
  close: {height: 22, pitch: 62, bearing: 28},          // close up: 22 m up, outside the farm, facing north-north-east with the sun behind
  person: 1.75,                                         // m: the height of the person drawn for scale
  ...RULES,                                             // need a palm, the pool, confidence and the other rules: shared.js
  sun: Date.UTC(2026, 11, 27, 10, 0),                   // 27 Dec 2026, 2 pm in Liwa: the sun 38° up in the south-south-west
  // each farm's water colour from afar: 'drape' paints it onto the land, so a dune can't poke through it;
  // 'over' lifts it 3 m and draws it over the land, so it shows even where a dune stands in front of it
  farmWater: 'over',
  // the Depth view: each farm a column as tall as its water above need, 1 cm of water drawn as depthScale m,
  // seen from the angle that shows the tallest best (the key says the heights are not to scale)
  grade: {sat: 0.8, bright: 0.9, cool: 20},               // the ground's tone (grade()): colour, brightness, blue in the shadows
  depthView: {zoom: 12.55, pitch: 50, bearing: -24},
  meshMaxError: 0.75,                                   // m: how far the drawn land may stray from the heights; larger shows flat facets
};

/* the words on screen, in English and Arabic (TX), and the Arabic nouns after a number: shared.js */
/* The language to open in: a link can say (#lang=ar), otherwise the browser's own first language.
   The address keeps the language, the view and the farm you chose, so a link opens the same place. */
const HASH = new URLSearchParams(location.hash.slice(1));
const visits = Number(HASH.get('visits'));
if (Number.isSafeInteger(visits) && visits > 0) CONFIG.top = visits;
const firstLang = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
let lang = ['ar', 'en'].includes(HASH.get('lang')) ? HASH.get('lang') : firstLang.startsWith('ar') ? 'ar' : 'en';
function remember() {
  const p = new URLSearchParams({lang});
  if (S.grower) p.set('grower', '1');
  if (S.showTop && !hasSelection()) p.set('show', 'top');
  if (CONFIG.top !== RULES.top) p.set('visits', CONFIG.top);
  if (wet()) p.set('mode', S.mode);
  if (S.palm >= 0) p.set('palm', S.palm + 1);
  else if (S.selected >= 0) p.set('farm', S.farms[S.selected].id);
  if (S.selected >= 0 && shapePanel.open) p.set('shape', '1');
  history.replaceState(null, '', `#${p}`);
}
const t = (k, v = {}) => words(lang)(k, v);
const $ = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PHONE = matchMedia('(max-width: 760px) and (orientation: portrait)'), phone = () => PHONE.matches;   // as in index.html
// phones either way up: where the sheet and the label fold (renderPanels), and what each was left as this visit
const SMALL = matchMedia('(max-width: 760px) and (orientation: portrait), (max-height: 500px)'), small = () => SMALL.matches;   // as in index.html
const PANELS = {small: {sheet: false, card: false}, wide: {sheet: true, card: true}};
const panels = () => PANELS[small() ? 'small' : 'wide'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

/* ---------- colours ---------- */
const PALM_LIGHT = [245, 207, 95], PALM_FILL = [...PALM_LIGHT, 140];
const LINE = [243, 245, 244];
// Water above need, as a depth, in layer tints like a sea chart: five steps of one hue, each 30 cm
// deeper than the last, brighter and more opaque as the depth grows. Steps can be read off exactly,
// and a farm's step matches the key in the sheet. Farms within their palms' need stay clear.
const TINTS = [[300, [38, 150, 178, 150]], [600, [52, 182, 206, 190]], [900, [86, 208, 228, 215]], [1200, [146, 230, 242, 235]], [Infinity, [214, 249, 255, 250]]];
const waterColor = mm => mm > 0 ? TINTS.find(([top]) => mm < top)[1] : [0, 0, 0, 0];
const depthMm = depthMmOf;                                   // shared.js
const columnM = f => Math.max(0, f.depth ?? 0) / 10 * CONFIG.depthScale;      // the Depth view: metres of column
/* an outline with its small steps smoothed away (Douglas–Peucker, tol metres), so a column's sides read as a few
   clean faces rather than a stripe for every step of the 2 m grid the farms were found on */
function simplify(ring, tol) {
  const lat = ring[0][1] * Math.PI / 180, kx = 111320 * Math.cos(lat), ky = 110574;
  const P = ring.map(([x, y]) => [x * kx, y * ky]), keep = new Uint8Array(P.length), n = P.length - 1;
  // a closed ring starts and ends on one point: split it at the point farthest from there, and smooth each half
  let k = 1; for (let i = 1; i < n; i++) if (Math.hypot(P[i][0] - P[0][0], P[i][1] - P[0][1]) > Math.hypot(P[k][0] - P[0][0], P[k][1] - P[0][1])) k = i;
  keep[0] = keep[k] = keep[n] = 1;
  const stack = [[0, k], [k, n]];
  while (stack.length) {
    const [a, b] = stack.pop(); let far = -1, dmax = tol;
    const [ax, ay] = P[a], [bx, by] = P[b], L = Math.hypot(bx - ax, by - ay) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (ay - P[i][1]) - (ax - P[i][0]) * (by - ay)) / L; if (d > dmax) { dmax = d; far = i; } }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  const out = ring.filter((_, i) => keep[i]);
  return out.length >= 4 ? out : ring;
}

/* ---------- a date palm, 1 m tall, scaled to each palm's real height ----------
   Trunk in bands like old leaf bases; three tiers of fronds, each folded into a shallow V
   so the light catches one side, like real pinnate leaves. About 330 triangles. */
function palmMesh() {
  const P = [], N = [], C = [];
  const tri = (a, b, c, col, out) => {
    const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map(x => -x);
    for (const p of [a, b, c]) { P.push(...p); N.push(...n); C.push(...col); }
  };
  const quad = (a, b, c, d, col, out) => { tri(a, b, c, col, out); tri(a, c, d, col, out); };
  const SIDES = 6, BANDS = 5, TOP = 0.7;
  for (let r = 0; r < BANDS; r++) {
    const z0 = r / BANDS * TOP, z1 = (r + 1) / BANDS * TOP, r0 = 0.034 - 0.01 * r / BANDS, r1 = 0.034 - 0.01 * (r + 1) / BANDS;
    const bark = r % 2 ? [0.40, 0.29, 0.20] : [0.46, 0.34, 0.23];
    for (let i = 0; i < SIDES; i++) {
      const a0 = i / SIDES * 2 * Math.PI, a1 = (i + 1) / SIDES * 2 * Math.PI, out = [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0];
      quad([r0 * Math.cos(a0), r0 * Math.sin(a0), z0], [r0 * Math.cos(a1), r0 * Math.sin(a1), z0],
        [r1 * Math.cos(a1), r1 * Math.sin(a1), z1], [r1 * Math.cos(a0), r1 * Math.sin(a0), z1], bark, out);
    }
  }
  const tiers = [{n: 7, rise: 0.26, droop: 0.02, len: 0.36}, {n: 6, rise: 0.15, droop: 0.12, len: 0.42}, {n: 5, rise: 0.05, droop: 0.24, len: 0.40}];
  const leaf = [0.50, 0.58, 0.40], leafUnder = [0.40, 0.47, 0.32], SEG = 4;
  tiers.forEach((tier, ti) => {
    for (let k = 0; k < tier.n; k++) {
      const ang = (k + ti * 0.37) / tier.n * 2 * Math.PI, ca = Math.cos(ang), sa = Math.sin(ang);
      const at = s => [ca * tier.len * s, sa * tier.len * s, TOP + 0.02 + tier.rise * s - (tier.rise + tier.droop) * s * s];
      const wide = s => 0.055 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.1)), 0.7);
      for (let s = 0; s < SEG; s++) {
        const s0 = s / SEG, s1 = (s + 1) / SEG, m0 = at(s0), m1 = at(s1), w0 = wide(s0), w1 = wide(s1);
        const side = (m, w, dir) => [m[0] - sa * w * dir, m[1] + ca * w * dir, m[2] - 0.35 * w];
        quad(m0, side(m0, w0, 1), side(m1, w1, 1), m1, leaf, [0, 0, 1]);
        quad(m0, m1, side(m1, w1, -1), side(m0, w0, -1), leafUnder, [0, 0, 1]);
      }
    }
  });
  return {positions: {value: new Float32Array(P), size: 3}, normals: {value: new Float32Array(N), size: 3}, colors: {value: new Float32Array(C), size: 3}};
}
const PALM = palmMesh();

/* The person who stands in the water for scale, 1.75 m tall: a plain standing figure in paper with an
   ink edge, as on survey and architectural drawings. Drawn facing the camera at its true size. */
const PERSON = (() => {
  const parts = '<circle cx="32" cy="13" r="11"/><rect x="28" y="20" width="8" height="10"/><rect x="18" y="28" width="28" height="70" rx="9"/>'
    + '<rect x="9" y="31" width="9" height="64" rx="4.5"/><rect x="46" y="31" width="9" height="64" rx="4.5"/>'
    + '<rect x="19.5" y="90" width="11.5" height="108" rx="5"/><rect x="33" y="90" width="11.5" height="108" rx="5"/>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="400" viewBox="0 0 64 200">`
    + `<g fill="#12202a" stroke="#12202a" stroke-width="3" stroke-linejoin="round">${parts}</g><g fill="#f4f5f2">${parts}</g></svg>`;
  return {url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, id: 'person', width: 128, height: 400, anchorY: 400, mask: false};
})();

/* ---------- state ---------- */
const S = {meta: null, farms: [], palm: -1, context: new Map(), n: 0, lon: null, lat: null, h: null, farm: null, pos: null, tint: null, grid: new Map(),
  view: {...CONFIG.start, longitude: 54.3, latitude: 24.0}, near: [], selected: -1, mode: 'palms', entered: false, hinted: false,
  stage: 'intro', grower: false, finding: false, legendOpen: false, reticle: 0, liwaH: 0, placed: false,
  palmsAlpha: 0, waterAlpha: 0, depthAlpha: 0, depthRise: 0, sheetAlpha: 0, sheetFade: 1, etoDay: null, etoYear: null, etoYr: null,
  dist: null, ranked: null, waterOpens: 0, bloomR: Infinity, rise: 0, risePending: false, checks: null, story: 0};
const terrainExt = new TerrainExtension(), filterExt = new DataFilterExtension({filterSize: 1});

/* deck.gl 9.4's TerrainLayer learns how high the land is as its tiles load, but its tiles keep the old range
   (none) until one of its props changes, and it never calls onViewportLoad. Without the range, a close view
   looks for land at sea level and leaves the ground near the camera undrawn. This hands the range on. */
class Terrain extends TerrainLayer {
  onViewportLoad(tiles) {
    const was = this.state.zRange;
    super.onViewportLoad(tiles);
    // ask again on the next frame: this runs inside deck.gl's own update, which forgets requests made during it
    if (this.state.zRange !== was) { this.setNeedsUpdate(); requestAnimationFrame(() => this.setNeedsUpdate()); }
    this.props.onViewportLoad?.(tiles);
  }
  // each picture tile is toned as it arrives, so the lights and the water stand out against it
  async getTiledTerrainData(tile) {
    const [land, picture] = await super.getTiledTerrainData(tile);
    return [land, picture && await grade(picture).catch(() => picture)];
  }
}
Terrain.layerName = 'Terrain';
/* The ground's tone: a little less colour (x CONFIG.grade.sat), a little darker (x .bright), and the shadows
   moved towards blue (.cool), so the sand recedes without going back to night. 256 x 256 pixels: about 1 ms. */
async function grade(img) {
  const {sat, bright, cool} = CONFIG.grade, w = img.width, h = img.height;
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), {width: w, height: h});
  const g = cv.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0);
  const im = g.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gr = d[i + 1], b = d[i + 2], y = 0.2126 * r + 0.7152 * gr + 0.0722 * b, sh = (1 - y / 255) ** 2 * cool;
    d[i] = (y + (r - y) * sat) * bright - sh * 0.6;
    d[i + 1] = (y + (gr - y) * sat) * bright + sh * 0.1;
    d[i + 2] = (y + (b - y) * sat) * bright + sh;
  }
  g.putImageData(im, 0, 0);
  return createImageBitmap(cv);
}
const liwa = () => S.meta?.center || CONFIG.liwa;

/* ---------- load the data (if the files are missing you still get the land) ---------- */
async function loadData() {
  try {
    const [[meta, farms], bin, checks, cells, context] = await Promise.all([
      mapData,
      fetch('data/palms.bin').then(r => r.ok ? r.arrayBuffer() : null),
      fetch('data/checks.json').then(r => r.ok ? r.json() : null).catch(() => null),   // hand counts: optional
      fetch('data/cells.json').then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('data/palm-context.json').then(r => r.ok ? r.json() : null).catch(() => null)]);
    if (!meta || !farms || !bin) throw new Error('missing');
    const f = new Float32Array(bin), n = f.length / 4;
    if (!Number.isInteger(n) || n !== meta.palms || farms.length !== meta.farms) throw new Error('inconsistent export');
    farms.forEach(fm => { fm.depth = depthMm(fm); fm.lifted = fm.outline.map(([x, y]) => [x, y, 3]); fm.prism = simplify(fm.outline, 8); });
    Object.assign(S, {meta, farms, n, lon: new Float64Array(n), lat: new Float64Array(n), h: new Float32Array(n),
      farm: new Int32Array(n), pos: new Float64Array(n * 3), tint: new Uint8Array(n * 3)});
    for (let i = 0; i < n; i++) {
      const lon = f[i * 4], lat = f[i * 4 + 1], h = f[i * 4 + 2];
      S.lon[i] = lon; S.lat[i] = lat; S.h[i] = h; S.farm[i] = f[i * 4 + 3];
      S.pos.set([lon, lat, h], i * 3);                              // the light sits at the top of the crown
      const v = ((i * 2654435761) >>> 0) / 4294967296;              // a steady per-palm variation in leaf colour
      S.tint.set([232 + v * 23, 236 + v * 19, 222 + v * 30], i * 3);
      const key = `${Math.floor(lon / 0.004)},${Math.floor(lat / 0.004)}`;
      if (!S.grid.has(key)) S.grid.set(key, []);
      S.grid.get(key).push(i);
    }
    // how far each palm stands from the heart of the oasis (km): the lights come on in that order
    const [cx, cy] = meta.center || CONFIG.liwa, kx = 111.32 * Math.cos(cy * Math.PI / 180);
    S.dist = new Float32Array(n);
    for (let i = 0; i < n; i++) S.dist[i] = Math.hypot((S.lon[i] - cx) * kx, (S.lat[i] - cy) * 110.57);
    S.ranked = Float32Array.from(S.dist).sort();
    // made once: a new object each frame would make deck.gl rebuild every light on every frame
    S.palmData = {length: n, attributes: {getPosition: {value: S.pos, size: 3}, getFilterValue: {value: S.dist, size: 1}}};
    S.checks = checks; S.cells = cells;
    S.context = indexPalmContext(context, S.farm, meta.eta_year);
    S.outside = S.farm.reduce((sum, fi) => sum + (fi === -1), 0);
    S.plan = inspectionPlan(farms, CONFIG.top);
    if (S.plan) CONFIG.top = S.plan.n;
    S.trial = shortlistTest(farms, S.plan);
    renderIntro();
    renderSources();
    if (meta.sample) notice('sample');
  } catch (e) { notice('noData'); }
  $('#sheet').classList.toggle('empty', !S.n);
  renderLegend();
  if (S.stage === 'ledger') ledgerReady();
}
let noticeKey = null;
function notice(key) {
  noticeKey = key;
  $('#notice').textContent = t(key); $('#notice').hidden = false;
}

/* palms within about 800 m of the centre of the view, nearest first, for the 3D trees */
function palmsNear(lon, lat, max = 12000) {
  const out = [], gx = Math.floor(lon / 0.004), gy = Math.floor(lat / 0.004), kx = Math.cos(lat * Math.PI / 180);
  for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) {
    const cell = S.grid.get(`${gx + dx},${gy + dy}`); if (!cell) continue;
    for (const i of cell) { const ex = (S.lon[i] - lon) * kx, ey = S.lat[i] - lat, d = ex * ex + ey * ey; if (d < 5.3e-5) out.push([d, i]); }
  }
  out.sort((a, b) => a[0] - b[0]);
  return out.slice(0, max).map(p => p[1]);
}

/* ---------- light: the real sun over Liwa on an early afternoon, and a bright sky, so the ground reads clearly ---------- */
const lighting = new LightingEffect({
  sky: new AmbientLight({color: [214, 222, 236], intensity: 0.85}),
  sun: new SunLight({timestamp: CONFIG.sun, color: [255, 246, 232], intensity: 1.1})});

/* ---------- layers ---------- */
// made once: deck.gl reloads every land tile whenever it is handed a new decoder object, which a fresh
// object each frame did, cancelling the tiles on their way and loading them again
const ELEVATION = {rScaler: 256 * CONFIG.exaggeration, gScaler: CONFIG.exaggeration, bScaler: CONFIG.exaggeration / 256, offset: -32768 * CONFIG.exaggeration};
function layers() {
  const z = S.view.zoom, close = z >= 15.2;
  const dot = clamp(1.1 + (z - 12) * 0.45, 1.1, 2.4);
  const out = [new Terrain({id: 'terrain', minZoom: 0, maxZoom: 14, operation: 'terrain+draw',
    elevationData: CONFIG.terrain, texture: CONFIG.imagery, meshMaxError: CONFIG.meshMaxError, elevationDecoder: ELEVATION,
    material: {ambient: 0.62, diffuse: 0.72, shininess: 4, specularColor: [25, 20, 15]},
    pickable: '3d', color: [196, 170, 132], onViewportLoad: () => {
      if (S.selected >= 0 && S.view.zoom >= 15) setTimeout(measureGround, 100);   // finer land arrived: measure again
    }})];
  if (!S.n) return out;
  const sel = S.farms[S.selected], palmsOn = S.palmsAlpha * (1 - S.waterAlpha) * (1 - 0.2 * S.depthAlpha);   // one meaning per view
  // inside the chosen farm: its 30 m squares against its own average (not in the depth view, where its column stands)
  const reviewing = sel && shapePanel.open && S.mode === 'palms';
  const inside = sel && !reviewing && !close && S.mode !== 'depth' ? insideCells(sel) : null;
  out.push(
    // each farm's water as a flat colour, unlit so the light doesn't grey it (CONFIG.farmWater says how it meets
    // the land). Up close it goes, and only the chosen farm stands in its sheet.
    new PolygonLayer({id: 'farm-water', pickable: true, data: S.farms, extensions: [terrainExt], getPolygon: f => f.lifted, filled: true, stroked: false,
      ...(CONFIG.farmWater === 'over' ? {terrainDrawMode: 'offset', parameters: {depthCompare: 'always', depthWriteEnabled: false}} : {terrainDrawMode: 'drape'}),
      getFillColor: (f, {index}) => f.depth == null || (index === S.selected && (S.sheetAlpha > 0 || inside)) ? [0, 0, 0, 0] : waterColor(f.depth),
      opacity: S.waterAlpha, visible: !close && S.waterAlpha > 0, updateTriggers: {getFillColor: [S.selected, S.sheetAlpha > 0, !!inside]}}),
    new PolygonLayer({id: 'farm-lines', data: S.farms, extensions: [terrainExt], getPolygon: f => f.lifted,
      terrainDrawMode: 'offset', parameters: {depthCompare: 'always', depthWriteEnabled: false},
      // A pickable footprint fills the gaps between crowns. Give zero-gap sites a faint
      // outline in water and depth views even though there is no column to click.
      pickable: true, filled: true, stroked: z >= 12.8 || S.selected >= 0 || wet(),
      getFillColor: [18, 32, 42, 1], visible: S.stage === 'ledger', lineWidthMinPixels: 1, getLineWidth: 1.5,
      getLineColor: (f, {index}) => index === S.selected ? [...LINE, 235] : [...LINE, wet() && !f.depth ? 120 : 55],
      updateTriggers: {getLineColor: [S.selected, wet()]}}),
    new ScatterplotLayer({id: 'palms', data: S.palmData,
      // the size grows with zoom through radiusScale (one number), not getRadius (one per palm, rebuilt on every change)
      extensions: [terrainExt, filterExt], billboard: true, radiusUnits: 'pixels', getRadius: 1, radiusScale: dot, getFillColor: PALM_FILL,
      opacity: palmsOn, visible: !close && palmsOn > 0, pickable: true,
      // the lights come on as a wave from the heart of the oasis: lit up to bloomR km, the front fading in
      filterRange: [0, Math.min(S.bloomR, 1e6)], filterSoftRange: [0, Math.min(Math.max(0, S.bloomR - Math.max(0.3, S.bloomR * 0.15)), 1e6)],
      filterTransformColor: true, filterTransformSize: true,
      // each light is part see-through and none hides another, so thick groves glow brighter than thin ones
      parameters: {depthWriteEnabled: false}}),
    // the Depth view: each farm a column as tall as its water above need, in the same five tints, lit so its
    // sides read; drawn after the palms and part see-through, so the lights still show through them
    new PolygonLayer({id: 'farm-depth', data: S.farms, extensions: [terrainExt], terrainDrawMode: 'offset', getPolygon: f => f.prism,
      extruded: true, filled: true, stroked: false, pickable: true,
      getElevation: f => columnM(f), elevationScale: S.depthRise,
      // nearly solid, so each column reads against the sand; with the top farms shown, the rest stand back
      getFillColor: (f, {index}) => !(f.depth > 0) ? [0, 0, 0, 0] : [...waterColor(f.depth).slice(0, 3), S.showTop && !topSet().has(index) ? 60 : index === S.selected ? 250 : 228],
      // less light from the sky and more from the sun: the sides turned from the sun fall darker than the tops
      material: {ambient: 0.5, diffuse: 0.7, shininess: 4, specularColor: [10, 12, 14]},
      opacity: S.depthAlpha, visible: !close && S.depthAlpha > 0, updateTriggers: {getFillColor: [S.selected, S.showTop]}}));
  if (inside) out.push(new PolygonLayer({id: 'farm-inside', pickable: true, data: inside, extensions: [terrainExt], getPolygon: c => c.poly,
    terrainDrawMode: 'offset', parameters: {depthCompare: 'always', depthWriteEnabled: false},
    filled: true, stroked: true, getFillColor: c => [...TINTS[c.step][1].slice(0, 3), 235], getLineColor: [18, 32, 42, 45], lineWidthMinPixels: 1, getLineWidth: 1,
    opacity: Math.max(S.palmsAlpha, S.waterAlpha), updateTriggers: {getFillColor: sel.id}}));
  // Allow clicks through the narrow gaps between 3D fronds. The fronds
  // start at 72% of the mesh height. Keep the extra target behind the mesh.
  if (close && S.near.length) out.push(
    new ScatterplotLayer({id: 'palms-3d-crowns', data: S.near, extensions: [terrainExt],
      getPosition: i => [S.lon[i], S.lat[i], 0.72 * S.h[i]], billboard: true, pickable: true,
      getRadius: i => 0.24 * S.h[i], radiusMinPixels: 3, getFillColor: [18, 32, 42, 1],
      parameters: {depthCompare: 'always', depthWriteEnabled: false}}),
    new SimpleMeshLayer({id: 'palms-3d', data: S.near, mesh: PALM, extensions: [terrainExt],
      getPosition: i => [S.lon[i], S.lat[i], 0], getScale: i => [S.h[i], S.h[i], S.h[i]],
      getOrientation: i => [((i * 7919) % 7) - 3, (i * 137.5) % 360, 0],
      getColor: i => [S.tint[i * 3], S.tint[i * 3 + 1], S.tint[i * 3 + 2], 255],
      material: {ambient: 0.5, diffuse: 0.75, shininess: 10, specularColor: [30, 30, 25]}, pickable: true}));
  if (sel && !close && !S.story) {
    out.push(new PathLayer({id: 'selected-boundary', data: [sel], extensions: [terrainExt],
      terrainDrawMode: 'offset', getPath: f => f.lifted, getColor: [245, 207, 95, 255],
      widthUnits: 'pixels', getWidth: 2, parameters: {depthCompare: 'always', depthWriteEnabled: false}}));
  }
  // The ring follows the exact crown on the terrain, even outside a mapped site.
  if (S.palm >= 0 && !S.story && !S.sheetAlpha) {
    const i = S.palm;
    out.push(new ScatterplotLayer({id: 'selected-light', data: S.context.get(i)?.members || [i],
      extensions: [terrainExt], billboard: true, radiusUnits: 'pixels',
      getPosition: j => [S.lon[j], S.lat[j], S.h[j]], getRadius: j => j === i ? 9 : 3,
      getLineColor: j => j === i ? [255, 255, 255, 255] : [245, 207, 95, 180],
      getLineWidth: 1.5, lineWidthUnits: 'pixels', stroked: true, filled: false,
      parameters: {depthCompare: 'always', depthWriteEnabled: false},
      updateTriggers: {getRadius: i, getLineColor: i}}));
  }
  // Close up: a person 1.75 m tall stands in the farm, and the water lost above need rises around the
  // palms and the person to its depth, following the land: a surface, a waterline, and the side of the
  // water along the edge of the farm, like a cut through a model. The water is not lit by the sun, so
  // it keeps the pale colour of water catching the sky. All of it stands on the land as drawn (the terrain
  // extension lifts each point by the height of the land under it).
  if (close && sel && S.sheetAlpha > 0 && sel.ground != null) {
    const spot = sel.spot || sel.center, a = S.sheetAlpha * S.sheetFade;
    out.push(new IconLayer({id: 'person', data: [sel], getPosition: () => [spot[0], spot[1], 0], getIcon: () => PERSON,
      extensions: [terrainExt], sizeUnits: 'meters', getSize: CONFIG.person, billboard: true, opacity: a,
      updateTriggers: {getPosition: spot[0]}}));
    if (sel.depth > 0 && S.rise > 0.005) {                         // no water until it starts to rise
      const up = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, S.rise, 0, 0, 0, 0, 1], cells = waterCells(sel);
      const water = {extensions: [terrainExt], terrainDrawMode: 'offset', modelMatrix: up, opacity: a, parameters: {depthWriteEnabled: false}};
      out.push(
        new SolidPolygonLayer({id: 'water-side', data: sel.wall, getPolygon: q => q, _full3d: true, getFillColor: [92, 186, 212, 150], ...water}),
        new SolidPolygonLayer({id: 'water', data: cells, getPolygon: c => c, getFillColor: [150, 226, 240, 112], ...water}),
        new PathLayer({id: 'waterline', data: [sel], getPath: f => f.line, getColor: [222, 252, 255, 235], widthUnits: 'pixels', getWidth: 1.5, ...water}));
    }
  }
  return out;
}

/* A farm's 30 m squares (site/data/cells.json), each cut to the farm's outline and set to a step from much
   drier (0) to much wetter (4) than the farm's own average (insideSteps, shared.js). null if there are none. */
function insideCells(f) {
  if (f.eta_m3 == null) return null;
  if (f.inside !== undefined) return f.inside;
  const c = S.cells, rows = c?.farms?.[f.id];
  const steps = rows?.length >= 4 ? insideSteps(rows.map(r => r[2])) : null;
  f.inside = !steps ? null : rows.map(([col, row], k) => {
    const x0 = c.x0 + col * c.dx, x1 = x0 + c.dx, ya = c.y0 + row * c.dy, yb = ya + c.dy;
    const poly = clipRing(f.outline, x0, Math.min(ya, yb), x1, Math.max(ya, yb));
    return poly.length > 2 ? {poly: poly.map(([x, y]) => [x, y, 3]), step: steps[k]} : null;
  }).filter(Boolean);
  return f.inside?.length ? f.inside : (f.inside = null);
}
/* the farms that lose the most above need (RULES.top), as indexes, for the depth view's "show the 10 farms" */
const topSet = () => S.topSet || (S.topSet = new Set(ranked().slice(0, CONFIG.top)));

/* The height of the land as drawn under the person: the camera circles it, and the sounding beside the
   person is measured up from it. The land on screen is a simplified mesh, a few metres off the raw
   heights, so read the mesh itself, again whenever finer land arrives. */
function measureGround(tries = 8) {
  const f = S.farms[S.selected];
  if (!f || !map.isInitialized || S.view.zoom < 15 || f.rawGround == null) return;
  const spot = f.spot || f.center, z = landAt(spot[0], spot[1]) ?? (tries > 0 ? null : f.rawGround);
  if (z == null) {                                               // land not loaded yet: try again shortly
    setTimeout(() => measureGround(tries - 1), 500);
    return;
  }
  const first = f.ground == null;
  f.ground = z;
  if (first) { S.sheetFade = 0; fade('sheetFade', 1, 600); }    // the person and the water appear once there is land to stand on
  maybeRise();                                                   // then the water rises to its depth
  schedule();
}
let lastMeasure = 0;

/* The water up close, cut into cells a few metres across so it can follow the land at its depth: the
   terrain extension lifts each corner by the height of the land under it, where one flat sheet would sink
   into a slope at one end and float above it at the other. The shore is the outline with a point every
   4 m; the side of the water and the waterline stand on it, so they follow the land too. Everything is
   built at the full depth and scaled up from the land as the water rises. */
function waterCells(f) {
  if (f.cells) return f.cells;
  const H = Math.max(0, f.depth ?? 0) / 1000;                                       // full depth, metres
  const ring = f.outline, xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const ky = 1 / 111320, kx = ky / Math.cos(f.center[1] * Math.PI / 180);
  const size = Math.max(5, Math.sqrt((x1 - x0) / kx * (y1 - y0) / ky / 2500));      // at most about 2,500 cells
  const nx = Math.ceil((x1 - x0) / kx / size), ny = Math.ceil((y1 - y0) / ky / size), dx = (x1 - x0) / nx, dy = (y1 - y0) / ny;
  f.cells = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const c = clipRing(ring, x0 + i * dx, y0 + j * dy, x0 + (i + 1) * dx, y0 + (j + 1) * dy);
    if (c.length > 2) f.cells.push(c.map(([x, y]) => [x, y, H]));
  }
  f.shore = [];
  for (let k = 0; k < ring.length; k++) {
    const p = ring[k], q = ring[(k + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot((q[0] - p[0]) / kx, (q[1] - p[1]) / ky) / 4));
    for (let t = 0; t < n; t++) f.shore.push([p[0] + (q[0] - p[0]) * t / n, p[1] + (q[1] - p[1]) * t / n]);
  }
  f.shore.push(f.shore[0]);
  // the side of the water: one upright panel per stretch of shore, from the land up to the surface
  f.wall = f.shore.slice(1).map((q, k) => { const p = f.shore[k]; return [[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], H], [p[0], p[1], H]]; });
  f.line = f.shore.map(([x, y]) => [x, y, H]);
  return f.cells;
}
// the part of a ring inside one box (Sutherland–Hodgman; the box is convex, the ring needn't be)
function clipRing(ring, ax, ay, bx, by) {
  const edges = [[p => p[0] >= ax, (p, q) => [ax, p[1] + (q[1] - p[1]) * (ax - p[0]) / (q[0] - p[0])]],
    [p => p[0] <= bx, (p, q) => [bx, p[1] + (q[1] - p[1]) * (bx - p[0]) / (q[0] - p[0])]],
    [p => p[1] >= ay, (p, q) => [p[0] + (q[0] - p[0]) * (ay - p[1]) / (q[1] - p[1]), ay]],
    [p => p[1] <= by, (p, q) => [p[0] + (q[0] - p[0]) * (by - p[1]) / (q[1] - p[1]), by]]];
  let out = ring;
  for (const [inside, cut] of edges) {
    const src = out; out = [];
    for (let k = 0; k < src.length; k++) {
      const p = src[k], q = src[(k + 1) % src.length];
      if (inside(q)) { if (!inside(p)) out.push(cut(p, q)); out.push(q); } else if (inside(p)) out.push(cut(p, q));
    }
    if (!out.length) break;
  }
  return out;
}

/* ---------- the map ---------- */
let frame = 0;
const VIEW_LIMITS = {maxPitch: 80, minZoom: 4, maxZoom: 22};
function mapTooltip(info) {
  if (coarse || S.stage !== 'ledger' || S.story) return null;
  const target = mapTarget(info, S);
  if (!target) return null;
  const {farm, palm} = target;
  const text = farm >= 0 ? t('farm', {id: S.farms[farm].id}) :
    t('picked', {id: palm + 1, h: S.h[palm]});
  return {text, style: {backgroundColor: 'var(--night)', color: 'var(--on-map)',
    font: '400 var(--t-body)/var(--l-body) var(--text)', padding: 'var(--s2) var(--s3)', direction: lang === 'ar' ? 'rtl' : 'ltr'}};
}
const map = new Deck({
  parent: $('#map'), effects: [lighting], useDevicePixels: Math.min(2, devicePixelRatio || 1),
  initialViewState: {...S.view, ...VIEW_LIMITS},
  controller: {inertia: true},
  onViewStateChange: ({viewState}) => { S.view = viewState; schedule(); return viewState; },
  getCursor: ({isHovering, isDragging}) => isDragging ? 'grabbing' : isHovering ? 'pointer' : 'grab',
  getTooltip: coarse ? null : mapTooltip,
  layers: []});
// Handle one stationary pointer release, independent of the map's tap timeout.
// On a slow GPU, a single picking pass can outlast that timeout. Ignore drags,
// multi-touch and cancelled gestures, and never count a synthetic click twice.
let press = null;
const surface = $('#map');
surface.addEventListener('pointerdown', e => {
  press = e.button === 0 && e.isPrimary && S.stage === 'ledger' && S.n ?
    {id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch'} : null;
}, true);
function moved(e) {
  return Math.hypot(e.clientX - press.x, e.clientY - press.y) > (press.touch ? 9 : 5);
}
addEventListener('pointermove', e => {
  if (press?.id === e.pointerId && moved(e)) press = null;
}, {capture: true, passive: true});
// Clicking the map naturally blurs the last control. Only losing the window
// itself should cancel that press.
addEventListener('blur', () => { press = null; });
for (const type of ['pointercancel', 'contextmenu', 'wheel']) {
  addEventListener(type, () => { press = null; }, {capture: true, passive: true});
}
addEventListener('pointerup', e => {
  if (press?.id !== e.pointerId) return;
  const tap = surface.contains(e.target) && !moved(e), touch = press.touch;
  press = null;
  if (!tap || !map.isInitialized || S.stage !== 'ledger') return;
  const box = surface.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
  if (x < 0 || y < 0 || x >= box.width || y >= box.height) return;
  // Restrict the search to actual selectable shapes. The terrain is a backdrop,
  // not a candidate that should win over a light a few pixels from a fingertip.
  const hit = mapTarget(map.pickObject({x, y, radius: touch ? 10 : 4,
    layerIds: ['palms', 'palms-3d', 'palms-3d-crowns', 'farm-water', 'farm-lines', 'farm-depth', 'farm-inside']}), S);
  select(hit?.farm ?? -1, hit?.palm ?? -1);
}, true);
function schedule() {
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    const v = S.view;
    // the palms drawn in 3D: found again only when the view has moved about 20 m, so turning on the spot costs nothing
    if (v.zoom >= 15.2 && S.n && !(S.nearAt && Math.abs(v.longitude - S.nearAt[0]) < 2e-4 && Math.abs(v.latitude - S.nearAt[1]) < 2e-4)) {
      S.near = palmsNear(v.longitude, v.latitude); S.nearAt = [v.longitude, v.latitude];
    }
    S.sheetAlpha = S.selected >= 0 && v.zoom >= 15 ? 1 : 0;
    // on the way down, measure the ground under the farm as soon as it is close (then again once landed)
    if (S.sheetAlpha && S.farms[S.selected].ground == null && performance.now() - lastMeasure > 400) {
      lastMeasure = performance.now(); measureGround(0);
    }
    map.setProps({layers: layers()});
    $('#compass svg').style.transform = `rotate(${-v.bearing}deg)`;
    if (S.stage === 'flight') $('#altitude').textContent = t('alt', {v: altitudeKm()});
    renderMarks();
    if (hasSelection()) renderLive();
  });
}
function fly(target, ms) {
  const dur = reduced ? 0 : ms;
  map.setProps({initialViewState: {...S.view, ...target, ...VIEW_LIMITS,
    transitionDuration: dur, transitionInterpolator: new FlyToInterpolator({speed: 1.2})}});
  if (!dur) { S.view = {...S.view, ...target}; schedule(); }   // a jump reports no view change of its own
}
/* The camera aims at sea level. Liwa's ground stands 150–250 m up (drawn 1.5 times taller), enough to
   push a farm a third of the screen off target up close. So read the ground height from the same
   terrain tiles, and aim so the farm itself lands where we want it. */
const tilePixels = new Map();
async function groundHeight(lon, lat, z = 12) {
  const n = 2 ** z, s = Math.sin(lat * Math.PI / 180);
  const x = (lon + 180) / 360 * n, y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n, tx = Math.floor(x), ty = Math.floor(y);
  const key = `${z}/${tx}/${ty}`;
  if (!tilePixels.has(key)) tilePixels.set(key, (async () => {
    const res = await fetch(CONFIG.terrain.replace('{z}', z).replace('{x}', tx).replace('{y}', ty));
    const img = await createImageBitmap(await res.blob()), c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0);
    return {w: img.width, h: img.height, px: g.getImageData(0, 0, img.width, img.height).data};
  })());
  const tile = await tilePixels.get(key);
  const i = (Math.min(tile.h - 1, Math.floor((y - ty) * tile.h)) * tile.w + Math.min(tile.w - 1, Math.floor((x - tx) * tile.w))) * 4;
  return (tile.px[i] * 256 + tile.px[i + 1] + tile.px[i + 2] / 256 - 32768) * CONFIG.exaggeration;
}
/* Where on screen the place we fly to should land: in the middle of the scene left clear by the
   paper. Beside the sheet (and the farm label, when open) on wide screens, above them on phones. */
function aimPoint() {
  const W = innerWidth, H = innerHeight, top = $('#top').getBoundingClientRect().bottom;
  const card = !S.story && $('#card').classList.contains('on') ? $('#card').getBoundingClientRect() : null;
  const sheet = $('#sheet').getBoundingClientRect();
  if (phone()) return [W / 2, (top + Math.min(card ? card.top : H, sheet.height ? sheet.top : H)) / 2];
  const rtl = lang === 'ar';
  const x0 = rtl ? (card ? card.right : 0) : sheet.right, x1 = rtl ? sheet.left : (card ? card.left : W);
  if (x1 - x0 >= 240) return [(x0 + x1) / 2, H / 2];
  // too narrow to sit between them (tablets): above the sheet, beside the label
  const xa = rtl && card ? card.right : 0, xb = !rtl && card ? card.left : W;
  return [(xa + xb) / 2, (top + sheet.top) / 2];
}
/* The height of the land as drawn at a point, read off the mesh of the finest land tile loaded there:
   exact, instant, and right at any zoom (reading it off the screen fails up close). */
const FLAT = new WebMercatorViewport();
function landAt(lon, lat) {
  const tileset = map.isInitialized && map.layerManager.getLayers().find(l => l.id === 'terrain-tiles')?.state.tileset;
  if (!tileset) return null;
  const [px, py] = FLAT.projectFlat([lon, lat]);
  let z = null, best = -1;
  for (const t of [...tileset.selectedTiles, ...tileset.tiles]) {
    const m = t.content?.[0], box = m?.header?.boundingBox;
    if (!box || t.index.z <= best || px < box[0][0] || px > box[1][0] || py < box[0][1] || py > box[1][1]) continue;
    const P = m.attributes.POSITION.value, I = m.indices.value;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
      if (!d) continue;
      const u = ((P[b + 1] - P[c + 1]) * (px - P[c]) + (P[c] - P[b]) * (py - P[c + 1])) / d;
      const v = ((P[c + 1] - P[a + 1]) * (px - P[c]) + (P[a] - P[c]) * (py - P[c + 1])) / d;
      if (u >= -1e-9 && v >= -1e-9 && u + v <= 1 + 1e-9) { z = u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2]; best = t.index.z; break; }
    }
  }
  return z;
}
let flightRequest = 0;
async function flyTo(lon, lat, view, ms, farm) {
  // Close up the camera stands only metres above the land, so it must know the height there: from the
  // screen if the place is in view, else from the height tiles (waiting longer, as a wrong guess would
  // put the camera inside a dune).
  const request = ++flightRequest, picked = landAt(lon, lat), tour = S.story, step = tour?.step;
  const raw = await Promise.race([groundHeight(lon, lat).catch(() => null), new Promise(r => setTimeout(() => r(null), picked == null && (farm || S.palm >= 0) ? 3000 : 600))]);
  if (tour && (tour !== S.story || tour.step !== step) && S.stage !== 'flight') return;
  // A tap on a different light can arrive while we wait for the height tile.
  if (request !== flightRequest && S.stage === 'ledger') return;
  const h = picked ?? landAt(lon, lat) ?? raw ?? 0;
  if (farm) { farm.rawGround = raw ?? h; farm.ground = null; } else if (!S.entered || S.selected < 0) S.liwaH = h;
  const goal = aim(lon, lat, h, view, ms);
  if (farm) setTimeout(measureGround, (reduced ? 0 : ms) + 400);   // once landed and the land has drawn
  return goal;                                                      // the view the flight ends on
}
/* Fly so that a point h metres up lands at the aim point on screen. The camera circles a point at the
   height of the ground (position), not at sea level. */
function aim(lon, lat, h, view, ms) {
  const W = innerWidth, H = innerHeight, bearing = view.bearing ?? S.view.bearing, [ax, ay] = aimPoint();
  const vp = new WebMercatorViewport({width: W, height: H, longitude: lon, latitude: lat, zoom: view.zoom, pitch: view.pitch, bearing, position: [0, 0, h]});
  const [aimLon, aimLat] = vp.unproject([W - ax, H - ay], {targetZ: h});
  const goal = {...view, bearing, longitude: aimLon, latitude: aimLat, position: [0, 0, h]};
  fly(goal, ms);
  return goal;
}
/* the opening view: the whole emirate, with Liwa in the clear part of the screen */
function placeStart() {
  if (S.entered) return;
  const [lon, lat] = liwa(), W = innerWidth, H = innerHeight, [ax, ay] = aimPoint();
  const vp = new WebMercatorViewport({width: W, height: H, longitude: lon, latitude: lat, zoom: CONFIG.start.zoom});
  const [cLon, cLat] = vp.unproject([W - ax, H - ay]);
  groundHeight(lon, lat).catch(() => {});   // read Liwa's ground height now, so the flight in can leave at once
  map.setProps({initialViewState: {...CONFIG.start, longitude: cLon, latitude: cLat, ...VIEW_LIMITS}});
  S.view = {...S.view, ...CONFIG.start, longitude: cLon, latitude: cLat};
  if (!S.placed) { S.placed = true; fade('reticle', 1, 700); } else schedule();
}
function fade(key, to, ms, done) {
  const from = S[key], t0 = performance.now(), dur = reduced ? Math.min(ms, 250) : ms;   // reduced motion: short fades only
  const step = now => { const u = clamp((now - t0) / dur, 0, 1), e = 1 - (1 - u) ** 3;
    S[key] = from + (to - from) * e; schedule(); if (u < 1) requestAnimationFrame(step); else if (done) done(); };
  requestAnimationFrame(step);
}


/* ---------- marks drawn on the scene ----------
   Geometry, not reading: where Liwa is, which farm the label belongs to, the scale and the
   position of the centre of the view. Each line has a dark halo so it holds on sand and on sky. */
const metresPerPixel = (lat, zoom) => 40075016.686 * Math.cos(lat * Math.PI / 180) / (512 * 2 ** zoom);
function altitudeKm() {
  // deck.gl's camera stands 1.5 screen heights from the point it looks at
  const v = S.view, km = 1.5 * innerHeight * metresPerPixel(v.latitude, v.zoom) * Math.cos(v.pitch * Math.PI / 180) / 1000;
  return km >= 100 ? fmt(km) : km.toFixed(1);
}
const deg = (v, pos, neg, d = 4) => `${Math.abs(v).toFixed(d)}°${NB}${v >= 0 ? pos : neg}`;
const at = (lat, lon, d) => `${deg(lat, 'N', 'S', d)}<tspan dx="10">${deg(lon, 'E', 'W', d)}</tspan>`;
const line = (d, cls = '') => `<path class="h ${cls}" d="${d}"/><path class="l ${cls}" d="${d}"/>`;
const ring = (x, y, r) => `<circle class="h" cx="${x}" cy="${y}" r="${r}"/><circle class="l" cx="${x}" cy="${y}" r="${r}"/>`;
const label = (x, y, txt, cls, anchor) => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${txt}</text>`;
const BOX = {card: null, sheet: null, side: null};
function measureBoxes() {
  BOX.sheet = $('#sheet').getBoundingClientRect();
  BOX.side = $('#side').hidden ? null : $('#side').getBoundingClientRect();
  BOX.card = !S.story && $('#card').classList.contains('on') ? $('#card').getBoundingClientRect() : null;
  schedule();
}
function renderMarks() {
  const vp = map.isInitialized && map.getViewports()[0]; if (!vp) return;
  const W = innerWidth, H = innerHeight, rtl = lang === 'ar', out = [];
  const onScreen = (x, y, m = 0) => Number.isFinite(x) && Number.isFinite(y) && x > m && y > m && x < W - m && y < H - m;
  // Liwa, marked on the opening view and followed down until the palms come on
  if (S.reticle > 0.01) {
    const [lon, lat] = liwa(), [x, y] = vp.project([lon, lat, S.liwaH]);
    const clear = !BOX.sheet || y + 32 < BOX.sheet.top || x > BOX.sheet.right + 32 || x < BOX.sheet.left - 32;
    if (onScreen(x, y) && y > 86 && clear) {
      // its name in both languages, the one you are reading nearest the mark
      const r = 14, a = 26, lx = x + (rtl ? -1 : 1) * (a + 10);
      const en = w => `<tspan font-size="17" font-weight="${w}"${w < 700 ? ' fill-opacity=".8"' : ''}>Liwa</tspan>`;
      const names = rtl ? `${en(400)}<tspan dx="10" font-size="21" font-weight="700">ليوا</tspan>` : `${en(700)}<tspan dx="10" font-size="21" font-weight="400" fill-opacity=".8">ليوا</tspan>`;
      out.push(`<g opacity="${S.reticle.toFixed(2)}">`, ring(x, y, r),
        line(`M${x} ${y - r - 4}V${y - a}M${x} ${y + r + 4}V${y + a}M${x - r - 4} ${y}H${x - a}M${x + r + 4} ${y}H${x + a}`),
        `<text x="${lx}" y="${y - 3}" text-anchor="${rtl ? 'end' : 'start'}">${names}</text>`,
        label(lx, y + 15, at(lat, lon, 2), 'sm', rtl ? 'end' : 'start'), '</g>');
    }
  }
  // While the tour is explaining a farm, mark the actual site that drives the comparison.
  if (S.story && S.selected >= 0 && [2, 4].includes(S.story.step) && S.view.zoom < 15) {
    const f = S.story.site;
    const [x, y] = vp.project([...f.center, f.ground ?? f.rawGround ?? S.liwaH]);
    if (onScreen(x, y, 56) && y > 132) {
      out.push(ring(x, y, 10), line(`M${x} ${y - 15}V${y - 37}`),
        `<text x="${x}" y="${y - 44}" font-size="17" font-weight="700" text-anchor="middle" direction="${rtl ? 'rtl' : 'ltr'}">${esc(t('farm', {id: f.id}))}</text>`);
    }
  }
  // the leader from the farm label to its farm
  const c = BOX.card, sh = BOX.sheet;
  if (S.selected >= 0 && c && sh && (S.palm < 0 || S.sheetAlpha > 0)) {
    const f = S.farms[S.selected], close = S.sheetAlpha > 0 && f.spot, spot = close ? f.spot : f.center;
    const top = !close && S.depthAlpha > 0.5 ? columnM(f) * S.depthRise : 0;
    let [x, y] = vp.project([spot[0], spot[1], (f.ground ?? f.rawGround ?? S.liwaH) + (close ? CONFIG.person : top)]);
    if (close) y -= 14;
    const inside = (b, m) => x > b.left - m && x < b.right + m && y > b.top - m && y < b.bottom + m;
    if (onScreen(x, y, 4) && !inside(c, 12) && !(inside(sh, 4) && sh.height > 0)) {
      let ax, ay, ex, ey;
      if (phone()) { ax = rtl ? c.right - 32 : c.left + 32; ay = c.top; ex = ax; ey = ay - 20; }
      else { ax = rtl ? c.right : c.left; ay = c.top + 38; ex = ax + (rtl ? 24 : -24); ey = ay; }
      const dx = x - ex, dy = y - ey, d = Math.hypot(dx, dy), r = 7;
      if (d > r + 8 && (phone() ? y < ey : rtl ? x > ex : x < ex)) {
        const bx = x - dx / d * (r + 3), by = y - dy / d * (r + 3);
        out.push(line(`M${ax} ${ay}L${ex} ${ey}L${bx.toFixed(1)} ${by.toFixed(1)}`), ring(x, y, r));
      }
    }
  }
  // close up: the depth of the water marked beside the person, like a sounding on a survey sheet
  if (S.selected >= 0 && S.sheetAlpha > 0) {
    const f = S.farms[S.selected], spot = f.spot || f.center, h = f.depth > 0 ? f.depth / 1000 * S.rise : 0;
    if (f.ground != null && h > 0.02) {
      const [px, y0] = vp.project([spot[0], spot[1], f.ground]), [, y1] = vp.project([spot[0], spot[1], f.ground + h]);
      const [, yp] = vp.project([spot[0], spot[1], f.ground + CONFIG.person]), x = px + Math.max(4, (y0 - yp) * 0.17) + 10;
      if (onScreen(px, y0) && y0 - y1 > 6) {
        out.push(line(`M${x - 4} ${y0}H${x + 4}M${x} ${y0}V${y1}M${x - 4} ${y1}H${x + 4}`),
          `<text x="${x + 8}" y="${y1 + 4}" font-size="15" font-weight="700"${rtl ? ' direction="rtl" text-anchor="end"' : ''}>${fmt(h * 100)}${NB}${esc(t('cm'))}</text>`);
      }
    }
  }
  if (S.depthAlpha > 0.5 && S.depthRise > 0.9 && S.view.zoom < 15) out.push(...columnLabels(vp, onScreen, rtl));
  // the scale and the position of the centre of the view, in the bottom corner (not on phones)
  if (innerWidth > 760 && innerHeight > 500 && S.placed && sh) {
    const v = S.view, mpp = metresPerPixel(v.latitude, v.zoom), max = mpp * 150, p = 10 ** Math.floor(Math.log10(max));
    const m = [5, 2, 1].map(k => k * p).find(k => k <= max), px = m / mpp;
    const ex = rtl ? W - sh.right : sh.left, eb = H - sh.bottom;               // the same edges as the paper
    const right = rtl ? ex + px : W - ex, x0 = right - px, y0 = H - eb - 22;
    const unit = m >= 1000 ? `${fmt(m / 1000)}${NB}${t('km')}` : `${fmt(m)}${NB}${t('m')}`;
    const seg = [0, 1, 2, 3].map(i => `<rect x="${(x0 + i * px / 4).toFixed(1)}" y="${y0}" width="${(px / 4).toFixed(1)}" height="6" fill="${i % 2 ? '#f3f5f4' : '#12202a'}"/>`).join('');
    out.push(`<rect x="${x0 - 1.5}" y="${y0 - 1.5}" width="${px + 3}" height="9" fill="none" stroke="#0b141b" stroke-opacity=".6" stroke-width="3"/>`, seg,
      `<rect x="${x0}" y="${y0}" width="${px}" height="6" fill="none" stroke="#f3f5f4" stroke-width="1"/>`,
      label(x0, y0 + 20, '0', 'sm', 'start'),
      rtl ? `<text class="sm" x="${right}" y="${y0 + 20}" direction="rtl" text-anchor="start">${unit}</text>` : label(right, y0 + 20, unit, 'sm', 'end'),
      label(rtl ? x0 : right, y0 - 10, at(v.latitude, v.longitude, 4), 'sm', rtl ? 'start' : 'end'));
  }
  $('#marks').innerHTML = out.join('');
}

/* The depth view's direct labels: the CONFIG.labels farms that lose the most above need (the first of the list
   beside the scene, and of the sheet's finding), each named at the top of its column with that water. Each label sits on a short stem; one that would touch another label or the paper moves up a line, and
   is left out if it still can't stand clear. */
let measureCtx = null;
const widths = new Map();                                          // each label measured once, not every frame
function textWidth(s) {
  if (widths.has(s)) return widths.get(s);
  if (!measureCtx) {
    measureCtx = document.createElement('canvas').getContext('2d');
    measureCtx.font = `700 15px ${getComputedStyle(document.documentElement).getPropertyValue('--display')}`;
  }
  const w = measureCtx.measureText(s).width;
  if (document.fonts.status === 'loaded') widths.set(s, w);          // keep it once the real font is in
  return w;
}
function columnLabels(vp, onScreen, rtl) {
  const out = [], placed = [], paper = [BOX.sheet, BOX.card, BOX.side].filter(b => b && b.height > 0);
  if (!S.labelled) S.labelled = ranked().slice(0, Math.min(CONFIG.labels, CONFIG.top));
  const hit = (a, b) => a.x0 < b.right && a.x1 > b.left && a.y0 < b.bottom && a.y1 > b.top;
  for (const i of S.labelled) {
    if (i === S.selected) continue;                                   // its own label is open
    const f = S.farms[i];
    if (f.labelGround == null && !(performance.now() < f.groundTry)) {   // the land under it, looked up until found, at most twice a second
      f.labelGround = landAt(f.center[0], f.center[1]); f.groundTry = performance.now() + 500;
    }
    const [x, y] = vp.project([f.center[0], f.center[1], (f.labelGround ?? S.liwaH) + columnM(f) * S.depthRise]);
    if (!onScreen(x, y, 8)) continue;
    const txt = t('colLabel', {id: f.id, v: `${fmt(f.beyond_m3)}${NB}${t('m3')}`}), w = textWidth(txt) + 8;
    // up a line at a time, the label centred on its stem, or hung to one side of it, kept on screen
    let box = null;
    for (let k = 0; k < 4 && !box; k++) for (const x0 of [x - w / 2, x - 6, x - w + 6]) {
      const l = clamp(x0, 8, innerWidth - 8 - w), ty = y - 22 - k * 22, b = {x0: l, x1: l + w, y0: ty - 15, y1: ty + 5, ty};
      if (b.x0 <= x && b.x1 >= x && b.y0 > 60 && !placed.some(p => hit(b, {left: p.x0, right: p.x1, top: p.y0, bottom: p.y1})) && !paper.some(p => hit(b, p))) { box = b; break; }
    }
    if (!box) continue;
    placed.push(box);
    out.push(line(`M${x} ${y - 3}V${box.ty + 6}`),
      `<text x="${(box.x0 + box.x1) / 2}" y="${box.ty}" font-size="15" font-weight="700" text-anchor="middle"${rtl ? ' direction="rtl"' : ''}>${esc(txt)}</text>`);
  }
  return out;
}

/* ---------- palms or water ---------- */
function setMode(m, stay = false) {
  if (!S.n) return;
  if (m !== 'palms' && S.mode === 'palms') S.waterOpens++;          // the meaning of "lost to the air" shows on the first
  if (S.waterOpens === 1 && !S.firstWet && m !== 'palms') S.firstWet = m;   // ... of the water or depth view, and only there
  if (m !== 'depth' && S.showTop) S.showTop = false;
  const was = S.mode;
  S.mode = m;
  for (const [id, k] of [['#mPalms', 'palms'], ['#mWater', 'water'], ['#mDepth', 'depth']]) $(id).setAttribute('aria-pressed', String(m === k));
  fade('waterAlpha', m === 'water' ? 1 : 0, 600);
  fade('depthAlpha', m === 'depth' ? 1 : 0, 400);
  // the columns rise from the ground as the camera swings round to see them; reduced motion: they are just there
  if (m === 'depth' && was !== 'depth') {
    S.depthRise = reduced ? 1 : 0; if (!reduced) fade('depthRise', 1, 1600);   // reduced motion: the columns stand at full height and only fade in
    if (!stay && S.stage === 'ledger' && !hasSelection() && S.view.zoom < 15) { const [lon, lat] = liwa(); flyTo(lon, lat, CONFIG.depthView, reduced ? 0 : 1800); }
  }
  renderLegend(); renderTop(); renderLead(); remember();
  if (S.selected >= 0) renderInside(S.farms[S.selected]);
}
const wet = () => S.mode !== 'palms';                              // the water and the depth views
$('#mPalms').onclick = () => setMode('palms');
$('#mWater').onclick = () => setMode('water');
$('#mDepth').onclick = () => setMode('depth');
/* Proof the team has gathered (site/data/checks.json): palms counted by hand on a few farms, and the
   area's yearly water set against FAO WaPOR's own figure. Shown only when present. */
const picture = v => pictureDate(v, lang);
function proofLines() {
  const c = S.checks || {}, out = {};
  const pairs = historicalChecks(c, S.farms);
  if (pairs.length) {
    const p = pairs.reduce((sum, [x, f]) => sum + Math.abs(f.palms - x.by_hand) / x.by_hand, 0) / pairs.length * 100;
    out.palms = t('checkPalms', {k: fmt(pairs.length), farmsN: NOUNS[lang].farms(pairs.length), p: p < 10 ? p.toFixed(1) : fmt(p)});
  }
  if (c.water?.ours_mm > 0 && c.water?.wapor_mm > 0 && c.water?.year) out.water = `${t('checkWater', {year: c.water.year, ours: fmt(c.water.ours_mm), theirs: fmt(c.water.wapor_mm)})} ${waterGap(c.water, t)}`;
  return out;
}
function renderLegend() {
  if (!S.n) { $('#legend').innerHTML = ''; return; }
  const proof = proofLines(), more = k => proof[k] ? `<p class="proof">${proof[k]}</p>` : '';
  if (S.mode === 'palms') { $('#legend').innerHTML = `<p class="key"><span class="sw"></span><span>${t('legendPalms')} ${t('pointHint', {n: fmt(S.outside)})}</span></p>${more('palms')}`; $('#legend').classList.remove('open'); return; }
  // the same five steps as the map, each as it looks laid over the night, marked where it begins
  const ink = [18, 32, 42], over = c => c.slice(0, 3).map((v, k) => Math.round(v * c[3] / 255 + ink[k] * (1 - c[3] / 255))).join(',');
  const starts = ['0', '30', '60', '90', `120+${NB}${t('cm')}`];
  const what = S.waterOpens === 1 && S.mode === S.firstWet ? `<p class="what">${t('whatLost')}</p>` : '';
  // the key itself stays; what the depth means, the need and the checks fold behind one link
  $('#legend').innerHTML = `${what}<div class="steps">${TINTS.map(([, c]) => `<span style="background:rgb(${over(c)})"></span>`).join('')}</div>
    <div class="ticks num">${starts.map(x => `<span>${x}</span>`).join('')}</div>
    <p>${t('keyColour')}</p>${S.plan && S.plan.of < S.farms.length ? `<p>${t('coverageLine', {n: S.plan.of, all: S.farms.length})}</p>` : ''}${S.mode === 'depth' ? `<p>${t('keyHeight', {n: CONFIG.depthScale})}</p>` : ''}
    <div class="more-only"><p>${t('aboveWhat')}</p><p>${t('keyDepth')}</p><p>${t('needRule', {need: CONFIG.needPerPalm})}</p>${more('water')}</div>
    <button class="link fold" type="button" aria-expanded="${S.legendOpen}">${t(S.legendOpen ? 'legendLess' : 'legendMore')}</button>`;
  $('#legend').classList.toggle('open', S.legendOpen);
  $('#legend .fold').onclick = () => { S.legendOpen = !S.legendOpen; renderLegend(); measureBoxes(); };
}

/* ---------- the farm label ---------- */
const hasSelection = () => S.selected >= 0 || S.palm >= 0;
const outsideSite = () => S.selected < 0 && S.palm >= 0;
function renderPoint() {
  const i = S.palm, group = S.context.get(i), n = group?.members.length;
  const dates = S.meta.image_years || [];
  const years = dates.length > 1 ? dates[0] + '–' + dates.at(-1) : dates[0] || '—';
  $('#cName').textContent = t('pointName', {id: i + 1});
  $('#cSub').textContent = t('pointHeight', {h: S.h[i], years});
  $('#pointGroup').textContent = t(!n ? 'pointOutside' : n === 1 ? 'pointSingle' : 'pointGroup', {n});
  $('#pointRule').textContent = group ? t('pointRule', {minimum: group.minimum}) : t('pointNoGroup');
  $('#pointCell').hidden = group?.mm == null;
  $('#noPointCell').hidden = !group || group.mm != null;
  if (group?.mm != null) {
    $('#pointZero').hidden = group.mm !== 0;
    $('#cellTitle').textContent = t('pointCell', {year: S.meta.eta_year});
    $('#cellValue').textContent = t('pointMm', {mm: fmt(group.mm)});
  }
  $('#pointCoords').textContent = deg(S.lat[i], 'N', 'S', 5) + ', ' + deg(S.lon[i], 'E', 'W', 5);
  const [nearest, d] = S.nearest;
  $('#pointNear').hidden = nearest < 0;
  if (nearest >= 0) $('#pointNear').textContent = t('pointNearest', {id: S.farms[nearest].id, d: distance(d)});
  renderLive();
}
function focusPalm(i, close = false) {
  flyTo(S.lon[i], S.lat[i], {zoom: close ? 17.2 : 14.6, pitch: close ? 52 : 32, bearing: S.view.bearing}, 1300);
}
function openPalm(i) {
  const target = palmTarget(i, S);
  if (!target) { findMsg(t('pointMissing', {max: S.n})); return; }
  findMsg('');
  if (S.finding) { openLinked(target.farm, i, true); return; }
  if (S.mode !== 'palms') setMode('palms', true);
  select(target.farm, i);
  focusPalm(i);
}
$('#pointNear').onclick = () => { if (outsideSite() && S.nearest[0] >= 0) openFarm(S.nearest[0]); };
function select(fi, palm = -1) {
  // A location or place lookup must not replace a newer selection.
  findRequest++;
  const card = $('#card');
  if (S.selected !== fi) shapePanel.open = false;
  if (S.selected !== fi || S.palm !== palm) {
    flightRequest++;
    S.rise = 0; S.risePending = false;
    $('#cBody').scrollTop = 0;
  }
  S.selected = S.farms[fi] ? fi : -1;
  S.palm = palm;
  const visible = hasSelection(), point = outsideSite();
  if (visible && small()) panels().sheet = false;
  if (visible && S.grower) panels().card = true;
  card.classList.toggle('point', point);
  card.inert = !visible;
  $('#point').hidden = !point;
  if (point) { card.classList.remove('compact'); visit.open = false; }
  schedule(); renderSide();
  if (visible && S.showTop && !topSet().has(fi)) { S.showTop = false; renderLead(); }
  document.body.classList.toggle('carding', visible);
  if (!visible) { card.classList.remove('on'); measureBoxes(); remember(); return; }
  if (!S.hinted) { S.hinted = true; $('#hint').hidden = true; }
  openSum(false);
  if (point) {
    S.nearest = closestSite(S.farms, S.lon[palm], S.lat[palm]);
    renderPoint(); card.classList.add('on'); fitCard();
    requestAnimationFrame(measureBoxes); remember(); return;
  }
  const f = S.farms[fi];
  if (!f.spot) f.spot = farmSpot(f);
  // chosen while already close up: read its ground so its water can show
  if (f.rawGround == null) groundHeight(f.center[0], f.center[1]).then(h => { f.rawGround = h; measureGround(); schedule(); }).catch(() => {});
  renderCard(); $('#card').classList.add('on'); fitCard();
  requestAnimationFrame(measureBoxes); remember();
}
/* Where the person stands: just inside the edge of the farm that faces the camera, at least 2.6 m from any
   trunk, with as few palms as possible between them and the camera. Nothing hides them, and the side of
   the water runs right in front of them, so the eye can hold one against the other. */
function farmSpot(f, bearing = CONFIG.close.bearing) {
  waterCells(f);
  const [cx, cy] = f.center, kx = 111320 * Math.cos(cy * Math.PI / 180), ky = 110570;
  const b = bearing * Math.PI / 180, ux = -Math.sin(b), uy = -Math.cos(b);        // towards the camera, in metres east and north
  const reach = Math.max(...f.shore.map(([x, y]) => Math.hypot((x - cx) * kx, (y - cy) * ky))) + 30;
  const near = palmsNear(cx, cy).filter(i => Math.hypot((S.lon[i] - cx) * kx, (S.lat[i] - cy) * ky) < reach);
  let best = null, score = Infinity;
  for (const [sx, sy] of f.shore) {
    if (insideFarm(f, sx + 3 * ux / kx, sy + 3 * uy / ky)) continue;             // this stretch of edge faces away
    for (const inset of [3, 4.5, 6]) {
      const x = sx - inset * ux / kx, y = sy - inset * uy / ky;
      if (!insideFarm(f, x, y)) continue;
      let blocked = 0, clear = true;
      for (const i of near) {
        const ex = (S.lon[i] - x) * kx, ey = (S.lat[i] - y) * ky;
        if (ex * ex + ey * ey < 6.76) { clear = false; break; }
        const along = ex * ux + ey * uy;
        if (along > 0.5 && along < 22 && Math.abs(ex * uy - ey * ux) < 4) blocked++;
      }
      if (!clear) continue;
      const sc = blocked * 1000 + Math.abs((x - cx) * kx * uy - (y - cy) * ky * ux);  // then as near the middle of that edge as can be
      if (sc < score) { score = sc; best = [x, y]; }
      break;
    }
  }
  return best || f.center;
}
/* The close-up view: the camera stands outside the farm, CONFIG.close.height above it, looking at the
   person over the side of the water. The zoom that puts it at that height depends on the screen's height.
   The sun is behind the camera; if a dune would rise between the camera and the person, look from another
   side (and stand the person on the edge that faces it). */
async function closeView(f) {
  const c = CONFIG.close, tilt = c.pitch * Math.PI / 180, lat = f.center[1], kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110570;
  const reach = c.height / Math.cos(tilt), run = c.height * Math.tan(tilt);
  const zoom = Math.min(VIEW_LIMITS.maxZoom, Math.log2(40075016.686 * Math.cos(lat * Math.PI / 180) / (512 * reach / (1.5 * innerHeight))));
  for (const turn of [0, 90, -90, 180]) {
    const bearing = c.bearing + turn, b = bearing * Math.PI / 180, p = farmSpot(f, bearing);
    const g0 = landAt(p[0], p[1]) ?? await groundHeight(p[0], p[1]).catch(() => null);
    let clear = true;
    if (g0 != null) for (const k of [0.4, 0.7, 1, 1.25]) {   // the line of sight climbs from the person (0) to the camera (1)
      const g = await groundHeight(p[0] - Math.sin(b) * run * k / kx, p[1] - Math.cos(b) * run * k / ky).catch(() => null);
      if (g != null && g > g0 + c.height * k - 4) { clear = false; break; }
    }
    if (clear || turn === 180) { f.spot = p; return {zoom, pitch: c.pitch, bearing}; }
  }
}
function renderCard() {
  const f = S.farms[S.selected]; if (!f) return;
  const N = NOUNS[lang], unit = `${NB}${t('m3')}`;
  $('#cName').textContent = t('farm', {id: f.id});
  const priority = S.trial?.site(f);
  $('#cPriority').hidden = !priority?.rank;
  if (priority?.rank) $('#cPriority').textContent = t('priority', rankCopy(lang, priority));
  $('#cSub').innerHTML = `${t('sub', {n: fmt(f.palms), palmsN: N.palm(f.palms), ha: f.area_ha.toFixed(1)})} <span class="tag C">${TX[lang].tags.C}</span>`;
  if (S.palm >= 0) {
    const label = document.createElement('bdi');
    label.textContent = t('picked', {id: S.palm + 1, h: S.h[S.palm]});
    $('#cSub').append(document.createElement('br'), label);
  }
  $('#annual').hidden = f.eta_m3 == null || f.beyond_m3 == null;
  if (!$('#annual').hidden) {
    $('#annualLabel').textContent = t('annual', {year: S.meta.eta_year || '—'});
    $('#annualLoss').textContent = fmt(f.eta_m3) + unit;
    $('#annualGap').textContent = fmt(f.beyond_m3) + unit;
  }
  const has = f.depth != null, cm = has ? Math.max(0, f.depth) / 10 : 0;
  $('#cDepthBox').classList.toggle('none', !has);
  $('#cDepth').textContent = has ? (cm >= 10 ? fmt(cm) : cm.toFixed(1)) : '–';
  $('#cUnit').textContent = has ? t('cm') : '';
  $('#cDepthL').textContent = !has ? t('notMeasured') : f.beyond_m3 > 0 ? t('depthL') : t('within');
  $('#cBal').hidden = !has;
  $('#cEq').hidden = !(has && f.beyond_m3 > 0);
  // map coverage, from area and valid pixels, and the two assumptions behind the sum
  const c = confidence(f), {high: hi, medium: mid} = CONFIG.confidence;
  $('#cConf').hidden = $('#cConfRule').hidden = $('#cNeedRule').hidden = !has;
  $('#cConf .conf').dataset.level = c;
  $('#cConfT').textContent = t('conf', {level: TX[lang].confLevel[c]});
  $('#cNeedRule').textContent = t('needRule', {need: CONFIG.needPerPalm});
  renderLook(f);
  renderVisit(f);
  renderBoundary(f);
  renderQuick(f, c, has);
  renderInside(f);
  $('#cAbove').hidden = !(has && f.beyond_m3 > 0);
  $('#cConfRule').textContent = t('confRule', {hHa: hi.ha, hHaN: NOUNS[lang].hectares(hi.ha), hP: fmt(hi.pixels), mHa: mid.ha, mHaN: NOUNS[lang].hectares(mid.ha), mP: fmt(mid.pixels)});
  if (has) {
    // the sum the depth comes from: lost to the air, minus what the palms need
    $('#cLost').textContent = fmt(f.eta_m3) + unit;
    $('#cNeed').textContent = fmt(f.need_m3) + unit;
    $('#cBeyond').textContent = fmt(Math.max(0, f.beyond_m3)) + unit;
    const pools = approx(f.beyond_m3 / CONFIG.pool);
    $('#cEq').textContent = t('eq', {pools: fmt(pools), poolsN: N.pools(pools)});
  }
  $('#cDepthSum').hidden = !(has && f.beyond_m3 > 0);
  if (has && f.beyond_m3 > 0) $('#cDepthSum').textContent = t('depthOver', {ha: f.area_ha.toFixed(1), cm: `${cm >= 10 ? fmt(cm) : cm.toFixed(1)}${NB}${t('cm')}`});
  $('#cCoord').textContent = `${deg(f.center[1], 'N', 'S', 5)}, ${deg(f.center[0], 'E', 'W', 5)}`;
  // proof: this farm's palms counted by hand, if the team has (site/data/checks.json)
  const chk = S.checks?.palms?.find(c => String(c.farm) === String(f.id) && c.by_hand > 0);
  $('#cCheck').hidden = !chk;
  if (chk) $('#cCheck').textContent = t('checkFarm', {pic: picture(chk.picture), n: fmt(chk.by_hand), palmsN: N.palm(chk.by_hand), ours: fmt(f.original_palms ?? f.palms)});
  renderLive();
}
/* The label's first block, after the one thing to check: the farm's water lost a hectare above need (mm a year,
   estimated, with how far to trust it) and where that stands among similar farms,
   and inside the farm. All computed here. */
function renderQuick(f, c, has) {
  const rank = has ? similarRank(f, S.farms) : null, mm = has ? Math.max(0, f.depth) : 0;
  $('#cPeer').hidden = !S.grower || !rank;
  $('#qRank').hidden = !has; if (!has) return;
  $('#qMmV').textContent = mm > 0 ? t('qMm', {mm: `${fmt(mm)}${NB}${t('mm')}`}) : t('qNone');
  $('#qRankV').hidden = !rank;
  if (rank) {
    const n = Math.max(rank.above, rank.below);
    const higher = rank.below >= rank.above;
    let key = higher ? 'qRankMore' : 'qRankLess';
    if (!n) key = 'qRankEqual';
    else if (n === rank.k) key = higher ? 'qRankHighest' : 'qRankLowest';
    const comparison = t(key, {n, k: rank.k});
    $('#qRankV').textContent = comparison;
    $('#cPeer').textContent = t('peerLead', {comparison});
  }
  $('#qRankN').textContent = rank ? t('qRankNote', {mm: nf.format(rank.middle)}) : '';
  $('#qAbove').hidden = !(mm > 0); $('#qAbove').textContent = t('aboveIncl');
  $('#qConf .conf').dataset.level = c; $('#qConfT').textContent = t('conf', {level: TX[lang].confLevel[c]});
}
/* inside the farm: the five steps as drawn, its key, and in the depth view a pointer to the views that show it */
function renderInside(f) {
  const cells = insideCells(f);
  $('#qIn').hidden = $('#cInRule').hidden = !cells;
  if (!cells) return;
  const ink = [18, 32, 42], over = c => c.slice(0, 3).map((v, k) => Math.round(v * 235 / 255 + ink[k] * (1 - 235 / 255))).join(',');
  if (!$('#qInSteps').firstChild) $('#qInSteps').innerHTML = TINTS.map(([, c]) => `<span style="background:rgb(${over(c)})"></span>`).join('');
  $('#qInKey').hidden = S.mode === 'depth'; $('#qInDepth').hidden = S.mode !== 'depth';
}
/* Where to look first, by rule (CONFIG.denseFrom and the oasis median of water above need a hectare) */
function oasisMedian() {
  if (S.medianMm === undefined) S.medianMm = median(S.farms.map(f => f.depth));
  return S.medianMm;
}
/* the label opens on the one thing to check first, from the same rule, in plain words, and why */
function renderLook(f) {
  const med = oasisMedian(), {key, section, text} = inspectionCheck(f, S.cells, med, t);
  $('#cLookT').textContent = text;
  $('#sectionJump').hidden = !section;
  $('#cLookRule').hidden = !key;
  if (!key) {
    $('#cLookN').textContent = t(f.beyond_m3 == null ? 'missingReason' : 'zeroReason');
    return;
  }
  const dense = f.palms / f.area_ha;
  const cm = mm => { const v = mm / 10; return Math.abs(v) >= 10 ? fmt(v) : v.toFixed(1); };
  $('#cLookN').textContent = section ? t('sectionWhy', {year: S.meta.eta_year, p: section.p})
    : t('doRule', {why: t('why' + key.slice(4))});
  $('#cLookRule').textContent = t('lookRule', {dense: CONFIG.denseFrom, d: fmt(dense), med: cm(med), cm: cm(f.depth)});
  if (section) $('#cLookRule').textContent += ' ' + sectionMethod(t);
}
/* One line for the whole oasis on the sheet, what a palm needs this week, an estimate: our need a palm a year (RULES.needPerPalm) shared out by Liwa's
   reference evaporation, this week's daily mean against the whole year's total, both from Open-Meteo for the
   same place: litres a day = need m³ x 1,000 x this week's mm a day / the year's mm. Shown only when both
   came in; there is no typed-in fallback. Asked for Liwa's middle (meta.json) only, never the person's place. */
function renderWeek() {
  const ok = S.etoDay > 0 && S.etoYear > 0 && !!S.n;
  $('#week').hidden = !ok;
  if (!ok) return;
  const l = Math.round(CONFIG.needPerPalm * 1000 * S.etoDay / S.etoYear / 5) * 5;
  $('#week').innerHTML = t('week', {l: fmt(l), litresN: NOUNS[lang].litres(l), need: CONFIG.needPerPalm, d: S.etoDay.toFixed(1), y: fmt(S.etoYear), yr: S.etoYr});
}
/* what changes as you fly: the note about the sheet, and the one action (down, or back up) */
function renderLive() {
  if (outsideSite()) {
    const title = t(S.view.zoom >= 15.2 ? 'pointBack' : 'pointZoom');
    if ($('#fly').textContent !== title) $('#fly').textContent = title;
    return;
  }
  const f = S.farms[S.selected]; if (!f) return;
  const down = S.view.zoom >= 15;
  let note = '';
  if (f.depth > 0 && !down) note = t('noteFar');
  else if (f.depth > 0) {                                     // the depth against a person 1.75 m tall
    const i = [0.12, 0.5, 1.0, 1.3, 1.5, 1.65].findIndex(x => f.depth / 1000 <= x);
    note = i < 0 ? t('noteOver') : t('noteClose', {part: TX[lang].body[i]});
  }
  $('#cNote').hidden = !note; $('#cNote').textContent = note;
  const label = t(down ? 'back' : 'fly');
  if ($('#fly').textContent !== label) $('#fly').textContent = label;
  $('#card').classList.toggle('compact', down);
}
/* on phones the sum and the notes stay folded until asked for, so the farm stays in view */
function openSum(open) {
  $('#card').classList.toggle('open', open);
  $('#more').setAttribute('aria-expanded', String(open));
  const hasWater = S.farms[S.selected]?.depth != null;
  $('#more').textContent = t(hasWater ? (open ? 'less' : 'more') : (open ? 'siteLess' : 'siteMore'));
  schedule();
}
$('#more').onclick = () => { openSum(!$('#card').classList.contains('open')); fitCard(); };
// Local, north-up outline check. The sketch also works when aerial tiles are unavailable.
const shapePanel = $('#shape');
function sectionOverlay(f, section, project) {
  if (!section) return '';
  const points = clipRing(f.outline, ...section.box).map(p => project(...p)).join(' ');
  return '<polygon points="' + points + '" fill="#92e6f2" fill-opacity=".8" pointer-events="none"/>';
}
function renderBoundary(f) {
  if (!shapePanel.open || !f) return;
  const {family, project, neighbors, metres, scale} = shapeFrame(f, S.farms);
  const xy = (x, y) => project(x, y).map(v => v.toFixed(1));
  const label = t('shapeLabel', {id: f.id}), section = checkSection(f, S.cells);
  $('#shapeSection').hidden = !section;
  if (section) $('#shapeSection').textContent = t('sectionKey', {side: t(section.side)});
  const paths = neighbors.map(g => {
    const index = S.farms.indexOf(g);
    return `<path data-index="${index}" class="${g === f ? 'chosen' : ''}" d="M${g.outline.map(p => xy(...p)).join(' ')}Z"><title>${esc(t('farm', {id: g.id}))}</title></path>`;
  });
  const dots = [];
  for (let i = 0; i < S.n; i++) if (S.farm[i] === S.selected) {
    const [cx, cy] = xy(S.lon[i], S.lat[i]);
    dots.push(`<circle cx="${cx}" cy="${cy}" r="${Math.min(1.8, Math.max(.65, scale * 1.6))}"/>`);
  }
  $('#shapeMap').innerHTML = `<title id="shapeTitle">${esc(label)}</title>${paths.join('')}${sectionOverlay(f, section, xy)}${dots.join('')}
    <rect y="166" width="320" height="28" fill="var(--night)"/>
    <path style="stroke:currentColor;fill:none;cursor:default" d="M10 178v5h${metres * scale}v-5"/>
    <text x="${18 + metres * scale}" y="185" direction="ltr">${metres} ${t('m')}</text>
    <text x="310" y="185" text-anchor="${lang === 'ar' ? 'start' : 'end'}">${esc(label)}</text>`;
  $('#shapeHelp').textContent = t(neighbors.length > 1 ? 'shapeNote' : 'shapeSolo');
  $('#shapeWhy').textContent = family.length > 1 ? t('shapeSplit', {n: family.length}) :
    t(f.shape === 'rectangle' ? 'shapeRectangle' : 'shapeContour');
  const picker = $('#shapePicker');
  picker.setAttribute('aria-label', t('neighbors'));
  picker.hidden = neighbors.length === 1;
  picker.replaceChildren(...neighbors.map(g => new Option(t('farm', {id: g.id}) + ' · ' + t('previewInfo',
    {n: fmt(g.palms), area: g.area_ha}), S.farms.indexOf(g), false, g === f)));
}
function chooseBlock(index) {
  if (index === S.selected || !S.farms[index]) return;
  openFarm(index);
  shapePanel.open = true;
  renderBoundary(S.farms[index]);
  requestAnimationFrame(() => {
    $('#shapePicker').focus({preventScroll: true});
    shapePanel.scrollIntoView({block: 'nearest'});
  });
}
shapePanel.ontoggle = () => {
  renderBoundary(S.farms[S.selected]); fitCard(); schedule(); remember();
  if (shapePanel.open && small()) $('#shapeMap').scrollIntoView({block: 'nearest'});
};
$('#shapeMap').onclick = e => {
  const path = e.target.closest('path[data-index]');
  if (path) chooseBlock(+path.dataset.index);
};
$('#shapePicker').onchange = e => chooseBlock(+e.target.value);
$('#exportShape').onclick = () => {
  const f = S.farms[S.selected];
  if (!f) return;
  const order = ranked().map(i => S.farms[i]);
  downloadBoundaries(`liwa-site-${f.id}-${lang}`, siteGeoJSON([f], S.meta, lang, order, () => $('#cLookT').textContent));
};
$('#sectionJump').onclick = () => {
  shapePanel.open = true;
  shapePanel.querySelector('summary').focus({preventScroll: true});
  shapePanel.scrollIntoView({block: 'start'});
};
$('#shapeRecord').onclick = () => {
  startVisit();
  visit.querySelector('[name=boundary]').focus();
};

// Drafts never leave the browser. Include coordinates so a re-numbered site cannot inherit a visit.
const visit = $('#visit'), fields = [...visit.querySelectorAll('[name]')], drafts = new Map();
let visitKey, storageOK = true;
const defaults = {result: 'pending', boundary: 'unchecked', observation: 'unknown'};
function fillVisit(data) {
  for (const el of fields) el.value = data?.[el.name] ?? defaults[el.name] ?? '';
}
function renderVisit(f) {
  $('#visitReturn').textContent = t(S.grower ? 'farmPlan' : 'returnPlan');
  const key = visitKeyFor(f);
  if (visitKey !== key) {
    visitKey = key;
    visit.open = false;
    $('#cBody').scrollTop = 0;
    let draft = drafts.get(key);
    if (!draft) {
      try { draft = JSON.parse(localStorage.getItem(key)); }
      catch { storageOK = false; }
    }
    fillVisit(draft);
  }
  updateVisit();
}
function updateVisit(save = false) {
  const data = Object.fromEntries(fields.map(el => [el.name, el.value]));
  const today = liwaToday();
  for (const el of fields) if (el.type === 'date') el.max = today;
  const periods = fields.every(el => el.validity.valid) ? meterPeriods(data, today) : null;
  $('#usage').textContent = meterText(lang, periods);
  $('#usage').classList.toggle('error', !periods);
  $('#usageSummary').hidden = visit.open || !periods?.elapsed;
  $('#usageSummary').textContent = periods?.elapsed ? $('#usage').textContent : '';
  $('#warning').hidden = !disputed(data);
  $('#report').disabled = !periods;
  if (save) {
    drafts.set(visitKey, data);
    try { localStorage.setItem(visitKey, JSON.stringify(data)); storageOK = true; }
    catch { storageOK = false; }
  }
  $('#privacy').textContent = t(storageOK ? 'privateNote' : 'localFail');
}
function startVisit() {
  setPanel('card', true);
  visit.open = true;
  visit.querySelector('summary').focus({preventScroll: true});
  visit.querySelector('summary').scrollIntoView({block: 'start'});
}
$('#trackJump').onclick = $('#visitJump').onclick = startVisit;
visit.oninput = () => updateVisit(true);
visit.ontoggle = () => { updateVisit(); fitCard(); if (visit.open) visit.querySelector('summary').scrollIntoView({block: 'start'}); };
$('#clearVisit').onclick = () => {
  if (!confirm(t('confirmClear'))) return;
  fillVisit();
  updateVisit(true);
  try { localStorage.removeItem(visitKey); } catch { /* storage warning already shown */ }
};

// Self-contained north-up field sketch. Text nodes keep typed notes inert in the downloaded HTML.
$('#report').onclick = () => {
  const f = S.farms[S.selected], doc = document.implementation.createHTMLDocument(t('visit'));
  doc.documentElement.lang = lang;
  doc.documentElement.dir = document.documentElement.dir;
  const add = (tag, text) => {
    const el = doc.createElement(tag);
    el.textContent = text;
    doc.body.append(el);
    return el;
  };
  const charset = doc.createElement('meta');
  charset.setAttribute('charset', 'utf-8');
  doc.head.prepend(charset);
  add('style', 'body{margin:2rem auto;padding:0 1rem;max-width:42rem;color:#12202a;font:1rem/1.4 system-ui;overflow-wrap:anywhere}p{white-space:pre-wrap}svg{width:100%;max-height:16rem}dt{font-weight:bold}dd{margin:0;white-space:pre-wrap}');
  add('h1', t('visit') + ' · ' + $('#cName').textContent);
  add('p', $('#cSub').textContent + ' · ' + $('#cCoord').textContent);
  const [west, south, east, north] = f.bbox, k = 111320 * Math.cos(f.center[1] * Math.PI / 180);
  const point = (x, y) => [((x - west) * k).toFixed(1), ((north - y) * 110574).toFixed(1)];
  const [w, h] = point(east, south);
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `-5 -5 ${+w+10} ${+h+10}`);
  let dots = '';
  for (let i = 0; i < S.n; i++) if (S.farm[i] === S.selected) {
    const [x, y] = point(S.lon[i], S.lat[i]);
    dots += `<circle cx="${x}" cy="${y}" r="2"/>`;
  }
  const section = checkSection(f, S.cells);
  svg.innerHTML = `<polygon points="${f.outline.map(p => point(...p)).join(' ')}" fill="#12202a"/>${sectionOverlay(f, section, point)}<g fill="#f5cf5f">${dots}</g>`;
  doc.body.append(svg);
  if (section) add('p', t('shapeLabel', {id: f.id}) + ' · ' + t('sectionKey', {side: t(section.side)}));
  add('p', t('sourceLine', {years: [...new Set([S.meta.image_years?.[0], S.meta.image_years?.at(-1)])].join('–'), year: S.meta.eta_year || '—'}));
  if (!$('#cLook').hidden) add('h2', $('#cLookT').textContent);
  add('p', $('#cLookN').textContent);
  add('p', t('checkSite'));
  if (f.depth != null) {
    add('p', [$('#qMmV').textContent, $('#qConfT').textContent, $('#qRankV').hidden ? '' : $('#qRankV').textContent].filter(Boolean).join(' · '));
    add('p', t('aboveWhat') + ' ' + t('aboveIncl'));
  }
  const list = add('dl', '');
  fields.forEach(el => {
    const dt = doc.createElement('dt'), dd = doc.createElement('dd');
    dt.textContent = t(el.name);
    dd.textContent = (el.tagName === 'SELECT' ? t(el.value) : el.value) || '—';
    list.append(dt, dd);
  });
  if (!$('#warning').hidden) add('p', t('boundaryWarning'));
  add('p', $('#usage').textContent);
  add('a', t('openMap')).href = location.href.split('#')[0] + '#farm=' + f.id + '&lang=' + lang;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['<!doctype html>', doc.documentElement.outerHTML], {type:'text/html;charset=utf-8'}));
  link.download = `liwa-${f.id}-${lang}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};

/* The label never stops halfway through a line: when it is taller than the window allows, its body ends
   after the last line that fits whole, and "More below" (under it) says there is more and scrolls a page on.
   Measured from the lines of text themselves, so it holds in any language and at any window size. */
function fitCard() {
  const body = $('#cBody'), cue = $('#cueMore');
  if (!hasSelection() || $('#card').classList.contains('folding')) return;      // mid-way it would measure the label short; done() fits it
  body.style.maxHeight = ''; cue.hidden = true;
  if (body.scrollHeight <= body.clientHeight + 1) return;
  cue.hidden = false;                                               // it takes its own room first, then the body is cut to fit above it
  // The boundary sketch and form controls have height without text lines.
  // A text-only cutoff can otherwise hide the entire map on a phone.
  if (shapePanel.open || visit.open) { cueEnd(); return; }
  const top = body.getBoundingClientRect().top - body.scrollTop, room = body.clientHeight, lines = [];
  const walk = document.createTreeWalker(body, NodeFilter.SHOW_TEXT), r = document.createRange();
  while (walk.nextNode()) {
    if (!walk.currentNode.textContent.trim()) continue;
    r.selectNodeContents(walk.currentNode);
    for (const b of r.getClientRects()) if (b.height) lines.push((b.top + b.bottom) / 2 - top);
  }
  // cut halfway between one line's middle and the next one's (glyphs reach past the line spacing, so a
  // line's own bottom edge sits inside the next line): the lowest such place that fits in the room
  const mids = [...new Set(lines.map(Math.round))].sort((a, b) => a - b), half = parseFloat(getComputedStyle(body).fontSize) * .75;
  let cut = 0;
  for (let i = 0; i < mids.length - 1; i++) { const c = Math.min((mids[i] + mids[i + 1]) / 2, mids[i] + half * 1.4); if (mids[i + 1] - mids[i] > 4 && c <= room) cut = c; }
  if (cut > 0) body.style.maxHeight = `${Math.floor(cut)}px`;
  cueEnd();
}
const cueEnd = () => { const b = $('#cBody'); $('#cueMore').classList.toggle('end', b.scrollTop + b.clientHeight >= b.scrollHeight - 2); };
$('#cBody').addEventListener('scroll', cueEnd, {passive: true});
$('#cueMore').onclick = () => { const b = $('#cBody'); b.scrollBy({top: b.clientHeight - 48, behavior: reduced ? 'auto' : 'smooth'}); };
addEventListener('resize', () => { if (hasSelection()) fitCard(); });
// whatever changes inside the label later (the forecast coming in, the language, the flight ending) fits it again
let fitQueued = false;
const refit = new ResizeObserver(() => { if (fitQueued || !hasSelection()) return; fitQueued = true; requestAnimationFrame(() => { fitQueued = false; fitCard(); }); });
document.querySelectorAll('#cBody > *').forEach(el => refit.observe(el));
$('#close').onclick = () => select(-1);
/* share: copy the link that opens this farm, and say so */
let toastT;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => { el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.textContent = ''; }, 200); }, 2400);
}
$('#pointShare').onclick = $('#share').onclick = async () => {
  if (!hasSelection()) return;
  const params = new URLSearchParams({lang});
  if (S.grower) params.set('grower', '1');
  if (S.palm >= 0) params.set('palm', S.palm + 1);
  else params.set('farm', S.farms[S.selected].id);
  if (CONFIG.top !== RULES.top) params.set('visits', CONFIG.top);
  if (S.selected >= 0 && shapePanel.open) params.set('shape', '1');
  const url = `${location.origin}${location.pathname}#${params}`;
  let ok = false;
  try { await navigator.clipboard.writeText(url); ok = true; } catch {
    const a = document.createElement('textarea'); a.value = url; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
    document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch {} a.remove();
  }
  toast(ok ? t('copied') : t('copyFail', {url}));
};
$('#fly').onclick = () => {
  if (outsideSite()) return focusPalm(S.palm, S.view.zoom < 15.2);
  const f = S.farms[S.selected]; if (!f) return;
  if (S.view.zoom >= 15) { S.risePending = false; flyTo(f.center[0], f.center[1], {...CONFIG.arrive, bearing: S.view.bearing - 30}, 3200); }
  else {
    const ms = reduced ? 0 : 3800;
    S.rise = 0; S.risePending = true; S.landAt = Infinity;
    // the flight starts once the height of the land is known; the water waits until it has landed
    const tour = S.story, step = tour?.step;
    closeView(f).then(view => {
      if (f !== S.farms[S.selected] || (tour && (tour !== S.story || tour.step !== step))) return;
      return flyTo(f.spot[0], f.spot[1], view, ms, f);
    }).then(goal => {
      if (!goal) return;
      S.landAt = performance.now() + ms; setTimeout(maybeRise, ms + 80);
    });
  }
};
/* the water rises once the camera has landed and the ground under the person is known */
function maybeRise() {
  const f = S.farms[S.selected];
  if (!S.risePending || !f || f.ground == null) return;
  const wait = S.landAt - performance.now();
  if (wait > 0) { setTimeout(maybeRise, wait + 60); return; }
  // landed: circle the ground exactly as drawn under the person, then let the water rise
  if (Math.abs((S.view.position?.[2] ?? 0) - f.ground) > 0.3) {
    S.view = {...S.view, position: [0, 0, f.ground]};
    map.setProps({initialViewState: {...S.view, ...VIEW_LIMITS, transitionDuration: 0}});
  }
  S.risePending = false; S.rise = 0; fade('rise', 1, 3000);
}
$('#compass').onclick = () => fly({bearing: 0}, 900);

/* Farms in order of the water they lose above need (m³). The sheet offers the first (in the water view, the
   first five); with a label open, ] and [ step to the next and the one before, so the farms can be read without a mouse. */
const ranked = () => S.farms.map((f, i) => [f.beyond_m3 ?? -1, i]).filter(([v]) => v > 0).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
const confMark = c => `<span class="conf" data-level="${c}" aria-hidden="true"><i></i><i></i><i></i></span>`;
function renderTop() {
  const all = ranked().slice(0, CONFIG.top), r = all.slice(0, S.rankAll ? CONFIG.top : 3), water = wet() && S.stage === 'ledger';
  $('#rank').hidden = !water || !r.length;
  $('#worst').hidden = water || !r.length;
  renderWhatIf(); renderSide();
  if ($('#rank').hidden) return;
  $('#rank').innerHTML = `<p>${t('top')}</p><ol>${r.map((fi, k) => {
    const f = S.farms[fi], v = fmt(f.beyond_m3) + NB + t('m3'), c = confidence(f);
    return `<li><button type="button" data-k="${k}" aria-label="${t('topRow', {id: f.id, v, level: TX[lang].confLevel[c]})}">
      <span>${t('farm', {id: f.id})}</span>${confMark(c)}<span class="num">${v}</span></button></li>`;
  }).join('')}</ol>${all.length > 3 ? `<button type="button" class="link" id="rankMore" aria-expanded="${!!S.rankAll}">${t(S.rankAll ? 'rankLess' : 'rankMore')}</button>` : ''}`;
}
/* What-if, not a forecast: the estimated water above need on all farms, cut by a share the reader picks.
   Folded behind a link, so the sheet stays short enough for a laptop screen. */
function renderWhatIf() {
  const box = $('#whatif'), water = wet() && S.stage === 'ledger';
  box.hidden = !water || !whatIf(S.farms, 0).n;
  if (box.hidden) return;
  const [lo, hi, step, start] = CONFIG.cuts;
  if (!box.firstChild) {
    box.innerHTML = `<button id="cutOpen" class="link" type="button" aria-expanded="false" aria-controls="cutBody"></button>
      <div id="cutBody" hidden><label for="cut"><span id="cutL"></span>
      <input id="cut" type="range" min="${lo}" max="${hi}" step="${step}" value="${start}"></label>
      <p id="cutSaved"></p><p id="cutConf"></p><p id="oman"></p><p id="omanSrc"></p></div>`;
    $('#cut').oninput = renderWhatIf;
    $('#cutOpen').onclick = () => { S.cutOpen = !S.cutOpen; renderWhatIf(); if (S.cutOpen) $('#cutBody').scrollIntoView({block: 'nearest', behavior: reduced ? 'auto' : 'smooth'}); };
  }
  $('#cutOpen').textContent = t(S.cutOpen ? 'whatIfClose' : 'whatIfOpen');
  $('#cutOpen').setAttribute('aria-expanded', String(!!S.cutOpen));
  $('#cutBody').hidden = !S.cutOpen;
  const x = +$('#cut').value, w = whatIf(S.farms, x), N = NOUNS[lang];
  $('#cut').setAttribute('aria-label', t('whatIfAria')); $('#cut').setAttribute('aria-valuetext', `${x}%`);
  $('#cutL').innerHTML = t('whatIf', {x});
  $('#cutSaved').innerHTML = t('whatIfSaved', {v: w.saved >= 1e6 ? t('million', {v: (w.saved / 1e6).toFixed(1)}) : fmt(w.saved) + NB + t('m3'),
    pools: fmt(w.pools), poolsN: N.pools(w.pools)});
  $('#cutConf').textContent = t('whatIfConf', {h: w.share[2], m: w.share[1], l: w.share[0]});
  $('#oman').textContent = t('oman'); $('#omanSrc').innerHTML = t('omanSrc');
}
/* where the list and the what-if stand: beside the scene on wide screens (#side), in the sheet otherwise */
const WIDE = matchMedia('(min-width: 1101px)');
function placeSide() {
  const host = WIDE.matches ? $('#side') : $('#p-ledger');
  for (const el of [$('#rank'), $('#whatif')]) if (el.parentElement !== host) host.appendChild(el);
  if (S.finding) return;
  if (WIDE.matches && $('#find').parentElement !== $('#side')) $('#side').prepend($('#find'));
  else if (!WIDE.matches && $('#find').parentElement !== $('#p-ledger')) $('#showTop').after($('#find'));
  renderSide();
}
function renderSide() {
  const was = $('#side').hidden;
  $('#side').hidden = !WIDE.matches || hasSelection() || S.stage !== 'ledger' || !S.n;
  if (was !== $('#side').hidden) requestAnimationFrame(measureBoxes);
  renderPanels();
}
/* Folding the two panels. On phones (and phones held sideways) the sheet starts as a bar (the headline, the
   two ways to a farm, the three views) and a farm's label as a peek (the farm, its palms and hectares, the
   first thing to check), so the map comes first; only one stands open there, opening one folds the other.
   Elsewhere both start open and fold on request. Each is remembered for the visit, in memory only. */
function renderPanels() {
  const p = panels(), html = document.documentElement, ledger = S.stage === 'ledger' && !!S.n;
  const fold = (el, open) => { el.setAttribute('aria-expanded', String(open)); el.setAttribute('aria-label', t(open ? 'hideDetails' : 'showDetails')); };
  html.classList.toggle('small', small());
  html.classList.toggle('sheet-min', ledger && !p.sheet);
  html.classList.toggle('credits-fold', small() && !(ledger && p.sheet));
  $('#sheetFold').hidden = !ledger; fold($('#sheetFold'), p.sheet);
  $('#card').classList.toggle('peek', !p.card); fold($('#cardFold'), p.card);
  srcLabel();
}
// Opening and folding move: each panel that changes size grows to its new height in 200 ms (ease-out) or
// shrinks to it in 160 ms, from wherever it is (a second press mid-way turns it round), and what opens fades
// in. Nothing moves with reduced motion. The label on a phone stands on the sheet, so it rides along.
const unfold = el => { if (!reduced) el.animate([{opacity: 0}, {opacity: 1}], {duration: 160, easing: 'cubic-bezier(.23,1,.32,1)'}); };
function setPanel(which, open) {
  const els = [$('#sheet'), $('#card')], before = els.map(el => el.getBoundingClientRect().height);
  els.forEach(el => { el.getAnimations().forEach(a => { if (a.id === 'fold') a.cancel(); }); });
  const p = panels(); p[which] = open;
  if (open && small()) p[which === 'sheet' ? 'card' : 'sheet'] = false;
  renderPanels();
  if (hasSelection()) fitCard();
  if (open) unfold(which === 'sheet' ? $('#p-ledger') : $('#cBody'));
  if (!reduced) els.forEach((el, i) => {
    const after = el.getBoundingClientRect().height, grow = after > before[i];
    if (!before[i] || !after || Math.abs(after - before[i]) < 2) return;
    el.classList.add('folding');
    const a = el.animate([{height: `${before[i]}px`}, {height: `${after}px`}], {duration: grow ? 200 : 160, easing: grow ? 'cubic-bezier(.23,1,.32,1)' : 'cubic-bezier(.4,0,.2,1)'});
    a.id = 'fold';
    const done = () => { if (!el.getAnimations().some(x => x.id === 'fold' && x !== a)) el.classList.remove('folding'); if (el.id === 'card') fitCard(); measureBoxes(); };
    a.onfinish = done; a.oncancel = done;
  });
  requestAnimationFrame(measureBoxes); schedule();
}
$('#sheetFold').onclick = e => { e.stopPropagation(); setPanel('sheet', !panels().sheet); };
$('#cardFold').onclick = e => { e.stopPropagation(); setPanel('card', !panels().card); };
// a press anywhere on the folded bar or the peek (not on one of its buttons) opens it too
$('#sheet').addEventListener('click', e => { if (document.documentElement.classList.contains('sheet-min') && !e.target.closest('button, a, input, label, form')) setPanel('sheet', true); });
$('#cBody').addEventListener('click', e => { const c = $('#card'); if (c.classList.contains('peek') && !c.classList.contains('compact') && !e.target.closest('button, a')) setPanel('card', true); });
// "Find my farm" on the bar opens the sheet at the finder (its reason and the search box)
$('#findJump').onclick = $('#findAgain').onclick = () => {
  if (hasSelection()) select(-1);
  setPanel('sheet', true);
  $('#find').scrollIntoView({block: 'nearest'});
  $('#findQ').focus({preventScroll: true});
  $('#findQ').select();
};
SMALL.addEventListener('change', () => { renderPanels(); if (hasSelection()) fitCard(); measureBoxes(); });
WIDE.addEventListener('change', () => { placeSide(); measureBoxes(); });
$('#rank').onclick = e => {
  if (e.target.closest('#rankMore')) { S.rankAll = !S.rankAll; renderTop(); $('#rankMore').focus(); return; }
  const b = e.target.closest('button[data-k]'); if (b) showRank(+b.dataset.k);
};
function showRank(k) {
  const r = S.showTop ? [...topSet()] : ranked(); if (!r.length) return;
  const fi = r[(k % r.length + r.length) % r.length], f = S.farms[fi];
  if (!wet()) setMode('water');
  select(fi);
  // the depth view stands back, so the column is seen whole beside its neighbours
  flyTo(f.center[0], f.center[1], S.mode === 'depth' ? {zoom: 13.2, pitch: 50, bearing: S.view.bearing} : {zoom: 14.2, pitch: 58, bearing: S.view.bearing}, 1800, f);
}
$('#worst').onclick = () => showRank(0);

/* ---------- the sheet: the title, the flight, then one number and one sentence ---------- */
// the last page asked for wins: with reduced motion the flight can end before the fade to it has (240 ms),
// and two pages would then stay shown
let pageT;
function page(id) {
  const next = $(`#p-${id}`), cur = [...document.querySelectorAll('.page')].find(p => !p.hidden);
  clearTimeout(pageT);
  if (cur === next) { next.classList.remove('out'); return; }
  if (!cur) { next.hidden = false; return; }
  cur.classList.add('out');
  pageT = setTimeout(() => {
    document.querySelectorAll('.page').forEach(p => { if (p !== next) { p.hidden = true; p.classList.remove('out'); } });
    next.classList.add('out'); next.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => { next.classList.remove('out'); schedule(); }));
  }, 240);
}
function renderCount(shown) { $('#count').textContent = fmt(shown); }
function renderLead() {
  if (!S.n) { $('#lead').innerHTML = ''; return; }
  const N = NOUNS[lang], measured = S.farms.filter(f => f.beyond_m3 != null);
  const v = {inside: fmt(S.meta.palms_in_farms ?? S.farms.reduce((n, f) => n + f.palms, 0)), palmsN: N.palms(S.n), farms: fmt(S.farms.length), farmsN: N.farms(S.farms.length)};
  if (!measured.length) { $('#lead').innerHTML = t('leadDry', v); return; }
  const beyond = measured.reduce((s, f) => s + Math.max(0, f.beyond_m3), 0), pools = approx(beyond / CONFIG.pool);
  renderWeek();
  $('#lead').innerHTML = `${t('lead', {...v, measured: fmt(measured.length), need: CONFIG.needPerPalm, beyond: beyond >= 1e6 ? t('million', {v: (beyond / 1e6).toFixed(1)}) : fmt(beyond) + NB + t('m3'),
    pools: fmt(pools), poolsN: N.pools(pools)})} ${t('aboveIncl')}`;
  // first: how concentrated it is, the farms that lose the most and their share of the estimated total, and the way to them
  const top = S.plan;
  $('#whySite').hidden = !top?.example;
  if (top?.example) $('#whySite').textContent = t('prioritize', {id: top.example.id});
  $('#topLine').hidden = $('#showTop').hidden = $('#planResult').hidden = !top;
  if (top) {
    $('#topLine').innerHTML = t(top.n === 1 ? 'compareOne' : 'compare', {n: fmt(top.n), share: top.share});
    $('#planMatch').innerHTML = t(top.count === top.n ? 'sameVisits' : 'equalVisits', {count: `<b>${top.count}</b>`});
    $('#showTop').textContent = S.showTop ? t('showAll') : t(top.n === 1 ? 'showOne' : 'showTop', {n: fmt(top.n)});
  }
}
function renderIntro() {
  const plan = S.plan;
  if (plan) openingResult(lang, plan);
  $('#story').hidden = !plan || !S.trial;
  $('#findOpen').disabled = !S.n;
  $('#exampleFarm').hidden = !plan?.example;
  if (plan?.example) $('#exampleFarm').textContent = t('findExample', {id: plan.example.id});
  const href = `about.html#planner&lang=${lang}&visits=${plan?.n || RULES.top}`;
  for (const id of ['#planOpen', '#farmPlan', '#planLink', '#visitReturn', '#tourPlan', '#nav [data-to="act"]']) $(id).href = href;
}
$('#whySite').onclick = () => {
  if (!S.plan?.example) return;
  setMode('water', true);
  showRank(S.plan.rank - 1);
  setPanel('card', true);
  $('#cardFold').focus({preventScroll: true});
};
/* Show the 10 farms: the depth view, framed on the farms that lose the most, the others stepped back */
$('#showTop').onclick = () => {
  if (S.showTop) { S.showTop = false; remember(); renderLead(); schedule(); return; }
  if (hasSelection()) select(-1);
  S.showTop = true; remember();
  if (S.mode !== 'depth') setMode('depth', true); else { renderLead(); schedule(); }
  const fs = [...topSet()].map(i => S.farms[i]), b = fs.reduce((a, f) => [Math.min(a[0], f.bbox[0]), Math.min(a[1], f.bbox[1]), Math.max(a[2], f.bbox[2]), Math.max(a[3], f.bbox[3])], [180, 90, -180, -90]);
  // the zoom that holds them all in the part of the screen the paper leaves clear, eased back for the tilt
  const W = phone() ? innerWidth : Math.max(320, innerWidth - 2 * ($('#sheet').getBoundingClientRect().width + 48)), H = phone() ? innerHeight * 0.4 : innerHeight * 0.7;
  const fit = new WebMercatorViewport({width: W, height: H}).fitBounds([[b[0], b[1]], [b[2], b[3]]], {padding: 24});
  flyTo((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, {zoom: Math.min(13.4, fit.zoom - 0.3), pitch: CONFIG.depthView.pitch, bearing: CONFIG.depthView.bearing}, reduced ? 0 : 1800);
};

/* ---------- find my farm: by this device's location, by farm number, or by place name ---------- */
let findRequest = 0;
function findMsg(s) { $('#findMsg').hidden = !s; $('#findMsg').textContent = s || ''; }
/* the farm a point is on, or the nearest (by its outline), and how far, in metres */
const distance = m => m < 1000 ? `${fmt(Math.max(10, Math.round(m / 10) * 10))}${NB}${t('m')}` : `${m < 1e5 ? (m / 1000).toFixed(1) : fmt(m / 1000)}${NB}${t('km')}`;
function openFarm(fi, said) {
  const f = S.farms[fi]; S.showTop = false; findMsg('');
  if (said) toast(said);
  if (S.finding) { openLinked(fi, -1, true); return; }
  select(fi);
  flyTo(f.center[0], f.center[1], {zoom: 14.2, pitch: 58, bearing: S.view.bearing}, reduced ? 0 : 1800, f);
}
function goNear(lon, lat, place) {
  const [fi, d] = closestSite(S.farms, lon, lat); if (fi < 0) return;
  const id = S.farms[fi].id;
  openFarm(fi, place ? t('findPlaceHit', {place, id}) : d === 0 ? t('findOn', {id}) : d < 2000 ? t('findNear', {id, d: distance(d)}) : t('findFar', {id, d: distance(d)}));
}
$('#findBtn').onclick = () => {
  const request = ++findRequest;
  if (!navigator.geolocation) { findMsg(t('findNoGeo')); return; }
  findMsg(t('findLooking'));
  navigator.geolocation.getCurrentPosition(p => {
    if (request === findRequest) goNear(p.coords.longitude, p.coords.latitude);
  }, e => {
    if (request === findRequest) findMsg(t(e.code === 1 ? 'findDenied' : 'findNoGeo'));
  }, {enableHighAccuracy: true, timeout: 15000, maximumAge: 60000});
};
$('#findForm').onsubmit = async e => {
  e.preventDefault();
  const q = $('#findQ').value.trim(); if (!q || !S.n) return;
  const request = ++findRequest;
  // a number, in Latin or Arabic digits, with or without the word "farm"
  const num = q.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^(farm|المزرعة|مزرعة)\s*/i, '');
  const point = /^(?:p|palm|نخلة)\s*(\d+)$/i.exec(num);
  if (point) { openPalm(Number(point[1]) - 1); return; }
  if (/^\d+$/.test(num)) {
    const fi = S.farms.findIndex(f => f.id === +num);
    if (fi < 0) findMsg(t('findNone', {q: num, max: S.farms.length})); else openFarm(fi);
    return;
  }
  // a place: OpenStreetMap's place search, kept to the area around the oasis (credited in the sources)
  findMsg(t('findPlace'));
  try {
    const [x0, y0, x1, y1] = S.meta.box, m = 0.15;
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&bounded=1&accept-language=${lang}&viewbox=${x0 - m},${y1 + m},${x1 + m},${y0 - m}&q=${encodeURIComponent(q)}`;
    const hits = await (await fetch(url)).json();
    if (request !== findRequest) return;
    if (!hits.length) { findMsg(t('findPlaceNone', {q})); return; }
    goNear(+hits[0].lon, +hits[0].lat, hits[0].name || hits[0].display_name.split(',')[0]);
  } catch (err) { if (request === findRequest) findMsg(t('findFail')); }
};
// Reuse the map's search form before the flight. No geolocation request until an explicit press.
function showFinder(open) {
  findRequest++;
  S.finding = open;
  $('#opening').hidden = open;
  $('#startFind').hidden = !open;
  $('#sheet').setAttribute('aria-labelledby', open ? 'findTitle' : 'title');
  $('#sheet').scrollTop = 0;
  findMsg('');
  if (open) {
    $('#exampleFarm').before($('#find'));
    $('#findQ').focus({preventScroll: true});
  } else placeSide();
}
$('#findOpen').onclick = () => showFinder(true);
$('#findBack').onclick = () => { showFinder(false); $('#findOpen').focus(); };
$('#exampleFarm').onclick = () => { if (S.plan?.example) openFarm(S.farms.indexOf(S.plan.example)); };

/* ---------- language ---------- */
/* the credits; the palm line names the years of the pictures under the canopy map, from meta.json */
function renderSources() {
  const y = S.meta?.image_years || [], years = !y.length ? null : y[0] === y.at(-1) ? `${y[0]}` : `${y[0]}–${y.at(-1)}`;
  const lines = TX[lang].credits.map((line, i) => i === 0 && !years ? TX[lang].creditsNoYears : line.split('{years}').join(years));
  $('#sources').innerHTML = lines.map(line => `<p>${line.split('{x}').join(CONFIG.exaggeration)}</p>`).join('') + `<p>${t('placeCredit')}</p>`;
  // the footer keeps every source named in one line; the full credits open above it
  $('#creditShort').innerHTML = t('creditShort', {x: CONFIG.exaggeration});
  srcLabel();
}
// where the credits fold to one button, it says only "Sources"
function srcLabel() { $('#srcOpen').textContent = t(!$('#sources').hidden ? 'sourcesClose' : document.documentElement.classList.contains('credits-fold') ? 'sourcesBtn' : 'sourcesOpen'); }
function showSources(on) {
  $('#sources').hidden = !on; $('#srcOpen').setAttribute('aria-expanded', on); renderSources();
}
$('#srcOpen').onclick = () => showSources($('#sources').hidden);
function renderText() {
  const html = document.documentElement;
  html.lang = lang; html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = t(el.dataset.t); });
  document.querySelectorAll('[data-tag]').forEach(el => { el.textContent = TX[lang].tags[el.dataset.tag]; });   // Counted, Estimated, Assumed
  $('#lang').textContent = t('lang'); $('#lang').lang = lang === 'ar' ? 'en' : 'ar';
  $('#compass').setAttribute('aria-label', t('north'));
  $('#close').setAttribute('aria-label', t('close'));
  $('#findQ').placeholder = t('findPh');
  $('#mPalms').title = t('mPalmsKey'); $('#mWater').title = t('mWaterKey'); $('#mDepth').title = t('mDepthKey');
  renderSources();
  $('#hint').textContent = t(coarse ? 'hintTap' : 'hintClick');
  openSum($('#card').classList.contains('open'));
  $('#worst').textContent = t('worst'); $('#modes').setAttribute('aria-label', t('view')); renderTop();
  $('#stop').textContent = t('stop');
  if (S.story) renderStory();
  renderNav(); renderIntro();
  if (noticeKey) notice(noticeKey);
  if (S.stage === 'flight') $('#altitude').textContent = t('alt', {v: altitudeKm()});
  if (S.stage === 'ledger') { renderCount(S.n * S.palmsAlpha); renderLead(); }
  renderLegend();
  if (hasSelection()) { if (outsideSite()) renderPoint(); else renderCard(); fitCard(); }
  schedule();
}
$('#lang').onclick = () => {
  lang = lang === 'en' ? 'ar' : 'en'; renderText(); remember(); requestAnimationFrame(measureBoxes);
  // the paper swaps sides with the language, so move what you are looking at to the side left clear
  const f = S.farms[S.selected];
  if (!S.entered) placeStart();
  else if (outsideSite()) focusPalm(S.palm, S.view.zoom >= 15.2);
  else if (f && !phone()) {
    const here = {zoom: S.view.zoom, pitch: S.view.pitch, bearing: S.view.bearing};
    // up close, keep the person where they were looked at; further out, the farm
    if (S.view.zoom >= 15 && f.spot && f.ground != null) aim(f.spot[0], f.spot[1], f.ground, here, 900);
    else flyTo(f.center[0], f.center[1], here, 900);
  }
};

/* the menu at the top: the map, and the three parts of the about page, in the language you are reading */
function renderNav() {
  $('#nav').setAttribute('aria-label', t('navLabel'));
  document.querySelectorAll('#nav [data-nav]').forEach(a => {
    const k = a.dataset.nav;
    a.textContent = t(k);
    if (a.dataset.to != null) a.href = a.dataset.to ? `about.html#${a.dataset.to}&lang=${lang}` : `about.html#lang=${lang}`;
  });
}

/* ---------- the entrance: from orbit down into Liwa, then the palms come on ---------- */
async function enter() {
  if (S.entered) return; S.entered = true;
  S.stage = 'flight'; renderText(); page('flight');
  document.documentElement.classList.add('entered');
  const [lon, lat] = liwa();
  preloadLand(await flyTo(lon, lat, CONFIG.arrive, 4000));
  const bloom = () => {
    S.stage = 'ledger'; page('ledger'); fade('reticle', 0, 900); renderSide();
    S.bloomR = reduced ? Infinity : 0; S.palmsAlpha = reduced ? 0 : 1;
    ledgerReady();
    if (['water', 'depth'].includes(HASH.get('mode'))) setMode(HASH.get('mode'));
    lightUp();
    if (S.story) { renderStory(); queueStep(); }
  };
  const t0 = performance.now(), wait = () => {
    // the palms come on once the flight is nearly over and every land tile in view has loaded, so they never
    // light over blank ground (or after 30 s, whatever happens: slow 4G needs about 16 s)
    const flown = performance.now() - t0 > (reduced ? 0 : 3300), landed = landLoaded();
    if (flown && (landed || performance.now() - t0 > (reduced ? 2500 : S.story ? 6500 : 30000))) bloom(); else setTimeout(wait, 150);
  };
  wait();
}
$('#enter').onclick = enter;
/* Ask for the land the flight ends on as it sets off, so it is already in the browser's cache when
   deck.gl asks for it at the end of the flight; deck.gl alone would only start on it then. */
function preloadLand(view) {
  const tiles = map.layerManager?.getLayers().find(l => l.id === 'terrain-tiles'), set = tiles?.state.tileset;
  if (!set) return;
  const vp = new WebMercatorViewport({width: innerWidth, height: innerHeight, ...view});
  for (const {x, y, z} of set.getTileIndices({viewport: vp, minZoom: set._minZoom, maxZoom: set._maxZoom, zRange: tiles.props.zRange}))
    for (const url of [CONFIG.terrain, CONFIG.imagery]) fetch(url.replace('{x}', x).replace('{y}', y).replace('{z}', z)).catch(() => {});
}
/* every land tile in view has loaded, at its own detail (not a coarser tile standing in for it) */
function landLoaded() {
  const tiles = map.isInitialized && map.layerManager.getLayers().find(l => l.id === 'terrain-tiles')?.state.tileset?.selectedTiles;
  return !!tiles?.length && tiles.every(tile => tile.isLoaded);
}
/* The palms come on as a wave from the heart of the oasis, and the count is exactly the lights that are
   on: the wave reaches the k-th nearest palm when the count reads k. With reduced motion, they fade in. */
function lightUp() {
  const t0 = performance.now(), dur = reduced ? 600 : 3400;
  const step = now => {
    const u = Math.min(1, (now - t0) / dur);
    if (reduced) { S.palmsAlpha = u; renderCount(S.n); }
    else {
      const e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, k = Math.round(e * S.n);
      S.bloomR = !S.n || k >= S.n ? Infinity : S.ranked[k];
      renderCount(k);
    }
    schedule();
    if (u < 1) requestAnimationFrame(step); else { S.bloomR = Infinity; S.palmsAlpha = 1; renderCount(S.n); schedule(); }
  };
  requestAnimationFrame(step);
}
/* the sheet once you have arrived: the count, the sentence, the hint and the way to the worst farm */
function ledgerReady() {
  $('#sheet').classList.toggle('empty', !S.n);
  if (!S.n) return;
  renderLead(); renderCount(S.bloomR === Infinity ? S.n * S.palmsAlpha : 0);
  $('#hint').hidden = S.hinted;
  renderTop();
}
/* a link to a farm (#farm=63) skips the opening and flies straight to it, label open */
function openLinked(fi, palm = -1, grower = HASH.get('grower') === '1') {
  if (S.finding) showFinder(false);
  S.grower = grower;
  document.documentElement.classList.toggle('grower', grower);
  S.entered = true; S.stage = 'ledger'; S.hinted = true; S.reticle = 0; S.palmsAlpha = 1;
  document.documentElement.classList.add('entered');
  page('ledger'); ledgerReady(); renderCount(S.n); renderSide();
  if (['water', 'depth'].includes(HASH.get('mode'))) setMode(HASH.get('mode'));
  select(fi, palm);
  if (grower) $('#cardFold').focus({preventScroll: true});
  if (fi >= 0 && HASH.get('shape') === '1') {
    setPanel('card', true);
    shapePanel.open = true;
  }
  if (palm >= 0) { focusPalm(palm); return; }
  const f = S.farms[fi];
  flyTo(f.center[0], f.center[1], {zoom: 14.2, pitch: 58, bearing: CONFIG.arrive.bearing}, grower ? 1400 : 4200, f);
}
/* a link to the farms that lose the most (#show=top, from the about page) skips the opening too and lands
   on them in the depth view, the others stepped back, as "Show the 10 farms" does */
function openTop() {
  S.entered = true; S.stage = 'ledger'; S.hinted = true; S.reticle = 0; S.palmsAlpha = 1;
  document.documentElement.classList.add('entered');
  page('ledger'); ledgerReady(); renderCount(S.n); renderSide();
  $('#showTop').onclick();
}
addEventListener('keydown', e => {
  if (S.finding) {
    if (e.key === 'Escape') $('#findBack').click();
    return;
  }
  if (e.target.closest && e.target.closest('input, textarea, select')) return;
  if (S.story) {
    if (e.key === 'Escape') endStory();
    else if (e.key === 'ArrowRight') advanceStory();
    else if (e.key.toLowerCase() === 'p' && !$('#tourPause').hidden) $('#tourPause').click();
    return;
  }
  if (e.key === 'p' || e.key === 'P') { story(); return; }
  if (e.key === 'Enter' && !S.entered && !e.target.closest?.('button, a, summary')) { e.preventDefault(); enter(); }
  else if (e.key === '1') setMode('palms');
  else if (e.key === '2') setMode('water');
  else if (e.key === '3') setMode('depth');
  else if (e.key === 'Escape') { if (!$('#sources').hidden) showSources(false); else select(-1); }
  else if ((e.key === ']' || e.key === '[') && S.stage === 'ledger') showRank(ranked().indexOf(S.selected) + (e.key === ']' ? 1 : -1));
});
addEventListener('resize', () => { measureBoxes(); if (!S.entered) placeStart(); });
$('#card').addEventListener('transitionend', measureBoxes);
new ResizeObserver(measureBoxes).observe($('#card'));

/* A field decision, using the current budget and real farm IDs. Leave the final step open
   so the viewer can print the plan or record a visit. The tour never writes a record. */
const tourTimes = [5200, 6800, 7200, 10600];
function renderStory() {
  const {step, site, paused} = S.story, plan = S.plan, pos = S.trial.site(site);
  const info = {...rankCopy(lang, pos), volume: fmt(site.beyond_m3), depth: fmt(site.depth / 10)};
  const check = inspectionCheck(site, S.cells, oasisMedian(), t);
  const slides = [
    [t('tourStart'), t('tourSites', {palms: fmt(S.n), all: fmt(plan.of), visits: visitCount(lang, plan.n)})],
    [t('tourPlan', {share: plan.share}), t('tourGap', {area: plan.area, need: CONFIG.needPerPalm})],
    [t('tourFarm', info), t('tourCase', info) + ' ' + t(pos.stable ? 'consistent' : 'varying', info)],
    [t('tourDepth', info), t('tourScale')],
    [t('tourField', info), check.text + ' ' + t('tourVerify')]
  ];
  const last = step === slides.length - 1;
  $('#tourTitle').textContent = slides[step][0];
  $('#tourText').textContent = slides[step][1];
  $('#tourStep').textContent = (step + 1) + ' / ' + slides.length;
  $('#tourPause').hidden = last;
  $('#tourPause').textContent = t(paused ? 'tourPlay' : 'tourPause');
  $('#tourNext').disabled = S.stage !== 'ledger';
  $('#tourNext').textContent = t(last ? 'tourExit' : 'tourNext');
  $('#tourPlan').hidden = $('#tourInspect').hidden = !last;
  $('#sheet').scrollTop = 0;
}
function queueStep() {
  const run = S.story;
  clearTimeout(run.timer);
  cancelAnimationFrame(run.frame);
  if (run.paused || S.stage !== 'ledger' || run.step >= tourTimes.length) return;
  // Give each caption its full reading time, even if painting a new map view takes a while.
  run.frame = requestAnimationFrame(() => {
    run.frame = requestAnimationFrame(() => {
      run.timer = setTimeout(advanceStory, tourTimes[run.step]);
    });
  });
}
function advanceStory() {
  if (!S.story || S.stage !== 'ledger') return;
  const run = S.story;
  if (run.step === tourTimes.length) return endStory();
  run.step++;
  renderStory();
  if (run.step === 1) {
    S.showTop = false;
    $('#showTop').click();
  } else if (run.step === 2) {
    setMode('water', true);
    showRank(S.plan.top.indexOf(run.site));
  } else if (run.step === 3) {
    $('#fly').click();
  } else {
    S.risePending = false;
    showRank(S.plan.top.indexOf(run.site));
    if (document.activeElement === $('#tourNext')) $('#tourPlan').focus({preventScroll: true});
  }
  queueStep();
}
function story() {
  if (S.story || !S.plan || !S.trial || S.stage === 'flight') return;
  S.grower = false;
  document.documentElement.classList.remove('grower');
  S.story = {step: 0, site: S.plan.example || S.plan.top[0], paused: false};
  $('#stop').hidden = $('#tour').hidden = false;
  document.documentElement.classList.add('touring');
  if (!S.entered) enter();
  else {
    select(-1); setMode('palms');
    flyTo(...liwa(), CONFIG.arrive, 1700);
    queueStep();
  }
  renderStory(); measureBoxes();
  $('#tourPause').focus({preventScroll: true});
}
function endStory() {
  if (!S.story) return;
  clearTimeout(S.story.timer);
  cancelAnimationFrame(S.story.frame);
  S.story = null;
  document.documentElement.classList.remove('touring');
  $('#stop').hidden = $('#tour').hidden = true;
  renderPanels(); fitCard(); measureBoxes();
  if (S.stage === 'ledger') (S.selected >= 0 ? $('#cardFold') : $('#sheetFold')).focus({preventScroll: true});
}
$('#story').onclick = story;
$('#stop').onclick = endStory;
$('#tourPause').onclick = () => {
  S.story.paused = !S.story.paused;
  renderStory(); queueStep();
};
$('#tourNext').onclick = advanceStory;
$('#tourInspect').onclick = () => {
  const f = S.story.site;
  endStory();
  // The close-up hides the visit form. Return to the site even when the viewer skipped ahead.
  aim(...f.center, f.ground ?? f.rawGround ?? S.liwaH, CONFIG.arrive, 0);
  renderLive(); startVisit();
};
['pointerdown', 'wheel', 'touchstart'].forEach(type => addEventListener(type, e => {
  if (S.story && !e.target.closest?.('#tour,#story,#stop,#lang')) endStory();
}, {capture: true, passive: true}));

/* on phones the farm label sits just above what is left of the sheet, its sources, so they stay on screen */
// a frame later, as the label then moves with it (setting it at once loops the observers)
new ResizeObserver(([e]) => requestAnimationFrame(() => {
  document.documentElement.style.setProperty('--sheet-h', `${Math.ceil(e.target.getBoundingClientRect().height)}px`);
  if (phone() && hasSelection()) fitCard();
  measureBoxes();
})).observe($('#sheet'));
new ResizeObserver(([e]) => requestAnimationFrame(() => {
  document.documentElement.style.setProperty('--foot-h', `${Math.ceil(e.target.getBoundingClientRect().height)}px`);
  if (hasSelection()) fitCard();
  measureBoxes();
})).observe($('#foot'));

/* ---------- this week's water: Open-Meteo's reference evaporation for Liwa, this week's forecast and the
   total for the water map's year (FAO-56 Penman-Monteith, CC BY 4.0); without both the line is not shown ---------- */
async function forecast() {
  const [lon, lat] = liwa(), yr = S.meta?.eta_year || new Date().getFullYear() - 1, at = `latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}`;
  const daily = async url => ((await (await fetch(url)).json()).daily?.et0_fao_evapotranspiration || []).filter(x => typeof x === 'number');
  try {
    const [week, year] = await Promise.all([
      daily(`https://api.open-meteo.com/v1/forecast?${at}&daily=et0_fao_evapotranspiration&forecast_days=7&timezone=Asia%2FDubai`),
      daily(`https://archive-api.open-meteo.com/v1/archive?${at}&start_date=${yr}-01-01&end_date=${yr}-12-31&daily=et0_fao_evapotranspiration&timezone=Asia%2FDubai`)]);
    if (week.length && year.length > 330) {                         // a whole year, or near enough to sum
      S.etoDay = week.reduce((a, b) => a + b, 0) / week.length; S.etoYear = year.reduce((a, b) => a + b, 0) / year.length * 365; S.etoYr = yr;
    }
  } catch (e) { /* offline: the line stays hidden */ }
  renderWeek();
}

/* ---------- start ---------- */
window.twin = {map, S, CONFIG, select, setMode, schedule, flyTo};   // handy in the browser console while you build
placeSide(); renderText();
schedule();
const fontsIn = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1500))]);
Promise.all([loadData(), fontsIn]).then(() => {
  placeStart(); measureBoxes(); forecast();
  const id = HASH.get('farm'), fi = id ? S.farms.findIndex(f => String(f.id) === id) : -1;
  const light = palmTarget(Number(HASH.get('palm')) - 1, S);
  if (light) openLinked(light.farm, light.palm);
  else if (fi >= 0) {
    openLinked(fi);
    if (HASH.get('record') === '1') startVisit();
  }
  else if (HASH.get('show') === 'top' && S.plan) openTop();
  else if (HASH.get('demo') === '1') story();
});
