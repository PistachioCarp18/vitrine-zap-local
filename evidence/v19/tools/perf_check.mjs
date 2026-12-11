// Desempenho real em Chrome headless: celular médio (CPU 4×, rede 4G lenta), loja normal e loja com 200 itens.
// Mede CLS (carga + rolagem + abrir sacola), LCP, tempo até o 1º card, nós do DOM e bytes transferidos.
// Uso: node evidence/v19/tools/perf_check.mjs [nicho...]
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9336;
const BASE = process.env.BASE || 'http://localhost:4173';
const niches = process.argv.slice(2).length ? process.argv.slice(2) : ['lanchonete', 'padaria', 'petshop', 'oficina', 'barbearia', 'moda', 'floricultura'];
const profile = mkdtempSync(path.join(tmpdir(), 'vz-perf-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let ws; let seq = 0; const pending = new Map(); let bytes = 0;
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => pending.set(id, { res, rej })); };
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const OBS = `(() => { window.__cls = 0; window.__shifts = []; window.__lcp = 0;
  new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) { window.__cls += e.value; if (e.value > 0.01) window.__shifts.push(Math.round(e.value*1000)/1000 + ':' + (e.sources || []).map(s => (s.node && (s.node.id || s.node.className || s.node.nodeName) || '').toString().slice(0, 30) + '[' + Math.round(s.previousRect.y) + '→' + Math.round(s.currentRect.y) + ' h' + Math.round(s.previousRect.height) + '→' + Math.round(s.currentRect.height) + ']').join('+') + ' @' + Math.round(e.startTime)); } })).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver(l => l.getEntries().forEach(e => { window.__lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true }); })()`;
const out = {};
try {
  let t; for (let i = 0; i < 50 && !t; i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { await sleep(200); } }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === 'Network.loadingFinished') bytes += m.params.encodedDataLength || 0; if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  if (process.env.NO_SW) await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 780, deviceScaleFactor: 2, mobile: true });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: OBS });
  const measure = async (url, label) => {
    await send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await send('Emulation.setCPUThrottlingRate', { rate: 4 });
    bytes = 0; const t0 = Date.now();
    await send('Page.navigate', { url });
    let firstCard = 0;
    for (let i = 0; i < 200 && !firstCard; i++) { await sleep(50); try { if (await ev(`!!document.querySelector('.card-open-btn')`)) firstCard = Date.now() - t0; } catch {} }
    await sleep(2500);
    const load = await ev(`({ cls: window.__cls, lcp: Math.round(window.__lcp), nodes: document.getElementsByTagName('*').length, cards: document.querySelectorAll('.card-open-btn').length })`);
    await ev(`(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); })()`);
    await sleep(500);
    await ev(`(async () => { const b = document.querySelector('[data-action="add"], .add-btn, .btn-add, .card-add-btn, [aria-label^="Adicionar"], [aria-label^="Incluir"]'); b && b.click(); await new Promise(r => setTimeout(r, 400)); document.getElementById('mobile-cart-bar')?.click(); await new Promise(r => setTimeout(r, 600)); })()`);
    const after = await ev(`({ cls: window.__cls, shifts: window.__shifts })`);
    await send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    return { label, firstCardMs: firstCard, lcpMs: load.lcp, clsLoad: +load.cls.toFixed(3), clsTotal: +after.cls.toFixed(3), shifts: after.shifts.slice(0, 6), domNodes: load.nodes, cards: load.cards, kb: Math.round(bytes / 1024) };
  };
  for (const niche of niches) {
    const normal = await measure(`${BASE}/?vertical=${niche}&demo=0&p=${Date.now()}`, 'normal');
    await ev(`(() => { const k = 'vitrine_zap_local_state_v8'; const s = JSON.parse(localStorage.getItem(k)); const i0 = s.items[0];
      s.items = Array.from({ length: 200 }, (_, i) => ({ ...i0, id: 'big-' + i, name: i0.name + ' ' + (i + 1), price: 10 + i, category: (s.items[i % s.items.length] || i0).category }));
      localStorage.setItem(k, JSON.stringify(s)); })()`);
    const big = await measure(`${BASE}/?demo=0&p=${Date.now()}`, '200 itens');
    await ev(`localStorage.clear()`);
    out[niche] = [normal, big];
  }
  console.log(JSON.stringify(out, null, 1));
} finally { try { ws && ws.close(); } catch {} chrome.kill(); await sleep(400); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
