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
  const need = RULES.needPerPalm, y = years(), lo = Math.min(...RULES.needWhatIf), hi = Math.max(...RULES.needWhatIf);
  const measured = D.farms.filter(f => f.eta_m3 != null), M = D.meta, share = topShare(D.farms), top = ranked().slice(0, RULES.top);
  const beyondAll = measured.reduce((s, f) => s + Math.max(0, f.beyond_m3 ?? 0), 0);

  // the cover: what is lost, the 10 farms, and that it is an estimate; then the finding drawn
  $('#sub').innerHTML = beyondAll && share ? t('abLead', {beyond: `<b>${m3(beyondAll)}</b>`, n: fmt(share.n), farmsN: N.farms(share.n), p: share.p, share: share.share}) : '';
  renderStrip(share, top, beyondAll);

  // how it works: each step, with what it gave on this oasis (only once the data is in, and only what the data says)
  const big = v => String(v).replace(/[\d.,]+/, d => `<span class="v num">${d}</span>`);
  const vals = !M || !D.farms.length ? null : {palms: fmt(M.palms), palmsN: N.palms(M.palms), farms: fmt(D.farms.length), farmsN: N.farms(D.farms.length),
    inFarms: fmt(M.palms_in_farms ?? D.farms.reduce((s, f) => s + f.palms, 0)),
    eta: measured.length ? m3(measured.reduce((s, f) => s + f.eta_m3, 0)) : null, beyond: measured.length ? m3(beyondAll) : null};
  const res = !vals ? [] : TX[lang].howRes.map(tpl => {
    const key = (tpl.match(/^\{(\w+)\}/) || [])[1];
    if (!key || vals[key] == null) return null;
    return {fig: big(vals[key]), lab: tpl.replace(`{${key}}`, '').trim().replace(/\{(\w+)\}/g, (_, k) => vals[k] ?? '')};
  });
  $('#howSteps').innerHTML = TX[lang].how.map((s, i) => {
    const [, name, rest] = s.split('{need}').join(need).match(/^<b>(.*?)\.?<\/b>\s*(.*)$/s);
    return `<li><h3>${name}</h3><p>${rest}</p>${res[i] ? `<p class="res"><span class="fig">${res[i].fig}</span><span class="lab">${res[i].lab}</span></p>` : ''}</li>`;
  }).join('');
  const fill = s => s.split('{years}').join(y || '').split('{need}').join(need).split('{lo}').join(lo).split('{hi}').join(hi);
  $('#basis').innerHTML = TX[lang].methods.map(([name, what, who]) => `<li><b>${name}</b><span>${fill(what)}</span><small>${who}</small></li>`).join('');
  $('#credits').innerHTML = TX[lang].credits.map((line, i) => i === 0 && !y ? TX[lang].creditsNoYears : line.split('{years}').join(y))
    .map(line => `<p>${line.split('{x}').join(RULES.exaggeration)}</p>`).join('') + `<p>${t('placeCredit')}</p>`;
  $('#creditLine').innerHTML = t('creditShort', {x: RULES.exaggeration});   // the data credits stay on screen, as the licences ask

  // proof: the hand counts against the twin and why they differ, the water against WaPOR, the confidence rule
  const c = D.checks || {}, rows = (c.palms || []).map(x => [x, D.farms.find(f => String(f.id) === String(x.farm))]).filter(([x, f]) => f && x.by_hand > 0);
  let proof = '';
  if (!rows.length) proof += `<p>${t('proofNone')}</p>`;
  else {
    const k = rows.length, twice = rows.filter(([x]) => (x.counts || []).length > 1).map(([x]) => x.farm);
    const S3 = TX[lang].proofStats, r = c.water?.r;
    proof += `<dl class="stats">${[[fmt(k), S3[0]], [fmt(twice.length), S3[1]], ...(r != null && c.water?.year ? [[String(r), S3[2].replace('{year}', c.water.year)]] : [])]
      .map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
    proof += `<h3>${t('palmsH')}</h3><p>${t('proofIntro', {k: fmt(k), farmsN: N.farms(k)})}</p>`;
    const twin = rows.reduce((s, [, f]) => s + f.palms, 0), hand = rows.reduce((s, [x]) => s + x.by_hand, 0), d = (twin - hand) / hand * 100;
    proof += chart(rows, d, twice);
    if (d < 0 && y) proof += `<p id="why">${t('proofWhy', {years: y})}</p>`;
    const avg = rows.reduce((s, [x, f]) => s + Math.abs(f.palms - x.by_hand) / x.by_hand, 0) / k * 100;
    proof += `<p>${t(d < 0 ? 'proofFewer' : 'proofMore', {twin: fmt(twin), twinN: N.palms(twin), hand: fmt(hand), p: pct(d)})} ${t('checkPalms', {k: fmt(k), farmsN: N.farms(k), p: avg < 10 ? avg.toFixed(1) : fmt(avg)})}</p>`;
    if (twice.length) proof += `<p class="cap">${t('proofTwice', {ids: list(twice.map(String))})}</p>`;
  }
  if (c.water?.ours_mm > 0 && c.water?.wapor_mm > 0 && c.water?.year)
    proof += `<h3>${t('waterH')}</h3><p>${t('checkWater', {year: c.water.year, ours: fmt(c.water.ours_mm), theirs: fmt(c.water.wapor_mm)})} ${waterGap(c.water, t)}</p><p>${t('proofWaterNote')}</p>`;
  const {high: hc, medium: mc} = RULES.confidence;
  proof += `<p>${t('confRule', {hHa: hc.ha, hHaN: N.hectares(hc.ha), hP: fmt(hc.palms), mHa: mc.ha, mHaN: N.hectares(mc.ha), mP: fmt(mc.palms)})}</p>`;
  $('#proofBody').innerHTML = proof;
  renderNeed(need, lo, hi);
  $('#heard').innerHTML = TX[lang].heard.map(([q, who, changed]) => `<li><blockquote><p>${q}</p><footer>${who}</footer></blockquote><p class="changed"><b>${t('changedL')}</b> ${changed}</p></li>`).join('');

  // act: the 10 farms to start with, each opening on the map; the rule; the what-if
  $('#startH').textContent = t('startH', {n: fmt(top.length), farmsN: N.farms(top.length)});
  $('#topList').innerHTML = top.map(f => `<li><a href="${mapLink(`&farm=${f.id}`)}"><span class="n">${t('farm', {id: f.id})}</span><span class="v">${m3(f.beyond_m3)}</span></a></li>`).join('');
  $('#startBtn').textContent = t('startBtn', {n: fmt(top.length)}); $('#startBtn').href = mapLink('&show=top');
  $('#startBtn').hidden = $('#topList').hidden = !top.length;
  renderWhatIf();
  const med = median(D.farms.map(f => f.depth)), count = {}, keys = ['lookUnsure', 'lookLess', 'lookDense', 'lookSparse'];
  D.farms.forEach(f => { const k = lookKey(f, confidence(f), med, RULES.denseFrom) || 'none'; count[k] = (count[k] || 0) + 1; });
  const n = k => t('lookCount', {n: fmt(count[k] || 0), farmsN: N.farms(count[k] || 0)});
  $('#lookRule').textContent = med == null ? '' : t('lookAbout');
  // each line of the rule, with how many farms it goes to, and that share of all the farms as a bar
  const bar = k => `<dd class="n num">${n(k)}<span class="bar" aria-hidden="true"><i style="width:${((count[k] || 0) / Math.max(1, D.farms.length) * 100).toFixed(1)}%"></i></span></dd>`;
  $('#lookList').innerHTML = med == null ? '' : keys.map(k => `<div><dt>${TX[lang].lookIf[k].split('{med}').join(cm(med)).split('{dense}').join(RULES.denseFrom)}</dt>
    <dd>${t(k)}</dd>${bar(k)}</div>`).join('') + `<div><dd>${t('lookNone')}</dd>${bar('none')}</div>`;

  // limits: the most important first, one line each
  $('#limitList').innerHTML = TX[lang].limitList.map(s => `<li>${s}</li>`).join('');
}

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
function renderNeed(need, lo, hi) {
  const N = NOUNS[lang], ifs = RULES.needWhatIf.map(v => needWhatIf(D.farms, v)), base = needWhatIf(D.farms, need), n = RULES.top;
  $('#needQ').innerHTML = t('needIfQ', {need});
  if (!base || ifs.some(w => !w)) { $('#needIf').innerHTML = ''; return; }
  const kept = w => w.top.filter(id => base.top.includes(id)).length, most = Math.max(...ifs.map(w => n - kept(w)));
  $('#needIf').innerHTML = `<p>${t('needIfLead', {n: fmt(n), farmsN: N.farms(n), lo, hi})}</p>
    <div class="need" role="list">${ifs.map(w => `<div class="nrow${w.need === need ? ' ours' : ''}" role="listitem">
      <span class="nl"><span>${t('needRow', {need: fmt(w.need)})}</span>${w.need === need ? `<small>${t('needOurs')}</small>` : ''}</span>
      <span class="sq" aria-hidden="true">${base.top.map(id => `<i${w.top.includes(id) ? '' : ' class="out"'}></i>`).join('')}</span>
      <span class="nk">${t('needKept', {k: fmt(kept(w)), n: fmt(n)})}<small>${t('needTotal', {v: m3(w.total)})}</small></span></div>`).join('')}</div>
    <p class="cap">${t('needKey', {n: fmt(n), farmsN: N.farms(n), need})}</p>
    <p>${most === 0 ? t('needIfSame', {n: fmt(n)}) : t('needIfDiff', {n: fmt(n), k: fmt(most)})}</p>`;
}

/* The proof, drawn: one row a farm, the twin's count (yellow, a palm it found) and the count by hand (a
   ring) on one scale from 0, the gap between them as a line, the difference at the end. The table below it
   holds the same numbers. In Arabic the scale runs from the right, as the page does. */
function chart(rows, d, twice) {
  const max = Math.max(...rows.flatMap(([x, f]) => [x.by_hand, f.palms])), step = max > 600 ? 200 : 100, top = Math.ceil(max / step) * step;
  const at = v => (v / top * 100).toFixed(2) + '%', k = rows.length, N = NOUNS[lang];
  const sorted = [...rows].sort((a, b) => b[0].by_hand - a[0].by_hand);
  const twin = rows.reduce((s, [, f]) => s + f.palms, 0), hand = rows.reduce((s, [x]) => s + x.by_hand, 0);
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
  return `<figure class="chart"><figcaption>${t('chartCap')}</figcaption>
    <p class="keys"><span><i class="dot" aria-hidden="true"></i>${t('colTwin')}</span><span><i class="dot hand" aria-hidden="true"></i>${t('colHand')}</span></p>
    <div class="rows">${sorted.map(row).join('')}</div>
    <div class="axis" aria-hidden="true"><span class="ticks">${ticks.map(v => `<span style="inset-inline-start:${at(v)}">${fmt(v)}</span>`).join('')}</span></div>
    <p class="axis-unit">${t('chartUnit')}</p>
    <details class="numbers"><summary>${t('tableShow')}</summary><table class="num"><thead><tr><th scope="col">${t('colFarm')}</th><th scope="col">${t('colTwin')}</th><th scope="col">${t('colHand')}</th><th scope="col">${t('colDiff')}</th><th scope="col">${t('colPic')}</th></tr></thead><tbody>`
    + rows.map(([x, f]) => `<tr><td><a href="${mapLink(`&farm=${f.id}`)}">${t('farm', {id: f.id})}</a></td><td>${fmt(f.palms)}</td><td>${fmt(x.by_hand)}</td><td>${signed((f.palms - x.by_hand) / x.by_hand * 100)}</td><td>${pictureDate(x.picture, lang)}</td></tr>`).join('')
    + `</tbody><tfoot><tr><td>${t('total', {k: fmt(k), farmsN: N.farms(k)})}</td><td>${fmt(twin)}</td><td>${fmt(hand)}</td><td>${signed(d)}</td><td></td></tr></tfoot></table></details></figure>`;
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
