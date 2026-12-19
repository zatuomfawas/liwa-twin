/* Public comparison of the same survey data as the field check. No visit or device data. */
'use strict';
const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.hash.slice(1));
let lang = ['ar','en'].includes(params.get('lang')) ? params.get('lang') :
  navigator.language.startsWith('ar') ? 'ar' : 'en';
let example = !params.has('farm') || params.get('example') === '1';
let meta, farms, cells, first, second, problem = 'fieldWait', metrics;
const visits = Number(params.get('visits'));
const t = (key,args) => words(lang)(key,args);
const nameFor = f => t('farm',{id:f.id});
const findSite = id => farms.find(f => f.id === Number(id));
const azure = i => 'rgb('+TINTS[i][1].slice(0,3).join(',')+')';

// Identical pixels per metre and absolute ET bands in both panels.
// The field check's relative-to-its-own-average colors would be misleading here.
function sketch(f, index, scale, grid) {
  const [w,s,e,n] = f.bbox, x = 111320*Math.cos(f.center[1]*Math.PI/180)*scale, y = 110574*scale;
  const point = (lon,lat) => [150+(lon-(w+e)/2)*x,119-(lat-(n+s)/2)*y];
  const outline = f.outline.map(p => point(...p).map(v=>v.toFixed(2))).join(' ');
  let squares = '';
  if (grid) {
    const {dx,dy,x0,y0} = cells;
    squares = cells.farms[f.id].map(([col,row,mm]) => {
      const [left,top] = point(x0+col*dx,y0+row*dy);
      const tone = Math.min(TINTS.length-1,Math.floor(mm/600));
      return `<rect x="${left}" y="${top}" width="${dx*x}" height="${-dy*y}" fill="${azure(tone)}"/>`;
    }).join('');
  }
  return `<svg viewBox="0 0 300 238" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs><clipPath id="edge${index}"><polygon points="${outline}"/></clipPath></defs>
    <polygon points="${outline}" fill="#324b59" stroke="#f3f5f4" stroke-width="2.5"/>
    <g clip-path="url(#edge${index})" stroke="#12202a" stroke-width=".55">${squares}</g>
  </svg>`;
}

function compare() {
  const {sites, rates, delta, peer, density} = metrics;
  const grid = delta != null && sites.every(f=>cells?.farms?.[f.id]?.length === f.valid_pixels && f.valid_pixels > 0);
  const scale = Math.min(...sites.map(f=>{
    const [w,s,e,n] = f.bbox;
    return Math.min(262/((e-w)*111320*Math.cos(f.center[1]*Math.PI/180)),212/((n-s)*110574));
  }));
  const high = delta>0 ? first : second, low = high===first ? second : first;
  const ratio = !rates.includes(null) && Math.min(...rates)>0 ? Math.max(...rates)/Math.min(...rates) : 0;
  $('#result').textContent = delta == null ? t('pairNoData') : delta === 0 ? t('pairEqual') :
    t(ratio>=1.5 ? 'pairRatio':'pairHigh',{year:meta.eta_year,high:high.id,low:low.id,
      ratio:ratio.toFixed(1),diff:fmt(Math.abs(delta))});
  $('#matched').textContent = peer === second ? t('pairMatched',{a:first.id,b:second.id}) : '';
  $('#match').hidden = !peer || peer===second;
  $('#key').textContent = t(grid?'pairScale':'pairOutline',{year:meta.eta_year});
  $('#ramp').hidden = !grid;
  $('#ramp').innerHTML = TINTS.map((_,i)=>`<i style="background:${azure(i)}"></i>`).join('');
  $('#twins').innerHTML = sites.map((f,i) => `<div>
    <h2>${nameFor(f)}</h2>${sketch(f,i,scale,grid)}
    <b>${rates[i]==null?'—':fmt(rates[i])}</b>
    <p class="unit">${t('pairWater')}</p>
    <a class="link" href="${fieldLink(lang,f.id,visits)+(example?'&example=1':'')}">${t('pairCheck',{id:f.id})}</a>
  </div>`).join('');
  document.querySelectorAll('#pair th[scope=col]').forEach((th,i)=>th.textContent = nameFor(sites[i]));
  $('#rows').innerHTML = [
    ['pairWater',rates],['pairDensity',density],['pairArea',sites.map(f=>f.area_ha.toFixed(2))],
    ['pairPalms',sites.map(f=>f.palms)],['pairTotal',sites.map(f=>f.eta_m3)],
    ['pairUse',sites.map(f=>f.palms * RULES.needPerPalm)],['pairGap',sites.map(f=>f.beyond_m3)]
  ].map(([key,values])=>`<tr><th scope="row">${t(key,{need:RULES.needPerPalm})}</th>${values.map(v =>
    '<td>'+(v==null?'—':typeof v==='string'?v:fmt(v))+'</td>').join('')}</tr>`).join('');
  $('#methodText').textContent = t('pairMethod',{need:RULES.needPerPalm});
  $('#source').textContent = t('sourceLine',{years:[...new Set([meta.image_years?.[0],meta.image_years?.at(-1)])].join('–'),year:meta.eta_year});
}

