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
const requestedVisits = () => Number(new URLSearchParams(location.hash.slice(1)).get('visits'));
const D = {meta: null, farms: [], checks: null, visits: requestedVisits(), strategy: 'model', kind:'heat'};
const cm = mm => { const v = mm / 10; return Math.abs(v) >= 10 ? fmt(v) : v.toFixed(1); };
const pct = p => Math.abs(p) < 10 ? Math.abs(p).toFixed(1) : fmt(Math.abs(p));
const signed = p => `<span dir="ltr">${p < 0 ? '−' : p > 0 ? '+' : ''}${pct(p)}%</span>`;   // the sign stays before the figure in Arabic too
const list = xs => new Intl.ListFormat(lang === 'ar' ? 'ar' : 'en', {type: 'conjunction'}).format(xs);
const mapLink = (extra = '') => `index.html#lang=${lang}${extra}`;
const m3 = v => v >= 1e6 ? t('million', {v: (v / 1e6).toFixed(1)}) : fmt(v) + NB + t('m3');
const still = matchMedia('(prefers-reduced-motion: reduce)');

function remember() {
  const p = part();
  if (p === 'recheck' && D.review) {
    history.replaceState(null,'',`#recheck&lang=${lang}&farm=${$('#recheckSite').value}`);
    return;
  }
  history.replaceState(null, '', isPlanSection(p) && D.plan ? planLink(p) : `#${p ? p + '&' : ''}lang=${lang}`);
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
  $('#skip').href = `#overview&lang=${lang}`;
  $('#go').href = mapLink('&find=1');
  $('#coverDemo').href = mapLink('&demo=1');
  $('#coverOverview').href = '#overview&lang=' + lang;
  $('#reviewImpact').href = $('#coverImpact').href = $('#proofImpact').href = '#impact&lang=' + lang;
  $('#managerFeedback').href = $('#coverVoices').href = '#feedback&lang=' + lang;
  $('#hero img').alt = t('abPicAlt');
  $('#picCap').innerHTML = `${t('keyHeight', {n: RULES.depthScale})} ${t('picCredit')}`;   // the picture is our render on EOX imagery: its credit stands beside it
  const need = RULES.needPerPalm, y = years();
  const measured = D.farms.filter(f => f.eta_m3 != null), M = D.meta, share = inspectionPlan(D.farms), top = share?.top || [];
  const beyondAll = measured.reduce((s, f) => s + Math.max(0, f.beyond_m3 ?? 0), 0);

  $('#sub').textContent = share && M && !M.sample ? t('planIntro', {all: fmt(share.of)}) : t('openSub');
  $('#coverDemo').hidden = !share;
  $('#coverPlan').hidden = !share;
  renderStrip(share);

  // the band pictures: what each shows, for a screen reader and in the caption under it
  $('#picHow').alt = t('picHowAlt');
  $('#picProof').alt = t('picProofAlt', {id: PROOF_FARM}); $('#capProof').textContent = t('capProof', {id: PROOF_FARM});
  $('#picAct').alt = t('picActAlt', {n: fmt(RULES.top)}); $('#capAct').textContent = t('capAct', {n: fmt(RULES.top)});

  // the checks, worked out once: the hand counts, ours against WaPOR, the need tried at each value
  const c = D.checks || {}, rows = historicalChecks(c, D.farms);
  const k = rows.length, twin = rows.reduce((s, [, f]) => s + f.palms, 0), hand = rows.reduce((s, [x]) => s + x.by_hand, 0);
  const W = c.water || {}, water = W.ours_mm > 0 && W.wapor_mm > 0 && W.year ? W : null;
  const ck = {k: fmt(k), farmsN: N.farms(k), years: y || '', found: hand ? fmt(Math.round(twin / hand * 100)) : null,
    off: k ? fmt(Math.round(rows.reduce((s, [x, f]) => s + Math.abs(f.palms - x.by_hand) / x.by_hand, 0) / k * 100)) : null,
    r: W.r ?? null, year: W.year ?? '', ours: water ? fmt(W.ours_mm) : null, theirs: water ? fmt(W.wapor_mm) : null};
  const nt = needTest(need);

  // how it works: the key to the three words, then the five steps along the transect
  $('#tagKey').innerHTML = ['C', 'E', 'A'].map(x => `<span>${tag(x)}<span>${TX[lang].tagKeys[x].split('{need}').join(need)}</span></span>`).join('');
  const vals = !M || !D.farms.length ? null : {palms: fmt(M.palms), farms: fmt(D.farms.length), measured: fmt(measured.length),
    eta: measured.length ? m3(measured.reduce((s, f) => s + f.eta_m3, 0)) : null, beyond: measured.length ? m3(beyondAll) : null};
  // a figure from a howRes line: the value set large, the rest of the line under it
  const res = i => {
    const tpl = TX[lang].howRes[i], key = (tpl.match(/^\{(\w+)\}/) || [])[1];
    return !vals || vals[key] == null ? null : [vals[key], tpl.replace(`{${key}}`, '').trim().replace(/\{(\w+)\}/g, (_, x) => vals[x] ?? '')];
  };
  const figs = [[res(0), 'C'], [res(1), 'C'], [D.cells ? [t('cellSize'),t('heatFig')] : null, 'E'],
    [res(2), 'E'], [res(3), 'E']];
  // why trust each step: its check, with the real figure, or nothing where the check is not in yet
  const trust = [ck.found && ck.off ? ['C', ck] : null, k ? ['C', {}] : null, ck.r != null ? ['E', ck] : null, water ? ['E', ck] : null,
    nt ? ['A', {n: fmt(RULES.top), farmsN: N.farms(RULES.top), lo: nt.lo, hi: nt.hi, k: fmt(nt.minKept)}] : null];
  const use = {n: fmt(RULES.top), farmsN: N.farms(RULES.top)};
  $('#steps').innerHTML = TX[lang].flow.map(([name, , , lets], i) => {
    const [metric, type] = figs[i];
    const value = metric ? `<p><span class="v">${metric[0]}</span><span class="l">${metric[1]}</span></p>` : '';
    return `<li><div class="draw" aria-hidden="true">${DRAW[i]}</div>
      <div class="stxt"><h3>${name}</h3>${value}
      <p>${fill(lets, {...use, need})}</p>${metric ? tag(type) : ''}</div></li>`;
  }).join('');
  $('#stepChecks').innerHTML = TX[lang].flow.map(([name, doing, why], i) => {
    const tr = trust[i] ? `<p>${fill(why, trust[i][1])}</p>` : '';
    return `<li><b>${name}</b><p>${fill(doing, {need})}</p>${tr}</li>`;
  }).join('');
  D.example = share?.example;
  renderCalculation();
  const methodFill = s => s.split('{years}').join(y || '').split('{need}').join(need).split('{list}').join(needList(need));
  $('#basis').innerHTML = TX[lang].methods.map(([name, what, who]) => `<li><b>${name}</b><span>${methodFill(what)}</span><small>${who}</small></li>`).join('');
  $('#credits').innerHTML = TX[lang].credits.map((line, i) => i === 0 && !y ? TX[lang].creditsNoYears : line.split('{years}').join(y))
    .map(line => `<p>${line.split('{x}').join(RULES.exaggeration)}</p>`).join('') + `<p>${t('placeCredit')}</p>`;
  $('#creditLine').innerHTML = t('creditShort', {x: RULES.exaggeration});   // the data credits stay on screen, as the licences ask

  // Keep the checks beside their evidence. Detailed counts and methods open on request.
  const palmProof = $('#palmProof');
  if (!k) palmProof.innerHTML = `<p>${t('proofNone')}</p>`;
  else {
    const twice = rows.filter(([x]) => (x.counts || []).length > 1).map(([x]) => x.farm);
    const d = (twin - hand) / hand * 100;
    const notes = [t('proofIntro', ck), d < 0 && y ? t('proofWhy', {years: y}) : '',
      t(d < 0 ? 'proofFewer' : 'proofMore', {twin: fmt(twin), twinN: N.palms(twin), hand: fmt(hand), p: pct(d)}),
      twice.length ? t('proofTwice', {ids: list(twice.map(String))}) : ''];
    palmProof.innerHTML = `<h3>${t('palmsH')}</h3>
      <p class="take">${t('palmsTake', ck)}</p>${chart(rows)}
      <details class="more"><summary>${t('proofTable')}</summary>${table(rows, d)}
        ${notes.filter(Boolean).map(text => `<p>${text}</p>`).join('')}</details>`;
  }
  let proof = '';
  if (water) {
    const {high: hc, medium: mc} = RULES.confidence;
    const max = Math.max(W.ours_mm, W.wapor_mm);
    proof += `<div class="block"><h3>${t('waterH')}</h3>
      <p class="take">${waterGap(W, t, false)}</p>
      <figure class="vs"><p class="keys">${t('waterUnit', {year: W.year})}</p>
        ${proofBar('ours', 'waterOurs', W.ours_mm, max, fmt(W.ours_mm) + NB + t('mm'))}
        ${proofBar('theirs', 'waterTheirs', W.wapor_mm, max, fmt(W.wapor_mm) + NB + t('mm'))}
        <figcaption class="cap">${t('proofWaterNote')}</figcaption></figure>
      ${more([t('checkWater', {year: W.year, ours: fmt(W.ours_mm), theirs: fmt(W.wapor_mm)}),
        t('confRule', {hHa: hc.ha, hHaN: N.hectares(hc.ha), hP: fmt(hc.pixels), mHa: mc.ha, mHaN: N.hectares(mc.ha), mP: fmt(mc.pixels)})])}</div>`;
  }
  const boundary = M?.boundary_test;
  if (boundary?.selected_palms && boundary.visits === boundary.joined_visits && boundary.visits === top.length) {
    const example = top.find(f => f.parent && D.farms.some(g => g !== f && g.parent === f.parent));
    const link = example ? `<p><a class="link" href="${mapLink('&farm=' + example.id + '&shape=1')}">${t('shapeLink', {id: example.id})}</a></p>` : '';
    proof += `<div class="block" id="boundaryProof"><h3>${t('shapeQuestion')}</h3>
      <p class="take">${t('shapeFinding', {selected: fmt(boundary.selected_palms), shared: fmt(boundary.shared_palms)})}</p>
      <p>${t('shapeMethod', {n: boundary.visits, separate: D.farms.length, joined: boundary.joined_sites})}</p>${link}</div>`;
  }
  $('#otherChecks').innerHTML = proof;
  renderNeed(need, nt);
  const actions = [
    ['tryCheck', share?.example && fieldLink(lang,share.example.id)+'&example=1'],
    ['tryFind', mapLink('&find=1')],
    ['tryLimits', '#limits&lang=' + lang],
    ['tryNumbers', !$('#calculation').hidden ? '#calculation&lang=' + lang : '#sources&lang=' + lang]
  ];
  $('#reviewPair').href = $('#overviewPair').href = pairLink(lang,share?.example?.id,undefined,undefined,true);
  $('#heard').innerHTML = TX[lang].heard.map(([q, who, changed], i) => {
    const [label, href] = actions[i] || [];
    return `<li><blockquote><p>${q}</p><footer>${who}</footer></blockquote>
      <p class="changed"><b>${t('changedL')}</b> ${changed}</p>
      ${href ? `<a class="link" href="${href}">${t(label)}</a>` : ''}</li>`;
  }).join('');

  const stress = $('#stressBlock');
  stress.hidden = !(water && twin && hand && top.length && W.year === M?.eta_year);
  if (!stress.hidden) {
    const a = hand / twin, b = W.wapor_mm / W.ours_mm;
    const scenario = (trees, scale) => needWhatIf(D.farms, need, top.length, trees, scale);
    const kept = result => top.filter(f => result.top.includes(f.id)).length;
    const combined = scenario(a, b);
    // Hold both original lists fixed to compare coverage after changing the model.
    const frozenShare = sites => (100 * needWhatIf(sites, need, sites.length, a, b).total / combined.total).toFixed(1);
    const model = combined.total > 0 ? frozenShare(top) : null;
    const byArea = combined.total > 0 ? frozenShare(share.largest) : null;
    stress.innerHTML = `<h3>${t('stressH')}</h3><p class="take">${t('stress', {n: top.length,
      both: kept(combined), v: m3(combined.total)})}</p>
      ${model ? `<figure class="vs"><p class="keys">${t('frozen', {n: top.length})}</p>
        ${proofBar('ours', 'byModel', model, 100, model + '%')}
        ${proofBar('theirs', 'byArea', byArea, 100, byArea + '%')}</figure>` : ''}
      <p class="cap">${t('stressNote', {a: a.toFixed(2), b: b.toFixed(2), trees: kept(scenario(a, 1)), water: kept(scenario(1, b))})}</p>`;
  }

  D.median = median(D.farms.map(f => f.depth));
  const section = renderOverview(share);
  renderImpact(share);
  renderProofCase(share, section);
  renderPlan(D.visits);
  renderWhatIf();
  const med = D.median, count = {}, keys = ['lookUnsure', 'lookLess', 'lookDense', 'lookSparse'];
  D.farms.forEach(f => { const x = lookKey(f, confidence(f), med, RULES.denseFrom) || 'none'; count[x] = (count[x] || 0) + 1; });
  const n = x => t('lookCount', {n: fmt(count[x] || 0), farmsN: N.farms(count[x] || 0)});
  $('#lookRule').textContent = med == null ? '' : [t('lookAbout'), D.cells && sectionMethod(t)].filter(Boolean).join(' ');
  // each line of the rule, with how many farms it goes to, and that share of all the farms as a bar
  const bar = x => `<dd class="n num">${n(x)}<span class="bar" aria-hidden="true"><i style="width:${((count[x] || 0) / Math.max(1, D.farms.length) * 100).toFixed(1)}%"></i></span></dd>`;
  $('#lookList').innerHTML = med == null ? '' : keys.map(x => `<div><dt>${TX[lang].lookIf[x].split('{med}').join(cm(med)).split('{dense}').join(RULES.denseFrom)}</dt>
    <dd>${t(x)}</dd>${bar(x)}</div>`).join('') + `<div><dd>${t('lookNone')}</dd>${bar('none')}</div>`;

  // limits: the most important first, one line each
  $('#limitList').innerHTML = TX[lang].limitList.map(s => `<li>${s}</li>`).join('');
}

