/* Liwa Twin, the about page: how the twin is made, the proof, what testers said, what to do, the sources.
   Every number is read live from site/data (meta.json, farms.json, checks.json) or from the rules in
   shared.js; every word from TX in shared.js. The address keeps the language and the part: #proof&lang=ar. */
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

function remember() {
  const p = part();
  history.replaceState(null, '', `#${p ? p + '&' : ''}lang=${lang}`);
}
function years() {
  const y = D.meta?.image_years || [];
  return !y.length ? null : y[0] === y.at(-1) ? `${y[0]}` : `${y[0]}–${y.at(-1)}`;
}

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
  $('#go').textContent = t('openMap'); $('#go').href = mapLink();
  $('#hero img').alt = t('abPicAlt'); $('#picCap').innerHTML = `${t('keyHeight', {n: RULES.depthScale})} ${t('picCredit')}`;   // the picture is our render on EOX imagery: its credit stands beside it
  const need = RULES.needPerPalm, y = years();

  // how it works, and its limits
  // each step, with what it gave on this oasis (only once the data is in, and only what the data says)
  const m3 = v => v >= 1e6 ? t('million', {v: (v / 1e6).toFixed(1)}) : fmt(v) + NB + t('m3');
  const measured = D.farms.filter(f => f.eta_m3 != null), M = D.meta;
  // a figure set large: its number big, its unit after it in the line's own size
  const big = v => String(v).replace(/[\d.,]+/, d => `<span class="v num">${d}</span>`);
  const vals = !M || !D.farms.length ? null : {palms: fmt(M.palms), palmsN: N.palms(M.palms), farms: fmt(D.farms.length), farmsN: N.farms(D.farms.length),
    inFarms: fmt(M.palms_in_farms ?? D.farms.reduce((s, f) => s + f.palms, 0)),
    eta: measured.length ? m3(measured.reduce((s, f) => s + f.eta_m3, 0)) : null,
    beyond: measured.length ? m3(measured.reduce((s, f) => s + Math.max(0, f.beyond_m3 ?? 0), 0)) : null};
  // each result line of TX.howRes splits into its figure (the first value) and the words after it
  const res = !vals ? [] : TX[lang].howRes.map(tpl => {
    const key = (tpl.match(/^\{(\w+)\}/) || [])[1];
    if (!key || vals[key] == null) return null;
    return {fig: big(vals[key]), lab: tpl.replace(`{${key}}`, '').trim().replace(/\{(\w+)\}/g, (_, k) => vals[k] ?? '')};
  });
  $('#figs').innerHTML = res.filter(Boolean).map((r, i) => `<div style="--i:${i}"><dt>${r.lab}</dt><dd class="fig">${r.fig}</dd></div>`).join('');
  // the case: what we protect, what threatens it, how the twin cuts the harm (figures live from the data)
  const start = RULES.cuts[3], w = whatIf(D.farms, start), beyondAll = vals?.beyond ? measured.reduce((s, f) => s + Math.max(0, f.beyond_m3 ?? 0), 0) : 0;
  $('#case').hidden = !beyondAll;
  $('#caseList').innerHTML = !beyondAll ? '' : TX[lang].case.map(([h, p, more, to], i) => `<li class="rv" style="--i:${i}"><h3>${h}</h3><p>${p
    .replace('{beyond}', `<b>${vals.beyond}</b>`).replace('{pools}', fmt(approx(beyondAll / RULES.pool))).replace('{poolsN}', N.pools(approx(beyondAll / RULES.pool)))
    .replace('{x}', start).replace('{saved}', `<b>${m3(w.saved)}</b>`)}</p><a class="link" href="#${to}&lang=${lang}">${more}</a></li>`).join('');
  // each step: its name (the bold words it opens with) as a heading, how it is done, and what it gave
  $('#howSteps').innerHTML = TX[lang].how.map((s, i) => {
    const [, name, rest] = s.split('{need}').join(need).match(/^<b>(.*?)\.?<\/b>\s*(.*)$/s);
    return `<li class="rv"><h3>${name}</h3><p>${rest}</p>${res[i] ? `<p class="res"><span class="fig">${res[i].fig}</span><span class="lab">${res[i].lab}</span></p>` : ''}</li>`;
  }).join('');
  $('#basis').innerHTML = TX[lang].basis.map(([name, what, who], i) => `<li class="rv" style="--i:${i % 2}"><b>${name}</b><span>${what}</span><small>${who}</small></li>`).join('');
  // who gets what: the inspector's line carries the live share of the farms that lose the most
  const share = topShare(D.farms);
  $('#userList').innerHTML = TX[lang].users.filter((_, i) => i !== 1 || share).map(([who, what], i) => `<li class="rv" style="--i:${i}"><b>${who}</b><p>${
    what.replace('{n}', share ? fmt(share.n) : '').replace('{share}', share ? share.share : '')}</p></li>`).join('')
    + `<li class="rv note"><p class="quiet small">${t('usersNote')}</p></li>`;
  $('#limits').innerHTML = TX[lang].limits.map((s, i) => i === 0 && !y ? '' : `<li>${s.split('{years}').join(y).split('{need}').join(need)}</li>`).join('');
  // what-if, not a finding: the oasis total and the farms that lose the most, at other needs a palm
  const ifs = RULES.needWhatIf.map(v => needWhatIf(D.farms, v)), base = needWhatIf(D.farms, need), top = RULES.top;
  if (!base || ifs.some(w => !w)) $('#needIf').innerHTML = '';
  else {
    const kept = w => w.top.filter(id => base.top.includes(id)).length, most = Math.max(...ifs.map(w => top - kept(w)));
    $('#needIf').innerHTML = `<p>${t('needIfIntro', {need, n: fmt(top)})}</p><table class="num"><thead><tr><th scope="col">${t('colNeed')}</th><th scope="col">${t('colTotal')}</th>
      <th scope="col">${t('colTop', {n: fmt(top), need})}</th><th scope="col">${t('colOrder')}</th></tr></thead><tbody>`
      + ifs.map(w => `<tr${w.need === need ? ' class="ours"' : ''}><td>${fmt(w.need)}${NB}${t('m3')}</td><td>${m3(w.total)}</td><td>${t('ofN', {k: fmt(kept(w)), n: fmt(top)})}</td>
      <td>${t(w.top.join() === base.top.join() ? 'orderSame' : 'orderChanged')}</td></tr>`).join('')
      + `</tbody></table><p>${most === 0 ? t('needIfSame', {n: fmt(top)}) : t('needIfDiff', {n: fmt(top), k: fmt(most)})}</p>`;
  }

  // proof: the hand counts against the twin, the water against WaPOR, the confidence rule
  const c = D.checks || {}, rows = (c.palms || []).map(x => [x, D.farms.find(f => String(f.id) === String(x.farm))]).filter(([x, f]) => f && x.by_hand > 0);
  let proof = '';
  if (!rows.length) proof += `<p>${t('proofNone')}</p>`;
  else {
    const k = rows.length, twice = rows.filter(([x]) => (x.counts || []).length > 1).map(([x]) => x.farm);
    proof += `<p class="lede">${t('proofIntro', {k: fmt(k), farmsN: N.farms(k)})}</p>`;
    const S3 = TX[lang].proofStats, r = c.water?.r;
    proof += `<dl class="stats">${[[fmt(k), S3[0]], [fmt(twice.length), S3[1]], ...(r != null && c.water?.year ? [[String(r), S3[2].replace('{year}', c.water.year)]] : [])]
      .map(([v, l], i) => `<div class="rv" style="--i:${i}"><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
    if (twice.length) proof += `<p>${t('proofTwice', {ids: list(twice.map(String))})}</p>`;
    const twin = rows.reduce((s, [, f]) => s + f.palms, 0), hand = rows.reduce((s, [x]) => s + x.by_hand, 0), d = (twin - hand) / hand * 100;
    proof += chart(rows, d);
    proof += `<details class="numbers chart-table"><summary>${t('tableShow')}</summary><table class="num"><thead><tr><th scope="col">${t('colFarm')}</th><th scope="col">${t('colTwin')}</th><th scope="col">${t('colHand')}</th><th scope="col">${t('colDiff')}</th><th scope="col">${t('colPic')}</th></tr></thead><tbody>`
      + rows.map(([x, f]) => `<tr><td><a href="${mapLink(`&farm=${f.id}`)}">${t('farm', {id: f.id})}</a></td><td>${fmt(f.palms)}</td><td>${fmt(x.by_hand)}</td><td>${signed((f.palms - x.by_hand) / x.by_hand * 100)}</td><td>${pictureDate(x.picture, lang)}</td></tr>`).join('')
      + `</tbody><tfoot><tr><td>${t('total', {k: fmt(k), farmsN: N.farms(k)})}</td><td>${fmt(twin)}</td><td>${fmt(hand)}</td><td>${signed(d)}</td><td></td></tr></tfoot></table></details></figure>`;
    proof += `<p style="margin-top:var(--s4)">${t(d < 0 ? 'proofFewer' : 'proofMore', {twin: fmt(twin), twinN: N.palms(twin), hand: fmt(hand), p: pct(d)})}</p>`;
    const avg = rows.reduce((s, [x, f]) => s + Math.abs(f.palms - x.by_hand) / x.by_hand, 0) / k * 100;
    proof += `<p>${t('checkPalms', {k: fmt(k), farmsN: N.farms(k), p: avg < 10 ? avg.toFixed(1) : fmt(avg)})}</p>`;
  }
  if (c.water?.ours_mm > 0 && c.water?.wapor_mm > 0 && c.water?.year)
    proof += `<p>${t('checkWater', {year: c.water.year, ours: fmt(c.water.ours_mm), theirs: fmt(c.water.wapor_mm)})} ${waterGap(c.water, t)}</p><p>${t('proofWaterNote')}</p>`;
  const {high: hi, medium: mid} = RULES.confidence;
  proof += `<p class="quiet small">${t('confRule', {hHa: hi.ha, hHaN: N.hectares(hi.ha), hP: fmt(hi.palms), mHa: mid.ha, mHaN: N.hectares(mid.ha), mP: fmt(mid.palms)})}</p>`;
  $('#proofBody').innerHTML = proof;

  // what a farm manager told us, quoted exactly (in Arabic, translated and marked so), and what we changed
  $('#mgrQuotes').innerHTML = TX[lang].mgrQuotes.map(([q, who]) => `<blockquote><p>${q}</p><footer>${who}</footer></blockquote>`).join('')
    + `<p class="quiet small" style="margin-top:var(--s3)">${t('mgrNote')}</p>`;
  // what testers said, and what we changed
  $('#quotes').innerHTML = TX[lang].quotes.map(([q, who]) => `<blockquote><p>${q}</p><footer>${who}</footer></blockquote>`).join('')
    + `<p class="quiet small" style="margin-top:var(--s3)">${t('testersNote')}</p>`;
  $('#changed').innerHTML = t('changed', {need});

  // act: the what-if, and the "where to look first" rule with how many farms get each line
  renderWhatIf();
  const med = median(D.farms.map(f => f.depth)), count = {}, keys = ['lookUnsure', 'lookLess', 'lookDense', 'lookSparse'];
  D.farms.forEach(f => { const k = lookKey(f, confidence(f), med, RULES.denseFrom) || 'none'; count[k] = (count[k] || 0) + 1; });
  const n = k => t('lookCount', {n: fmt(count[k] || 0), farmsN: N.farms(count[k] || 0)});
  $('#lookRule').textContent = med == null ? '' : t('lookAbout');
  // each line of the rule, with how many farms it goes to, and that share of all the farms as a bar
  const bar = k => `<dd class="n num">${n(k)}<span class="bar" aria-hidden="true"><i style="width:${((count[k] || 0) / Math.max(1, D.farms.length) * 100).toFixed(1)}%"></i></span></dd>`;
  $('#lookList').innerHTML = med == null ? '' : keys.map((k, i) => `<div style="--i:${i}"><dt>${TX[lang].lookIf[k].split('{med}').join(cm(med)).split('{dense}').join(RULES.denseFrom)}</dt>
    <dd>${t(k)}</dd>${bar(k)}</div>`).join('')
    + `<div><dd>${t('lookNone')}</dd>${bar('none')}</div>`;
  $('#actMap').innerHTML = `<a class="link" href="${mapLink('&mode=water')}">${t('actMap')}</a>`;

  // sources: every credit on the map's sheet, and the irrigation trials
  reveal();
  $('#credits').innerHTML = TX[lang].credits.map((line, i) => i === 0 && !y ? TX[lang].creditsNoYears : line.split('{years}').join(y))
    .map(line => `<p>${line.split('{x}').join(RULES.exaggeration)}</p>`).join('') + `<p>${t('placeCredit')}</p><p>${t('omanSrc')}</p>`;
}
/* The proof, drawn: one row a farm, the twin's count (yellow, a palm it found) and the count by hand (a
   ring) on one scale from 0, the gap between them as a line, the difference at the end. The table below it
   holds the same numbers. In Arabic the scale runs from the right, as the page does. */
