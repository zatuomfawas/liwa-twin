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
  const need = RULES.needPerPalm, y = years();

  // how it works, and its limits
  $('#howSteps').innerHTML = TX[lang].how.map(s => `<li>${s.split('{need}').join(need)}</li>`).join('');
  $('#limits').innerHTML = TX[lang].limits.map((s, i) => i === 0 && !y ? '' : `<li>${s.split('{years}').join(y).split('{need}').join(need)}</li>`).join('');

  // proof: the hand counts against the twin, the water against WaPOR, the confidence rule
  const c = D.checks || {}, rows = (c.palms || []).map(x => [x, D.farms.find(f => String(f.id) === String(x.farm))]).filter(([x, f]) => f && x.by_hand > 0);
  let proof = '';
  if (!rows.length) proof += `<p>${t('proofNone')}</p>`;
  else {
    const k = rows.length, twice = rows.filter(([x]) => (x.counts || []).length > 1).map(([x]) => x.farm);
    proof += `<p>${t('proofIntro', {k: fmt(k), farmsN: N.farms(k)})}</p>`;
    if (twice.length) proof += `<p>${t('proofTwice', {ids: list(twice.map(String))})}</p>`;
    const twin = rows.reduce((s, [, f]) => s + f.palms, 0), hand = rows.reduce((s, [x]) => s + x.by_hand, 0), d = (twin - hand) / hand * 100;
    proof += `<table class="num"><thead><tr><th scope="col">${t('colFarm')}</th><th scope="col">${t('colTwin')}</th><th scope="col">${t('colHand')}</th><th scope="col">${t('colDiff')}</th><th scope="col">${t('colPic')}</th></tr></thead><tbody>`
      + rows.map(([x, f]) => `<tr><td><a href="${mapLink(`&farm=${f.id}`)}">${t('farm', {id: f.id})}</a></td><td>${fmt(f.palms)}</td><td>${fmt(x.by_hand)}</td><td>${signed((f.palms - x.by_hand) / x.by_hand * 100)}</td><td>${pictureDate(x.picture, lang)}</td></tr>`).join('')
      + `</tbody><tfoot><tr><td>${t('total', {k: fmt(k), farmsN: N.farms(k)})}</td><td>${fmt(twin)}</td><td>${fmt(hand)}</td><td>${signed(d)}</td><td></td></tr></tfoot></table>`;
    proof += `<p style="margin-top:var(--s4)">${t(d < 0 ? 'proofFewer' : 'proofMore', {twin: fmt(twin), twinN: N.palms(twin), hand: fmt(hand), p: pct(d)})}</p>`;
    const avg = rows.reduce((s, [x, f]) => s + Math.abs(f.palms - x.by_hand) / x.by_hand, 0) / k * 100;
    proof += `<p>${t('checkPalms', {k: fmt(k), farmsN: N.farms(k), p: avg < 10 ? avg.toFixed(1) : fmt(avg)})}</p>`;
  }
  if (c.water?.ours_mm > 0 && c.water?.wapor_mm > 0 && c.water?.year)
    proof += `<p>${t('checkWater', {year: c.water.year, ours: fmt(c.water.ours_mm), theirs: fmt(c.water.wapor_mm)})}</p><p>${t('proofWaterNote')}</p>`;
  const {high: hi, medium: mid} = RULES.confidence;
  proof += `<p class="quiet small">${t('confRule', {hHa: hi.ha, hHaN: N.hectares(hi.ha), hP: fmt(hi.palms), mHa: mid.ha, mHaN: N.hectares(mid.ha), mP: fmt(mid.palms)})}</p>`;
  $('#proofBody').innerHTML = proof;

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
  $('#lookList').innerHTML = med == null ? '' : keys.map(k => `<div><dt>${TX[lang].lookIf[k].split('{med}').join(cm(med)).split('{dense}').join(RULES.denseFrom)}</dt>
    <dd>${t(k)} <span class="quiet num">(${n(k)})</span></dd></div>`).join('')
    + `<div><dd>${t('lookNone')} <span class="quiet num">(${n('none')})</span></dd></div>`;
  $('#actMap').innerHTML = `<a class="link" href="${mapLink('&mode=water')}">${t('actMap')}</a>`;

  // sources: every credit on the map's sheet, and the irrigation trials
  $('#credits').innerHTML = TX[lang].credits.map((line, i) => i === 0 && !y ? TX[lang].creditsNoYears : line.split('{years}').join(y))
    .map(line => `<p>${line.split('{x}').join(RULES.exaggeration)}</p>`).join('') + `<p>${t('omanSrc')}</p>`;
}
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
function jump() {
  const p = part(), el = p && document.getElementById(p);
  if (el) el.scrollIntoView({block: 'start'});
}
$('#lang').onclick = () => { lang = lang === 'en' ? 'ar' : 'en'; render(); remember(); };
addEventListener('hashchange', jump);

(async () => {
  const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const [meta, farms, checks] = await Promise.all([get('data/meta.json'), get('data/farms.json'), get('data/checks.json')]);
  Object.assign(D, {meta, farms: farms || [], checks});
  D.farms.forEach(f => { f.depth = depthMmOf(f); });
  render(); remember(); jump();
})();
render();