// Change one assumption for the worked example. The published ranking and field plan stay fixed.
function renderCalculation() {
  const f = D.example, select = $('#perPalm'), key = RULES.needPerPalm;
  const block = $('#calculation');
  block.hidden = !f || !D.meta?.eta_year || D.meta.sample || !Number.isFinite(f.eta_m3);
  if (block.hidden) return;
  const need = Number(select.value) || key;
  if (select.lang !== lang) {
    select.lang = lang;
    select.replaceChildren(...RULES.needWhatIf.map(v =>
      new Option(t(v === key ? 'baseChoice' : 'needChoice', {v}), String(v))));
    select.value = need;
  }
  const result = farmScenario(D.farms, f, need);
  if (!result) { block.hidden = true; return; }
  $('#calcH').textContent = t('calcH', {id:f.id});
  $('#calcSub').textContent = t('calcSub', {n:fmt(f.palms), year:D.meta.eta_year});
  const amount = v => fmt(v) + NB + t('m3');
  $('#lossValue').textContent = amount(f.eta_m3);
  $('#needValue').textContent = amount(result.use);
  $('#gapValue').textContent = amount(result.gap);
  $('#palmMath').textContent = t('palmMath', {n:fmt(f.palms), need});
  $('#calcResult').textContent = result.rank ? t('calcResult', {rank:rankLabel(lang, result.rank), id:f.id, all:result.of}) : t('noGap');
  $('#calcReset').disabled = need === key;
  $('#calcProof').href = '#needBlock&lang=' + lang;
}
$('#perPalm').onchange = renderCalculation;
$('#calcReset').onclick = () => {
  $('#perPalm').value = RULES.needPerPalm;
  renderCalculation();
  $('#perPalm').focus({preventScroll:true});
};