function render() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang==='ar'?'rtl':'ltr';
  document.title = t('pairTitle')+' · Liwa Twin';
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
  $('#pair').setAttribute('aria-label',t('pairTitle'));
  $('#lang').textContent=t('lang');
  $('#lang').lang=lang==='ar'?'en':'ar';
  $('#home').href='index.html#lang='+lang;
  $('#planner').href='about.html#planner&lang='+lang+'&visits='+(Number.isSafeInteger(visits)&&visits>0?visits:RULES.top);
  $('#why').href='about.html#feedback&lang='+lang;
  $('#methods').href='about.html#sources&lang='+lang;
  $('#status').textContent='';
  $('#retry').hidden=problem!=='fieldMissing';
  $('#choices').hidden=!farms;
  metrics=first && second ? pairMetrics(farms,first,second) : null;
  $('#state').hidden=!!metrics;
  $('#state').textContent=t(problem || (first && first===second?'pairSwitch':'pairInvalid'));
  $('#pair').hidden=!metrics;
  $('#example').hidden=!(metrics && example);
  if (!farms) return;
  for (const [id,current] of [['left',first],['right',second]]) {
    const select=$('#'+id);
    if (select.lang!==lang) {
      const prompt=new Option(t('fieldSelect'),'');
      prompt.disabled=true;
      select.replaceChildren(prompt,...farms.map(f=>new Option(nameFor(f),f.id)));
      select.lang=lang;
    }
    select.value=current?.id || '';
  }
  $('#matched').textContent='';
  $('#match').hidden=!first;
  if (!metrics) return;
  history.replaceState(null,'',pairLink(lang,first.id,second.id,visits,example));
  $('#example').textContent=t('pairExample',{a:first.id,b:second.id});
  compare();
}
$('#lang').onclick=()=>{lang=lang==='en'?'ar':'en';render()};
$('#retry').onclick=()=>location.reload();
$('#left').onchange=()=>{first=findSite($('#left').value);example=false;render()};
$('#right').onchange=()=>{second=findSite($('#right').value);example=false;render()};
$('#match').onclick=()=>{
  second=pairMetrics(farms,first)?.peer;
  render();
  $('#right').focus({preventScroll:true});
};
$('#copy').onclick=async()=>{
  try { await navigator.clipboard.writeText(location.href); $('#status').textContent=t('pairCopied'); }
  catch { $('#status').textContent=location.href; }
};
render();
(async()=>{
  const get=name=>fetch('data/'+name+'.json').then(r=>r.ok?r.json():null).catch(()=>null);
  [meta,farms,cells]=await Promise.all(['meta','farms','cells'].map(get));
  if (!meta || meta.sample || !Array.isArray(farms) || farms.length!==meta.farms || farms.length<2) {
    farms=null;
    problem='fieldMissing';
  } else {
    problem='';
    first=params.has('farm') ? findSite(params.get('farm')) : inspectionPlan(farms)?.example || farms[0];
    second=params.has('with') ? findSite(params.get('with')) : pairMetrics(farms,first)?.peer;
  }
  render();
})();
