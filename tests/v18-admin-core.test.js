const test = require('node:test');
const assert = require('node:assert/strict');

const A = require('../src/admin/admin-core');
global.window = global.window || {};
const P = require('../src/presets');
const PRESETS = P.NICHE_PRESETS || window.VitrinePresets.NICHE_PRESETS;

const VERTICALS = ['lanchonete', 'padaria', 'petshop', 'oficina', 'barbearia', 'moda', 'floricultura'];
const NOW = new Date(2026, 11, 10, 15, 0, 0).getTime(); // 10/12/2026 15:00 local
const TODAY = A.localIsoDate(NOW);

test('v18 cada nicho tem area admin propria: fluxo, abas especificas e dor do dono', () => {
  const nicheTabs = new Set();
  VERTICALS.forEach(v => {
    const spec = A.getAdminSpec(v);
    assert.equal(spec.vertical, v);
    assert.ok(spec.statuses.length >= 3, v);
    assert.ok(spec.statuses.some(s => s.id === 'cancelado'), v);
    assert.deepEqual(spec.tabs.slice(0, 2).map(t => t.id), ['dashboard', 'orders']);
    assert.deepEqual(spec.tabs.slice(-2).map(t => t.id), ['customers', 'cash']);
    const specific = spec.tabs.slice(2, -2).map(t => t.id).join('+');
    assert.ok(specific.length > 0, v);
    nicheTabs.add(`${v}:${specific}`);
    assert.ok(spec.ownerPain.length > 20, v);
  });
  const signatures = new Set(VERTICALS.map(v => A.getAdminSpec(v).modules.map(m => m.label).join('|')));
  assert.equal(signatures.size, 7, 'modulos especificos nao podem se repetir entre nichos');
  assert.equal(A.getAdminSpec('inexistente').vertical, 'lanchonete');
});

test('v18 nextStatus segue o fluxo do nicho e para nos terminais', () => {
  assert.equal(A.nextStatus('lanchonete', 'novo'), 'preparo');
  assert.equal(A.nextStatus('lanchonete', 'entregue'), null);
  assert.equal(A.nextStatus('oficina', 'novo'), 'aprovado');
  assert.equal(A.nextStatus('oficina', 'pronto'), 'entregue');
  assert.equal(A.nextStatus('barbearia', 'novo'), 'atendido');
  assert.equal(A.nextStatus('barbearia', 'faltou'), null);
  assert.equal(A.nextStatus('padaria', 'cancelado'), null);
  assert.equal(A.nextStatus('moda', undefined), 'separado');
  assert.equal(A.statusLabel('oficina', 'servico'), 'No elevador');
});

test('v18 demo: todo nicho gera pedidos coerentes e o painel soma sem cancelados', () => {
  VERTICALS.forEach(v => {
    const orders = A.buildDemoOrders(v, PRESETS[v].items, NOW);
    assert.ok(orders.length >= 6, v);
    assert.ok(orders.every(o => o.demo && o.storeId === v && o.total > 0), v);
    const s = A.summarizeOrders(orders, TODAY, { vertical: v });
    assert.ok(s.todayCount >= 4, v);
    assert.equal(s.daily.length, 7);
    assert.ok(s.topItems.length >= 1);
    const withCancel = [...orders, { ...orders[0], id: 'X', status: 'cancelado', total: 999 }];
    assert.equal(A.summarizeOrders(withCancel, TODAY, { vertical: v }).todayRevenue, s.todayRevenue, v);
  });
});

test('v18 caixa do dia separa por forma de pagamento e calcula saldo de sinais', () => {
  const orders = [
    { createdAt: new Date(NOW).toISOString(), paymentMethod: 'Pix', total: 100, payDeposit50: true },
    { createdAt: new Date(NOW).toISOString(), paymentMethod: 'Dinheiro', total: 30 },
    { createdAt: new Date(NOW).toISOString(), paymentMethod: 'Pix', total: 20, status: 'cancelado' },
  ];
  const c = A.cashClosing(orders, TODAY);
  assert.equal(c.total, 130);
  assert.deepEqual(c.byMethod, { Pix: 100, Dinheiro: 30 });
  assert.equal(c.depositsPending, 50);
});