// Both views use the same example and default visit budget as Proof. No WebGL required.
let overviewMode = 'farm';
function switchOverview(view) {
  const region = view === 'liwa', empty = !view;
  $('#overviewFallback').hidden = !empty;
  $('#overviewVisual').hidden = empty;
  $('#overviewRegion').hidden = $('#teamDecision').hidden = !region;
  $('#overviewFarm').hidden = $('#overviewField').hidden = $('#growerDecision').hidden = $('#overviewOpen').hidden = view !== 'farm';
  $('#overviewPlan').className = view === 'farm' ? 'link' : 'btn';
  $('#overviewProof').hidden = view === 'farm';
  for (const button of $('#overviewSwitch').children) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
}
$('#overviewSwitch').onclick = e => {
  if (!e.target.dataset.view) return;
  overviewMode = e.target.dataset.view;
  switchOverview(overviewMode);
};

function renderOverview(plan) {
  const f = plan?.example, year = D.meta?.eta_year;
  const ready = plan && year && !D.meta.sample;
  const check = ready && f && inspectionCheck(f, D.cells, D.median, t, D.review?.get(f.id));
  const section = check?.section;
  $('#overviewPlan').hidden = $('#pumpingLink').hidden = !plan;
  $('#overviewProof').href = '#proof&lang=' + lang;
  $('#overviewSwitch').hidden = !section;
  $('#overviewSwitch').setAttribute('aria-label', t('chooseView'));
  switchOverview(ready ? (section ? overviewMode : 'liwa') : null);
  if (!ready) return;
  for (const el of document.querySelectorAll('.mapYear')) el.textContent = year;
  const region = $('#regionMap');
  if (!D.regionShapes) D.regionShapes = drawSites(region);
  const highlighted = new Set(plan.top);
  D.regionShapes.forEach((path, i) => path.classList.toggle('chosen', highlighted.has(D.farms[i])));
  showPointer(region, f);
  $('#regionKey').textContent = t('regionKey', {n: plan.n, all: plan.of});
  $('#regionFinding').innerHTML = t('regionFinding', {visits:visitCount(lang, plan.n), share: plan.share, area: plan.area});
  $('#regionCheck').textContent = f ? t('regionCheck', rankCopy(lang, {id:f.id, rank:plan.rank, size:plan.size})) : t('overviewProblem');
  if (!section) return;
  $('#coverOverview').textContent = t('seeExample', {id:f.id});
  $('.overviewIntro .blead').textContent = t('overviewExample', {id:f.id});
  $('#overviewField').href = fieldLink(lang, f.id)+'&example=1';
  $('#siteTitle').textContent = t('exampleLabel', {id:f.id});
  $('.tones').innerHTML = TINTS.map(([,rgb]) => `<i style="background:rgb(${rgb.slice(0,3).join(',')})"></i>`).join('');
  $('#overviewOpen').href = mapLink(`&farm=${f.id}&grower=1&shape=1`);
  $('#overviewOpen').textContent = t('overviewOpen', {id: f.id});
  $('#overviewFinding').innerHTML = t('overviewFinding', {year, id: f.id, side: t(section.side), p: section.p});
  $('#overviewCheck').textContent = check.action + ' ' + t('overviewVerify');

  // Fit the actual site outline in local metres. Keep north up in both languages.
  const [w, s, e, n] = f.bbox, kx = 111320 * Math.cos(f.center[1] * Math.PI / 180), ky = 110574;
  const scale = Math.min(464 / ((e - w) * kx), 184 / ((n - s) * ky));
  const x = lon => +(280 + (lon - (w + e) / 2) * scale * kx).toFixed(2);
  const y = lat => +(158 - (lat - (n + s) / 2) * scale * ky).toFixed(2);
  const outline = f.outline.map(([lon, lat]) => [x(lon), y(lat)]).join(' ');
  const {x0, y0, dx, dy, farms} = D.cells, rows = farms[f.id];
  const steps = insideSteps(rows.map(row => row[2]));
  const squares = rows.map(([col, row], i) => {
    const left = x(x0 + col * dx), top = y(y0 + row * dy);
    const tint = TINTS[steps[i]][1].slice(0, 3).join(',');
    return `<rect x="${left}" y="${top}" width="${Math.abs(dx) * kx * scale}" height="${Math.abs(dy) * ky * scale}" fill="rgb(${tint})"/>`;
  }).join('');
  // Bracket the entire quarter. The percentage describes the area, never a single square.
  const [west, south, east, north] = section.box;
  const left = x(west), right = x(east), top = y(north), bottom = y(south);
  const labelY = section.side.startsWith('n') ? top - 14 : bottom + 34;
  $('#overviewMap').innerHTML = `
    <defs><clipPath id="farmClip"><polygon points="${outline}"/></clipPath></defs>
    <g clip-path="url(#farmClip)" stroke="var(--night)" stroke-width="1" stroke-opacity=".28">${squares}</g>
    <polygon points="${outline}" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <rect id="checkBox" x="${left - 4}" y="${top - 4}" width="${right - left + 8}" height="${bottom - top + 8}" fill="none"/>
    <use href="#checkBox" stroke="var(--night)" stroke-width="5"/>
    <use href="#checkBox" stroke="currentColor" stroke-width="2.5"/>
    <text class="excess" text-anchor="middle" x="${(left + right) / 2}" y="${labelY}">+${section.p}%</text>
    <text x="530" y="36" text-anchor="middle">${t('overviewNorth')}</text>
    <path d="M530 76V46m-7 12 7-12 7 12" fill="none" stroke="currentColor" stroke-width="2"/>`;
  return section;
}

