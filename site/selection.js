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
function closestSite(farms, lon, lat, edgeOnly = false) {
  const kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110574;
  let best = -1, minSq = Infinity;
  for (let i = 0; i < farms.length; i++) {
    const f = farms[i], [west, south, east, north] = f.bbox;
    if (!edgeOnly && insideFarm(f, lon, lat)) return [i, 0];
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

// An accuracy circle must clear both the mapped outline and the suggested zone.
// The marker is a position check, never a route or a claim about property ownership.
function fieldPosition(farm, section, {longitude:lon,latitude:lat,accuracy}) {
  if (![lon,lat,accuracy].every(Number.isFinite) || Math.abs(lat)>90 || Math.abs(lon)>180 || accuracy<0) return 'fieldDenied';
  const inside = insideFarm(farm,lon,lat);
  const [,distance] = closestSite([farm],lon,lat,true);
  if (distance <= accuracy) return 'fieldUncertain';
  if (!inside) return 'fieldOutside';
  if (!section) return 'fieldInPlot';
  const [w,s,e,n] = section.box;
  // The outline is already clear. Only the nearest edge of the quarter matters.
  const dx = Math.min(lon-w,e-lon) * 111320 * Math.cos(lat*Math.PI/180);
  const dy = Math.min(lat-s,n-lat) * 110574;
  if (dx >= 0 && dy >= 0) return Math.min(dx,dy) <= accuracy ? 'fieldUncertain' : 'fieldInside';
  return Math.hypot(Math.min(0,dx),Math.min(0,dy)) <= accuracy ? 'fieldUncertain' : 'fieldElse';
}

function localDigits(query) {
  return query.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g,'.').replace(/،/g,',')
    .replace(/[\u061c\u200e\u200f]/g,'').trim();
}

function mapIdentifier(query) {
  const q = localDigits(query);
  const palm = /^(p|palm|نخلة)\s*[-#]?\s*(\d+)$/i.exec(q);
  if (palm) return {palm:+palm[2]};
  const farm = /^(?:(?:farm|المزرعة|مزرعة)\s*)?(?:(?:no\.?|رقم)\s*)?#?\s*(\d+)$/i.exec(q);
  return farm ? {farm:+farm[1]} : null;
}

// Only place names should reach the geocoder. Reject pasted URLs, unsupported
// coordinate formats and malformed decimal pairs here, before network fallback.
function coordinatePair(query) {
  const q = localDigits(query);
  const match = /^([+-]?\d+(?:\.\d+)?)\s*°?\s*([NS])?(?:\s*,\s*|\s+)([+-]?\d+(?:\.\d+)?)\s*°?\s*([EW])?$/i.exec(q);
  if (!match) {
    const privateInput = /[:/@#°′″=]|\d\.\d|\d\s*[,;]\s*\d|^\s*[+-]?\d+\s+[+-]?\d+|^www\.|^maps\./i.test(q)
      || (/^[+\-\d.,\s]+$/.test(q) && !/^\d+$/.test(q));
    return privateInput ? {invalid:true} : null;
  }
  if (Math.abs(+match[1])>90 || Math.abs(+match[3])>180 ||
      (match[2] && +match[1]<0) || (match[4] && +match[3]<0)) return {invalid:true};
  return {lat:+match[1] * (/s/i.test(match[2]) ? -1 : 1), lon:+match[3] * (/w/i.test(match[4]) ? -1 : 1)};
}
