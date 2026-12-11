// v19 r13 — importação do pedido pelo link "registrar na Gestão" (#pedido=).
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../src/store.js');

const long = 'Bolo Brigadeiro Belga com Morangos Frescos e Ganache Meio Amargo Especial XXL';
const bigOrder = {
  id: 'VZ-20261210-ABCD', createdAt: new Date().toISOString(),
  customerName: 'Maria Aparecida dos Santos Oliveira'.repeat(3), customerPhone: '15999998888',
  address: 'Rua Professor Doutor Antônio de Almeida Prado Neto, 1234, apto 56, Jardim das Flores'.repeat(2),
  notes: 'Por favor caprichar no embrulho, é presente de aniversário da minha mãe que faz 70 anos'.repeat(2),
  total: 3897,
  items: Array.from({ length: 20 }, (_, i) => ({ id: 'item-' + i, name: `${long} ${i}`.repeat(2), qty: 2, variant: 'Cor Verde Musgo • Tam. GG • Recheio Duplo de Ninho com Nutella'.repeat(2), price: 129.9 })),
};

test('R13 P1 (E-PAD, E-LAN pedidos grandes): o maior pedido possível gera link que a Gestão aceita', () => {
  const token = S.encodeOrderImport(bigOrder);
  const back = S.decodeOrderImport(token);
  assert.ok(back, `link de ${token.length} caracteres recusado`);
  assert.equal(back.total, 3897);
  assert.ok(back.items.length >= 4, 'leva ao menos os primeiros itens');
  assert.equal(back.itemCount, 40, 'contagem real de unidades preservada');
  assert.ok(back.items.every(i => i.price === 129.9 && i.qty === 2), 'preço e quantidade nunca são cortados');
});

test('R13 P2: link adulterado continua recusado (tamanho absurdo, caracteres fora do alfabeto, sem itens)', () => {
  assert.equal(S.decodeOrderImport('A'.repeat(20000)), null);
  assert.equal(S.decodeOrderImport('abc$%'), null);
  const noItems = Buffer.from(JSON.stringify({ id: 'x', items: [] })).toString('base64url');
  assert.equal(S.decodeOrderImport(noItems), null);
});

test('R13 P2: pedido comum continua com nomes e opções completos no link', () => {
  const order = { id: 'VZ-1', total: 30, items: [{ id: 'a', name: 'X-Burguer da Casa', qty: 1, variant: 'Sem cebola', price: 30 }] };
  const back = S.decodeOrderImport(S.encodeOrderImport(order));
  assert.equal(back.items[0].name, 'X-Burguer da Casa');
  assert.equal(back.items[0].variant, 'Sem cebola');
});
