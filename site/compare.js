/* An instant, keyboard-accessible view of the same farm as the tour. No WebGL
   or remote tiles needed. Local easting/northing in metres, orthographic view
   from the southwest. The two layers share their outline and projection. */
'use strict';

function compareGeometry(farm, palms, cells) {
  const section = checkSection(farm, cells);
  if (!section || palms.length !== farm.palms) return null;
  const [cx, cy] = farm.center, kx = 111320 * Math.cos(cy * Math.PI / 180), ky = 110574;
  const angle = .42, cos = Math.cos(angle), sin = Math.sin(angle), tilt = .68;
  const xy = (lon, lat) => {
    const x = (lon - cx) * kx, y = (lat - cy) * ky;
    return [x * cos - y * sin, -(x * sin + y * cos) * tilt];
  };
  const outline = farm.outline.map(p => xy(...p));
  const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
  const x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
  const scale = Math.min(884 / (x2 - x1), 378 / (y2 - y1));
  const xx = 500 - (x1 + x2) * scale / 2, yy = 354 - (y1 + y2) * scale / 2;
  const screen = ([x,y]) => [xx + x * scale, yy + y * scale];
  const point = (x, y) => screen(xy(x,y));
  const trees = palms.map(([x,y,h]) => [...point(x,y), h * scale]).sort((a,b) => a[1] - b[1]);
  const {x0,y0,dx,dy} = cells;
  const values = cells.farms[farm.id], steps = insideSteps(values.map(row => row[2]));
  const grid = values.map(([i,j,mm], index) => {
    const x = x0 + i * dx, y = y0 + j * dy;
    return {base:[point(x,y), point(x+dx,y), point(x+dx,y+dy), point(x,y+dy)],
      mm, tint:TINTS[steps[index]][1].slice(0,3), z:point(x+dx/2, y+dy/2)[1]};
  }).sort((a,b) => a.z - b.z);
  return {outline:outline.map(screen), point, trees, grid, section, scale, xx, yy, cos, sin, tilt};
}

function drawComparison(geo, palmCanvas, waterCanvas) {
  // Render once. Moving the divider only changes a clip, even on a slow phone.
  const surface = canvas => {
    canvas.width = 2000; canvas.height = 1320;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.lineJoin = 'round';
    return ctx;
  };
  const p = surface(palmCanvas), w = surface(waterCanvas);
  const face = (ctx, points, fill, line, width = 1) => {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.closePath();
    if (fill) {ctx.fillStyle = fill; ctx.fill();}
    if (line) {ctx.lineWidth = width; ctx.strokeStyle = line; ctx.stroke();}
  };
  const rgb = (tint, light) => 'rgb(' + tint.map(c => Math.round(c * light)).join(',') + ')';
  for (const ctx of [p,w]) {
    // The rim distinguishes the inferred farm footprint from the surrounding dunes.
    for (let h = 25; h > 0; h--) {
      face(ctx, geo.outline.map(([x,y]) => [x,y+h]), '#101d24', h % 7 ? '#233c43' : '#496069');
    }
    face(ctx, geo.outline, ctx === p ? '#273932' : '#174857', '#e4eeee', 2.4);
  }

  // Each crown is drawn at its measured position. The silhouette is illustrative.
  for (const [x,y,h] of geo.trees) {
    p.fillStyle = 'rgba(4,15,16,.54)';
    p.beginPath(); p.ellipse(x+h*.36,y+1,h*.68,2.6,.33,0,Math.PI*2); p.fill();
  }
  geo.trees.forEach(([x,y,h], i) => {
    const top = y - h, radius = Math.min(7, 2.6 + h*.22);
    p.fillStyle = '#ceb776'; p.fillRect(x-.78,top,1.56,h);
    for (let j = 0; j < 9; j++) {
      const a = i * 2.4 + j * 2.39996, u = Math.cos(a), v = Math.sin(a) * .76;
      const length = radius * (1 - (j%3)*.095);
      p.beginPath(); p.moveTo(x,top);
      p.quadraticCurveTo(x+u*length*.78,top+v*length*.48-3,x+u*length,top+v*length+1);
      p.strokeStyle = j % 3 === 0 ? '#b38f3b' : j % 3 === 1 ? '#f5cf5f' : '#ffe9a0';
      p.lineWidth = 1.35; p.stroke();
    }
    p.fillStyle = '#fff2b8';
    p.beginPath(); p.arc(x,top-1,1.7,0,Math.PI*2); p.fill();
  });
  // Cell centres must fall in the outline. Column height is proportional to
  // modeled annual ET in mm, not annual gap, irrigation or standing water.
  const max = Math.max(...geo.grid.map(c => c.mm));
  for (const {base,mm,tint} of geo.grid) {
    const roof = base.map(([x,y]) => [x,y-98*mm/max]);
    for (const [a,b,light] of [[0,3,.48],[3,2,.69]]) {
      face(w, [base[a],base[b],roof[b],roof[a]], rgb(tint,light), 'rgba(5,39,53,.48)', .9);
    }
    face(w, roof, rgb(tint,1), 'rgba(14,59,72,.66)', 1.1);
    w.beginPath(); w.moveTo(...roof[0]); w.lineTo(...roof[3]); w.lineTo(...roof[2]);
    w.strokeStyle = 'rgba(244,255,255,.68)'; w.lineWidth = 1; w.stroke();
  }
}

