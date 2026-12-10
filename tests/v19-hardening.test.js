const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createStore } = require('../src/store');

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    key: (i) => [...data.keys()][i] ?? null,
    get length() { return data.size; },
  };
}
const DAY = 86400000;

test('v19 P2: estado antigo do localStorage com markup e sanitizado ao carregar', () => {
  const mem = memoryStorage();
  mem.setItem('vitrine_zap_local_state_v8', JSON.stringify({ name: 'Loja<img src=x onerror=alert(1)>', items: [{ name: 'X"><svg onload=1>' }], __proto__x: 1 }));
  const st = createStore(mem).loadState({ name: 'fallback' });
  assert.doesNotMatch(JSON.stringify(st), /[<>]/);
  assert.equal(st.name, 'Lojaimg src=x onerror=alert(1)');
});

test('v19 P2: import de backup JSON passa por sanitizeUntrusted (app.js)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const handler = src.slice(src.indexOf("'import-json-input'"), src.indexOf("'import-json-input'") + 600);
  assert.match(handler, /sanitizeUntrusted\(JSON\.parse\(reader\.result\)\)/);
});

test('v19 P2: pedido importado passa a pertencer a loja do aparelho do lojista', () => {
  const store = createStore(memoryStorage());
  const res = store.importOrder({ id: 'VZ-1', storeId: 'oficina', items: [{ name: 'Troca de oleo' }] }, { storeId: 'oficina-do-ze' });
  assert.equal(res.order.storeId, 'oficina-do-ze');
  assert.equal(res.order.sourceStoreId, 'oficina');
  assert.equal(store.loadHistory({ storeId: 'oficina-do-ze' }).length, 1);
});

test('v19 LGPD: pedidos com mais de 180 dias perdem dados pessoais, mas mantem totais', () => {
  const mem = memoryStorage();
  const old = new Date(Date.now() - 200 * DAY).toISOString();
  const recent = new Date(Date.now() - 10 * DAY).toISOString();
  mem.setItem('vitrine_zap_order_history_v1', JSON.stringify([
    { id: 'A', createdAt: recent, customerName: 'Ana Souza', customerPhone: '15999990000', address: 'Rua 1', total: 50 },
    { id: 'B', createdAt: old, customerName: 'Bruno Lima', customerPhone: '15988880000', address: 'Rua 2', vehiclePlate: 'ABC1D23', notes: 'portao azul', petName: 'Rex', cakeMessage: 'Parabens Bruno', total: 80, items: [{ name: 'Bolo', note: 'para Bruno' }] },
  ]));
  const store = createStore(mem);
  const removed = store.applyRetention();
  assert.equal(removed, 1);
  const [a, b] = store.loadHistory();
  assert.equal(a.customerPhone, '15999990000');
  assert.equal(b.total, 80);
  assert.equal(b.anonymized, true);
  ['customerPhone', 'address', 'vehiclePlate', 'notes', 'petName', 'cakeMessage'].forEach(k => assert.ok(!b[k], k));
  assert.equal(b.customerName, 'B.');
  assert.equal(b.items[0].note, '');
  assert.equal(store.applyRetention(), 0, 'idempotente');
});

test('v19 LGPD: cliente pode apagar o proprio historico e perfil salvos no aparelho', () => {
  const mem = memoryStorage();
  const store = createStore(mem);
  store.saveCustomerProfile({ name: 'Ana', phone: '1599' });
  store.recordOrder({ customerName: 'Ana', total: 10 });
  store.saveLastCart([{ id: 1 }]);
  store.saveLastCart([{ id: 2 }], 'padaria');
  store.importOrder({ id: 'VZ-LOJA', items: [{ name: 'X' }], imported: true });
  store.forgetCustomerData();
  assert.equal(store.loadLastCart('padaria').length, 0, 'carrinho por loja tambem some');
  assert.deepEqual(store.loadHistory().map(o => o.id), ['VZ-LOJA'], 'pedido importado pelo lojista fica');
  assert.equal(store.loadCustomerProfile().name, '');
  assert.equal(store.loadLastCart().length, 0);
});

