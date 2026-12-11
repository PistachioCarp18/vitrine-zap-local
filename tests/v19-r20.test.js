// v19 r20 — conteúdo que pula na carga (CLS) e listas longas.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('R20 P1 (C-*, 4G lenta): a área da loja só aparece depois do 1º render — nada é empurrado para baixo', () => {
  const html = read('index.html');
  assert.match(html, /<body[^>]*class="[^"]*\bbooting\b/);
  assert.match(html, /setTimeout\(function \(\) \{ document\.body\.classList\.remove\('booting'\); \}, 6000\)/, 'trava de segurança se o JS falhar');
  assert.match(read('styles.css'), /body\.booting :is\(#vertical-context-slot, #reorder-banner, \.main-grid, \.buyer-footer, \.mobile-cart-bar\) \{ visibility: hidden; \}/);
  const app = read('app.js');
  const boot = app.slice(app.indexOf('  async function bootstrap()'));
  assert.ok(boot.indexOf("document.body.classList.remove('booting')") > boot.indexOf('renderAll();'), 'libera depois do renderAll');
  assert.ok(boot.indexOf("document.body.classList.remove('booting')") < boot.indexOf("'#pedido='"), 'libera antes do caminho de importação');
});
