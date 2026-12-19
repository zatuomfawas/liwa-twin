/* Both views use one record per mapped site. Only explicit downloads include notes. */
'use strict';
function visitDocument(lang) {
  const doc = document.implementation.createHTMLDocument(words(lang)('visit'));
  doc.documentElement.lang = lang;
  doc.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  doc.head.insertAdjacentHTML('afterbegin', '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">');
  function add(tag, text) {
    const el = doc.createElement(tag);
    el.textContent = text;
    doc.body.append(el);
    return el;
  }
  add('style', 'body{margin:2rem auto;padding:0 1rem;max-width:42rem;color:#12202a;font:1rem/1.4 system-ui;overflow-wrap:anywhere}p{white-space:pre-wrap}svg{width:100%;max-height:16rem}dt{font-weight:bold}dd{margin:0;white-space:pre-wrap}');
  return {doc, add};
}

function visitEditor(visit, language) {
  visit.innerHTML = `
    <summary class="link" data-t="visit"></summary>
    <p data-t="checkSite"></p>
    <p id="privacy" data-t="privateNote"></p>
    <label><span data-t="boundary"></span><select name="boundary">
      <option value="unchecked" data-t="unchecked"></option><option value="matches" data-t="matches"></option>
      <option value="merged" data-t="merged"></option><option value="split" data-t="split"></option>
      <option value="shifted" data-t="shifted"></option>
    </select></label>
    <p id="warning" role="status" data-t="boundaryWarning" hidden></p>
    <label><span data-t="promptSource"></span><select name="promptSource">
      <option value="noSource" data-t="noSource"></option><option value="mapPrompt" data-t="mapPrompt"></option>
      <option value="otherPrompt" data-t="otherPrompt"></option>
      <option value="paperPrompt" data-t="paperPrompt"></option>
    </select></label>
    <p id="paperHelp" data-t="paperHelp" hidden></p>
    <p id="paperOther" data-t="paperOther" hidden></p>
    <label><span data-t="observation"></span><select name="observation">
      <option value="unknown" data-t="unknown"></option><option value="wetSoil" data-t="wetSoil"></option>
      <option value="growth" data-t="growth"></option><option value="equipment" data-t="equipment"></option>
      <option value="saltFlush" data-t="saltFlush"></option>
      <option value="other" data-t="other"></option>
    </select></label>
    <label><span data-t="result"></span><select name="result">
      <option value="pending" data-t="pending"></option><option value="issue" data-t="issue"></option>
      <option value="clear" data-t="clear"></option><option value="revisit" data-t="revisit"></option>
    </select></label>
    <label id="zoneQuestion" hidden><span data-t="issueZone"></span><select name="issueZone">
      <option value="zoneUnknown" data-t="zoneUnknown"></option><option value="zoneInside" data-t="zoneInside"></option>
      <option value="zoneElse" data-t="zoneElse"></option>
    </select></label>
    <p data-t="trackHelp"></p>
    <label><span data-t="meterSource"></span><select name="meterSource">
      <option value="unconfirmed" data-t="unconfirmed"></option><option value="wellOnly" data-t="wellOnly"></option>
      <option value="sharedWell" data-t="sharedWell"></option><option value="otherWater" data-t="otherWater"></option>
    </select></label>
    <label><span data-t="baseline"></span><input name="baseline" type="date"></label>
    <label><span data-t="meter0"></span><input name="meter0" type="number" min="0" step="any" inputmode="decimal"></label>
    <label><span data-t="date"></span><input name="date" type="date"></label>
    <label><span data-t="meter"></span><input name="meter" type="number" min="0" step="any" inputmode="decimal"></label>
    <label><span data-t="repair"></span><select name="repair">
      <option value="unreported" data-t="unreported"></option><option value="fixedLine" data-t="fixedLine"></option>
      <option value="fixedSchedule" data-t="fixedSchedule"></option>
    </select></label>
    <label><span data-t="notes"></span><textarea name="notes" rows="3" maxlength="3000"></textarea></label>
    <label><span data-t="follow"></span><input name="follow" type="date"></label>
    <label><span data-t="meter2"></span><input name="meter2" type="number" min="0" step="any" inputmode="decimal"></label>
    <label><span data-t="conditions"></span><select name="conditions">
      <option value="notChecked" data-t="notChecked"></option><option value="comparable" data-t="comparable"></option>
      <option value="changedConditions" data-t="changedConditions"></option>
    </select></label>
    <p id="usage" role="status"></p>
    <button type="button" id="report" class="link" data-t="report"></button>
    <button type="button" id="clearVisit" class="link" data-t="resetVisit"></button>
    <a id="visitReturn" href="about.html#planner" class="link" data-t="returnPlan"></a>
`;
  const $ = selector => document.querySelector(selector);
  const fields = [...visit.querySelectorAll('[name]')], drafts = new Map();
  const t = (key, args) => words(language())(key, args);
  let visitKey, hasSection = false, storageOK = true, currentSheet, savedSheet;
  const defaults = {result: 'pending', boundary: 'unchecked', observation: 'unknown', meterSource: 'unconfirmed',
    promptSource: 'noSource', issueZone: 'zoneUnknown', repair: 'unreported', conditions: 'notChecked'};
  function fillVisit(data) {
    savedSheet = data?.sheet || null;
    for (const el of fields) el.value = data?.[el.name] ?? defaults[el.name] ?? '';
  }
  function refreshRecord() {
    if (!visitKey || !storageOK) return;
    try {
      // Another view may have updated the same record while this page was cached.
      const data = JSON.parse(localStorage.getItem(visitKey));
      drafts.delete(visitKey);
      fillVisit(data);
    } catch { storageOK = false; }
    updateVisit();
  }
  addEventListener('pageshow', e => { if (e.persisted) refreshRecord(); });
  addEventListener('storage', e => { if (e.key === visitKey || e.key === null) refreshRecord(); });

  function renderVisit(f, section, plan) {
    hasSection = !!section;
    currentSheet = plan && (plan.top.includes(f) || plan.extra.includes(f)) ? checklistKey(plan) : null;
    visit.querySelector('[value=paperPrompt]').disabled = !currentSheet;
    const key = visitKeyFor(f);
    if (visitKey !== key) {
      visitKey = key;
      visit.open = false;
      let draft = drafts.get(key);
      if (!draft) {
        try { draft = JSON.parse(localStorage.getItem(key)); }
        catch { storageOK = false; }
      }
      fillVisit(draft);
    }
    updateVisit();
  }
  function updateVisit(save = false, sourceChanged = false) {
    const lang = language();
    const data = Object.fromEntries(fields.map(el => [el.name, el.value]));
    if (sourceChanged) savedSheet = data.promptSource === 'paperPrompt' ? currentSheet : null;
    if (data.promptSource === 'paperPrompt') data.sheet = savedSheet;
    $('#paperHelp').hidden = data.promptSource !== 'paperPrompt';
    $('#paperOther').hidden = !data.sheet || data.sheet === currentSheet;
    $('#zoneQuestion').hidden = !hasSection || data.result !== 'issue';
    if (data.result !== 'issue' && save) {
      data.issueZone = 'zoneUnknown';
      visit.querySelector('[name=issueZone]').value = data.issueZone;
    }
    const today = liwaToday();
    for (const el of fields) if (el.type === 'date') el.max = today;
    const periods = fields.every(el => el.validity.valid) ? meterPeriods(data, today) : null;
    $('#usage').textContent = meterText(lang, periods, data.meterSource, repairComparison(data, periods));
    $('#usage').classList.toggle('error', !periods);
    const summary = $('#usageSummary');
    summary.hidden = visit.open || !periods?.elapsed;
    summary.textContent = periods?.elapsed ? $('#usage').textContent : '';
    $('#warning').hidden = !disputed(data);
    $('#report').disabled = !periods;
    if (save) {
      try {
        localStorage.setItem(visitKey, JSON.stringify(data));
        drafts.delete(visitKey);
        storageOK = true;
      } catch { drafts.set(visitKey, data); storageOK = false; }
    }
    $('#privacy').textContent = t(storageOK ? 'privateNote' : 'localFail');
  }
  visit.oninput = e => updateVisit(true, e.target.name === 'promptSource');
  $('#clearVisit').onclick = () => {
    if (!confirm(t('confirmClear'))) return;
    fillVisit();
    updateVisit(true);
    try { localStorage.removeItem(visitKey); } catch { /* warning already shown */ }
  };

  function download(f, doc, add) {
    const lang = language();
    const list = add('dl', '');
    fields.forEach(el => {
      if (el.closest('label[hidden]')) return;
      const dt = doc.createElement('dt'), dd = doc.createElement('dd');
      dt.textContent = t(el.name);
      dd.textContent = (el.tagName === 'SELECT' ? t(el.value) : el.value) || '—';
      list.append(dt, dd);
    });
    if (!$('#warning').hidden) add('p', t('boundaryWarning'));
    add('p', $('#usage').textContent);
    add('a', t('openMap')).href = new URL('index.html', location.href).href + '#farm=' + f.id + '&lang=' + lang;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['<!doctype html>', doc.documentElement.outerHTML], {type:'text/html;charset=utf-8'}));
    link.download = `liwa-${f.id}-${lang}.html`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  return {select:renderVisit, update:() => updateVisit(), download};
}