test('v19 bug: repetir pedido usa o preco atual do catalogo e remove esgotados/removidos', () => {
  const { reconcileCart } = require('../src/store');
  const catalog = [
    { id: 'a', name: 'Racao 10kg', price: 120, packOptions: [{ label: '15kg', price: 170 }], extras: [{ id: 'e1', name: 'Petisco', price: 9 }] },
    { id: 'b', name: 'Banho', price: 60, paused: true },
  ];
  const saved = [
    { id: 'a', name: 'Racao 10kg', price: 99, qty: 2, selectedPack: '', selectedExtras: [{ id: 'e1', name: 'Petisco', price: 5 }, { id: 'e9', name: 'Sumiu', price: 3 }] },
    { id: 'a', name: 'Racao 10kg', price: 150, qty: 1, selectedPack: '15kg', selectedExtras: [] },
    { id: 'b', name: 'Banho', price: 50, qty: 1 },
    { id: 'z', name: 'Item removido', price: 10, qty: 1 },
  ];
  const r = reconcileCart(saved, catalog);
  assert.equal(r.items.length, 2);
  assert.equal(r.items[0].price, 120);
  assert.deepEqual(r.items[0].selectedExtras.map(e => [e.id, e.price]), [['e1', 9]]);
  assert.equal(r.items[0].qty, 2);
  assert.equal(r.items[1].price, 170);
  assert.deepEqual(r.dropped.sort(), ['Banho', 'Item removido']);
  assert.equal(r.repriced, 2);
});

test('v19 bug: ultimo carrinho e separado por loja (pet shop nao recebe carrinho da lanchonete)', () => {
  const store = createStore(memoryStorage());
  store.saveLastCart([{ id: 'lan-1' }], 'lanchonete');
  assert.equal(store.loadLastCart('petshop').length, 0);
  assert.equal(store.loadLastCart('lanchonete').length, 1);
  assert.equal(store.getLastOrder('petshop').items.length, 0);
});

test('v19 dor: pedido imediato feito com a loja fechada avisa o lojista no topo da mensagem', () => {
  const { buildWhatsAppOrderUrl } = require('../src/integrations');
  const base = { domainMode: 'food-delivery', storeName: 'Emporio', storeWhatsapp: '(15) 99806-6213', customerName: 'Lia', items: [{ name: 'X', qty: 1, price: 10 }] };
  const closed = buildWhatsAppOrderUrl({ ...base, closedOpensAt: '18:00' }).message.split('\n');
  assert.match(closed[1], /loja fechada.*18:00/i);
  assert.doesNotMatch(buildWhatsAppOrderUrl(base).message, /loja fechada/i);
});

test('v19 dor: app avisa o cliente e marca o pedido quando a loja esta fechada', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const send = src.slice(src.indexOf('function handleSendWhatsApp'), src.indexOf('function currentStoreId'));
  assert.match(send, /closedOpensAt/);
  assert.match(send, /afterHours/);
});

test('v19 dor: aviso de loja fechada viaja no link #pedido= ate a Gestao do lojista', () => {
  const { encodeOrderImport, decodeOrderImport } = require('../src/store');
  const back = decodeOrderImport(encodeOrderImport({ id: 'VZ-9', items: [{ name: 'X', qty: 1 }], afterHours: true, opensAt: '18:00' }));
  assert.equal(back.afterHours, true);
  assert.equal(back.opensAt, '18:00');
});

test('v19 dor: "Pedir de novo" usa o carrinho reconciliado da loja atual em todos os nichos', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="reorder-banner"/);
  const fn = src.slice(src.indexOf('function repeatLastOrder'), src.indexOf('function renderReorderBanner'));
  assert.match(fn, /reconcileCart\(store\.loadLastCart\(currentStoreId\(\)\), state\.items\)/);
  assert.doesNotMatch(src, /cart = JSON\.parse\(JSON\.stringify\(last\.items\)\)/);
});
