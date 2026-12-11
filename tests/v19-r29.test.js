// v19 r29 — F7: cartões dedicatória do dia para imprimir (E-FLO) + prévia do cartão escapada (C-FLO-1).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const A = require('../src/admin/admin-core.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const day = '2026-12-11';
const orders = [
  { id: 'a', status: 'novo', scheduleDate: day, scheduleWindow: '14:00 - 16:00', customerName: 'Bruno Alves', cakeMessage: 'Feliz aniversário, mãe!', items: [{ name: 'Buquê', qty: 1 }] },
  { id: 'b', status: 'novo', scheduleDate: day, scheduleWindow: '09:00 - 11:00', customerName: 'Carla Dias', cakeMessage: '[Presente Surpresa - Sem remetente] Pensando em você', items: [{ name: 'Rosas', qty: 1 }] },
  { id: 'c', status: 'novo', scheduleDate: day, customerName: 'Sem cartão', cakeMessage: '', items: [] },
  { id: 'd', status: 'cancelado', scheduleDate: day, customerName: 'X', cakeMessage: 'cancelado', items: [] },
  { id: 'e', status: 'novo', scheduleDate: '2026-12-12', customerName: 'Y', cakeMessage: 'amanhã', items: [] },
];

test('R29 F7 (E-FLO): cartões do dia em ordem de entrega, só com mensagem, sem cancelados', () => {
  const cards = A.dayCards(orders, day);
  assert.deepEqual(cards.map(c => c.id), ['b', 'a']);
});

test('R29 F7: presente surpresa sai sem remetente e sem o marcador técnico; normal sai assinado com o primeiro nome', () => {
  const [b, a] = A.dayCards(orders, day);
  assert.equal(b.message, 'Pensando em você');
  assert.equal(b.from, '');
  assert.equal(a.message, 'Feliz aniversário, mãe!');
  assert.equal(a.from, 'Bruno');
});

test('R29 F7: Entregas tem "Imprimir cartões do dia" que monta a folha de cartões (escapada) e não o painel inteiro', () => {
  const ui = read('src/admin/admin-ui.js');
  assert.match(ui, /data-action="print-cards"/);
  assert.match(ui, /function printDayCards\(day\)/); // r31: recebe o dia
  assert.match(ui, /<p class="print-card-msg">\$\{esc\(c\.message\)\}<\/p>/);
  assert.match(ui, /document\.body\.classList\.add\('printing-receipt'\)/);
  const css = read('styles.css');
  assert.match(css, /\.print-card \{/);
  assert.match(css, /break-inside: avoid/);
});

test('R29 P2 (C-FLO-1): prévia do cartão no produto não injeta HTML do que o cliente digita', () => {
  const app = read('app.js');
  assert.match(app, /value="\$\{escapeHtml\(modalState\.floralMsg \|\| ''\)\}"/);
  assert.match(app, /\$\{modalState\.floralMsg \? `"\$\{escapeHtml\(modalState\.floralMsg\)\}"`/);
});

test('R29 (revisão): a folha de cartões lê os pedidos pelo mesmo loadOrders() da Gestão', () => {
  const ui = read('src/admin/admin-ui.js');
  // r31: passou a aceitar o dia do quadro (padrão: hoje).
  assert.match(ui, /A\.dayCards\(loadOrders\(\)\.orders, day \|\| today\(\)\)/);
  assert.doesNotMatch(ui, /getOrders\(\)/);
});