// These are the first places to check. Measure the highlighted polygons,
// not the bounding boxes, and never convert their area into water savings.
// The same plot selector drives the 2025 outline and the later observations.
function renderRecheck() {
  const heat = recheckTotals(D.review,'heat'), green = recheckTotals(D.review,'green');
  $('#laterTest').textContent = t('laterTest',{total:D.review.size});
  $('#laterRules').textContent = t('laterRules',{missingGreen:green.omitted});
  $('#laterLimit').textContent = t('laterLimit',{...heat,clear:recheckTotals(D.review,'heat',.5).hits});
  $('#laterGreen').textContent = t('laterGreen',green);
  function scores() {
    const r = $('#minLead').checked ? recheckTotals(D.review,'heat',.5) : heat;
    $('#laterScores').innerHTML = [['laterModel',r.hits],['laterArea',r.largest],['laterDense',r.densest]].map(([label,count]) =>
      `<div>${t(label)}</div><span aria-hidden="true"><i style="width:${100*count/r.n}%"></i></span><b dir="ltr">${count} / ${r.n}</b>`).join('');
  }
  scores();
  $('#minLead').onchange = () => {
    scores();
    D.kind = 'heat';
    renderReadings(Number($('#recheckSite').value));
  };
}

function renderReadings(id) {
  const review = D.review.get(id), {row,pick} = review;
  const kind = D.kind, thermal = kind === 'heat', result = review[kind];
  const strict = thermal && $('#minLead').checked;
  const farm = t(id === 53 ? 'exampleLabel' : 'farm',{id}), side = t(row.side);
  $('#recheckSite').value = id;
  $('#otherSite').textContent = t(id === 259 ? 'laterBack' : 'laterMiss');
  for (const b of document.querySelectorAll('#laterMode button')) b.setAttribute('aria-pressed',String(kind === b.dataset.kind));
  const format = new Intl.DateTimeFormat(lang+'-GB-u-nu-latn',{month:'short',day:'numeric',timeZone:'UTC'});
  const dates = D.data[kind].map(({date}) =>
    `<th scope="col"><time datetime="${date}">${format.format(new Date(date))}</time></th>`);
  const body = D.data.order.map((name,i) => {
    if (!row.count[i]) return '';
    const values = row[kind].map((reading,d) => {
      const v = reading[i][0], win = result.days[d].winner === i && (!strict || result.days[d].lead >= .5);
      return `<td${win ? ' class="winner"' : ''}><bdi>${v == null ? '—' : v.toFixed(thermal?1:2)}</bdi></td>`;
    });
    return `<tr${pick === i ? ' class="suggested"' : ''}><th scope="row">${t(name)}</th>${values.join('')}</tr>`;
  });
  $('#laterTable').innerHTML = `<caption>${t('laterHead',{farm,side})}</caption>
    <thead><tr><th scope="col">2026</th>${dates.join('')}</tr></thead><tbody>${body.join('')}</tbody>`;
  $('#laterLegend').textContent = t(strict ? 'laterHalf' : thermal ? 'laterHeatKey' : 'laterGreenKey')+' '+t('laterKey');
  $('#laterResult').textContent = thermal ? laterAdvice(review,t)
    : result.complete ? t('laterSummary',{side,hits:result.matches}) : t('laterCloud');
  $('#laterField').href = fieldLink(lang,id) + (id === 53 ? '&example=1' : '');
  $('#laterField').textContent = t('fieldChoose')+' · '+t('farm',{id});
  if (part() === 'recheck') remember();
}

function renderImpact(plan) {
  const result = plan && D.meta?.eta_year && !D.meta.sample && inspectionFootprint(D.farms, D.cells);
  $('#recheck').hidden = $('#laterOpen').hidden = !D.review;
  $('#laterUnavailable').hidden = !result || !!D.review || D.meta?.eta_year !== 2025;
  if (D.review) $('#scopeHint').textContent = t('laterScope');
  $('#firstPass').hidden = $('#focusField').hidden = $('#focusRecord').hidden = !result;
  if (!result) return;
  const {sites, first, whole, share} = result;
  const options = $('#focusSite'), grid = $('#focusSites');
  const requested = part() === 'recheck' && Number(new URLSearchParams(location.hash.slice(1)).get('farm'));
  const current = D.review?.has(requested) ? requested : Number(options.value) || plan.example?.id;
  $('#areaComparison').innerHTML = t('scopeCoverage', {n:sites.length, of:plan.of, first:first.toFixed(1),
    whole:whole.toFixed(1), share:Math.round(share)});
  $('#scopeRule').textContent = t('scopeEligible', RULES.confidence.high) + ' ' + sectionMethod(t);
  const buttons = sites.map(({farm:f, polygon}) => {
    const [w,s,e,n] = f.bbox;
    const k = Math.cos(f.center[1]*Math.PI/180);
    const scale = Math.min(86/((e-w)*k), 48/(n-s));
    const project = ring => ring.map(([x,y]) =>
      [(50+(x-(w+e)/2)*k*scale).toFixed(2), (30-(y-(n+s)/2)*scale).toFixed(2)]).join(' ');
    const button = document.createElement('button');
    button.type = 'button';
    button.value = f.id;
    const wider = checkWholeSite(D.review?.get(f.id));
    button.title = t('farm',{id:f.id});
    if (wider) button.title += ' · '+t('fieldGeneral');
    button.setAttribute('aria-label',button.title);
    button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 100 60">
      <polygon class="plot" points="${project(f.outline)}"/>
      <polygon class="first${wider ? ' wider' : ''}" points="${project(polygon)}"/></svg>`;
    return button;
  });
  grid.replaceChildren(...buttons);
  options.replaceChildren(...buttons.map(button => new Option(t('farm',{id:button.value}),button.value)));
  if (D.review) {
    renderRecheck();
    const select = $('#recheckSite');
    select.replaceChildren(...buttons.map(b => new Option(t(b.value === '53' ? 'exampleLabel' : 'farm',{id:b.value}),b.value)));
    select.onchange = () => choose(select.selectedIndex);
    $('#otherSite').onclick = () => {
      D.kind = 'heat';
      choose(sites.findIndex(x => x.farm.id === (select.value === '259' ? 53 : 259)));
    };
    for (const b of document.querySelectorAll('#laterMode button')) b.onclick = () => {
      D.kind = b.dataset.kind;
      renderReadings(Number(select.value));
    };
  }
  function choose(index) {
    const {farm, section, ha} = sites[index];
    const id = farm.id;
    options.selectedIndex = index;
    buttons.forEach((button,i) => {
      button.setAttribute('aria-pressed',String(index===i));
      button.tabIndex = index===i ? 0 : -1;
    });
    const review = D.review?.get(id);
    const args = {id,side:t(section.side),p:section.p,first:ha.toFixed(2),ha:ha.toFixed(2),
      whole:farm.area_ha.toFixed(2),total:farm.area_ha.toFixed(2),year:D.meta.eta_year};
    $('#focusNote').textContent = checkWholeSite(review) ? t('laterPlot',args)+' '+t('laterStop') : t('focusNote',args);
    if (review) {
      $('#laterOpen').href = `#recheck&lang=${lang}&farm=${id}`;
      renderReadings(id);
    }
    const link = mapLink(`&farm=${id}&grower=1`);
    $('#focusOpen').href = link + '&shape=1';
    $('#focusOpen').textContent = t('proofInspect', {id});
    $('#focusField').href = fieldLink(lang,id);
    $('#focusRecord').href = link + '&record=1';
    $('#focusRecord').textContent = t('recordFarm',{id});
  }
  options.onchange = () => choose(options.selectedIndex);
  grid.onclick = e => {
    const index = buttons.indexOf(e.target.closest('button'));
    if (index >= 0) choose(index);
  };
  grid.onkeydown = e => {
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const right = lang === 'ar' ? -1 : 1;
    const delta = {ArrowRight:right,ArrowLeft:-right,ArrowUp:-cols,ArrowDown:cols}[e.key];
    if (!delta) return;
    e.preventDefault();
    const index = options.selectedIndex + delta;
    if (!buttons[index]) return;
    choose(index);
    buttons[index].focus();
  };
  choose(Math.max(0,sites.findIndex(x => x.farm.id === current)));
}

