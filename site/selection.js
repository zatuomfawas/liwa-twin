/* Map picks use zero-based array indices. Visible IDs are one-based.
   A palm outside a mapped site must never inherit a nearby farm's measurements. */
'use strict';

function indexPalmContext(data, assignment, year) {
  const byPalm = new Map();
  if (data?.palms !== assignment.length || !Array.isArray(data.groups) ||
      !Number.isInteger(data.minimum) || data.minimum < 1) return byPalm;
  for (const group of data.groups) {
    if (!Array.isArray(group) || !group.length || group.length >= data.minimum) return new Map();
    const members = [];
    for (const pair of group) {
      if (!Array.isArray(pair)) return new Map();
      const [index, mm] = pair;
      if (!Number.isInteger(index) || assignment[index] !== -1 || byPalm.has(index)) return new Map();
      members.push(index);
      byPalm.set(index, {members, minimum: data.minimum,
        mm: year && year === data.year && Number.isFinite(mm) && mm >= 0 && mm <= 5000 ? mm : null});
    }
  }
  return byPalm;
}

function palmTarget(index, state) {
  if (!Number.isInteger(index) || index < 0 || index >= state.n) return null;
  const farm = state.farm[index];
  return {palm: index, farm: state.farms[farm] ? farm : -1};
}

function mapTarget(info, state) {
  const id = info?.layer?.id;
  if (!id) return null;
  if (id === 'palms') return palmTarget(info.index, state);
  // Mesh indices refer to the current camera's subset, not the complete binary.
  if (id === 'palms-3d' || id === 'palms-3d-crowns') {
    return palmTarget(info.object ?? state.near[info.index], state);
  }
  if (id.startsWith('farm-inside')) return state.farms[state.selected] ? {farm: state.selected, palm: -1} : null;
  if (/^farm-(water|lines|depth)(-|$)/.test(id) && state.farms[info.index]) {
    return {farm: info.index, palm: -1};
  }
  return null;
}

function insideFarm(f, lon, lat) {
  const [x0, y0, x1, y1] = f.bbox;
  if (lon < x0 || lon > x1 || lat < y0 || lat > y1) return false;
  let inside = false; const r = f.outline;
  for (let a = 0, b = r.length - 1; a < r.length; b = a++) {
    if ((r[a][1] > lat) !== (r[b][1] > lat) && lon < (r[b][0] - r[a][0]) * (lat - r[a][1]) / (r[b][1] - r[a][1]) + r[a][0]) inside = !inside;
  }
  return inside;
}

// Distance in local metres to the nearest point on an edge, including long straight edges.
function closestSite(farms, lon, lat) {
  const kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110574;
  let best = -1, minSq = Infinity;
  for (let i = 0; i < farms.length; i++) {
    const f = farms[i], [west, south, east, north] = f.bbox;
    if (insideFarm(f, lon, lat)) return [i, 0];
    const dx = Math.max(west - lon, 0, lon - east) * kx, dy = Math.max(south - lat, 0, lat - north) * ky;
    if (dx * dx + dy * dy >= minSq) continue;
    let [x, y] = f.outline.at(-1);
    let a = (x - lon) * kx, b = (y - lat) * ky;
    for (const [lng, phi] of f.outline) {
      const c = (lng - lon) * kx, d = (phi - lat) * ky, u = c - a, v = d - b;
      const lengthSq = u * u + v * v;
      const t = lengthSq ? Math.min(1, Math.max(0, -(a * u + b * v) / lengthSq)) : 0;
      const distSq = (a + t * u) ** 2 + (b + t * v) ** 2;
      if (distSq < minSq) { minSq = distSq; best = i; }
      a = c; b = d;
    }
  }
  return [best, Math.sqrt(minSq)];
}

// Fit the plan view to all pieces of a divided grove. Keep the same frame
// while switching between the pieces so the grower can compare the outlines.
function shapeFrame(f, farms) {
  const family = f.parent ? farms.filter(g => g.parent === f.parent) : [f];
  const west = Math.min(...family.map(g => g.bbox[0])), south = Math.min(...family.map(g => g.bbox[1]));
  const east = Math.max(...family.map(g => g.bbox[2])), north = Math.max(...family.map(g => g.bbox[3]));
  const lon = (west + east) / 2, lat = (north + south) / 2;
  const kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110574;
  const scale = Math.min(254 / ((east - west) * kx), 122 / ((north - south) * ky));
  const project = (x, y) => [160 + (x - lon) * kx * scale, 86 + (lat - y) * ky * scale];
  const neighbors = farms.filter(g => {
    const [w, s, e, n] = g.bbox;
    const [x, y] = project(w, n), [x1, y1] = project(e, s);
    return x < 320 && x1 > 0 && y < 166 && y1 > 0;
  });
  const metres = [500, 200, 100, 50, 20, 10, 5, 1].find(v => v * scale <= 70) || 1;
  return {family, project, neighbors, metres, scale};
}