function chart(rows, d) {
  const max = Math.max(...rows.flatMap(([x, f]) => [x.by_hand, f.palms])), step = max > 600 ? 200 : 100, top = Math.ceil(max / step) * step;
  const at = v => (v / top * 100).toFixed(2) + '%';
  const sorted = [...rows].sort((a, b) => b[0].by_hand - a[0].by_hand);
  const row = ([x, f], i) => {
    const lo = Math.min(f.palms, x.by_hand), hi = Math.max(f.palms, x.by_hand), p = (f.palms - x.by_hand) / x.by_hand * 100;
    const label = `${t('farm', {id: f.id})}: ${t('colTwin')} ${fmt(f.palms)}, ${t('colHand')} ${fmt(x.by_hand)}`;
    return `<a class="row" style="--i:${i}" href="${mapLink(`&farm=${f.id}`)}" aria-label="${label}"><span class="name">${t('farm', {id: f.id})}</span>
      <span class="track" aria-hidden="true"><span class="gap" style="inset-inline-start:${at(lo)};width:calc(${at(hi)} - ${at(lo)})"></span>
        <span class="m twin" style="inset-inline-start:${at(f.palms)}"></span><span class="m hand" style="inset-inline-start:${at(x.by_hand)}"></span>
        <span class="v" style="inset-inline-start:${at(x.by_hand)}">${fmt(x.by_hand)}</span>${Math.abs(f.palms - x.by_hand) / top > .08 ? `<span class="v" style="inset-inline-start:${at(f.palms)}">${fmt(f.palms)}</span>` : ''}</span>
      <span class="diff" aria-hidden="true">${signed(p)}</span></a>`;
  };
  const ticks = Array.from({length: top / step + 1}, (_, i) => i * step);
  return `<figure class="chart"><figcaption>${t('chartCap')}</figcaption>
    <p class="keys"><span><i class="dot" aria-hidden="true"></i>${t('colTwin')}</span><span><i class="dot hand" aria-hidden="true"></i>${t('colHand')}</span></p>
    <div class="rows">${sorted.map((r, i) => row(r, i)).join('')}</div>
    <div class="axis" aria-hidden="true"><span class="ticks">${ticks.map(v => `<span style="inset-inline-start:${at(v)}">${fmt(v)}</span>`).join('')}</span></div>
    <p class="axis-unit">${t('chartUnit')}</p>`;
}

