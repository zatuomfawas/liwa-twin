/* Liwa Twin, the about page: what it does (the cover), where the numbers come from, why believe them, what
   to do with them, and what they cannot tell you. Every number is read live from site/data (meta.json,
   farms.json, checks.json) or from the rules in shared.js; every word from TX in shared.js. The address
   keeps the language and the part: #proof&lang=ar. */
'use strict';
const $ = s => document.querySelector(s);
const parts = () => location.hash.slice(1).split('&').filter(Boolean);
const part = () => parts().find(x => !x.includes('='));
const asked = (parts().find(x => x.startsWith('lang=')) || '').slice(5);
const firstLang = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
let lang = ['ar', 'en'].includes(asked) ? asked : firstLang.startsWith('ar') ? 'ar' : 'en';
let t = words(lang);
const D = {meta: null, farms: [], checks: null};
const cm = mm => { const v = mm / 10; return Math.abs(v) >= 10 ? fmt(v) : v.toFixed(1); };
const pct = p => Math.abs(p) < 10 ? Math.abs(p).toFixed(1) : fmt(Math.abs(p));
const signed = p => `<span dir="ltr">${p < 0 ? '−' : p > 0 ? '+' : ''}${pct(p)}%</span>`;   // the sign stays before the figure in Arabic too
const list = xs => new Intl.ListFormat(lang === 'ar' ? 'ar' : 'en', {type: 'conjunction'}).format(xs);
const mapLink = (extra = '') => `index.html#lang=${lang}${extra}`;
const m3 = v => v >= 1e6 ? t('million', {v: (v / 1e6).toFixed(1)}) : fmt(v) + NB + t('m3');
const still = matchMedia('(prefers-reduced-motion: reduce)');

function remember() {
  const p = part();
  history.replaceState(null, '', `#${p ? p + '&' : ''}lang=${lang}`);
}
function years() {
  const y = D.meta?.image_years || [];
  return !y.length ? null : y[0] === y.at(-1) ? `${y[0]}` : `${y[0]}–${y.at(-1)}`;
}
/* the farms that lose the most above need, most first (the same ranking as the map's) */
const ranked = () => D.farms.filter(f => f.beyond_m3 > 0).sort((a, b) => b.beyond_m3 - a.beyond_m3);

