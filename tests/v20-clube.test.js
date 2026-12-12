'use strict';
// v20 — Motor de pacotes e fidelidade (estudo de mercado: SimplesVet, AppBarber, Trinks, Anota AI, Goomer).
// Pacote: compra N usos, cada atendimento concluído debita 1 (petshop, barbearia).
// Fidelidade: a cada N pedidos/atendimentos concluídos, 1 prêmio (lanchonete, barbearia).
const test = require('node:test');
const assert = require('node:assert');
const A = require('../src/admin/admin-core.js');

const T = '2026-12-12';
const iso = (d, h = 12) => `${d}T${String(h).padStart(2, '0')}:00:00`;
const order = (o) => ({ id: o.id, createdAt: iso(o.day || T), customerName: o.name || 'Ana Souza', customerPhone: o.phone ?? '11988887777', status: o.status, total: o.total ?? 50, items: o.items || [{ id: 'x', name: 'Banho', qty: 1, price: 50 }], ...o.extra });

test('clubSpec: quem tem pacote, quem tem fidelidade, e a aba aparece só nesses nichos', () => {
  assert.deepStrictEqual([A.clubSpec('petshop').packages != null, A.clubSpec('petshop').loyalty != null], [true, false]);
  assert.deepStrictEqual([A.clubSpec('barbearia').packages != null, A.clubSpec('barbearia').loyalty != null], [true, true]);
  assert.deepStrictEqual([A.clubSpec('lanchonete').packages != null, A.clubSpec('lanchonete').loyalty != null], [false, true]);
  assert.strictEqual(A.clubSpec('moda'), null);
  ['petshop', 'barbearia', 'lanchonete'].forEach(v => assert.ok(A.getAdminSpec(v).tabs.some(t => t.id === 'club'), v));
  ['padaria', 'oficina', 'moda', 'floricultura'].forEach(v => assert.ok(!A.getAdminSpec(v).tabs.some(t => t.id === 'club'), v));
});

test('clubConfig: padrão por nicho, preço do pacote sai do serviço base e o lojista pode mudar', () => {
  const items = [{ id: 'b', name: 'Banho Porte P', price: 50 }, { id: 't', name: 'Tosa completa', price: 90 }];
  const pet = A.clubConfig('petshop', {}, items);
  assert.strictEqual(pet.pkgQty, 4);
  assert.strictEqual(pet.pkgPrice, 180); // 4 × 50 com 10% de desconto
  const barberItems = [{ id: 'c', name: 'Corte Clássico', price: 45 }, { id: 'bb', name: 'Barba', price: 30 }];
  const bar = A.clubConfig('barbearia', {}, barberItems);
  assert.strictEqual(bar.pkgQty, 5);
  assert.strictEqual(bar.pkgPrice, 180); // 5 cortes pagando 4
  assert.strictEqual(bar.loyaltyGoal, 10);
  const custom = A.clubConfig('lanchonete', { loyaltyGoal: 8, loyaltyReward: '1 X-Salada' }, []);
  assert.deepStrictEqual([custom.loyaltyGoal, custom.loyaltyReward], [8, '1 X-Salada']);
  assert.strictEqual(A.clubConfig('lanchonete', { loyaltyGoal: 0 }, []).loyaltyGoal, 10, 'meta inválida volta ao padrão');
  assert.strictEqual(A.clubConfig('petshop', { pkgQty: 999 }, items).pkgQty, 50, 'limite de usos');
});

