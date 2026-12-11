// v19 r27 — F1: lembrete da véspera em 1 toque (barbearia, padaria, floricultura).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const A = require('../src/admin/admin-core.js');

const today = '2026-12-10';
const orders = [
  { id: 'a', status: 'novo', scheduleDate: '2026-12-11', customerName: 'Ana Lima', customerPhone: '(15) 98111-2222', items: [{ name: 'Corte', variant: 'Horário 14:00', qty: 1 }] },
  { id: 'b', status: 'novo', scheduleDate: '2026-12-11', customerName: 'Sem Fone', items: [{ name: 'Barba', variant: 'Horário 15:00' }] },
  { id: 'c', status: 'cancelado', scheduleDate: '2026-12-11', customerName: 'Cancelou', customerPhone: '15990000000', items: [] },
  { id: 'd', status: 'novo', scheduleDate: '2026-12-12', customerName: 'Depois', customerPhone: '15990000001', items: [] },
  { id: 'e', status: 'novo', scheduleDate: '2026-12-11', customerName: 'Já Lembrado', customerPhone: '15990000002', remindedAt: '2026-12-10T10:00:00Z', items: [{ name: 'Corte', variant: 'Horário 09:00' }] },
];

test('R27 F1 (E-BAR): lista quem tem horário amanhã, com telefone, sem cancelados; lembrados ficam marcados', () => {
  const list = A.eveReminders(orders, today, 'barbearia', 'Barbearia do Zé');
  assert.deepEqual(list.map(r => r.id), ['e', 'a']);
  const ana = list.find(r => r.id === 'a');
  assert.equal(ana.reminded, false);
  assert.equal(list.find(r => r.id === 'e').reminded, true);
  assert.match(ana.link, /^https:\/\/wa\.me\/5515981112222\?text=/);
  const msg = decodeURIComponent(ana.link.split('text=')[1]);
  assert.match(msg, /Oi, Ana! Lembrete da Barbearia do Zé: amanhã \(sex, 11\/12\) às 14:00 — Corte\./);
  assert.match(msg, /Responda 1 para confirmar ou 2 para remarcar\./);
});

test('R27 F1 (E-PAD, E-FLO): encomenda de amanhã vira lembrete de retirada/entrega', () => {
  const pad = A.eveReminders([{ id: 'p', status: 'producao', scheduleDate: '2026-12-11', scheduleWindow: '08:00 - 10:00', customerName: 'Bia', customerPhone: '15981110000', items: [{ name: 'Bolo', qty: 1 }] }], today, 'padaria', 'Doce');
  assert.match(decodeURIComponent(pad[0].link.split('text=')[1]), /sua encomenda \(1× Bolo\) fica pronta amanhã \(sex, 11\/12\), 08:00 - 10:00/);
  assert.equal(A.eveReminders(orders, today, 'lanchonete', 'X').length, 0, 'nichos sem agenda não mostram');
});

test('R27 F1: Gestão mostra "Lembrar amanhã" e marca como lembrado', () => {
  const ui = fs.readFileSync(path.join(__dirname, '..', 'src/admin/admin-ui.js'), 'utf8');
  assert.match(ui, /function renderEveReminders\(orders\)/);
  assert.match(ui, /data-action="remind" data-id="\$\{esc\(r\.id\)\}" data-wa="\$\{esc\(r\.link\)\}"/);
  assert.match(ui, /action === 'remind'/);
  assert.match(ui, /patchOrder\(btn\.dataset\.id, \{ remindedAt: new Date\(\)\.toISOString\(\) \}\)/);
});

test('R27 F1 (E-PET): agenda de banho e tosa também ganha lembrete da véspera', () => {
  const pet = A.eveReminders([{ id: 'x', status: 'novo', scheduleDate: '2026-12-11', customerName: 'Caio', customerPhone: '15981110001', items: [{ name: 'Banho', variant: 'Horário 10:00' }] }], today, 'petshop', 'Pet Feliz');
  assert.match(decodeURIComponent(pet[0].link.split('text=')[1]), /amanhã \(sex, 11\/12\) às 10:00 — Banho\./);
});

test('R27 (teclado): depois de lembrar, o foco vai para o próximo lembrete ou para o "✓ Lembrado" daquele cliente', () => {
  const ui = fs.readFileSync(path.join(__dirname, '..', 'src/admin/admin-ui.js'), 'utf8');
  assert.match(ui, /data-reminded="\$\{esc\(r\.id\)\}" tabindex="-1"/);
  assert.match(ui, /renderKeepingFocus\(\['\[data-action="remind"\]', `\[data-reminded="\$\{CSS\.escape\(btn\.dataset\.id\)\}"\]`\]\)/);
});