function render() {
  t = words(lang);
  const html = document.documentElement, N = NOUNS[lang];
  html.lang = lang; html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('abTitle');
  document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = t(el.dataset.t); });
  $('#lang').textContent = t('lang'); $('#lang').lang = lang === 'ar' ? 'en' : 'ar';
  $('#nav').setAttribute('aria-label', t('navLabel'));
  document.querySelectorAll('#nav [data-nav]').forEach(a => {
    a.textContent = t(a.dataset.nav);
    a.href = a.dataset.to === 'map' ? mapLink() : `#${a.dataset.to}&lang=${lang}`;
  });
  $('#back').textContent = t('backMap'); $('#back').href = mapLink();
  $('#skip').href = `#how&lang=${lang}`;
  $('#go').textContent = t('openMap'); $('#go').href = mapLink();
  $('#hero img').alt = t('abPicAlt');
  $('#picCap').innerHTML = `${t('keyHeight', {n: RULES.depthScale})} ${t('picCredit')}`;   // the picture is our render on EOX imagery: its credit stands beside it
  const need = RULES.needPerPalm, y = years();
  const measured = D.farms.filter(f => f.eta_m3 != null), M = D.meta, share = topShare(D.farms), top = ranked().slice(0, RULES.top);
  const beyondAll = measured.reduce((s, f) => s + Math.max(0, f.beyond_m3 ?? 0), 0);

  // the cover: what is lost, the 10 farms, and that it is an estimate; then the finding drawn
  $('#sub').innerHTML = beyondAll && share ? t('abLead', {beyond: m3(beyondAll), n: fmt(share.n), farmsN: N.farms(share.n), p: share.p, share: `<b>${share.share}%</b>`, need}) : '';
  renderStrip(share, top, beyondAll);

  // the band pictures: what each shows, for a screen reader and in the caption under it
  $('#picHow').alt = t('picHowAlt');
  $('#picProof').alt = t('picProofAlt', {id: PROOF_FARM}); $('#capProof').textContent = t('capProof', {id: PROOF_FARM});
  $('#picAct').alt = t('picActAlt', {n: fmt(RULES.top)}); $('#capAct').textContent = t('capAct', {n: fmt(RULES.top)});

  // the checks, worked out once: the hand counts, ours against WaPOR, the need tried at each value
  const c = D.checks || {}, rows = (c.palms || []).map(x => [x, D.farms.find(f => String(f.id) === String(x.farm))]).filter(([x, f]) => f && x.by_hand > 0);
  const k = rows.length, twin = rows.reduce((s, [, f]) => s + f.palms, 0), hand = rows.reduce((s, [x]) => s + x.by_hand, 0);
  const W = c.water || {}, water = W.ours_mm > 0 && W.wapor_mm > 0 && W.year ? W : null;
  const ck = {k: fmt(k), farmsN: N.farms(k), years: y || '', found: hand ? fmt(Math.round(twin / hand * 100)) : null,
    off: k ? fmt(Math.round(rows.reduce((s, [x, f]) => s + Math.abs(f.palms - x.by_hand) / x.by_hand, 0) / k * 100)) : null,
    r: W.r ?? null, year: W.year ?? '', ours: water ? fmt(W.ours_mm) : null, theirs: water ? fmt(W.wapor_mm) : null};
  const nt = needTest(need);

  // how it works: the key to the three words, then the five steps along the transect
  $('#tagKey').innerHTML = ['C', 'E', 'A'].map(x => `<span>${tag(x)}<span>${TX[lang].tagKeys[x].split('{need}').join(need)}</span></span>`).join('');
  const vals = !M || !D.farms.length ? null : {palms: fmt(M.palms), palmsN: N.palms(M.palms), farms: fmt(D.farms.length), farmsN: N.farms(D.farms.length),
    inFarms: fmt(M.palms_in_farms ?? D.farms.reduce((s, f) => s + f.palms, 0)),
    eta: measured.length ? m3(measured.reduce((s, f) => s + f.eta_m3, 0)) : null, beyond: measured.length ? m3(beyondAll) : null, need};
  // a figure from a howRes line: the value set large, the rest of the line under it
  const res = i => {
    const tpl = TX[lang].howRes[i], key = (tpl.match(/^\{(\w+)\}/) || [])[1];
    return !vals || vals[key] == null ? null : [vals[key], tpl.replace(`{${key}}`, '').trim().replace(/\{(\w+)\}/g, (_, x) => vals[x] ?? '')];
  };
  const figs = [[[res(0), 'C']], [[res(1), 'C']], [[ck.r != null ? [String(ck.r), t('heatFig', {year: ck.year})] : null, 'E']],
    [[res(2), 'E']], [[[`${need}${NB}${t('m3')}`, t('needFig')], 'A'], [res(3), 'E']]];
  // why trust each step: its check, with the real figure, or nothing where the check is not in yet
  const trust = [ck.found && ck.off ? ['C', ck] : null, k ? ['C', {}] : null, ck.r != null ? ['E', ck] : null, water ? ['E', ck] : null,
    nt ? ['A', {n: fmt(RULES.top), farmsN: N.farms(RULES.top), lo: nt.lo, hi: nt.hi, k: fmt(nt.minKept)}] : null];
  const use = {n: fmt(RULES.top), farmsN: N.farms(RULES.top)}, L = TX[lang].flowL;
  $('#steps').innerHTML = TX[lang].flow.map(([name, doing, why, lets], i) => {
    const fs = figs[i].filter(([v]) => v).map(([[v, l], x]) => `<p class="fig"><span class="v">${v}</span><span class="l">${l}</span>${tag(x)}</p>`).join('');
    const tr = trust[i] ? `<div><dt>${L[1]}</dt><dd>${fill(why, trust[i][1])} ${tag(trust[i][0])}</dd></div>` : '';
    return `<li><div class="draw" aria-hidden="true">${DRAW[i]}</div><div class="stxt">
      <h3><span class="k">${fmt(i + 1)}</span>${name}</h3>${fs ? `<div class="figs">${fs}</div>` : ''}
      <dl class="sdl"><div><dt>${L[0]}</dt><dd>${fill(doing, {need})}</dd></div>${tr}<div><dt>${L[2]}</dt><dd>${fill(lets, use)}</dd></div></dl></div></li>`;
  }).join('');
  const methodFill = s => s.split('{years}').join(y || '').split('{need}').join(need).split('{list}').join(needList(need));
  $('#basis').innerHTML = TX[lang].methods.map(([name, what, who]) => `<li><b>${name}</b><span>${methodFill(what)}</span><small>${who}</small></li>`).join('');
  $('#credits').innerHTML = TX[lang].credits.map((line, i) => i === 0 && !y ? TX[lang].creditsNoYears : line.split('{years}').join(y))
    .map(line => `<p>${line.split('{x}').join(RULES.exaggeration)}</p>`).join('') + `<p>${t('placeCredit')}</p>`;
  $('#creditLine').innerHTML = t('creditShort', {x: RULES.exaggeration});   // the data credits stay on screen, as the licences ask

  // proof: three figures, then each check as a takeaway, its chart, one caption and more detail
  let proof = '';
  if (!k) proof += `<p>${t('proofNone')}</p>`;
  else {
    const twice = rows.filter(([x]) => (x.counts || []).length > 1).map(([x]) => x.farm), S3 = TX[lang].proofStats, d = (twin - hand) / hand * 100;
    proof += `<dl class="stats">${[[fmt(k), S3[0], 'C'], [fmt(twice.length), S3[1], 'C'], ...(ck.r != null && W.year ? [[String(ck.r), S3[2].replace('{year}', W.year), 'E']] : [])]
      .map(([v, l, x]) => `<div><dt>${l}${tag(x)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
    const avg = rows.reduce((s, [x, f]) => s + Math.abs(f.palms - x.by_hand) / x.by_hand, 0) / k * 100;
    proof += `<div class="block"><h3>${t('palmsH')}</h3><p class="take">${t('palmsTake', {found: ck.found})}</p><div class="pair">${chart(rows)}${table(rows, d)}</div>
      ${more([t('proofIntro', {k: fmt(k), farmsN: N.farms(k)}), d < 0 && y ? t('proofWhy', {years: y}) : '',
        `${t(d < 0 ? 'proofFewer' : 'proofMore', {twin: fmt(twin), twinN: N.palms(twin), hand: fmt(hand), p: pct(d)})} ${t('checkPalms', {k: fmt(k), farmsN: N.farms(k), p: avg < 10 ? avg.toFixed(1) : fmt(avg)})}`,
        twice.length ? t('proofTwice', {ids: list(twice.map(String))}) : ''])}</div>`;
  }
  if (water) {
    const top = Math.max(W.ours_mm, W.wapor_mm), bar = (cls, name, v) => `<div class="vrow ${cls}"><span>${name}</span><span class="bar"><i style="width:${(v / top * 80).toFixed(1)}%"></i><span>${fmt(v)}${NB}${t('mm')}</span></span></div>`;
    const {high: hc, medium: mc} = RULES.confidence;
    proof += `<div class="block"><h3>${t('waterH')}</h3><p class="take">${t('waterTake', {r: W.r})}</p>
      <figure class="vs"><p class="keys">${t('waterUnit', {year: W.year})}</p>${bar('ours', t('waterOurs'), W.ours_mm)}${bar('theirs', t('waterTheirs'), W.wapor_mm)}<figcaption class="cap">${t('proofWaterNote')}</figcaption></figure>
      ${more([`${t('checkWater', {year: W.year, ours: fmt(W.ours_mm), theirs: fmt(W.wapor_mm)})} ${waterGap(W, t)}`,
        t('confRule', {hHa: hc.ha, hHaN: N.hectares(hc.ha), hP: fmt(hc.palms), mHa: mc.ha, mHaN: N.hectares(mc.ha), mP: fmt(mc.palms)})])}</div>`;
  }
  $('#proofBody').innerHTML = proof;
  renderNeed(need, nt);
  $('#heard').innerHTML = TX[lang].heard.map(([q, who, changed]) => `<li><blockquote><p>${q}</p><footer>${who}</footer></blockquote><p class="changed"><b>${t('changedL')}</b> ${changed}</p></li>`).join('');

  // act: every farm a square, the 10 lit; the 10 in order, each with its share of the water above need; the rule; the what-if
  const topIds = new Set(top.map(f => f.id));
  $('#cells').innerHTML = D.farms.map(f => `<i${topIds.has(f.id) ? ' class="lit"' : ''}></i>`).join('');
  $('#gridCap').textContent = t('gridCap', {all: fmt(D.farms.length), n: fmt(top.length)});
  $('#grid').hidden = !top.length;
  $('#startH').textContent = t('startH', {n: fmt(top.length), farmsN: N.farms(top.length)});
  const most = top.length ? top[0].beyond_m3 : 1;
  $('#topList').innerHTML = top.map(f => {
    const p = f.beyond_m3 / beyondAll * 100;
    return `<li><a class="farm" href="${mapLink(`&farm=${f.id}`)}"><span class="n">${t('farm', {id: f.id})}</span><span class="v">${m3(f.beyond_m3)}</span>
      <span class="sh"><i aria-hidden="true"><b style="width:${(f.beyond_m3 / most * 100).toFixed(1)}%"></b></i><span>${t('shareOf', {p: p < 10 ? p.toFixed(1) : fmt(p)})}</span></span></a></li>`;
  }).join('');
  $('#startBtn').textContent = t('startBtn', {n: fmt(top.length)}); $('#startBtn').href = mapLink('&show=top');
  $('#startBtn').hidden = $('#topList').hidden = !top.length;
  renderWhatIf();
  const med = median(D.farms.map(f => f.depth)), count = {}, keys = ['lookUnsure', 'lookLess', 'lookDense', 'lookSparse'];
  D.farms.forEach(f => { const x = lookKey(f, confidence(f), med, RULES.denseFrom) || 'none'; count[x] = (count[x] || 0) + 1; });
  const n = x => t('lookCount', {n: fmt(count[x] || 0), farmsN: N.farms(count[x] || 0)});
  $('#lookRule').textContent = med == null ? '' : t('lookAbout');
  // each line of the rule, with how many farms it goes to, and that share of all the farms as a bar
  const bar = x => `<dd class="n num">${n(x)}<span class="bar" aria-hidden="true"><i style="width:${((count[x] || 0) / Math.max(1, D.farms.length) * 100).toFixed(1)}%"></i></span></dd>`;
  $('#lookList').innerHTML = med == null ? '' : keys.map(x => `<div><dt>${TX[lang].lookIf[x].split('{med}').join(cm(med)).split('{dense}').join(RULES.denseFrom)}</dt>
    <dd>${t(x)}</dd>${bar(x)}</div>`).join('') + `<div><dd>${t('lookNone')}</dd>${bar('none')}</div>`;

  // limits: the most important first, one line each
  $('#limitList').innerHTML = TX[lang].limitList.map(s => `<li>${s}</li>`).join('');
}

