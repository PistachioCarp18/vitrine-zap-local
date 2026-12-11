// v19 r31 — ajuste pedido na avaliação das personas: E-FLO imprime os cartões de qualquer dia do quadro (na véspera).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ui = fs.readFileSync(path.join(__dirname, '..', 'src/admin/admin-ui.js'), 'utf8');

test('R31 (E-FLO): cada dia do quadro de entregas tem o seu "Imprimir cartões" com a data', () => {
  assert.match(ui, /data-action="print-cards" data-day="\$\{esc\(g\.day\)\}"/);
  assert.match(ui, /function printDayCards\(day\)/);
  assert.match(ui, /A\.dayCards\(loadOrders\(\)\.orders, day \|\| today\(\)\)/);
  assert.match(ui, /printDayCards\(btn\.dataset\.day\)/);
});