// Relief behind the model, from the same open Terrarium data as the main map.
// One local tile keeps this view usable on a restricted network.
function drawRelief(canvas, farm, geo, tile) {
  const z = 8192, lon = farm.center[0], lat = farm.center[1] * Math.PI / 180;
  const cx = 256 * ((lon+180)/360*z - 5320) - .5;
  const cy = 256 * ((1-Math.asinh(Math.tan(lat))/Math.PI)/2*z - 3554) - .5;
  if (cx < 0 || cx > 255 || cy < 0 || cy > 255) return;
  const src = document.createElement('canvas');
  src.width = src.height = 256;
  const input = src.getContext('2d');
  input.drawImage(tile,0,0);
  const bytes = input.getImageData(0,0,256,256).data;
  const heights = Float32Array.from({length:65536}, (_,i) =>
    bytes[i*4]*256 + bytes[i*4+1] + bytes[i*4+2]/256 - 32768);
  const {cos,sin,xx,yy,scale,tilt} = geo;
  const metres = 40075016 * Math.cos(lat) / (z*256) * scale;
  const sample = (x,y) => {
    const i = Math.floor(x), j = Math.floor(y), k = j*256+i;
    const u = x-i, v = y-j;
    return (1-v)*((1-u)*heights[k]+u*heights[k+1]) + v*((1-u)*heights[k+256]+u*heights[k+257]);
  };
  const W = canvas.width = 1920, H = canvas.height = 1440;
  const ctx = canvas.getContext('2d'), out = ctx.createImageData(W,H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = (i - (W-1000)/2 - xx)/metres, b = (j - (H-660)/2 - yy)/metres/tilt;
    const x = cx + a*cos - b*sin, y = cy + a*sin + b*cos;
    if (Math.min(x,y,254-x,254-y) < 1) continue;
    const h = sample(x,y), slope = sample(x+.6,y+.8)-h;
    const line = Math.abs(h/4-Math.round(h/4));
    const light = Math.max(-10,Math.min(24,slope*4)) + Math.max(0,1-line*18)*22;
    const k = (W*j+i)*4;
    out.data[k] = 27+light*.74; out.data[k+1] = 50+light; out.data[k+2] = 59+light;
    out.data[k+3] = 255;
  }
  ctx.putImageData(out,0,0);
}