/* the part you are reading is marked in the menu at the top */
const spy = new IntersectionObserver(es => {
  const under = {manager: 'proof', testers: 'proof', users: 'act'};   // the parts with no link of their own count under the one they follow up
  for (const e of es) if (e.isIntersecting) document.querySelectorAll('#nav [data-to]').forEach(a => a.setAttribute('aria-current', String(a.dataset.to === (under[e.target.id] || e.target.id))));
}, {rootMargin: '-35% 0px -60% 0px'});
['hero', 'case', 'how', 'proof', 'manager', 'testers', 'users', 'act', 'sources'].forEach(id => spy.observe(document.getElementById(id)));

function renderWhatIf() {
  const N = NOUNS[lang], [lo, hi, step, start] = RULES.cuts, r = $('#cut');
  if (!r.dataset.ready) { Object.assign(r, {min: lo, max: hi, step, value: start}); r.dataset.ready = '1'; r.oninput = renderWhatIf; }
  const x = +r.value, w = whatIf(D.farms, x);
  $('#whatif').hidden = !w.n;
  r.setAttribute('aria-label', t('whatIfAria')); r.setAttribute('aria-valuetext', `${x}%`);
  $('#cutL').innerHTML = t('whatIf', {x});
  $('#cutSaved').innerHTML = t('whatIfSaved', {v: w.saved >= 1e6 ? t('million', {v: (w.saved / 1e6).toFixed(1)}) : fmt(w.saved) + NB + t('m3'),
    pools: fmt(w.pools), poolsN: N.pools(w.pools)});
  $('#cutConf').textContent = t('whatIfConf', {h: w.share[2], m: w.share[1], l: w.share[0]});
  $('#oman').textContent = t('oman');
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
function jump(smooth) {
  const p = part(), el = p && document.getElementById(p);
  if (el) el.scrollIntoView({block: 'start', behavior: smooth === true && !still.matches ? 'smooth' : 'instant'});
}
/* a link to a part of this page glides there and the address keeps the part; it never jumps */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  history.pushState(null, '', a.getAttribute('href'));
  jump(true);
});
/* blocks rise into place as they come into view, once; the chart and the bars draw themselves */
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }),
  {rootMargin: '0px 0px -12% 0px'});
