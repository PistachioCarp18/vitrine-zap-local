// v19 r22 — "Pedir de novo" com o catálogo de hoje.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../src/store.js');
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

test('R22 P1 (C-BAR-2): repetir não reaproveita o horário antigo — o cliente escolhe de novo', () => {
  const rec = S.reconcileCart([{ id: 'corte', name: 'Corte', price: 45, qty: 1, selectedVariant: 'Horário 14:00' }], [{ id: 'corte', name: 'Corte', price: 45, slots: ['09:00', '14:00'] }]);
  assert.equal(rec.items.length, 1);
  assert.equal(rec.items[0].selectedVariant, '');
  assert.equal(rec.needsSlot, true);
  assert.match(app, /if \(verticalKey === 'barbearia' \|\| rec\.needsSlot\)/);
});

test('R22 P2 (C-MOD-1): tamanho que saiu do produto não volta no pedido repetido', () => {
  const cat = [{ id: 'cal', name: 'Calça', price: 120, sizes: ['M', 'G'] }];
  const gone = S.reconcileCart([{ id: 'cal', name: 'Calça', price: 120, qty: 1, selectedVariant: 'Cor Azul • Tam. P' }], cat);
  assert.equal(gone.items.length, 0);
  assert.deepEqual(gone.dropped, ['Calça (Tam. P)']);
  const ok = S.reconcileCart([{ id: 'cal', name: 'Calça', price: 120, qty: 1, selectedVariant: 'Tam. G' }], cat);
  assert.equal(ok.items[0].selectedVariant, 'Tam. G');
});

test('R22 P2: quantidade absurda salva vira no máximo 99; negativa vira 1', () => {
  const cat = [{ id: 'a', name: 'A', price: 1 }];
  assert.equal(S.reconcileCart([{ id: 'a', qty: 5000, price: 1 }], cat).items[0].qty, 99);
  assert.equal(S.reconcileCart([{ id: 'a', qty: -3, price: 1 }], cat).items[0].qty, 1);
});

test('R22 P2: nomes de profissional escapados no checkout da barbearia', () => {
  assert.doesNotMatch(app, /\$\{profs\.map\(p => `<option value="\$\{p\}">\$\{p\}<\/option>`\)/);
  assert.match(app, /profs\.map\(p => `<option value="\$\{escapeHtml\(p\)\}">\$\{escapeHtml\(p\)\}<\/option>`\)/);
});

test('R22 P1: reserva sem horário não sai — o cliente é avisado para escolher na agenda', () => {
  const fn = app.slice(app.indexOf('function validateOrder()'), app.indexOf('const SCHEDULED_MODES'));
  assert.match(fn, /activeItems\.some\(i => Array\.isArray\(i\.slots\) && i\.slots\.length && !\/\^Horário \/\.test\(i\.selectedVariant \|\| ''\)\)/);
  assert.match(fn, /showToast\('Escolha um horário na agenda antes de reservar\.'\)/);
});