// Both the keyboard and the touch control operate the same native range.
// The spatial direction stays fixed when the interface changes language.
function prepareComparison(meta, farms, bin, cells) {
  if (!meta?.eta_year || meta.sample || !farms || !bin || !cells || bin.byteLength !== meta.palms*16) return;
  const farm = inspectionPlan(farms)?.example;
  if (!farm) return;
  const raw = new Float32Array(bin), index = farms.indexOf(farm), palms = [];
  for (let i=0; i<raw.length; i+=4) {
    if (raw[i+3] === index) palms.push([raw[i],raw[i+1],raw[i+2]]);
  }
  const geo = compareGeometry(farm, palms, cells);
  const scene = document.getElementById('comparison');
  if (!geo || document.documentElement.classList.contains('entered')) return;
  drawComparison(geo, scene.querySelector('.crowns'), scene.querySelector('.water'));
  const tile = new Image(), relief = document.querySelector('#survey .terrain');
  const model = scene.querySelector('.model'), sheet = document.getElementById('sheet');
  // Position the terrain behind the panel so its margins never expand the scroll area.
  const place = () => {
    const box = model.getBoundingClientRect();
    if (!box.width) { relief.hidden = true; return; }
    relief.hidden = false;
    Object.assign(relief.style, {left:(box.left-box.width*.46)+'px', top:(box.top-box.height*390/660)+'px',
      width:(box.width*1.92)+'px', height:(box.height*1440/660)+'px'});
  };
  tile.onload = () => {
    if (!document.documentElement.classList.contains('entered')) drawRelief(relief, farm, geo, tile);
  };
  tile.src = 'data/terrarium-13-5320-3554.png';
  const input = scene.querySelector('input'), open = scene.querySelector('figcaption a');
  const label = scene.querySelector('.riseLabel'), [w,s,e,n] = geo.section.box;
  const [cx,cy] = geo.point((w+e)/2,(s+n)/2);
  label.style.setProperty('--x', cx/10+'%');
  label.style.setProperty('--y', (cy-72)/6.6+'%');
  const move = () => {
    const word = words(document.documentElement.lang);
    input.setAttribute('aria-valuetext', word('splitPosition', {left:input.value, right:100-input.value}));
    scene.style.setProperty('--split', input.value + '%');
    label.hidden = Number(input.value) > cx/10 - 10;
    for (const button of scene.querySelectorAll('[data-at]')) button.setAttribute('aria-pressed', String(input.value === button.dataset.at));
  };
  const update = () => {
    const lang = document.documentElement.lang, word = words(lang);
    const info = {id:farm.id, palms:fmt(farm.palms), p:geo.section.p, side:word(geo.section.side), year:meta.eta_year};
    for (const node of scene.querySelectorAll('[data-compare]')) node.textContent = word(node.dataset.compare, info);
    scene.querySelector('#splitField').href = fieldLink(lang, farm.id)+'&example=1';
    input.setAttribute('aria-label', word('splitControl', info));
    scene.querySelector('#splitSummary').innerHTML = word('splitFinding', info);
    scene.querySelector('#splitDetail').textContent = word('splitDetail');
    label.textContent = '+' + info.p + (lang === 'ar' ? '٪' : '%');
    move();
    open.href = document.documentElement.classList.contains('mapPending')
      ? 'about.html#overview&lang='+lang
      : '#lang='+lang+'&farm='+farm.id+'&grower=1&shape=1';
  };
  open.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !window.twin) return;
    event.preventDefault();
    if (!window.twin.S.n) {
      location.assign('about.html#overview&lang='+document.documentElement.lang);
      return;
    }
    window.twin.openExample(index);
  });
  input.addEventListener('input', move);
  scene.querySelectorAll('[data-at]').forEach(btn => btn.onclick = () => {
    input.value = input.value === btn.dataset.at ? input.defaultValue : btn.dataset.at;
    move();
  });
  const size = new ResizeObserver(place);
  size.observe(model);
  size.observe(sheet);
  sheet.addEventListener('scroll',place,{passive:true});
  const watch = new MutationObserver(() => {
    if (document.documentElement.classList.contains('entered')) {
      watch.disconnect();
      size.disconnect();
      sheet.removeEventListener('scroll',place);
      return;
    }
    update();
    place();
  });
  watch.observe(document.documentElement,{attributes:true,attributeFilter:['lang','class']});
  update();
  scene.hidden = false;
  place();
  // One sweep from the detections to the water layer. Stop at the first
  // interaction and respect reduced motion even before the map is ready.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !entry.has('find')) {
    let frame, start;
    const stop = () => cancelAnimationFrame(frame);
    const reveal = now => {
      if (!model.offsetWidth) return;
      start ??= now;
      const u = Math.min(1, (now-start)/1350);
      input.value = Math.round(Number(input.defaultValue) + 47 * (1-u*u*(3-2*u)));
      move();
      if (u < 1) frame = requestAnimationFrame(reveal);
    };
    for (const type of ['pointerdown','focusin','input']) scene.addEventListener(type,stop,{once:true});
    frame = requestAnimationFrame(reveal);
  }
}
