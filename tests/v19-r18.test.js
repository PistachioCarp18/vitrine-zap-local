// v19 r18 — comprovante impresso/PDF do cliente.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const app = read('app.js');
const fn = app.slice(app.indexOf('function handlePrintPdf()'), app.indexOf('function renderStudioMechanicsComposer()'));

test('R18 P1 (segurança): tudo que o cliente/lojista digitou é escapado no comprovante', () => {
  ['payload.customerName', 'payload.customerPhone', 'payload.vehicleModel', 'payload.vehiclePlate', 'payload.paymentMethod', 'merchantName'].forEach(v => {
    assert.ok(!new RegExp('\\$\\{' + v.replace('.', '\\.') + '\\}').test(fn), `${v} sem escape`);
  });
  assert.match(fn, /const esc = escapeHtml;/);
  assert.match(fn, /\$\{esc\(payload\.customerName\)\}/);
});

test('R18 P2 (C-*): comprovante lista itens, data e contato da loja', () => {
  assert.match(fn, /activeItems\.map\(/);
  assert.match(fn, /toLocaleString\('pt-BR'/);
  assert.match(fn, /storeWhatsapp\(\)/);
});

test('R18 P2 (E-*): imprimir não grava pedido falso no histórico/caixa', () => {
  assert.doesNotMatch(fn, /store\.recordOrder\(/);
});

test('R18 P2: no modo comprovante só o comprovante é impresso (sem "Sacola Etapa 2/2 Limpar")', () => {
  assert.match(fn, /document\.body\.classList\.add\('printing-receipt'\)/);
  assert.match(read('styles.css'), /body\.printing-receipt > \*:not\(\.print-receipt-host\)/);
});