function renderLossBaseline(plan) {
  const el = $('#benchmark');
  const baseline = lossBaseline(plan);
  el.hidden = true;
  el.replaceChildren();
  if (!baseline?.added.length) return;
  const {common, added, dropped} = baseline;
  const ids = items => list(items.map(f => String(f.id)));
  el.innerHTML = `<div><h3>${t('lossQuestion')}</h3>
      <p class="take">${t('lossAnswer', {common, n:plan.n, raw:baseline.share, share:plan.share})}</p>
    </div><div><p>${t('lossSwitch',{in:ids(added),out:ids(dropped),need:RULES.needPerPalm})}</p>
      ${added.map((f,i) => `<a class="link" href="${pairLink(lang,f.id,dropped[i].id,plan.n,true)}">${t('lossPair',{a:f.id,b:dropped[i].id})}</a>`).join('')}
      <p class="cap">${t('lossLimit')}</p>
    </div>`;
  el.hidden = false;
}

// Use the default survey budget throughout Proof, including the sensitivity tests.
// The outlines share a metre scale. The bars below them share a separate volume scale.
function renderProofCase(plan, section) {
  const el = $('#proofCase'), pilot = $('#proofPilot');
  el.hidden = true;
  pilot.hidden = true;
  el.replaceChildren();
  renderLossBaseline(D.meta && !D.meta.sample ? plan : null);
  if (!plan || !D.meta || D.meta.sample) return;
  const {n, count, of, share, area, example, extra, rank, size} = plan;
  if (n > 1 && count > n && share > area) {
    $('#proofH').textContent = t('proofQuestion', {visits: visitCount(lang, n)});
    $('#proof .blead').innerHTML = t('proofCoverage', {n, of: fmt(of), share, area, match: visitCount(lang, count)});
  }
  if (extra.length && n > extra.length) {
    pilot.querySelector('p').textContent = t('proofPilot', {common: n - extra.length, union: n + extra.length});
    pilot.querySelector('a').href = planLink('field', n);
    pilot.hidden = false;
  }
  const other = extra[0];
  if (!example || !other || example.beyond_m3 <= other.beyond_m3) return;
  const sites = [example, other];
  const ky = 110574, kx = 111320 * Math.cos((example.center[1] + other.center[1]) * Math.PI / 360);
  const scale = Math.min(...sites.map(({bbox: [w, s, e, n]}) =>
    Math.min(216 / ((e - w) * kx), 132 / ((n - s) * ky))));
  const link = f => mapLink(`&farm=${f.id}&grower=1&shape=1`);
  const sketch = f => {
    const [w, s, e, n] = f.bbox;
    const points = f.outline.map(([x,y]) => [
      (120 + (x - (w + e) / 2) * kx * scale).toFixed(2),
      (78 - (y - (s + n) / 2) * ky * scale).toFixed(2)]).join(' ');
    return `<a href="${link(f)}">
      <span class="farmName">${t('farm', {id: f.id})}</span>
      <span class="farmArea">${t('proofArea', {ha: f.area_ha})}</span>
      <svg viewBox="0 0 240 156" aria-hidden="true">
        <path d="M1 14V1H14M226 1H239V14M239 142V155H226M14 155H1V142" stroke="currentColor" stroke-opacity=".55" fill="none"/>
        <polygon points="${points}"/>
      </svg>
      <bdi class="volume num">${fmt(f.beyond_m3)}${NB}${t('m3')}</bdi>
      <span class="measure" aria-hidden="true"><i style="width:${(100 * f.beyond_m3 / example.beyond_m3).toFixed(2)}%"></i></span>
    </a>`;
  };
  const id = example.id;
  el.innerHTML = `<div>
      <h3>${t('proofFarm', {id})}</h3>
      <p class="take">${t('proofRank', {id, other: other.id, size: rankLabel(lang, size), rank: rankLabel(lang, rank)})}</p>
      ${section ? `<p>${t('proofGrower', {side: t(section.side), p: section.p, year: D.meta.eta_year})}</p>` : ''}
      <p class="cap">${t('proofField')}</p>
      <div class="proofActions"><a class="btn" href="${link(example)}">${t('proofInspect', {id})}</a>
        <a class="link" id="proofPlan" href="${planLink('planner', n)}">${t('proofPlan')}</a>
        <a class="link" href="#feedback&lang=${lang}">${t('userLink')}</a>
        ${D.review ? `<a class="link" id="proofLater" href="#recheck&lang=${lang}">${t('laterCases')}</a>` : ''}</div>
    </div>
    <figure><div class="proofFarms">${sites.map(sketch).join('')}</div>
      <figcaption class="cap">${t('proofScale', {need: RULES.needPerPalm})}</figcaption>
    </figure>`;
  el.hidden = false;
}

// Map and planner use the same shortlist. A link carries the budget, never inspection records.
const isPlanSection = p => ['planner','field','cost'].includes(p);
const planLink = (section = 'planner', n = D.plan.n) => `#${section}&lang=${lang}&visits=${n}`;
const siteLink = (f, record = false) => mapLink(`&farm=${f.id}&visits=${D.plan.n}${record ? '&record=1' : ''}`);
function firstCheck(f) {
  return inspectionCheck(f, D.cells, D.median, t, D.review?.get(f.id)).text;
}

