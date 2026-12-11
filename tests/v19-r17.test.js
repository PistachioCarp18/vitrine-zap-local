// v19 r17 — LGPD: o cliente apaga os próprios dados; o lojista atende o pedido de eliminação (art. 18).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const A = require('../src/admin/admin-core.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const now = new Date().toISOString();
const orders = [
  { id: 'a', status: 'entregue', createdAt: now, customerName: 'Ana Souza', customerPhone: '(15) 98111-2222', address: 'Rua A, 1', petName: 'Mel', notes: 'portão azul', total: 50, items: [{ id: 'x', name: 'Ração', qty: 1, price: 50 }] },
  { id: 'b', status: 'novo', createdAt: now, customerName: 'Ana', customerPhone: '15981112222', vehiclePlate: 'ABC1D23', vehicleModel: 'Gol', total: 30, items: [] },
  { id: 'c', status: 'novo', createdAt: now, customerName: 'Bruno', customerPhone: '15990000000', total: 20, items: [] },
];

test('R17 P1 (E-*, LGPD art. 18): lojista apaga os dados pessoais de um cliente e mantém os números da loja', () => {
  const key = A.customersSummary(orders, A.localIsoDate(now)).find(c => c.name.startsWith('Ana')).key;
  const out = A.anonymizeCustomer(orders, key);
  const [a, b, c] = out;
  for (const o of [a, b]) {
    assert.equal(o.customerName, '');
    assert.equal(o.customerPhone, '');
    assert.equal(o.anonymized, true);
    ['address', 'petName', 'notes', 'vehiclePlate', 'vehicleModel'].forEach(k => assert.ok(!o[k], k));
  }
  assert.equal(a.total, 50);
  assert.equal(a.items[0].name, 'Ração');
  assert.equal(c.customerName, 'Bruno', 'outros clientes intactos');
  assert.equal(A.customersSummary(out, A.localIsoDate(now)).length, 1, 'cliente some da lista');
});

test('R17 P1: botão "Apagar dados" na aba Clientes da Gestão, com confirmação', () => {
  const ui = read('src/admin/admin-ui.js');
  assert.match(ui, /data-action="forget-customer" data-key="\$\{esc\(c\.key\)\}"/);
  assert.match(ui, /aria-label="Apagar dados de \$\{esc\(c\.name\)\}"/);
  assert.match(ui, /action === 'forget-customer'/);
  assert.match(ui, /window\.confirm\(/);
});

test('R17 P2 (C-*): "Apagar meus dados" limpa todos os campos do cliente e esconde o "Pedir de novo"', () => {
  const app = read('app.js');
  const fn = app.slice(app.indexOf('function forgetCustomerData()'), app.indexOf('function persistCustomerProfile()'));
  ['cust-cep', 'cust-notes', 'cust-change', 'pet-name', 'pet-breed', 'veh-plate', 'veh-model', 'veh-symptom', 'cake-message'].forEach(id => assert.ok(fn.includes(`'${id}'`), id));
  assert.match(fn, /renderReorderBanner\(\)/);
});
