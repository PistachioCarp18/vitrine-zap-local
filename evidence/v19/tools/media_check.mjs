// Preferências do sistema em Chrome headless: movimento reduzido e alto contraste (forced-colors).
// Uso: node evidence/v19/tools/media_check.mjs [nicho...]
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9335;
const niches = process.argv.slice(2).length ? process.argv.slice(2) : ['lanchonete', 'padaria', 'petshop', 'oficina', 'barbearia', 'moda', 'floricultura'];
const profile = mkdtempSync(path.join(tmpdir(), 'vz-media-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let ws; let seq = 0; const pending = new Map();
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => pending.set(id, { res, rej })); };
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const results = {};
try {
  let t; for (let i = 0; i < 50 && !t; i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { await sleep(200); } }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  for (const niche of niches) {
    const r = {};
    // 1) Movimento reduzido
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await send('Page.navigate', { url: `http://localhost:4173/?vertical=${niche}&demo=0&m=${Date.now()}` }); await sleep(2200);
    r.motion = await ev(`(async () => {
      const w = (ms) => new Promise(r => setTimeout(r, ms));
      const moving = new Set();
      const grab = (tag) => document.getAnimations().forEach(a => { const d = a.effect?.getComputedTiming?.().duration; if (typeof d === 'number' && d > 10) moving.add(tag + ':' + (a.animationName || a.transitionProperty || 'anim') + '@' + (a.effect.target?.id || a.effect.target?.className || a.effect.target?.tagName || '').toString().slice(0, 40) + '=' + Math.round(d)); });
      grab('carga');
      document.querySelector('.card-open-btn').click(); await w(30); grab('abrir-produto');
      document.getElementById('modal-add-btn')?.click(); await w(30); grab('adicionar');
      if (!document.getElementById('item-modal').classList.contains('hidden')) document.getElementById('close-item-modal-btn').click();
      await w(30); document.getElementById('mobile-cart-bar')?.click(); await w(30); grab('sacola');
      return [...moving];
    })()`);
    // 2) Alto contraste
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
    await send('Page.navigate', { url: `http://localhost:4173/?vertical=${niche}&demo=0&f=${Date.now()}` }); await sleep(2200);
    const noRing = [];
    for (let i = 0; i < 30; i++) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await sleep(40);
      const f = await ev(`(() => { const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e);
        const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 1) || (cs.borderStyle !== 'none' && parseFloat(cs.borderWidth) >= 2 && cs.borderColor !== getComputedStyle(e.parentElement).borderColor);
        return { ring, label: (e.id || e.className || e.tagName).toString().slice(0, 40) + ' “' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30) + '”' }; })()`);
      if (f && !f.ring) noRing.push(f.label);
    }
    r.focusWithoutRing = [...new Set(noRing)];
    r.stateByColorOnly = await ev(`(() => {
      const out = [];
      document.querySelectorAll('.active, [aria-pressed="true"], [aria-checked="true"], [aria-selected="true"]').forEach(e => {
        if (!e.offsetParent) return;
        const sib = [...e.parentElement.children].find(s => s !== e && s.tagName === e.tagName && !s.classList.contains('active') && s.getAttribute('aria-pressed') !== 'true' && s.getAttribute('aria-checked') !== 'true');
        if (!sib) return;
        const a = getComputedStyle(e), b = getComputedStyle(sib);
        const same = ['borderTopWidth', 'borderTopStyle', 'outlineStyle', 'fontWeight', 'textDecorationLine'].every(k => a[k] === b[k]) && a.borderTopColor === b.borderTopColor && a.color === b.color;
        if (same) out.push((e.className || e.tagName).toString().slice(0, 40) + ' “' + e.textContent.trim().slice(0, 20) + '”');
      });
      return [...new Set(out)];
    })()`);
    results[niche] = r;
  }
  console.log(JSON.stringify(results, null, 1));
} finally { try { ws && ws.close(); } catch {} chrome.kill(); await sleep(400); try { rmSync(profile, { recursive: true, force: true }); } catch {} }
