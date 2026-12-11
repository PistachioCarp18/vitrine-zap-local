// Gera o PDF real do "Imprimir/PDF" (comprovante do cliente) e do cartão de balcão, em Chrome headless.
// Uso: node evidence/v19/tools/print_check.mjs <nicho> [saida-dir]
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9334;
const niche = process.argv[2] || 'padaria';
const outDir = process.argv[3] || '';
const profile = mkdtempSync(path.join(tmpdir(), 'vz-print-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let ws; let seq = 0; const pending = new Map();
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => pending.set(id, { res, rej })); };
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const pages = (b64) => (Buffer.from(b64, 'base64').toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
try {
  let t; for (let i = 0; i < 50 && !t; i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?http://localhost:4173/?vertical=${niche}%26demo=0%26big=2%26pr=1`, { method: 'PUT' })).json(); } catch { await sleep(200); } }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  await send('Runtime.enable'); await send('Page.enable');
  await sleep(2500);
  const prep = await ev(`(async () => {
    const w = (ms) => new Promise(r => setTimeout(r, ms));
    window.print = () => { window.__printed = (window.__printed || 0) + 1; };
    const before = JSON.parse(localStorage.getItem('vitrine_zap_order_history_v1') || '[]').length;
    const need = (sel) => { const e = document.querySelector(sel); if (!e) throw new Error('faltou ' + sel + ' | cards=' + document.querySelectorAll('.card-open-btn').length + ' | modal=' + !document.getElementById('item-modal')?.classList.contains('hidden')); return e; };
    for (let i = 0; i < 40 && !document.querySelector('.card-open-btn'); i++) await w(100);
    need('.card-open-btn').click(); await w(400);
    document.getElementById('item-modal')?.getAnimations?.().forEach(a => a.finish());
    need('#modal-add-btn').click(); await w(400);
    if (!document.getElementById('item-modal').classList.contains('hidden')) document.getElementById('close-item-modal-btn').click();
    document.getElementById('mobile-cart-bar')?.click(); await w(300);
    document.getElementById('wizard-next-btn')?.click(); await w(300);
    document.getElementById('cust-name').value = 'Ana <b>Teste</b>';
    need('#print-pdf-btn').click(); await w(400);
    need('#print-pdf-btn').click(); await w(400);
    const after = JSON.parse(localStorage.getItem('vitrine_zap_order_history_v1') || '[]').length;
    document.body.classList.add('printing-receipt');
    const s = document.getElementById('print-receipt') || document.getElementById('print-summary');
    return { printed: window.__printed || 0, recorded: after - before, boldInjected: !!s.querySelector('b'), text: s.innerText.slice(0, 400), items: document.querySelectorAll('.card-open-btn').length };
  })()`);
  const pdf = await send('Page.printToPDF', { printBackground: false, paperWidth: 8.27, paperHeight: 11.69 });
  const out = { niche, ...prep, pdfPages: pages(pdf.data) };
  if (outDir) { mkdirSync(outDir, { recursive: true }); writeFileSync(path.join(outDir, `${niche}-comprovante.pdf`), Buffer.from(pdf.data, 'base64')); }
  console.log(JSON.stringify(out, null, 1));
} finally { try { ws && ws.close(); } catch {} chrome.kill(); await sleep(400); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