test('pacote: vender, usar (idempotente por pedido), desfazer e esgotar', () => {
  const sold = A.sellPackage([], { id: 'P1', key: '11988887777', name: 'Ana Souza', phone: '11988887777', petName: 'Thor', label: 'Pacote 4 banhos', qty: 4, price: 180, atIso: iso(T) });
  assert.strictEqual(sold.packages.length, 1);
  assert.deepStrictEqual(A.packageBalance(sold.pkg), { used: 0, remaining: 4, total: 4 });

  let r = A.consumePackage(sold.packages, 'P1', 'O1', iso(T));
  assert.ok(r.consumed);
  assert.strictEqual(A.packageBalance(r.pkg).remaining, 3);
  const again = A.consumePackage(r.packages, 'P1', 'O1', iso(T));
  assert.ok(!again.consumed, 'o mesmo atendimento não debita duas vezes');
  assert.strictEqual(A.packageBalance(again.pkg).remaining, 3);

  const undone = A.undoPackageUse(r.packages, 'P1');
  assert.strictEqual(A.packageBalance(undone.find(p => p.id === 'P1')).remaining, 4);

  let pk = sold.packages;
  ['a', 'b', 'c', 'd', 'e'].forEach(id => { pk = A.consumePackage(pk, 'P1', id, iso(T)).packages; });
  assert.deepStrictEqual(A.packageBalance(pk[0]), { used: 4, remaining: 0, total: 4 }, 'não passa do total');
});

test('activePackageFor: acha o pacote do cliente (e do pet, no petshop)', () => {
  const pk = [
    { id: 'P0', key: '11988887777', petName: 'Thor', qty: 2, uses: [{ orderId: 'a' }, { orderId: 'b' }] },
    { id: 'P1', key: '11988887777', petName: 'Thor', qty: 4, uses: [] },
    { id: 'P2', key: '11988887777', petName: 'Mel', qty: 4, uses: [] },
  ];
  assert.strictEqual(A.activePackageFor(pk, order({ id: 'o', status: 'novo', extra: { petName: 'Mel' } })).id, 'P2');
  assert.strictEqual(A.activePackageFor(pk, order({ id: 'o', status: 'novo', extra: { petName: 'thor' } })).id, 'P1', 'ignora maiúsculas e pula o esgotado');
  assert.strictEqual(A.activePackageFor(pk, order({ id: 'o', status: 'novo', phone: '11900000000' })), null);
  assert.strictEqual(A.activePackageFor(pk, order({ id: 'o', status: 'novo', extra: { kind: 'package' } })), null, 'a própria venda do pacote não usa pacote');
});

test('fidelidade: conta concluídos, ignora cancelado/aberto/venda de pacote, soma ajuste e desconta resgates', () => {
  const orders = [
    ...Array.from({ length: 9 }, (_, i) => order({ id: 'd' + i, status: 'entregue', day: `2026-12-0${(i % 9) + 1}` })),
    order({ id: 'c1', status: 'cancelado' }),
    order({ id: 'n1', status: 'novo' }),
    order({ id: 'pk', status: 'entregue', extra: { kind: 'package' } }),
  ];
  const key = '11988887777';
  let card = A.loyaltyCard(orders, key, {}, 10, 'lanchonete');
  assert.deepStrictEqual([card.stamps, card.ready, card.toNext], [9, false, 1]);
  card = A.loyaltyCard(orders, key, { adjust: { [key]: 3 } }, 10, 'lanchonete');
  assert.deepStrictEqual([card.stamps, card.ready], [10, true], 'cartão de papel conta');
  const club = A.redeemLoyalty({ adjust: { [key]: 3 } }, key, iso(T));
  card = A.loyaltyCard(orders, key, club, 10, 'lanchonete');
  assert.deepStrictEqual([card.stamps, card.ready, card.redeemed], [2, false, 1]);
  const bar = A.loyaltyCard([order({ id: 'b1', status: 'atendido' }), order({ id: 'b2', status: 'faltou' })], key, {}, 10, 'barbearia');
  assert.strictEqual(bar.stamps, 1, 'na barbearia vale "atendido"; falta não conta');
  const viaPkg = A.loyaltyCard([order({ id: 'b3', status: 'atendido', extra: { pkgId: 'P1' } })], key, {}, 10, 'barbearia');
  assert.strictEqual(viaPkg.stamps, 0, 'visita paga com pacote não ganha selo (sem desconto em dobro)');
});

