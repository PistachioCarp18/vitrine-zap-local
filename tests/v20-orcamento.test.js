'use strict';
// v20 entrega 2 — Orçamento por link com aprovação (estudo: OficinaTop, Onmotor, Floranext).
// O lojista monta o orçamento, o cliente abre o link, desmarca opcionais e toca "Aprovo";
// a aprovação volta pelo WhatsApp com um link que a Gestão reconhece.
const test = require('node:test');
const assert = require('node:assert');
const Q = require('../src/quote.js');
const A = require('../src/admin/admin-core.js');

const NOW = '2026-12-12T12:00:00.000Z';
const base = (over = {}) => Q.buildQuote({
  id: 'ORC-AB12', nonce: 'k9x2m4p7', vertical: 'oficina', storeName: 'Fort Center Auto', storeWhatsapp: '15999990000',
  customerName: 'Carla Mendes', customerPhone: '11988887777', vehicleModel: 'Onix 2019', vehiclePlate: 'DEF3C45',
  items: [
    { name: 'Pastilha de freio dianteira', price: 180, qty: 1 },
    { name: 'Mão de obra freio', price: 120, qty: 1 },
    { name: 'Fluido de freio DOT4', price: 45, qty: 2, optional: true },
  ],
  validityDays: 7, note: 'Peças com 3 meses de garantia', createdAt: NOW, ...over,
});

test('quoteSpec: oficina, padaria e floricultura têm orçamento; a aba existe nesses nichos', () => {
  ['oficina', 'padaria', 'floricultura'].forEach(v => {
    assert.ok(Q.quoteSpec(v), v);
    assert.ok(A.getAdminSpec(v).tabs.some(t => t.id === 'quotes'), `aba em ${v}`);
  });
  assert.strictEqual(Q.quoteSpec('lanchonete'), null);
  assert.strictEqual(Q.quoteSpec('padaria').depositPct, 50, 'encomenda grande pede sinal');
  assert.strictEqual(Q.quoteSpec('oficina').depositPct, 0);
});

test('buildQuote: limpa e limita os itens, calcula validade e total com opcionais', () => {
  const q = base();
  assert.strictEqual(q.validUntil, '2026-12-19');
  assert.strictEqual(q.state, 'enviado');
  assert.strictEqual(q.items.length, 3);
  assert.deepStrictEqual(Q.quoteTotals(q.items, [2]).total, 390);
  assert.deepStrictEqual(Q.quoteTotals(q.items, []).total, 300, 'opcional desmarcado sai do total');
  const dirty = base({ items: [{ name: '', price: 10 }, { name: 'x'.repeat(200), price: -5, qty: 500 }, ...Array.from({ length: 40 }, (_, i) => ({ name: `i${i}`, price: 1 }))] });
  assert.ok(dirty.items.every(i => i.name), 'item sem nome sai');
  assert.strictEqual(dirty.items[0].name.length, 80);
  assert.strictEqual(dirty.items[0].price, 0);
  assert.strictEqual(dirty.items[0].qty, 99);
  assert.ok(dirty.items.length <= Q.QUOTE_MAX_ITEMS);
});

test('link do cliente: ida e volta, sem telefone do cliente, e rejeita lixo', () => {
  const q = base();
  const token = Q.encodeQuoteLink(q);
  assert.match(token, /^[A-Za-z0-9_-]+$/);
  const back = Q.decodeQuoteLink(token);
  assert.strictEqual(back.id, 'ORC-AB12');
  assert.strictEqual(back.customerFirstName, 'Carla');
  assert.strictEqual(back.items.length, 3);
  assert.strictEqual(back.items[2].optional, true);
  assert.ok(!Buffer.from(token, 'base64url').toString('utf8').includes('11988887777'), 'o link (token cru) não leva o telefone do cliente');
  assert.strictEqual(Q.decodeQuoteLink('não-é-token!'), null);
  assert.strictEqual(Q.decodeQuoteLink('x'.repeat(5000)), null);
  assert.strictEqual(Q.decodeQuoteLink(Buffer.from('{"i":"x"}').toString('base64url')), null, 'sem itens');
});

