// v19 r23 — planilha de pedidos que abre certa no Excel/Google Planilhas em português.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../src/store.js');

const orders = [{ id: 'VZ-1', createdAt: new Date(2026, 11, 10, 20, 30).toISOString(), status: 'entregue', customerName: 'Silva, "Zé" & Cia', channel: 'WhatsApp', paymentMethod: 'Pix', itemCount: 3, total: 1234.5,
  items: [{ name: 'Pão', qty: 2, price: 3.5 }, { name: 'Café', qty: 1, price: 6 }] }];

test('R23 P2 (E-*, Excel pt-BR): separador ";", decimal com vírgula e data local legível', () => {
  const csv = S.exportOrdersCsv(orders);
  const [header, row] = csv.split('\n');
  assert.equal(header, 'ID;Data;Cliente;Status;Canal;Pagamento;Produtos;Itens;Total');
  assert.match(row, /^VZ-1;10\/12\/2026 20:30;"Silva, ""Zé"" & Cia";"Entregue";"WhatsApp";"Pix";"2× Pão \| 1× Café";3;1234,50$/);
});

test('R23 P2: download com BOM UTF-8 (acentos certos no Excel) e sem vazar memória', () => {
  const ui = fs.readFileSync(path.join(__dirname, '..', 'src/admin/admin-ui.js'), 'utf8');
  assert.match(ui, /new Blob\(\['\\uFEFF' \+ exportOrdersCsv\(orders, \{ statusLabel/);
  assert.match(ui, /URL\.revokeObjectURL\(/);
});

test('R23: fórmula maliciosa continua neutralizada no novo formato', () => {
  const csv = S.exportOrdersCsv([{ id: 'x', createdAt: '', customerName: '=HYPERLINK("http://x")', total: 0, items: [{ name: '+cmd', qty: 1 }] }]);
  assert.match(csv, /"'=HYPERLINK/);
  assert.match(csv, /"1× '\+cmd"|"'1× \+cmd"|1× \+cmd/);
});

test('R23 P2 (E-*): botão fala a língua do lojista — "Baixar planilha (Excel)", não "Exportar CSV"', () => {
  const ui = fs.readFileSync(path.join(__dirname, '..', 'src/admin/admin-ui.js'), 'utf8');
  assert.doesNotMatch(ui, />Exportar CSV</);
  assert.match(ui, /data-action="export-csv">Baixar planilha \(Excel\)</);
});