/* a figure's word: Counted, Estimated or Assumed (the same three words on the map) */
const tag = x => `<span class="tag ${x}">${TX[lang].tags[x]}</span>`;
/* {key} in a line from TX, filled from an object */
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, x) => v[x] ?? m);
/* "More detail": the paragraphs behind a takeaway */
const more = ps => { const p = ps.filter(Boolean); return p.length ? `<details class="more"><summary>${t('moreDetail')}</summary>${p.map(x => `<p>${x}</p>`).join('')}</details>` : ''; };
/* the farm in the proof band's picture (tools/about_pictures.mjs frames the same one) */
const PROOF_FARM = 189;

/* The transect, one drawing a step, in the map's colours on its night: 240 x 140, the ground at 112.
   1 palms: peaks over the 3 m line (dashed) are palms; the low one under it is not.
   2 farms: a group of palms gets its outline; two on their own do not make a farm.
   3 heat: the ground in 30 m squares, pale where hot (sand), dark where cool (under the palms).
   4 water lost: each square's water lost to the air, rising from it in the five water tints.
   5 above need: the line of need across the columns; only what stands above it is the water above need. */
const GROUND = '<line class="gr" x1="-400" y1="112.5" x2="640" y2="112.5"/>';
const palm = (x, top, cls = '') => `<line class="stem" x1="${x}" y1="112" x2="${x}" y2="${top}"${cls}/><circle class="palm" cx="${x}" cy="${top}" r="5"${cls}/>`;
const SQ = [[0, 0.85, 0, 2], [30, 0.3, 3, 46], [60, 0.18, 4, 62], [90, 0.24, 3, 52], [120, 0.4, 2, 34], [150, 0.7, 1, 12], [180, 0.85, 0, 3], [210, 0.85, 0, 2]];
const sqs = (fn) => SQ.map(([x, heat, tint, h]) => fn(x, heat, tint, h)).join('');
const DRAW = [
  `<svg viewBox="0 0 240 140" preserveAspectRatio="xMidYMid meet">${GROUND}<line class="thr" x1="-400" y1="76" x2="640" y2="76"/>
    ${palm(42, 46)}${palm(84, 56)}${palm(128, 40)}${palm(170, 52)}${palm(208, 44)}<line class="stem" x1="106" y1="112" x2="106" y2="96"/><circle class="low" cx="106" cy="94" r="4"/></svg>`,
  `<svg viewBox="0 0 240 140" preserveAspectRatio="xMidYMid meet">${GROUND}
    ${[24, 46, 68, 90, 112, 134, 156].map((x, i) => palm(x, [48, 42, 54, 46, 40, 52, 46][i])).join('')}
    <path class="ol" d="M14 112 V122 H166 V112"/>${palm(204, 50, ' opacity=".4"')}${palm(222, 44, ' opacity=".4"')}</svg>`,
  `<svg viewBox="0 0 240 140" preserveAspectRatio="xMidYMid meet">${GROUND}
    <g opacity=".35">${[40, 62, 84, 106, 128].map((x, i) => palm(x, [48, 42, 54, 46, 40][i])).join('')}</g>
    ${sqs((x, heat) => `<rect class="hot" x="${x + 1}" y="114" width="28" height="12" opacity="${heat}"/>`)}</svg>`,
  `<svg viewBox="0 0 240 140" preserveAspectRatio="xMidYMid meet">${GROUND}
    ${sqs((x, heat, tint, h) => `<rect class="t${tint}" x="${x + 1}" y="114" width="28" height="12"/><rect class="t${tint}" x="${x + 6}" y="${110 - h}" width="18" height="${h}" opacity=".9"/>`)}</svg>`,
  `<svg viewBox="0 0 240 140" preserveAspectRatio="xMidYMid meet">${GROUND}
    ${sqs((x, heat, tint, h) => { const need = 28, lo = Math.min(h, need), hi = h - lo;
      return `<rect class="t${tint}" x="${x + 1}" y="114" width="28" height="12"/><rect class="t${tint} below" x="${x + 6}" y="${110 - lo}" width="18" height="${lo}"/>`
        + (hi > 0 ? `<rect class="t${tint}" x="${x + 6}" y="${110 - h}" width="18" height="${hi}"/>` : ''); })}
    <line class="need" x1="-400" y1="82" x2="640" y2="82"/></svg>`];