function reveal() {
  document.querySelectorAll('#quotes blockquote, #whatif').forEach(el => el.classList.add('rv'));
  document.querySelectorAll('.rv:not(.in), .chart:not(.in), #lookList:not(.in)').forEach(el => seen.observe(el));
}

/* the cover's figures count up to their value, once, as the page opens */
let counted = false;
function countUp() {
  if (counted || still.matches) return; counted = true;
  const els = [...document.querySelectorAll('#figs .v')], t0 = performance.now(), dur = 1400;
  const ends = els.map(el => { const txt = el.textContent, dec = (txt.split('.')[1] || '').length; return {el, txt, dec, v: parseFloat(txt.replace(/,/g, ''))}; });
  const tick = now => {
    const u = Math.min(1, (now - t0) / dur), e = 1 - (1 - u) ** 4;
    ends.forEach(({el, txt, dec, v}) => { el.textContent = u < 1 ? (dec ? (v * e).toFixed(dec) : fmt(Math.round(v * e))) : txt; });
    if (u < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* the top row: clear over the picture, a solid night bar once the picture has gone by; on a phone it
   steps out of the way while you read down and comes back as soon as you scroll up */
let lastY = scrollY;
function bar() {
  const top = $('#top'), y = scrollY, h = $('#hero').offsetHeight - top.offsetHeight;
  top.classList.toggle('solid', y > h);
  if (Math.abs(y - lastY) < 6) return;
  const phone = matchMedia('(max-width:760px)').matches;
  top.classList.toggle('away', phone && y > h && y > lastY && !top.contains(document.activeElement));
  lastY = y;
}
addEventListener('scroll', bar, {passive: true}); addEventListener('resize', bar); bar();
$('#top').addEventListener('focusin', () => $('#top').classList.remove('away'));   // a keyboard brings it back
$('#lang').onclick = () => { lang = lang === 'en' ? 'ar' : 'en'; render(); remember(); };
addEventListener('hashchange', () => jump(true));

(async () => {
  const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const [meta, farms, checks] = await Promise.all([get('data/meta.json'), get('data/farms.json'), get('data/checks.json')]);
  Object.assign(D, {meta, farms: farms || [], checks});
  D.farms.forEach(f => { f.depth = depthMmOf(f); });
  render(); remember(); jump(); countUp();
})();
render();