test('v18 clientes: recorrencia por telefone e link de WhatsApp com DDI', () => {
  const orders = A.buildDemoOrders('lanchonete', PRESETS.lanchonete.items, NOW);
  const customers = A.customersSummary(orders, TODAY);
  const ana = customers.find(c => c.name === 'Ana Ribeiro');
  assert.ok(ana.recurring);
  assert.equal(ana.daysSinceLast, 0);
  assert.equal(A.buildWhatsAppLink('(15) 99123-4567', 'Oi'), 'https://wa.me/5515991234567?text=Oi');
});

test('v18 lanchonete: fila prioriza quem espera mais e marca atraso', () => {
  const orders = A.buildDemoOrders('lanchonete', PRESETS.lanchonete.items, NOW);
  const q = A.kitchenQueue(orders, NOW, 40);
  assert.ok(q.length >= 3);
  assert.ok(q[0].waitMin >= q[q.length - 1].waitMin);
  assert.ok(q.some(o => o.late));
  assert.ok(q.every(o => o.status !== 'entregue'));
});

test('v18 padaria: plano de producao soma itens da data e livro de sinais', () => {
  const orders = A.buildDemoOrders('padaria', PRESETS.padaria.items, NOW);
  const plan = A.productionPlan(orders, TODAY);
  assert.ok(plan.items.length >= 1);
  assert.ok(plan.orders.every(o => o.scheduleDate === TODAY && o.status !== 'entregue'));
  const ledger = A.depositsLedger(orders);
  assert.ok(ledger.length >= 1);
  assert.ok(ledger.every(l => l.deposit === Math.round(l.total * 50) / 100));
});

test('v18 petshop: recompra avisa quem esta para acabar a racao', () => {
  const orders = A.buildDemoOrders('petshop', PRESETS.petshop.items, NOW);
  const r = A.petReorderReminders(orders, A.addDaysIso(TODAY, 2), 3);
  assert.ok(r.length >= 1);
  assert.ok(r.every(x => x.daysLeft <= 3));
  assert.ok(r[0].petName);
});

test('v18 barbearia: agenda ordenada, horarios livres, comissao e taxa de faltas', () => {
  const items = PRESETS.barbearia.items;
  const orders = A.buildDemoOrders('barbearia', items, NOW);
  const agenda = A.dayAgenda(orders, TODAY);
  const slots = agenda.map(a => a.slot).filter(Boolean);
  assert.deepEqual(slots, [...slots].sort());
  const free = A.freeSlots(items, agenda);
  assert.ok(free.every(s => !slots.includes(s)));
  const marked = orders.map((o, i) => ({ ...o, status: i === 0 ? 'faltou' : 'atendido' }));
  const c = A.barberCommissions(marked, items, A.addDaysIso(TODAY, -7), A.addDaysIso(TODAY, 7), 40);
  assert.ok(c.rows.length >= 1);
  assert.equal(c.noShows, 1);
  assert.ok(c.noShowRate > 0);
  c.rows.forEach(r => assert.equal(r.commission, Math.round(r.revenue * 40) / 100));
});

test('v18 oficina: orcamentos vencendo pela validade de 7 dias', () => {
  const orders = A.buildDemoOrders('oficina', PRESETS.oficina.items, NOW);
  const q = A.expiringQuotes(orders, TODAY, 7, 2);
  assert.ok(q.length >= 1);
  assert.ok(q.every(x => x.status === 'novo' && x.daysLeft <= 2));
  assert.ok(q[0].vehiclePlate);
});

