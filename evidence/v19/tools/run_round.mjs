// Executor de rodadas do ciclo v19 em Chrome headless (CDP via WebSocket nativo do Node 22).
// Uso: node evidence/v19/tools/run_round.mjs <n> [--fn=nomeDaFuncao] [--args='["padaria"]']
// Requer a prévia local em http://localhost:4173 e o receptor de evidências em 127.0.0.1:4174.
// Roda o mesmo evidence/v19/harness.js da prévia; sem painel oculto, os timers não são desacelerados.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const args = process.argv.slice(2);
const n = Number(args.find(a => /^\d+$/.test(a)) || 0);
const fnArg = (args.find(a => a.startsWith('--fn=')) || '').slice(5);
const fnArgs = JSON.parse((args.find(a => a.startsWith('--args=')) || '--args=[]').slice(7));

const profile = mkdtempSync(path.join(tmpdir(), 'vz-round-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  '--window-size=1400,900', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function json(url, method = 'GET') {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(url, { method }); return await r.json(); } catch { await sleep(200); }
  }
  throw new Error('Chrome não respondeu em ' + url);
}

let ws; let seq = 0; const pending = new Map();
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej }));
}
async function evaluate(expression, timeoutMs = 60000) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout: timeoutMs });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}

try {
  const target = await json(`http://127.0.0.1:${PORT}/json/new?http://localhost:4173/?demo=0&runner=1`, 'PUT');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
  };
  await send('Runtime.enable');
  await sleep(1500);
  for (let i = 0; i < 100; i++) {
    try { if (await evaluate(`location.href.startsWith('http://localhost:4173') && document.readyState === 'complete'`)) break; } catch { /* carregando */ }
    await sleep(200);
  }
  await evaluate(`(async () => {
    if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    for (const k of await caches.keys()) await caches.delete(k);
    window.H = await import('/evidence/v19/harness.js?v=' + Date.now());
    return true;
  })()`);
  if (fnArg) {
    const out = await evaluate(`H[${JSON.stringify(fnArg)}](...${JSON.stringify(fnArgs)})`, 600000);
    console.log(JSON.stringify(out, null, 2));
  } else {
    await evaluate(`H.startRound(${n})`);
    const t0 = Date.now();
    let s = 'running';
    while (typeof s === 'string' && s.startsWith('running') && Date.now() - t0 < 30 * 60000) {
      await sleep(5000);
      s = await evaluate(`(() => { const s = H.summary(); return typeof s === 'string' ? s : { sev: s.sev, gateFail: s.gateFail, niches: s.niches, findings: s.findings.filter(x => !/^P3/.test(x)) }; })()`);
    }
    console.log(JSON.stringify({ round: n, seconds: Math.round((Date.now() - t0) / 1000), summary: s }, null, 2));
  }
} finally {
  try { ws && ws.close(); } catch { /* fechado */ }
  chrome.kill();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* perfil em uso */ }
}