/* The finding, drawn: the 10 farms that lose the most against the other farms, first as a share of the
   farms, then as a share of the water above need. One slice a farm in the cyan part; in the water bar each
   slice is as wide as that farm's water above need. The water bar's cyan part grows from the farms' share
   to the water's once, as the page opens (reduced motion: it is drawn at its share). */
let grown = false;
function renderStrip(share, top, total) {
  const el = $('#strip'), N = NOUNS[lang];
  el.hidden = !(share && total && top.length);
  if (el.hidden) return;
  const m = share.of - share.n, pf = share.n / share.of * 100, pw = top.reduce((s, f) => s + f.beyond_m3, 0) / total * 100;
  const slices = vs => vs.map(v => `<i style="flex-grow:${v}"></i>`).join('');
  const nums = (a, b) => `<p class="snums num"><span>${t('stripTop', {n: fmt(share.n), farmsN: N.farms(share.n), p: a})}</span><span>${t('stripRest', {m: fmt(m), p: b})}</span></p>`;
  el.innerHTML = `<figcaption class="vh">${t('stripAlt', {n: fmt(share.n), farmsN: N.farms(share.n), pf: share.p, pw: share.share, m: fmt(m), rw: 100 - share.share})}</figcaption>
    <div class="srow" aria-hidden="true"><p class="sl">${t('stripFarms')}</p>
      <div class="sbar"><span class="top" style="--w:${pf.toFixed(2)}%">${slices(top.map(() => 1))}</span><span class="rest"></span></div>${nums(share.p, 100 - share.p)}</div>
    <div class="srow" aria-hidden="true"><p class="sl">${t('stripWater')}</p>
      <div class="sbar water"><span class="top" style="--from:${pf.toFixed(2)}%;--to:${pw.toFixed(2)}%">${slices(top.map(f => f.beyond_m3))}</span><span class="rest"></span></div>${nums(share.share, 100 - share.share)}</div>`;
  if (grown || still.matches) { el.classList.add('grown'); return; }
  grown = true;
  requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => el.classList.add('grown'), 500)));
}