test('v18 moda: grade baixa estoque por tamanho vendido e alerta ruptura', () => {
  const items = PRESETS.moda.items;
  assert.equal(A.sizeOf('Cor Preto Ônix • Tam. GG'), 'GG');
  const base = { [items[0].id]: { P: 1, M: 3, G: 3, GG: 3 } };
  const orders = [{ status: 'novo', items: [{ id: items[0].id, qty: 2, variant: 'Tam. P' }] }];
  const stock = A.computeStock(items, base, orders);
  assert.equal(stock[items[0].id].P, -1);
  const alerts = A.lowStockAlerts(items, stock, 2);
  assert.equal(alerts[0].oversold, true);
  const returned = A.computeStock(items, base, [{ ...orders[0], stockReturned: true }]);
  assert.equal(returned[items[0].id].P, 1);
});

test('v18 floricultura: entregas agrupadas por dia e Dia das Maes no 2o domingo de maio', () => {
  const orders = A.buildDemoOrders('floricultura', PRESETS.floricultura.items, NOW);
  const board = A.deliveriesBoard(orders, TODAY, 3);
  assert.equal(board.length, 3);
  assert.ok(board[0].orders.length >= 1);
  const dates = A.upcomingFlowerDates('2027-04-20', 30);
  assert.deepEqual(dates.map(d => d.iso), ['2027-05-09']);
  assert.ok(A.upcomingFlowerDates(TODAY, 30).some(d => d.name === 'Natal'));
});

test('v18 bug: demo da barbearia e realista (maioria atendida, comissao calculavel)', () => {
  const items = PRESETS.barbearia.items;
  const orders = A.buildDemoOrders('barbearia', items, NOW);
  const faltas = orders.filter(o => o.status === 'faltou').length;
  assert.ok(faltas <= 1, `faltas demais na demo: ${faltas}`);
  const c = A.barberCommissions(orders, items, A.addDaysIso(TODAY, -7), A.addDaysIso(TODAY, 7), 40);
  assert.ok(c.rows.length >= 1);
});

test('v18 bug: na demo, pedido concluido nunca tem agendamento no futuro', () => {
  VERTICALS.forEach(v => {
    A.buildDemoOrders(v, PRESETS[v].items, NOW)
      .filter(o => ['entregue', 'atendido', 'faltou'].includes(o.status) && o.scheduleDate)
      .forEach(o => assert.ok(o.scheduleDate <= TODAY, `${v} ${o.id} ${o.scheduleDate}`));
  });
});

test('v18 bug: demo de agenda nao marca dois clientes no mesmo horario nem mistura janela com horario', () => {
  ['barbearia', 'petshop'].forEach(v => {
    const orders = A.buildDemoOrders(v, PRESETS[v].items, NOW).filter(o => o.status !== 'cancelado');
    const keys = orders.map(o => `${o.scheduleDate}@${A.dayAgenda([o], o.scheduleDate)[0].slot}`);
    assert.equal(new Set(keys).size, keys.length, `${v}: ${keys.join(', ')}`);
    orders.filter(o => /Horário/.test(o.items[0].variant)).forEach(o => assert.ok(!o.scheduleWindow, `${v} ${o.id}`));
  });
});

test('v18 agenda sinaliza conflito quando dois pedidos reais pegam o mesmo horario', () => {
  const mk = (id, slot) => ({ id, status: 'novo', scheduleDate: TODAY, createdAt: new Date(NOW).toISOString(), items: [{ id: 'bar-1', variant: `Horário ${slot}` }] });
  const agenda = A.dayAgenda([mk('a', '10:00'), mk('b', '10:00'), mk('c', '11:00')], TODAY);
  assert.deepEqual(agenda.map(a => a.conflict), [true, true, false]);
});

test('v18 P1 a11y: superficies claras de status fixam texto escuro (temas escuros nao ficam 1.1:1)', () => {
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'styles', 'admin.css'), 'utf8');
  assert.match(css, /data-tone="warn"\] \.biz-link[^{]*\.biz-alert[^{]*\{ color: #101828; \}/s);
});
