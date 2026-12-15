// The About page's band pictures, taken from the real twin: node tools/about_pictures.mjs [URL]
//
// Start the site first (python -m http.server 8000 --directory site), then run this. It opens the map in
// headless Chrome, hides every panel, frames three views and saves them as JPEGs in site/pics:
//   how.jpg    the palms view: every yellow light is a palm the twin found
//   proof.jpg  one farm counted by hand (farm 189), its outline drawn, its palms inside
//   act.jpg    the depth view with the 10 farms that lose the most shown, the rest stepped back
// The pictures are our render on EOX's Sentinel-2 cloudless 2024; the About page credits EOX beside each.
// Needs Node 22 or later and Chrome (set CHROME=/path/to/chrome if it is not found). No keys, nothing sent.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL_ = process.argv[2] || 'http://localhost:8000/';
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'site', 'pics');
const W = 1920, H = 760;                       // wide and low: the page shows a strip about 40% of the screen tall
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROMES = [process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'].filter(Boolean);
const chrome = CHROMES.find(p => fs.existsSync(p));
if (!chrome) { console.error('Chrome not found: set CHROME=/path/to/chrome'); process.exit(1); }

const port = 9500 + Math.floor(Math.random() * 400), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'liwa-pics-'));
const proc = spawn(chrome, ['--headless=new', '--no-first-run', '--enable-unsafe-swiftshader', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, 'about:blank'], {stdio: 'ignore'});
let targets;
for (let i = 0; i < 60 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); } }
const ws = new WebSocket(targets.find(x => x.type === 'page').webSocketDebuggerUrl);
await new Promise(r => { ws.onopen = r; });
let id = 0; const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({id: i, method, params})); });
const ev = async expression => {
  const r = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result?.result?.value;
};
// wait until the land under the view has drawn
const settle = () => ev(`new Promise(r => { const t0 = performance.now(), t = setInterval(() => {
  const ok = twin.map.layerManager.layers.filter(l => l.id.startsWith('terrain')).every(l => !l.state?.tileset || l.state.tileset.isLoaded);
  if ((ok && performance.now() - t0 > 2000) || performance.now() - t0 > 25000) { clearInterval(t); r(1); } }, 250); })`);
const shot = async name => {
  const s = await send('Page.captureScreenshot', {format: 'jpeg', quality: 80});
  fs.writeFileSync(path.join(OUT, name), Buffer.from(s.result.data, 'base64'));
  console.log('wrote site/pics/' + name);
};
const view = async (lon, lat, v) => { await ev(`(twin.flyTo(${lon}, ${lat}, ${JSON.stringify(v)}, 0), 1)`); await sleep(2500); await settle(); };

fs.mkdirSync(OUT, {recursive: true});
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', {width: W, height: H, deviceScaleFactor: 1, mobile: false});
await send('Page.navigate', {url: `${URL_}#lang=en&mode=palms`});
await ev(`new Promise(r => { const t = setInterval(() => { if (window.twin && twin.S.n > 0 && document.querySelector('#enter')) { clearInterval(t); r(1); } }, 250); })`);
await sleep(1500);
await ev(`(document.querySelector('#enter').click(), 1)`); await sleep(12000);
// the picture is the scene alone: no panels, no labels, no marks
await ev(`(() => { const s = document.createElement('style');
  s.textContent = 'body>*:not(#map):not(canvas){visibility:hidden!important} #map,#map *{visibility:visible!important}';
  document.head.appendChild(s); twin.S.labelled = []; return 1; })()`);

// 1. palms: the heart of the oasis from a low angle, every light a palm
await ev(`(twin.setMode('palms'), 1)`); await sleep(1500);
await view(53.772, 23.138, {zoom: 14.6, pitch: 50, bearing: 18});
await shot('how.jpg');

// 2. proof: farm 189, counted by hand, in the middle of the oasis, its outline
// lit; its 30 m water squares left off (inside = null), as this picture is about palms; just short of the
// close-up, so its palms stay lights
await ev(`(() => { const i = twin.S.farms.findIndex(f => f.id === 189); twin.S.farms[i].inside = null; twin.select(i); return 1; })()`); await sleep(1500);
const c = await ev(`twin.S.farms.find(f => f.id === 189).center`);
// at twice the pixels on half the screen, so the farm and its outline are twice as large in the same picture
await send('Emulation.setDeviceMetricsOverride', {width: W / 2, height: H / 2, deviceScaleFactor: 2, mobile: false}); await sleep(1500);
await view(c[0] - 0.004, c[1], {zoom: 15.15, pitch: 40, bearing: 10});   // aimed about 400 m west, so the farm sits mid-picture and survives a phone's crop
await shot('proof.jpg');
await send('Emulation.setDeviceMetricsOverride', {width: W, height: H, deviceScaleFactor: 1, mobile: false}); await sleep(1500);
await ev(`(twin.select(-1), 1)`); await sleep(800);

// 3. act: the depth view framed on the 10 farms that lose the most, the others stepped back
await ev(`(document.querySelector('#showTop').onclick(), 1)`); await sleep(7000); await settle();
await ev(`(twin.S.labelled = [], twin.schedule(), 1)`); await sleep(800);
await shot('act.jpg');

ws.close(); proc.kill();
await new Promise(r => { proc.once('exit', r); setTimeout(r, 5000); });   // Chrome lets go of its profile, then it goes
try { fs.rmSync(prof, {recursive: true, force: true}); } catch { /* a temporary folder; the system clears it */ }
process.exit(0);
