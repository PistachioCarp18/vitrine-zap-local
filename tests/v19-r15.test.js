// v19 r15 — contas de dinheiro (frete grátis, divisão, troco).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../src/integrations.js');

test('R15 P1 (C-LAN-*): 3 × R$ 33,30 libera o frete grátis de R$ 99,90 (sem "falta R$ 0,00" cobrando frete)', () => {
  const p = I.calculateFreeDeliveryProgress(33.3 * 3, 99.9, 8);
  assert.equal(p.unlocked, true);
  assert.equal(p.effectiveDeliveryFee, 0);
  const q = I.calculateFreeDeliveryProgress(99.89, 99.9, 8);
  assert.equal(q.unlocked, false);
  assert.equal(q.remaining, 0.01);
  assert.ok(q.percent < 100, 'barra cheia só quando liberou');
});

test('R15 P2 (C-LAN-2 divide a conta): ninguém fica devendo centavo — por pessoa arredonda para cima', () => {
  const s = I.calculateSplitBill(100, 3);
  assert.equal(s.perPerson, 33.34);
  assert.ok(s.perPerson * 3 >= 100);
  assert.equal(I.calculateSplitBill(90, 3).perPerson, 30);
  assert.equal(I.calculateSplitBill(0.1 + 0.2, 3).perPerson, 0.1);
});

test('R15 P2 (C-LAN-3 paga em dinheiro): troco menor que o total é barrado no campo', () => {
  assert.equal(I.parseBrlInput('R$ 100,00'), 100);
  assert.equal(I.parseBrlInput('1.000,50'), 1000.5);
  assert.equal(I.parseBrlInput('50'), 50);
  assert.equal(I.parseBrlInput('12.5'), 12.5);
  assert.ok(Number.isNaN(I.parseBrlInput('cinquenta')));
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.match(app, /markFieldError\('cust-change', `O troco precisa ser para um valor acima do total \(\$\{formatBrl\(total\)\}\)\.`\)/);
});

test('R15 P2 (E-*): forma de pagamento "Cartão na entrega" chega acentuada ao lojista', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /data-pay="Cartão na entrega"/);
  assert.doesNotMatch(html, /Cartao na Entrega/);
});