test('loyaltyBoard: prêmio pronto primeiro, depois quem está mais perto', () => {
  const orders = [
    order({ id: 'a1', status: 'entregue', phone: '11911111111', name: 'Bia' }),
    order({ id: 'b1', status: 'entregue', phone: '11922222222', name: 'Caio' }),
    order({ id: 'b2', status: 'entregue', phone: '11922222222', name: 'Caio' }),
  ];
  const board = A.loyaltyBoard(orders, { adjust: { 11911111111: 9 } }, 10, 'lanchonete');
  assert.deepStrictEqual(board.map(b => [b.name, b.stamps, b.ready]), [['Bia', 10, true], ['Caio', 2, false]]);
});

test('mensagens prontas: venda, uso do pacote e selo', () => {
  assert.match(A.packageSoldMessage({ label: 'Pacote 4 banhos', qty: 4, petName: 'Thor' }, 'Ana Souza', 'Amigo Fiel', 'petshop'), /Ana.*Pacote 4 banhos.*Thor.*4 banhos/s);
  assert.match(A.packageUseNote(3, 'petshop'), /Restam 3 banhos/);
  assert.match(A.packageUseNote(1, 'barbearia'), /Resta 1 corte/);
  assert.match(A.packageUseNote(0, 'petshop'), /último banho/);
  assert.match(A.loyaltyNote({ stamps: 7, goal: 10, reward: '1 lanche grátis' }), /7 de 10.*1 lanche grátis/);
  assert.match(A.loyaltyNote({ stamps: 10, goal: 10, reward: '1 lanche grátis' }), /ganhou 1 lanche grátis/i);
});

test('venda de pacote não aparece na agenda nem gera comissão', () => {
  const sale = order({ id: 'pk', status: 'atendido', total: 180, items: [{ name: 'Pacote 5 cortes', qty: 1, price: 180 }], extra: { kind: 'package' } });
  const visit = order({ id: 'v1', status: 'atendido', items: [{ id: 'c', name: 'Corte', qty: 1, price: 45 }], extra: { scheduleDate: T, scheduleWindow: '10:00' } });
  assert.deepStrictEqual(A.dayAgenda([sale, visit], T).map(o => o.id), ['v1']);
  const com = A.barberCommissions([sale, visit], [{ id: 'c', barber: 'Léo' }], T, T, 40);
  assert.strictEqual(com.rows.reduce((a, r) => a + r.revenue, 0), 45);
});

test('LGPD: apagar cliente também tira nome, telefone e pet dos pacotes e zera fidelidade', () => {
  const club = { packages: [{ id: 'P1', key: '11988887777', name: 'Ana', phone: '11988887777', petName: 'Thor', qty: 4, uses: [] }], adjust: { 11988887777: 2 }, redemptions: { 11988887777: [{ at: T }] } };
  const out = A.anonymizeClub(club, '11988887777');
  assert.deepStrictEqual([out.packages[0].name, out.packages[0].phone, out.packages[0].petName, out.packages[0].key], ['', '', '', '']);
  assert.strictEqual(out.packages[0].qty, 4, 'saldo do pacote continua (já foi pago)');
  assert.ok(!('11988887777' in out.adjust) && !('11988887777' in out.redemptions));
});

test('demo: pacote e cartões de exemplo para o lojista ver como funciona', () => {
  const demoOrders = A.buildDemoOrders('petshop', [{ id: 'b', name: 'Banho', price: 50 }], Date.parse(iso(T)));
  const club = A.buildDemoClub('petshop', demoOrders, [{ id: 'b', name: 'Banho', price: 50 }], iso(T));
  assert.ok(club.packages.length >= 1);
  assert.ok(club.packages.some(p => A.packageBalance(p).remaining === 1), 'um pacote perto do fim (mostra a renovação)');
  const lancItems = [{ id: 'x', name: 'X-Burger', price: 30 }];
  const lancOrders = A.buildDemoOrders('lanchonete', lancItems, Date.parse(iso(T)));
  const lanc = A.buildDemoClub('lanchonete', lancOrders, lancItems, iso(T));
  const board = A.loyaltyBoard(lancOrders, lanc, 10, 'lanchonete');
  assert.ok(board.some(b => b.ready), 'um cliente com prêmio pronto');
});