/* Does the ranking depend on the need a palm: at each need tried, our top 10 (at 50 m³) as ten squares in
   order, filled where that farm is still in the top 10; how many stay, and the oasis total above need */
/* The other needs tried, as words: "35, 65, 100, and 140" */
const needList = need => new Intl.ListFormat(lang, {type: 'conjunction'}).format(RULES.needWhatIf.filter(v => v !== need).map(fmt));
function needTest(need) {
  const ifs = RULES.needWhatIf.map(v => needWhatIf(D.farms, v)), base = needWhatIf(D.farms, need);
  if (!base || ifs.some(w => !w)) return null;
  const kept = w => w.top.filter(id => base.top.includes(id)).length;
  return {ifs, base, kept, minKept: Math.min(...ifs.map(kept)), lo: Math.min(...RULES.needWhatIf), hi: Math.max(...RULES.needWhatIf),
    // the lowest need at which the water above need is under half our total: from there on, most of what we show would be needed
    mostly: ifs.find(w => w.need > need && w.total < base.total * RULES.needMostly)};
}
function renderNeed(need, nt) {
  const N = NOUNS[lang], n = RULES.top, el = $('#needBlock');
  el.hidden = !nt;
  if (!nt) { el.innerHTML = ''; return; }
  const {ifs, base, kept, minKept, lo, hi, mostly} = nt, most = n - minKept;
  el.innerHTML = `<h3>${t('needIfQ', {need})}</h3><p class="take">${t('needTake', {lo, hi, k: fmt(minKept), n: fmt(n), farmsN: N.farms(n)})}</p>
    <p class="cap">${t('needKey', {n: fmt(n), farmsN: N.farms(n), need})}</p>
    <div class="need" role="list">${ifs.map(w => `<div class="nrow${w.need === need ? ' ours' : ''}" role="listitem">
      <span class="nl"><span>${t('needRow', {need: fmt(w.need)})}</span>${w.need === need ? `<small>${t('needOurs')}</small>` : ''}</span>
      <span class="sq" aria-hidden="true">${base.top.map(id => `<i${w.top.includes(id) ? '' : ' class="out"'}></i>`).join('')}</span>
      <span class="nk">${t('needKept', {k: fmt(kept(w)), n: fmt(n)})}<small>${t('needTotal', {v: m3(w.total)})}</small></span></div>`).join('')}</div>
    ${mostly ? `<p>${t('needMostly', {need: fmt(mostly.need), v: m3(mostly.total), base: m3(base.total), ours: need})}</p>` : ''}
    ${more([t('needIfLead', {n: fmt(n), farmsN: N.farms(n), list: needList(need)}), most === 0 ? t('needIfSame', {n: fmt(n)}) : t('needIfDiff', {n: fmt(n), k: fmt(most)})])}`;
}