test('link do cliente: texto malicioso chega neutralizado', () => {
  const q = base({ storeName: '<img src=x onerror=alert(1)>', items: [{ name: '<script>alert(1)</script>', price: 10 }] });
  const back = Q.decodeQuoteLink(Q.encodeQuoteLink(q));
  assert.ok(!/[<>"`]/.test(back.storeName + back.items[0].name), 'sem caracteres que abrem tag/atributo');
  const html = Q.renderQuoteView(back, [], { formatBrl: (n) => `R$ ${n}` });
  assert.ok(!/<script|<img/i.test(html));
});

test('aprovação: só o código certo aprova, total recalculado com os preços guardados', () => {
  const q = base();
  const quotes = [q];
  const okTok = Q.encodeApproval(Q.decodeQuoteLink(Q.encodeQuoteLink(q)), [2]);
  const res = Q.applyApproval(quotes, Q.decodeApproval(okTok), NOW);
  assert.strictEqual(res.result, 'approved');
  assert.strictEqual(res.quote.state, 'aprovado');
  assert.strictEqual(res.quote.total, 390);
  assert.deepStrictEqual(res.quote.selected, [2]);
  const again = Q.applyApproval(res.quotes, Q.decodeApproval(okTok), NOW);
  assert.strictEqual(again.result, 'already', 'tocar no link duas vezes não duplica');
  const forged = Q.decodeApproval(okTok);
  forged.nonce = 'zzzzzzzz';
  assert.strictEqual(Q.applyApproval(quotes, forged, NOW).result, 'bad-code');
  const unknown = Q.decodeApproval(okTok);
  unknown.id = 'ORC-ZZZZ';
  assert.strictEqual(Q.applyApproval(quotes, unknown, NOW).result, 'unknown');
});

test('aprovação: preço adulterado no link não muda o total; índice inexistente é ignorado', () => {
  const q = base();
  const link = Q.decodeQuoteLink(Q.encodeQuoteLink(q));
  link.items[0].price = 1;
  const appr = Q.decodeApproval(Q.encodeApproval(link, [2, 7, 0]));
  const res = Q.applyApproval([q], appr, NOW);
  assert.strictEqual(res.quote.total, 390);
  assert.deepStrictEqual(res.quote.selected, [2]);
});

test('mensagens: envio ao cliente e aprovação de volta ao lojista', () => {
  const q = base();
  const send = Q.quoteSendMessage(q, 'https://loja.test/#orcamento=abc');
  assert.match(send, /Carla/);
  assert.match(send, /Onix 2019/);
  assert.match(send, /19\/12/);
  assert.match(send, /#orcamento=abc/);
  const link = Q.decodeQuoteLink(Q.encodeQuoteLink(q));
  const msg = Q.approvalMessage(link, [], 'https://loja.test/?admin=1#aprovacao=xyz');
  assert.match(msg, /Aprovo o orçamento ORC-AB12/);
  assert.match(msg, /R\$\s?300,00/);
  assert.match(msg, /Sem: Fluido de freio DOT4/);
  assert.match(msg, /#aprovacao=xyz/);
});

test('aprovado vira OS/encomenda: status do nicho, itens escolhidos e sinal', () => {
  const ap = Q.applyApproval([base()], Q.decodeApproval(Q.encodeApproval(Q.decodeQuoteLink(Q.encodeQuoteLink(base())), [])), NOW).quote;
  const os = Q.quoteToOrder(ap);
  assert.strictEqual(os.status, 'aprovado');
  assert.strictEqual(os.items.length, 2);
  assert.strictEqual(os.total, 300);
  assert.strictEqual(os.vehiclePlate, 'DEF3C45');
  const bolo = Q.buildQuote({ id: 'ORC-B1', nonce: 'aaaa1111', vertical: 'padaria', customerName: 'Ana', items: [{ name: 'Bolo 3 kg', price: 260 }], createdAt: NOW });
  const enc = Q.quoteToOrder({ ...bolo, state: 'aprovado', selected: [], total: 260 });
  assert.strictEqual(enc.status, 'novo');
  assert.strictEqual(enc.payDeposit50, true, 'padaria entra nos Sinais Pix');
});

test('painel de orçamentos: aguardando com dias restantes, vencidos e aprovados', () => {
  const a = base({ id: 'ORC-1' });
  const b = base({ id: 'ORC-2', createdAt: '2026-12-01T12:00:00.000Z' });
  const c = { ...base({ id: 'ORC-3' }), state: 'aprovado', approvedAt: NOW };
  const d = { ...base({ id: 'ORC-4' }), state: 'recusado' };
  const board = Q.quoteBoard([a, b, c, d], '2026-12-12');
  assert.deepStrictEqual(board.waiting.map(x => x.id), ['ORC-2', 'ORC-1'], 'vencido primeiro');
  assert.strictEqual(board.waiting[0].expired, true);
  assert.strictEqual(board.waiting[1].daysLeft, 7);
  assert.deepStrictEqual(board.approved.map(x => x.id), ['ORC-3']);
  assert.deepStrictEqual(board.closed.map(x => x.id), ['ORC-4']);
});

test('Pix do sinal no link: só com chave e sinal, valor sobre os itens escolhidos', () => {
  const q = Q.buildQuote({ id: 'ORC-B2', nonce: 'bbbb2222', vertical: 'padaria', storeName: 'Doce Lar', pixKey: '15999990000', customerName: 'Ana',
    items: [{ name: 'Bolo 3 kg', price: 260 }, { name: 'Topo personalizado', price: 40, optional: true }], createdAt: NOW });
  const link = Q.decodeQuoteLink(Q.encodeQuoteLink(q));
  assert.strictEqual(Q.depositAmount(link, [1]), 150);
  assert.strictEqual(Q.depositAmount(link, []), 130);
  assert.strictEqual(Q.depositAmount(Q.decodeQuoteLink(Q.encodeQuoteLink(base())), []), 0, 'oficina sem sinal');
});

test('LGPD e demo: apagar cliente limpa o orçamento; demo tem um orçamento aguardando', () => {
  const q = base();
  const [anon] = Q.anonymizeQuotes([q], '11988887777');
  assert.strictEqual(anon.customerName, '');
  assert.strictEqual(anon.customerPhone, '');
  assert.strictEqual(anon.vehiclePlate, '');
  assert.strictEqual(anon.total, q.total);
  const demo = Q.buildDemoQuotes('oficina', NOW);
  assert.ok(demo.some(x => x.state === 'enviado'));
  assert.ok(demo.every(x => x.nonce && x.items.length));
});

test('bugs dos prints: rótulo concorda em gênero, link novo na mesma aba reabre, aviso com contraste', () => {
  const fs = require('node:fs');
  assert.strictEqual(Q.quoteSpec('floricultura').newLabel, 'Nova proposta de evento');
  assert.strictEqual(Q.quoteSpec('oficina').newLabel, 'Novo orçamento');
  const ui = fs.readFileSync(require.resolve('../src/admin/admin-ui.js'), 'utf8');
  assert.ok(!/Novo \$\{esc\(qs\.label/.test(ui), 'não monta "Novo" + rótulo feminino');
  const app = fs.readFileSync(require.resolve('../app.js'), 'utf8').replace(/\/\/.*$/gm, '');
  assert.match(app, /addEventListener\('hashchange'[\s\S]{0,300}#orcamento=/, 'troca só do # também abre o orçamento');
  const css = fs.readFileSync(require.resolve('../styles.css'), 'utf8');
  const ok = css.match(/\.qv-ok\s*\{[^}]*\}/)[0];
  assert.ok(!/--success-ink|--brand/.test(ok), '.qv-ok não herda cor do tema (verde do escuro ou vermelho da marca)');
  assert.match(ok, /background:\s*#ECFDF3/i, 'par fixo fundo/texto com contraste AA');
});

test('review gate: aprovação de outro aparelho não duplica; link de aprovação com a aba aberta; rascunho por nicho', () => {
  const fs = require('node:fs');
  const ui = fs.readFileSync(require.resolve('../src/admin/admin-ui.js'), 'utf8');
  const fallback = ui.slice(ui.indexOf('Orçamento feito em outro aparelho'));
  assert.match(fallback.slice(0, 400), /orders\.some\(o => o\.id === appr\.id\)/, 'tocar duas vezes no link não cria dois pedidos');
  assert.match(ui, /quoteDraft\.vertical !== vertical\(\)/, 'rascunho da oficina não aparece na padaria');
  const app = fs.readFileSync(require.resolve('../app.js'), 'utf8').replace(/\/\/.*$/gm, '');
  assert.match(app, /addEventListener\('hashchange'[\s\S]{0,700}#aprovacao=/);
});
