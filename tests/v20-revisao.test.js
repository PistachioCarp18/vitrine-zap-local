// v20 — achados da revisão dos squads (integração, QA mobile, auditoria). Cada teste reproduz um achado.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const Q = require('../src/quote.js');
const Ph = require('../src/photos.js');

const read = (p) => fs.readFileSync(require.resolve(p), 'utf8');
const app = read('../app.js').replace(/\/\/.*$/gm, '');
const ui = read('../src/admin/admin-ui.js');
const css = read('../styles.css');
const adminCss = read('../styles/admin.css');

const base = () => Q.buildQuote({ id: 'ORC-AB12', nonce: 'x1y2z3w4', vertical: 'oficina', storeName: 'Oficina X', storeWhatsapp: '15999990000',
  customerName: 'Carla Souza', customerPhone: '11988887777', vehicleModel: 'Onix', vehiclePlate: 'DEF3C45',
  items: [{ name: 'Troca de óleo', price: 200, qty: 1 }, { name: 'Filtro', price: 50, qty: 1 }, { name: 'Alinhamento', price: 80, qty: 1, optional: true }] });

test('auditoria: o token cru do link não carrega o telefone do cliente', () => {
  const raw = Buffer.from(Q.encodeQuoteLink(base()), 'base64url').toString('utf8');
  assert.ok(!raw.includes('11988887777'), 'telefone fora do link');
  assert.ok(!raw.includes('Souza'), 'só o primeiro nome vai no link');
});

test('integração: número do WhatsApp da loja segue a mesma regra da Gestão (DDD 55 não perde o país)', () => {
  assert.strictEqual(Q.waNumber('55991234567'), '5555991234567', 'DDD 55 (RS) com 11 dígitos ganha o 55 do país');
  assert.strictEqual(Q.waNumber('(15) 99999-0000'), '5515999990000');
  assert.strictEqual(Q.waNumber('5515999990000'), '5515999990000', 'já com país fica igual');
  assert.strictEqual(Q.waNumber(''), '');
});

test('integração: o lojista é avisado antes de mandar um link longo demais', () => {
  assert.strictEqual(Q.fitsLink(base()), true);
  const big = base();
  big.items = Array.from({ length: 20 }, () => ({ name: '🔧'.repeat(80), price: 1, qty: 1, optional: false }));
  big.note = '🚗'.repeat(200);
  assert.strictEqual(Q.fitsLink(big), false);
  assert.match(ui, /fitsLink\(/, 'quote-send confere o tamanho');
  assert.match(ui, /!c\.whatsapp/, 'quote-send exige o WhatsApp da loja');
});

test('integração: aprovação não afirma envio, oferece reenviar e mostra para quem vai o Pix', () => {
  assert.doesNotMatch(app, /Aprovação enviada ✔/);
  assert.match(app, /toque em Enviar/);
  assert.match(app, /id="qv-resend"/);
  assert.match(app, /Pix para:/);
  assert.match(read('../app.js'), /Q\.waNumber\(/);
});

test('integração: Gestão avisa quando o total do link difere do guardado', () => {
  assert.match(ui, /appr\.total !== r\.quote\.total|r\.quote\.total !== appr\.total/);
});

test('integração: envio de fotos usa fotos já carregadas (share direto no toque) e copia a legenda', () => {
  assert.match(ui, /photoCache/);
  const send = ui.slice(ui.indexOf("action === 'photo-send'"), ui.indexOf("action === 'photo-send'") + 900);
  assert.doesNotMatch(send, /await Ph\(\)\.listPhotos/, 'sem IndexedDB entre o toque e o share');
  assert.match(send, /clipboard/);
});

test('QA mobile: toasts aparecem por cima da tela do orçamento', () => {
  const z = (sel) => Number((css.match(new RegExp(`${sel}\\s*\\{[^}]*z-index:\\s*(\\d+)`)) || [])[1]);
  assert.ok(z('\\.toast-container') > z('\\.quote-view'));
  assert.match(css, /\.quote-view\s*\{[^}]*overscroll-behavior:\s*contain/);
  assert.match(css, /body\.qv-lock\s*\{[^}]*overflow:\s*hidden/);
});

test('QA mobile: tela do orçamento isola o fundo, fecha com Esc e devolve o foco', () => {
  assert.match(app, /function closeQuoteView/);
  assert.match(app, /setBackgroundInert\(wrap, true\)/);
  assert.match(app, /getElementById\('quote-view'\)[\s\S]{0,80}closeQuoteView\(\)/, 'Esc fecha');
  assert.doesNotMatch(app.slice(app.indexOf('function openQuoteView'), app.indexOf('async function bootstrap')), /admin-lock/, 'trava própria, não a do admin');
});

test('QA mobile: o × da foto fica dentro da miniatura e apagar pede confirmação', () => {
  assert.doesNotMatch(adminCss, /\.biz-thumb-del\s*\{[^}]*top:\s*-/);
  const del = ui.slice(ui.indexOf("action === 'photo-del'"), ui.indexOf("action === 'photo-del'") + 300);
  assert.match(del, /confirm\(/);
});

test('QA mobile: aviso de vencido legível no tema escuro', () => {
  assert.match(css, /\[data-theme="dark"\][^{]*\.qv-expired\s*\{[^}]*color/);
});

test('auditoria LGPD: cliente que só tem orçamento também pode ter os dados apagados', () => {
  const qs = [base(), { ...base(), id: 'ORC-2', customerName: 'Beto', customerPhone: '' }];
  const list = Q.quoteCustomers(qs);
  assert.deepStrictEqual(list.map(c => c.key).sort(), ['11988887777', 'beto']);
  const after = Q.anonymizeQuotes(qs, 'beto');
  assert.strictEqual(after[1].customerName, '');
  assert.deepStrictEqual(Q.quoteCustomers(after).map(c => c.key), ['11988887777'], 'anonimizado não volta à lista');
  const forget = ui.slice(ui.indexOf("action === 'forget-customer'"), ui.indexOf("action === 'forget-customer'") + 700);
  assert.doesNotMatch(forget, /if \(!target\.length\) return;/);
  assert.match(ui, /quoteCustomers\(/, 'aba Clientes lista quem só tem orçamento');
});

test('fotos: sharePhotos chama o fallback de forma síncrona quando não há share (dentro do toque)', () => {
  let called = false;
  Ph.sharePhotos({ files: [], text: 't', nav: {}, fallback: () => { called = true; } });
  assert.strictEqual(called, true);
});