function renderPlan(budget) {
  const plan = D.plan = inspectionPlan(D.farms, budget);
  $('#impactCost').hidden = $('#planner').hidden = $('#itinerary').hidden = $('#fieldLink').hidden = $('.planNotes').hidden = !plan;
  if (!plan) return;
  const {top, n, max, share, area, random, example, rank, size, extra, count, total} = plan;
  D.visits = n;
  const slider = $('#visits');
  slider.max = max;
  slider.value = n;
  $('#budgetN').value = fmt(n);
  for (const key of ['fewer', 'extra']) $('#' + key).setAttribute('aria-label', t(key));
  $('#fewer').disabled = n === 1;
  $('#extra').disabled = n === max;
  $('#comparison').innerHTML = t(n === 1 ? 'compareOne' : 'compare', {n, share});
  $('#match').textContent = t(count === n ? 'sameVisits' : 'equalVisits', {count});
  $('#definition').textContent = t('gapDefinition', {need: RULES.needPerPalm});
  $('#modelScope').textContent = t('modelScope', {year: D.meta?.eta_year || '—', volume: fmt(plan.volume), total: fmt(total)});
  if (plan.of !== D.farms.length) $('#modelScope').textContent += ' ' + t('coverageLine', {n: plan.of, all: D.farms.length});
  $('#planBars').innerHTML = [['byModel', share], ['byArea', area], ['byChance', random]]
    .map(([key, v]) => `<div><dt>${t(key)}</dt><dd>${v}%</dd><dd class="planTrack" aria-hidden="true"><i style="width:${v}%"></i></dd></div>`).join('');
  const trial = shortlistTest(D.farms, plan);
  $('#stability').hidden = !trial;
  if (trial) {
    $('#stability span').textContent = n === 1 ? t('testOne', trial.site(top[0])) : t('retained', trial);
    $('#stability a').href = '#needBlock&lang=' + lang;
  }
  $('#caseTest').hidden = !example || !trial;
  if (example && trial) {
    const record = trial.site(example);
    $('#caseTest').textContent = t(record.stable ? 'consistent' : 'varying', rankCopy(lang, record));
  }
  $('#compareCase').hidden = $('#caseCheck').hidden = $('#caseLink').hidden = $('#casePair').hidden = $('#areaLink').hidden = !example;
  $('#change').textContent = example ? t('change', {common: n - extra.length, n, id: example.id, rank, size}) : t('noChange');
  if (example) {
    const other = extra[0];
    $('#compareCase').href = pairLink(lang,example.id,other.id,n,true);
    $('#casePair').textContent = t('examplePair', {first: example.id, second: other.id,
      small: example.area_ha, large: other.area_ha, high: fmt(example.beyond_m3), low: fmt(other.beyond_m3)});
    $('#areaLink').href = siteLink(other);
    $('#areaLink').textContent = t('areaLink', {id: other.id});
    $('#caseCheck').textContent = t('caseStart', {id: example.id}) + ' ' + firstCheck(example);
    $('#caseLink').href = siteLink(example);
    $('#caseLink').textContent = t('caseLink', {id: example.id});
  }
  $('#planStatus').textContent = '';
  $('#startBtn').textContent = t(n === 1 ? 'showOne' : 'startBtn', {n});
  $('#startBtn').href = mapLink('&show=top&visits=' + n);
  $('#coverPlan').href = planLink('planner', Math.min(RULES.top, plan.max));
  $('#nav [data-to="act"]').href = planLink();
  $('#overviewPlan').href = planLink('planner', Math.min(RULES.top, plan.max));
  $('#pumpingLink').href = $('#fieldLink').href = planLink('field');
  $('#startH').textContent = t('startH', {n, farmsN: NOUNS[lang].farms(n)});
  $('#topList').innerHTML = top.map(f => {
    const p = (f.beyond_m3 / total * 100).toFixed(1);
    return `<li><a class="farm" href="${siteLink(f)}"><span class="n">${t('farm', {id: f.id})}</span><span class="v">${m3(f.beyond_m3)}</span>
      <span class="sh"><i aria-hidden="true"><b style="width:${(f.beyond_m3 / top[0].beyond_m3 * 100).toFixed(1)}%"></b></i><span>${t('shareOf', {p: p === '0.0' ? '<0.1' : p})}</span></span>
      <span class="first">${firstCheck(f)}</span></a>
      <a class="link fieldLink" href="${fieldLink(lang,f.id,n)}" aria-label="${t('fieldChoose')} · ${t('farm',{id:f.id})}">${t('fieldChoose')}</a></li>`;
  }).join('');
  $('#impactCost').href = $('#goCost').href = planLink('cost');
  renderCosts();
  $('#fieldSummary').textContent = t(lossBaseline(plan)?.comparison ? 'fieldThird' : 'fieldSummary',
    {n, union: n + extra.length});
  $('#extraSites div').innerHTML = checklistSites(plan).map(f =>
    `<a href="${fieldLink(lang,f.id,n)}&sheet=1">${t('farm', {id:f.id})}</a>`).join('');
  renderPlanMap();
  if ($('#field').open) renderOutcomes();
}

// Costs are local working assumptions. No price or budget enters a shared link.
function renderCosts() {
  const inputs = [...document.querySelectorAll('#assumptions input')];
  const [minutes,hourly,travel,setup,budget] = inputs.map(el=>{
    const raw = el.value.trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    const valid = /^\d+$/.test(raw) && (el.id==='minutes' ? +raw>=1 && +raw<=1440 : +raw<=1e6);
    el.setAttribute('aria-invalid',String(!valid));
    return valid ? +raw : NaN;
  });
  const cost = fieldCosts(D.plan,{minutes,hourly,travel,setup,budget});
  const apply = $('#applyBudget');
  $('#costs').hidden = !cost;
  apply.hidden = !cost?.fits;
  $('#capacity').textContent = !cost ? t('costError') : cost.fits ?
    t('costFits',{n:cost.fits,max:D.plan.max}) : t('costLow');
  if (!cost) return;
  const nf = new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  $('#costs tbody').innerHTML = cost.rows.map((row,i)=>`<tr>
    <th scope="row">${t(['costChosen','costSize','costTrial'][i])}</th>
    <td>${row.n}</td><td>${nf.format(row.hours)}</td><td>${nf.format(row.cost)}</td></tr>`).join('');
  apply.textContent=t('costFit',{n:cost.fits});
  apply.onclick=()=>{
    adjust(cost.fits);
    $('#visits').focus({preventScroll:true});
    jump(true);
  };
}
$('#assumptions').oninput=renderCosts;
$('#costReset').onclick=()=>{
  for (const input of document.querySelectorAll('#assumptions input')) input.value=input.defaultValue;
  renderCosts();
};
$('#costPilot').onclick=()=>printSheet(true);

// North stays up in both languages. Project the exported outlines into local metres once.
function drawSites(map) {
  const [west, south, east, north] = D.meta?.box || [
    Math.min(...D.farms.map(f => f.bbox[0])), Math.min(...D.farms.map(f => f.bbox[1])),
    Math.max(...D.farms.map(f => f.bbox[2])), Math.max(...D.farms.map(f => f.bbox[3]))];
  const xScale = 600 / (east - west), yScale = xScale * 110574 / (111320 * Math.cos((north + south) * Math.PI / 360));
  D.xy = ([x, y]) => [Math.round((x - west) * xScale * 10) / 10, Math.round((north - y) * yScale * 10) / 10];
  const height = D.xy([east, south])[1];
  map.setAttribute('viewBox', `-14 -14 628 ${height + 28}`);
  map.innerHTML = D.farms.map((f, i) => `<path data-index="${i}" d="M${f.outline.map(D.xy).join(' ')}Z"/>`).join('') +
    '<g class="locator"><circle class="pointer" r="18"/><line class="pointer"/><text/></g>';
  return [...map.querySelectorAll('path')];
}
function showPointer(map, focus) {
  const pointer = map.querySelector('.locator');
  pointer.style.display = focus ? '' : 'none';
  if (focus) {
    const [x, y] = D.xy(focus.center), sign = x > 300 ? -1 : 1, dy = y < 80 ? 54 : -54;
    pointer.setAttribute('transform', `translate(${x} ${y})`);
    pointer.querySelector('line').setAttribute('x1', 13 * sign);
    pointer.querySelector('line').setAttribute('y1', 13 * Math.sign(dy));
    pointer.querySelector('line').setAttribute('x2', 54 * sign);
    pointer.querySelector('line').setAttribute('y2', dy);
    const name = pointer.querySelector('text');
    name.setAttribute('x', 62 * sign);
    name.setAttribute('y', dy + 7);
    name.setAttribute('text-anchor', sign > 0 ? 'start' : 'end');
    name.textContent = t('farm', {id: focus.id});
  }
}

