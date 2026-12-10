const test = require('node:test');
const assert = require('node:assert/strict');

const {
  createStore,
  encodeStoreConfig,
  decodeStoreConfig,
  parseBrandUrlParams,
  exportOrdersCsv,
  escapeHtml,
  sanitizeUntrusted,
} = require('../src/store');
const { decodeMagicHash } = require('../src/brand/brand-engine');

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

const XSS = '<img src=x onerror="alert(1)">Lanche';

test('v17 bug: link compartilhado ?loja= nao pode injetar HTML no catalogo (XSS)', () => {
  const token = encodeStoreConfig({
    storeName: `Loja ${XSS}`,
    items: [{ id: 'x1"><script>', category: XSS, name: XSS, description: XSS, price: 10 }],
  });
  const decoded = decodeStoreConfig(token);
  const flat = JSON.stringify(decoded);
  assert.doesNotMatch(flat, /[<>]/);
  assert.doesNotMatch(decoded.items[0].id, /["<>]/);
  assert.match(decoded.items[0].name, /Lanche/);
});

test('v17 bug: parametros de URL e #brand= sao sanitizados na borda', () => {
  const fromQuery = parseBrandUrlParams(`?name=${encodeURIComponent(XSS)}&tagline=${encodeURIComponent(XSS)}&pix=${encodeURIComponent(XSS)}`);
  Object.values(fromQuery).forEach(v => assert.doesNotMatch(String(v), /[<>"]/));
  const fromHash = decodeMagicHash(`#brand=v=lanchonete&name=${encodeURIComponent(XSS)}`);
  assert.doesNotMatch(fromHash.name, /[<>"]/);
});

test('v17 bug: foto de item vinda de link externo so aceita data:image', () => {
  const clean = sanitizeUntrusted({ items: [{ photoDataUrl: 'javascript:alert(1)' }, { photoDataUrl: 'data:image/webp;base64,AAAA' }] });
  assert.equal(clean.items[0].photoDataUrl, '');
  assert.equal(clean.items[1].photoDataUrl, 'data:image/webp;base64,AAAA');
});

test('v17 escapeHtml neutraliza markup em dados do cliente', () => {
  assert.equal(escapeHtml('<b>"Ana" & Cia</b>'), '&lt;b&gt;&quot;Ana&quot; &amp; Cia&lt;/b&gt;');
  assert.equal(escapeHtml(null), '');
});

test('v17 bug: CSV de pedidos nao permite injecao de formula no Excel', () => {
  const csv = exportOrdersCsv([{ id: 'VZ-1', createdAt: '2026-12-10T12:00:00Z', customerName: '=HYPERLINK("http://x")', total: 10 }]);
  assert.doesNotMatch(csv, /,"=HYPERLINK/);
  assert.match(csv, /"'=HYPERLINK/);
});

test('v17 bug: resumo do dia usa data LOCAL (pedido 22h de Sorocaba nao vai para o dia seguinte)', () => {
  const s = createStore(memoryStorage());
  // 22:30 em Sao Paulo (UTC-3) = 01:30Z do dia seguinte
  const lateOrderUtc = '2026-12-11T01:30:00.000Z';
  s.recordOrder({ customerName: 'Ana', total: 50, createdAt: lateOrderUtc });
  const localDay = (iso) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const summary = s.getDailySummary(localDay(lateOrderUtc));
  assert.equal(summary.count, 1);
  assert.equal(summary.totalRevenue, 50);
});

test('v17 pedidos sao separados por loja/nicho (storeId) para a area admin', () => {
  const s = createStore(memoryStorage());
  s.recordOrder({ storeId: 'lanchonete', customerName: 'A', total: 10 });
  s.recordOrder({ storeId: 'oficina', customerName: 'B', total: 99 });
  assert.equal(s.loadHistory({ storeId: 'oficina' }).length, 1);
  assert.equal(s.loadHistory({ storeId: 'oficina' })[0].customerName, 'B');
  assert.equal(s.loadHistory().length, 2);
});

test('v17 recordOrder gera ids unicos mesmo no mesmo milissegundo', () => {
  const s = createStore(memoryStorage());
  const a = s.recordOrder({ total: 1 });
  const b = s.recordOrder({ total: 1 });
  assert.notEqual(a.id, b.id);
});

test('v17 bug: PWA offline — todo <script>/<link> do index.html esta no precache do service worker', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const ROOT = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = sw.slice(sw.indexOf('const ASSETS'), sw.indexOf('];', sw.indexOf('const ASSETS')));
  const refs = [...html.matchAll(/<script src="([^"]+)"|<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1] || m[2]);
  assert.ok(refs.length >= 10);
  const missing = refs.filter(r => !precache.includes(`'${r}'`));
  assert.deepEqual(missing, []);
  assert.doesNotMatch(sw, /vitrine-zap-v15'/, 'versao do cache deve subir a cada release para invalidar clientes antigos');
});

test('v18 P1: pedido chega ao celular do lojista via link de importacao no WhatsApp (Zero-API)', () => {
  const { encodeOrderImport, decodeOrderImport } = require('../src/store');
  const order = {
    id: 'VZ-ABC123', storeId: 'oficina', status: 'novo', createdAt: '2026-12-10T18:00:00.000Z',
    customerName: 'Ana <b>', customerPhone: '15991234567', paymentMethod: 'Pix', total: 249, itemCount: 1,
    items: [{ id: 'ofi-1', name: 'Troca de Óleo', qty: 1, variant: '', price: 249 }],
    vehiclePlate: 'ABC1D23', address: 'Rua X, 10',
  };
  const token = encodeOrderImport(order);
  assert.match(token, /^[A-Za-z0-9_-]+$/);
  assert.ok(token.length < 1500, `token grande demais: ${token.length}`);
  const back = decodeOrderImport(token);
  assert.equal(back.id, 'VZ-ABC123');
  assert.equal(back.vehiclePlate, 'ABC1D23');
  assert.equal(back.items[0].name, 'Troca de Óleo');
  assert.doesNotMatch(back.customerName, /[<>]/);
  assert.equal(back.imported, true);
  assert.equal(decodeOrderImport('lixo!!'), null);
  assert.equal(decodeOrderImport(encodeOrderImport({ total: 1 })), null, 'sem id/itens nao importa');
});

test('v18 P1: importOrder nao duplica o mesmo pedido aberto duas vezes', () => {
  const s = createStore(memoryStorage());
  const o = { id: 'VZ-1', storeId: 'lanchonete', total: 10, items: [{ id: 'a', name: 'X', qty: 1 }] };
  assert.equal(s.importOrder(o).created, true);
  assert.equal(s.importOrder(o).created, false);
  assert.equal(s.loadHistory().length, 1);
});

test('v18 P1: mensagem do WhatsApp inclui o link de registro para o lojista quando informado', () => {
  const { buildWhatsAppOrderUrl } = require('../src/integrations');
  const base = { storeName: 'Loja', storeWhatsapp: '15999990000', customerName: 'Ana', items: [{ id: 'a', name: 'X', qty: 1, price: 10 }] };
  const without = decodeURIComponent(buildWhatsAppOrderUrl(base).url);
  assert.doesNotMatch(without, /Gestão/);
  const withLink = decodeURIComponent(buildWhatsAppOrderUrl({ ...base, adminImportUrl: 'https://loja.app/?admin=1#pedido=abc' }).url);
  assert.match(withLink, /Lojista.*https:\/\/loja\.app\/\?admin=1#pedido=abc/s);
});

test('v18 P2 perf: JS/CSS da Gestao nao carregam na pagina do cliente, mas ficam no precache offline', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const ROOT = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.doesNotMatch(html, /admin-core\.js|admin-ui\.js|styles\/admin\.css/);
  ['./src/admin/admin-core.js', './src/admin/admin-ui.js', './styles/admin.css'].forEach(f => assert.ok(sw.includes(`'${f}'`), f));
});
