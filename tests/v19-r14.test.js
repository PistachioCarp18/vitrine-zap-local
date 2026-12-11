// v19 r14 — datas e horários (encomenda, entrega, madrugada).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../src/integrations.js');
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

test('R14 P1 (C-PAD-*, C-FLO-*): campo de data da encomenda/entrega não deixa escolher dia passado', () => {
  const inputs = app.match(/<input type="date" id="sched-date"[^>]*>/g) || [];
  assert.equal(inputs.length, 2);
  inputs.forEach(i => assert.match(i, /min="\$\{todayIsoLocal\(\)\}"/));
  assert.match(app, /markFieldError\('sched-date', 'Escolha uma data a partir de hoje\.'\)/);
});

test('R14 P2 (E-PAD, E-FLO): a data chega ao lojista como 11/12/2026 (sex), não 2026-12-11', () => {
  assert.equal(I.formatBrDate('2026-12-11'), 'sex, 11/12/2026');
  assert.equal(I.formatBrDate(''), '');
  assert.equal(I.formatBrDate('lixo'), 'lixo');
  const { message } = I.buildWhatsAppOrderUrl({ storeName: 'Doce', storeWhatsapp: '15999990000', domainMode: 'scheduled-order', scheduleDate: '2026-12-11', scheduleWindow: '08:00 - 10:00',
    items: [{ id: 'a', name: 'Bolo', price: 80, qty: 1 }] });
  assert.match(message, /sex, 11\/12\/2026 \(08:00 - 10:00\)/);
});

test('R14 (E-LAN madrugada): loja 18h–2h aberta à 1h e fechada às 3h', () => {
  assert.equal(I.evaluateStoreOpenStatus('18:00 - 02:00', new Date(2026, 11, 10, 1, 0)).isOpen, true);
  assert.equal(I.evaluateStoreOpenStatus('18:00 - 02:00', new Date(2026, 11, 10, 3, 0)).isOpen, false);
  assert.equal(I.evaluateStoreOpenStatus('18:00 - 02:00', new Date(2026, 11, 10, 18, 0)).isOpen, true);
});