function renderPlanMap() {
  const map = $('#siteMap'), {largest, top} = D.plan;
  const focus = D.preview || D.plan.example;
  const area = D.strategy === 'area';
  $('#mapSelect').setAttribute('aria-label', t('switchMap'));
  for (const b of $('#mapSelect').children) b.setAttribute('aria-pressed', String(b.dataset.strategy === D.strategy));
  if (!D.shapes) D.shapes = drawSites(map);
  const selected = new Set(area ? largest : top);
  const picker = $('#mapFarm');
  if (picker.lang !== lang) {
    picker.lang = lang;
    picker.setAttribute('aria-label', t('previewSearch'));
    picker.replaceChildren(new Option(t('previewSearch'), ''), ...D.farms.map((f, i) => new Option(t('farm', {id: f.id}), i)));
  }
  picker.value = D.preview ? String(D.farms.indexOf(D.preview)) : '';
  D.shapes.forEach((path, i) => {
    path.classList.toggle('chosen', selected.has(D.farms[i]));
    path.classList.toggle('unranked', D.farms[i].beyond_m3 == null);
    path.classList.toggle('active', D.farms[i] === D.preview);
  });
  showPointer(map, focus);
  const mode = t(area ? 'byArea' : 'byModel');
  $('#gridCap').textContent = mode + ' · ' + t('mapNote');
  if (focus) $('#gridCap').textContent += ' ' + t(focus.beyond_m3 == null ? 'unranked' : selected.has(focus) ? 'markedIn' : 'markedOut', {id: focus.id});
  $('#preview').hidden = !D.preview;
  if (!D.preview) { $('#gridCap').textContent += ' ' + t('previewLabel'); return; }
  const gap = focus.beyond_m3 == null ? t('previewNone') : t('previewGap', {v: fmt(focus.beyond_m3)});
  $('#previewData').textContent = t('previewInfo', {n: fmt(focus.palms), area: focus.area_ha}) + ' · ' + gap;
  $('#previewCheck').textContent = firstCheck(focus);
  $('#previewOpen').textContent = t('previewOpen', {id: focus.id});
  $('#previewField').href = fieldLink(lang,focus.id,D.plan.n);
  $('#previewOpen').href = siteLink(focus);
}
function previewSite(index) {
  D.preview = index === '' ? null : D.farms[index];
  renderPlanMap();
}
$('#mapFarm').onchange = e => previewSite(e.target.value);
$('#siteMap').onclick = e => {
  const path = e.target.closest('path[data-index]');
  if (path) previewSite(path.dataset.index);
};
$('#previewReset').onclick = () => { previewSite(''); $('#mapFarm').focus({preventScroll: true}); };
$('#mapSelect').onclick = e => {
  if (!e.target.dataset.strategy) return;
  D.strategy = e.target.dataset.strategy;
  renderPlanMap();
};

function adjust(n) {
  renderPlan(n);
  if (D.plan) history.replaceState(null, '', planLink());
}
$('#visits').oninput = e => adjust(+e.target.value);
$('#fewer').onclick = () => adjust(D.visits - 1);
$('#extra').onclick = () => adjust(D.visits + 1);
$('#exportPlan').onclick = () => {
  if (!D.plan) return;
  const sites = D.plan.top;
  downloadBoundaries(`liwa-priority-${sites.length}-${lang}`, siteGeoJSON(sites, D.meta, lang, sites, firstCheck));
};
$('#copyPlan').onclick = async () => {
  const url = new URL(planLink(), location.href).href;
  try { await navigator.clipboard.writeText(url); $('#planStatus').textContent = t('copied'); }
  catch { $('#planStatus').textContent = t('copyFail', {url}); }
};

// One inspection in the overlap counts for both methods. Unresolved visits have no verdict.
function renderOutcomes() {
  if (!D.plan || !$('#field').open) return;
  const el = $('#outcomes');
  let results;
  try {
    results = fieldResults(D.plan, f => JSON.parse(localStorage.getItem(visitKeyFor(f))), liwaToday(), D.cells);
  } catch { el.textContent = t('fieldBlocked'); return; }
  const {all, pilot, flagged, paired, lower, wellPaired, wellLower} = results;
  const sites = checklistSites(D.plan);
  document.querySelectorAll('#extraSites a').forEach((link,i) => {
    link.textContent = t('farm', {id:sites[i].id}) + (pilot.completed.has(sites[i]) ? ' ✓' : '');
  });
  const row = (key, tally) => `<div><b>${t(key)}</b><span class="num">${t('fieldTally', tally)}</span></div>`;
  el.innerHTML = `<b class="num">${t('paperProgress', pilot)}</b>` +
    (pilot.model ? row('byModel', pilot.model) + row('byArea', pilot.area) : '') +
    (pilot.loss ? row('byLoss', pilot.loss) : '') +
    (all.done ? row('allChecks', all) : `<p>${t('fieldEmpty')}</p>`);
  if (flagged) el.append(t('flagged', {n: flagged}));
  if (results.zones.n) {
    const p = document.createElement('p');
    p.textContent = t('zoneResults',results.zones);
    el.append(p);
  }
  if (paired) {
    const rates = document.createElement('p');
    rates.textContent = t('fieldRates', {done: paired, lower});
    el.append(rates);
  }
  const wells = document.createElement('p');
  wells.textContent = wellPaired ? t('fieldWells', {done: wellPaired, lower: wellLower}) : t('fieldNoWells');
  el.append(wells);
  const heading = document.createElement('h4');
  heading.textContent = t('repairH');
  el.append(heading);
  for (const row of results.repairs) {
    const p = document.createElement('p');
    const site = document.createElement('a');
    site.href = siteLink(row, true);
    site.textContent = t('farm', {id:row.id});
    p.append(site, ' · ', t(row.prompt), ' · ', repairText(lang, row));
    el.append(p);
  }
  const note = document.createElement('p');
  note.textContent = t(results.repairs.length ? 'repairLimit' : 'repairEmpty');
  el.append(note);
}
$('#field').ontoggle = renderOutcomes;
addEventListener('pageshow', renderOutcomes);
addEventListener('storage', renderOutcomes);

