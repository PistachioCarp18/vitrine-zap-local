// v19 r30 — F5: histórico de serviços pela placa (oficina), só com dados do aparelho.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const A = require('../src/admin/admin-core.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const orders = [
  { id: 'o1', status: 'entregue', createdAt: '2026-03-02T13:00:00Z', vehiclePlate: 'FTR-1A23', vehicleModel: 'Onix 1.0 2019', customerName: 'Rui', total: 380, items: [{ name: 'Troca de óleo', qty: 1 }, { name: 'Filtro', qty: 1 }] },
  { id: 'o2', status: 'entregue', createdAt: '2026-09-15T13:00:00Z', vehiclePlate: 'ftr1a23', vehicleModel: 'Onix 1.0 2019', customerName: 'Rui', total: 920, items: [{ name: 'Pastilhas de freio', qty: 1 }] },
  { id: 'o3', status: 'cancelado', createdAt: '2026-10-01T13:00:00Z', vehiclePlate: 'FTR1A23', total: 50, items: [{ name: 'Cancelado', qty: 1 }] },
  { id: 'o4', status: 'novo', createdAt: '2026-10-05T13:00:00Z', vehiclePlate: 'GHK2B34', total: 100, items: [{ name: 'Outro carro', qty: 1 }] },
  { id: 'o5', status: 'entregue', createdAt: '2026-01-05T13:00:00Z', vehiclePlate: '', anonymized: true, total: 10, items: [] },
];

test('R30 F5 (E-OFI): histórico pela placa ignora traço/maiúsculas, mais recente primeiro, sem cancelados', () => {
  const h = A.plateHistory(orders, 'ftr 1a23');
  assert.deepEqual(h.visits.map(v => v.id), ['o2', 'o1']);
  assert.equal(h.vehicle, 'Onix 1.0 2019');
  assert.equal(h.total, 1300);
  assert.equal(h.visits[0].services, 'Pastilhas de freio');
  assert.equal(h.visits[1].services, 'Troca de óleo + Filtro');
});

test('R30 F5: busca curta ou vazia não lista nada; placa desconhecida volta vazio', () => {
  assert.equal(A.plateHistory(orders, 'ft').visits.length, 0);
  assert.equal(A.plateHistory(orders, '').visits.length, 0);
  assert.equal(A.plateHistory(orders, 'ZZZ9Z99').visits.length, 0);
});

test('R30 F5: aba de OS da oficina tem campo "Histórico pela placa" acessível e o resultado é anunciado', () => {
  const ui = read('src/admin/admin-ui.js');
  assert.match(ui, /function renderPlateHistory\(orders\)/);
  assert.match(ui, /<label for="biz-plate-search"/);
  assert.match(ui, /data-action="plate-search"/);
  assert.match(ui, /aria-live="polite"/);
  assert.match(ui, /t\.dataset\.action === 'plate-search'/);
});