/* The proof, drawn: one row a farm on a shared line from 0, the twin's count (yellow, a palm it found) and
   the count by hand (a ring), the gap between them as a line, the difference at the end. The table beside it
   holds the same numbers. In Arabic the line runs from the right, as the page does. */
function chart(rows) {
  const max = Math.max(...rows.flatMap(([x, f]) => [x.by_hand, f.palms])), step = max > 600 ? 200 : 100, top = Math.ceil(max / step) * step;
  const at = v => (v / top * 100).toFixed(2) + '%';
  const sorted = [...rows].sort((a, b) => b[0].by_hand - a[0].by_hand);
  const row = ([x, f]) => {
    const lo = Math.min(f.palms, x.by_hand), hi = Math.max(f.palms, x.by_hand), p = (f.palms - x.by_hand) / x.by_hand * 100;
    const label = `${t('farm', {id: f.id})}: ${t('colTwin')} ${fmt(f.palms)}, ${t('colHand')} ${fmt(x.by_hand)}`;
    return `<a class="row" href="${mapLink(`&farm=${f.id}`)}" aria-label="${label}"><span class="name">${t('farm', {id: f.id})}</span>
      <span class="track" aria-hidden="true"><span class="gap" style="inset-inline-start:${at(lo)};width:calc(${at(hi)} - ${at(lo)})"></span>
        <span class="m twin" style="inset-inline-start:${at(f.palms)}"></span><span class="m hand" style="inset-inline-start:${at(x.by_hand)}"></span>
        <span class="v" style="inset-inline-start:${at(x.by_hand)}">${fmt(x.by_hand)}</span>${Math.abs(f.palms - x.by_hand) / top > .08 ? `<span class="v" style="inset-inline-start:${at(f.palms)}">${fmt(f.palms)}</span>` : ''}</span>
      <span class="diff" aria-hidden="true">${signed(p)}</span></a>`;
  };
  const ticks = Array.from({length: top / step + 1}, (_, i) => i * step);
  return `<figure class="chart"><p class="keys"><span><i class="dot" aria-hidden="true"></i>${t('colTwin')}</span><span><i class="dot hand" aria-hidden="true"></i>${t('colHand')}</span></p>
    <div class="rows">${sorted.map(row).join('')}</div>
    <div class="axis" aria-hidden="true"><span class="ticks">${ticks.map(v => `<span style="inset-inline-start:${at(v)}">${fmt(v)}</span>`).join('')}</span></div>
    <p class="axis-unit">${t('chartUnit')}</p><figcaption class="cap">${t('chartCap')}</figcaption></figure>`;
}
function table(rows, d) {
  const twin = rows.reduce((s, [, f]) => s + f.palms, 0), hand = rows.reduce((s, [x]) => s + x.by_hand, 0), k = rows.length, N = NOUNS[lang];
  return `<table class="num"><caption class="vh">${t('chartCap')}</caption><thead><tr><th scope="col">${t('colFarm')}</th><th scope="col">${t('colTwin')}</th><th scope="col">${t('colHand')}</th><th scope="col">${t('colDiff')}</th><th scope="col">${t('colPic')}</th></tr></thead><tbody>`
    + rows.map(([x, f]) => `<tr><td><a href="${mapLink(`&farm=${f.id}`)}">${t('farm', {id: f.id})}</a></td><td>${fmt(f.palms)}</td><td>${fmt(x.by_hand)}</td><td>${signed((f.palms - x.by_hand) / x.by_hand * 100)}</td><td>${pictureDate(x.picture, lang)}</td></tr>`).join('')
    + `</tbody><tfoot><tr><td>${t('total', {k: fmt(k), farmsN: N.farms(k)})}</td><td>${fmt(twin)}</td><td>${fmt(hand)}</td><td>${signed(d)}</td><td></td></tr></tfoot></table>`;
}

