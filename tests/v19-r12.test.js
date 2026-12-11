// v19 r12 — regras de negócio por nicho (funções puras do admin-core).
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../src/admin/admin-core.js');
const I = require('../src/integrations.js');

const now = new Date().toISOString();
const today = A.localIsoDate(now);

test('R12 P1 (E-PAD sinais): Gestão mostra o mesmo sinal que o cliente pagou e sinal + saldo = total', () => {
  for (const total of [10.01, 37.15, 0.03, 129.99, 88.88, 250]) {
    const paid = I.calculateDepositAmount(total, 0.5);
    const row = A.depositsLedger([{ status: 'novo', payDeposit50: true, total, createdAt: now }])[0];
    assert.equal(row.deposit, paid.deposit, `sinal de ${total}`);
    assert.equal(Number((row.deposit + row.balance).toFixed(2)), total, `soma de ${total}`);
  }
});

test('R12 P1 (E-PAD fechamento de caixa): saldo a receber dos sinais bate com o livro de sinais', () => {
  const orders = [10.01, 37.15, 129.99].map((total, i) => ({ id: 'o' + i, status: 'novo', payDeposit50: true, total, createdAt: now }));
  const cash = A.cashClosing(orders, today);
  const ledger = A.depositsLedger(orders).reduce((a, r) => a + r.balance, 0);
  assert.equal(cash.depositsPending, Number(ledger.toFixed(2)));
});

test('R12 P2 (C-BAR-*): agenda sem "demo" numa loja real, sem "Fuso Local" e nomes de barbeiro escapados', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src/home/barbearia.js'), 'utf8');
  assert.doesNotMatch(src, /Fuso Local/);
  assert.match(src, /\$\{ctx\.demoMode \? '<span class="barb-demo-badge">Agenda demo<\/span>' : ''\}/);
  assert.doesNotMatch(src, /<option value="\$\{b\}"/);
  assert.match(src, /<option value="\$\{esc\(b\)\}"[^>]*>\$\{esc\(b\)\}<\/option>/);
});

test('R12 P2 (E-*, C-*): mensagem do WhatsApp com acentos (o lojista lê "Endereço", não "Endereco")', () => {
  const { buildWhatsAppOrderUrl } = I;
  const base = { storeName: 'Loja', storeWhatsapp: '15999990000', customerName: '', paymentMethod: 'Pix', deliveryMode: 'Entrega', address: 'Rua A, 1', notes: 'sem cebola',
    items: [{ id: 'a', name: 'X', price: 10, qty: 1, selectedVariant: 'Tam. M' }], deliveryFee: 0 };
  const { message } = buildWhatsAppOrderUrl(base);
  assert.match(message, /Não informado/);
  assert.match(message, /Endereço:/);
  assert.match(message, /Opção:/);
  assert.match(message, /Observações:/);
  assert.doesNotMatch(message, /Nao informado|Endereco:|Opcao:|Observacoes:/);
});
