// Prints de antes/depois em Chrome headless (tela de celular 390x844, perfil limpo = mesmos dados demo).
// Uso: node evidence/v20/tools/shots.mjs <pasta-saida> <vertical:aba[:scrollSel]> ...
// Ex.: node evidence/v20/tools/shots.mjs evidence/v20/pacotes/antes petshop:dashboard petshop:customers
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9340;
const [outDir, ...specs] = process.argv.slice(2);
if (!outDir || !specs.length) { console.error('uso: shots.mjs <saida> <vertical:aba[:seletor]> ...'); process.exit(2); }
mkdirSync(outDir, { recursive: true });

const profile = mkdtempSync(path.join(tmpdir(), 'vz-shots-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

let ws; let seq = 0; const pending = new Map();
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => pending.set(id, { res, rej })); };
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}

try {
  let target;
  for (let i = 0; i < 50 && !target; i++) { try { target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { await sleep(200); } }
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  for (const spec of specs) {
    // "@nome|/caminho|js" : página qualquer (ex.: tela do cliente), com JS opcional antes do print.
    if (spec.startsWith('@')) {
      const [name, urlPath, js] = spec.slice(1).split('|');
      const [pth, hsh = ''] = urlPath.split('#'); await send('Page.navigate', { url: `http://localhost:4173${pth}${pth.includes('?') ? '&' : '?'}_=${Date.now()}${hsh ? '#' + hsh : ''}` });
      for (let i = 0; i < 60; i++) { await sleep(250); try { if (await evaluate(`document.readyState==='complete' && !document.body.classList.contains('booting')`)) break; } catch { /* carregando */ } }
      await sleep(1000);
      if (js) { await evaluate(`(async () => { ${js} })()`); await sleep(500); }
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      const file = path.join(outDir, `${name}.png`);
      writeFileSync(file, Buffer.from(data, 'base64'));
      console.log(file);
      continue;
    }
    const [vertical, tab, sel] = spec.split(':');
    await send('Page.navigate', { url: `http://localhost:4173/?vertical=${vertical}&admin=1&aba=${tab}&_=${Date.now()}` });
    for (let i = 0; i < 60; i++) { await sleep(250); try { if (await evaluate(`document.readyState==='complete' && !!document.querySelector('#biz-admin-body') && !document.getElementById('business-admin').classList.contains('hidden')`)) break; } catch { /* carregando */ } }
    await sleep(700);
    if (sel) await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.scrollIntoView({ block: 'start' }); })()`);
    await sleep(300);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    const file = path.join(outDir, `${vertical}-${tab}${sel ? '-detalhe' : ''}.png`);
    writeFileSync(file, Buffer.from(data, 'base64'));
    console.log(file);
  }
} finally {
  try { ws && ws.close(); } catch { /* fechado */ }
  chrome.kill();
  setTimeout(() => process.exit(0), 300);
}