function renderWhatIf() {
  const N = NOUNS[lang], [lo, hi, step, start] = RULES.cuts, r = $('#cut');
  if (!r.dataset.ready) { Object.assign(r, {min: lo, max: hi, step, value: start}); r.dataset.ready = '1'; r.oninput = renderWhatIf; }
  const x = +r.value, w = whatIf(D.farms, x);
  $('#whatif').hidden = !w.n;
  r.setAttribute('aria-label', t('whatIfAria')); r.setAttribute('aria-valuetext', `${x}%`);
  $('#cutL').innerHTML = t('abWhatIf', {x});
  $('#cutSaved').innerHTML = t('whatIfSaved', {v: w.saved >= 1e6 ? t('million', {v: (w.saved / 1e6).toFixed(1)}) : fmt(w.saved) + NB + t('m3'),
    pools: fmt(w.pools), poolsN: N.pools(w.pools)});
  $('#cutConf').textContent = t('whatIfConf', {h: w.share[2], m: w.share[1], l: w.share[0]});
  $('#oman').textContent = t('oman');
}

/* the part you are reading is marked in the menu at the top */
const spy = new IntersectionObserver(es => {
  for (const e of es) if (e.isIntersecting) document.querySelectorAll('#nav [data-to]').forEach(a => a.setAttribute('aria-current', String(a.dataset.to === e.target.id)));
}, {rootMargin: '-35% 0px -60% 0px'});
['hero', 'how', 'proof', 'act', 'limits'].forEach(id => spy.observe(document.getElementById(id)));