// Blank field sheet: only public map data goes into print or PDF, never local records.
function printOutline(f) {
  const [w,s,e,n] = f.bbox, k = Math.cos(f.center[1]*Math.PI/180);
  const scale = Math.min(96/((e-w)*k), 48/(n-s));
  const point = ([x,y]) => [50+(x-(w+e)/2)*k*scale,25-(y-(n+s)/2)*scale];
  const polygon = ring => ring.map(point).join(' ');
  const area = !checkWholeSite(D.review?.get(f.id)) && firstCheckArea(f,D.cells);
  return `<svg aria-hidden="true" viewBox="0 0 100 50"><polygon points="${polygon(f.outline)}" fill="none" stroke="black" stroke-width="2"/>
    ${area ? '<polygon points="'+polygon(area.polygon)+'" fill="#12202a"/>' : ''}</svg>`;
}
function checklistSites(plan) {
  return [...plan.top, ...plan.extra].sort((a,b) => a.id - b.id);
}
function printSheet(compare) {
  // Hide strategy membership, rank and different prompts from the comparison checklist.
  const sites = compare ? checklistSites(D.plan) : D.plan.top;
  const rows = sites.map(f => `<tr><td>${compare ? f.id : `<a href="${fieldLink(lang,f.id,D.plan.n)}">${f.id}</a>${printOutline(f)}`}</td>
    <td dir="ltr">${f.center[1].toFixed(5)},<br>${f.center[0].toFixed(5)}</td>${compare ? '' : '<td>' + firstCheck(f) + '</td>'}<td></td></tr>`).join('');
  const headers = compare ? ['siteId','printLocation','fieldPrompt'] : ['siteId','printLocation','printCheck','printNotes'];
  $('#fieldSheet').innerHTML = `<h1>${t(compare ? 'fieldTitle' : 'printTitle')} · ${sites.length}</h1>
    <p>${compare ? t('fieldCheck') : t('checkSite')+' '+t('printKey')}</p>
    <p>${t('sourceLine', {years: years() || '—', year: D.meta?.eta_year || '—'})}</p>
    <table><thead><tr>${headers.map(key => `<th>${t(key)}</th>`).join('')}</tr></thead>
    <tbody>${rows}</tbody></table><p>${t('aboveIncl')}</p>`;
  document.body.classList.add('printPlan');
  window.print();
}
$('#printPlan').onclick = () => printSheet(false);
$('#printComparison').onclick = () => printSheet(true);
addEventListener('afterprint', () => document.body.classList.remove('printPlan'));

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

// Compare visits to reach the same unrounded modeled volume, not predicted savings.
function renderStrip(plan) {
  const el = $('#strip');
  el.hidden = !plan || !D.meta || D.meta.sample || plan.count === plan.n;
  if (el.hidden) return;
  const bar = (label, count) => {
    const marks = Array.from({length:plan.count}, (_, i) => i < count ? '<i></i>' : '<i class="empty"></i>').join('');
    return `<div><dt>${t(label)}</dt><dd>${visitCount(lang,count)}</dd>
      <dd class="visits" aria-hidden="true">${marks}</dd></div>`;
  };
  el.innerHTML = `<figcaption>${t('abLead', {share:plan.share})}
      <span class="cap">${t('targetNote')}</span></figcaption>
    <dl class="num">${bar('byModel',plan.n)}${bar('byArea',plan.count)}</dl>`;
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
  el.innerHTML = `<h3>${t('needIfQ', {need})}</h3><p class="take">${t(most ? 'needTake' : 'needStable', {lo, hi, tests: ifs.length, k: fmt(minKept), n: fmt(n)})}</p>
    <p class="cap">${t('needKey', {n: fmt(n), farmsN: N.farms(n), need})}</p>
    <div class="need" role="list">${ifs.map(w => `<div class="nrow${w.need === need ? ' ours' : ''}" role="listitem">
      <span class="nl"><span>${t('needRow', {need: fmt(w.need)})}</span>${w.need === need ? `<small>${t('needOurs')}</small>` : ''}</span>
      <span class="sq" aria-hidden="true">${base.top.map(id => `<i${w.top.includes(id) ? '' : ' class="out"'}></i>`).join('')}</span>
      <span class="nk">${t('needKept', {k: fmt(kept(w)), n: fmt(n)})}<small>${t('needTotal', {v: m3(w.total)})}</small></span></div>`).join('')}</div>
    ${mostly ? `<p class="cap">${t('needMostly', {need: fmt(mostly.need), v: m3(mostly.total), base: m3(base.total), ours: need})}</p>` : ''}
    ${more([t('needIfLead', {n: fmt(n), farmsN: N.farms(n), list: needList(need)}), most === 0 ? t('needIfSame', {n: fmt(n)}) : t('needIfDiff', {n: fmt(n), k: fmt(most)})])}`;
}

function proofBar(cls, label, value, max, text) {
  return `<div class="vrow ${cls}"><span>${t(label)}</span>
    <span class="bar"><i aria-hidden="true" style="width:${(value / max * 100).toFixed(2)}%"></i><span>${text}</span></span></div>`;
}

/* The proof, drawn: one row a farm on a shared line from 0, the twin's count (yellow, a palm it found) and
   the count by hand (a ring), the gap between them as a line, the difference at the end. The expandable table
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
['hero', 'overview', 'impact', 'how', 'proof', 'act', 'limits'].forEach(id => spy.observe(document.getElementById(id)));

function jump(smooth) {
  const p = part(), el = p && document.getElementById(p);
  if (!el) return;
  if (p === 'recheck') {
    if (!D.review) return ($('#firstPass').hidden ? $('#impact') : $('#laterUnavailable')).scrollIntoView({block:'center'});
    const id = Number(new URLSearchParams(location.hash.slice(1)).get('farm'));
    if (D.review.has(id) && Number($('#recheckSite').value) !== id) {
      $('#recheckSite').value = id;
      $('#recheckSite').onchange();
    } else remember();
  }
  if (el.tagName === 'DETAILS') el.open = true;                    // #sources opens the sources and methods
  el.scrollIntoView({block: 'start', behavior: smooth === true && !still.matches ? 'smooth' : 'instant'});
}
/* a link to a part of this page glides there and the address keeps the part; it never jumps */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  history.pushState(null, '', a.getAttribute('href'));
  // Proof always describes the initial lists, even after someone changes the planner slider.
  if (isPlanSection(part()) && requestedVisits() && requestedVisits() !== D.visits) renderPlan(requestedVisits());
  jump(true);
  if (a.id === 'skip') $('#overviewH').focus({preventScroll: true});
});

/* the top row: clear over the picture, a solid night bar once the picture has gone by, its yellow line as
   far along as you are down the page; on a phone it steps out of the way while you read down and comes back
   as soon as you scroll up */
let lastY = scrollY, queued = false;
function bar() {
  queued = false;
  const top = $('#top'), y = scrollY, h = $('#hero').offsetHeight - top.offsetHeight, end = document.documentElement.scrollHeight - innerHeight;
  // Keep the last lines of the photograph credit from showing through the navigation.
  top.classList.toggle('solid', y >= h - $('#picCap').offsetHeight);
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
addEventListener('hashchange', () => {
  const requestedLang = new URLSearchParams(location.hash.slice(1)).get('lang');
  if (isPlanSection(part())) D.visits = requestedVisits();
  if (['ar','en'].includes(requestedLang) && lang !== requestedLang) {
    lang = requestedLang;
    render();
  } else if (isPlanSection(part())) renderPlan(D.visits);
  jump(true);
});

(async () => {
  const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const [meta, farms, checks, cells, data] = await Promise.all(['meta', 'farms', 'checks', 'cells', 'recheck'].map(name => get('data/' + name + '.json')));
  Object.assign(D, {meta, farms: farms || [], checks, cells, data});
  D.review = recheckIndex(meta,D.farms,cells,data);
  D.farms.forEach(f => { f.depth = depthMmOf(f); });
  render(); remember();
  if (document.fonts && part()) await document.fonts.ready;
  jump();
})();
render();