function jump(smooth) {
  const p = part(), el = p && document.getElementById(p);
  if (!el) return;
  if (el.tagName === 'DETAILS') el.open = true;                    // #sources opens the sources and methods
  el.scrollIntoView({block: 'start', behavior: smooth === true && !still.matches ? 'smooth' : 'instant'});
}
/* a link to a part of this page glides there and the address keeps the part; it never jumps */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  history.pushState(null, '', a.getAttribute('href'));
  jump(true);
  if (a.id === 'skip') $('#howH').focus({preventScroll: true});   // the keyboard carries on from the first part
});

/* the top row: clear over the picture, a solid night bar once the picture has gone by, its yellow line as
   far along as you are down the page; on a phone it steps out of the way while you read down and comes back
   as soon as you scroll up */
let lastY = scrollY, queued = false;
function bar() {
  queued = false;
  const top = $('#top'), y = scrollY, h = $('#hero').offsetHeight - top.offsetHeight, end = document.documentElement.scrollHeight - innerHeight;
  top.classList.toggle('solid', y > h);
  top.style.setProperty('--p', end > 0 ? Math.min(1, Math.max(0, y / end)).toFixed(4) : 0);
  // each band's picture drifts a few pixels against the page as it passes (not with reduced motion)
  if (!still.matches) {
    const imgs = [...document.querySelectorAll('.bhead>img')], rs = imgs.map(img => img.parentElement.getBoundingClientRect());   // read all, then write
    imgs.forEach((img, i) => { const r = rs[i];
      if (r.bottom > 0 && r.top < innerHeight) img.style.setProperty('--py', `${Math.max(-16, Math.min(16, (r.top + r.height / 2 - innerHeight / 2) * -0.05)).toFixed(1)}px`); });
  }
  if (Math.abs(y - lastY) < 6) return;
  const phone = matchMedia('(max-width:760px)').matches;
  top.classList.toggle('away', phone && y > h && y > lastY && !top.contains(document.activeElement));
  lastY = y;
}
const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(bar); } };
addEventListener('scroll', onScroll, {passive: true}); addEventListener('resize', onScroll); bar();
$('#top').addEventListener('focusin', () => $('#top').classList.remove('away'));   // a keyboard brings it back
$('#lang').onclick = () => { lang = lang === 'en' ? 'ar' : 'en'; render(); remember(); };
addEventListener('hashchange', () => jump(true));

(async () => {
  const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const [meta, farms, checks] = await Promise.all([get('data/meta.json'), get('data/farms.json'), get('data/checks.json')]);
  Object.assign(D, {meta, farms: farms || [], checks});
  D.farms.forEach(f => { f.depth = depthMmOf(f); });
  render(); remember(); jump();
})();
render();
