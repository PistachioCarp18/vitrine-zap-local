'use strict';
// v20 entrega 3 — Foto via Web Share (estudo: Groomify, Florwise, Pedido Certinho, Onmotor).
// O wa.me não aceita anexo: a foto vai pelo menu de compartilhar do celular (Web Share com arquivo).
const test = require('node:test');
const assert = require('node:assert');
const P = require('../src/photos.js');

const order = (o = {}) => ({ id: 'P-101', customerName: 'Ana Souza', customerPhone: '11988887777', status: 'atendimento', petName: 'Thor', vehicleModel: 'Onix 2019', vehiclePlate: 'DEF3C45', ...o });

test('momentos por nicho e status', () => {
  assert.deepStrictEqual(P.momentsFor('petshop', 'atendimento').map(m => m.id), ['pronto']);
  assert.deepStrictEqual(P.momentsFor('petshop', 'entregue'), []);
  assert.deepStrictEqual(P.momentsFor('oficina', 'novo').map(m => m.id), ['entrada']);
  assert.deepStrictEqual(P.momentsFor('oficina', 'pronto').map(m => m.id), ['pronto']);
  assert.deepStrictEqual(P.momentsFor('floricultura', 'montagem').map(m => m.id), ['pronto']);
  assert.deepStrictEqual(P.momentsFor('floricultura', 'saiu').map(m => m.id), ['entrega']);
  assert.ok(P.momentsFor('padaria', 'pronta').length);
  assert.ok(P.momentsFor('barbearia', 'atendido').length);
  assert.deepStrictEqual(P.momentsFor('lanchonete', 'preparo'), []);
  assert.strictEqual(P.photoSpec('moda'), null);
  assert.strictEqual(P.momentsFor('oficina', 'novo')[0].max, 6, 'entrada do carro pede várias fotos');
});

test('floricultura: a saída para entrega pede a foto do arranjo antes', () => {
  assert.strictEqual(P.requiredMoment('floricultura', 'saiu', order({ status: 'montagem' })), 'pronto');
  assert.strictEqual(P.requiredMoment('floricultura', 'saiu', order({ status: 'montagem', photos: { pronto: 1 } })), null);
  assert.strictEqual(P.requiredMoment('floricultura', 'saiu', order({ status: 'montagem', photoSkip: { pronto: true } })), null, 'lojista pode pular');
  assert.strictEqual(P.requiredMoment('petshop', 'pronto', order()), null);
});

test('redimensiona mantendo a proporção, nunca aumenta', () => {
  assert.deepStrictEqual(P.fitSize(4000, 3000, 1280), { w: 1280, h: 960 });
  assert.deepStrictEqual(P.fitSize(3000, 4000, 1280), { w: 960, h: 1280 });
  assert.deepStrictEqual(P.fitSize(800, 600, 1280), { w: 800, h: 600 });
  assert.deepStrictEqual(P.fitSize(0, 0, 1280), { w: 0, h: 0 });
});

test('legendas: nome do pet, carro e placa, hora da entrega, loja e pedido', () => {
  const at = new Date(2026, 11, 13, 14, 32).toISOString();
  const pet = P.photoCaption('petshop', 'pronto', order(), { storeName: 'Amigo Fiel', at });
  assert.match(pet, /Ana/); assert.match(pet, /Thor/); assert.match(pet, /Amigo Fiel • P-101/);
  const car = P.photoCaption('oficina', 'entrada', order({ status: 'novo' }), { storeName: 'Fort', at });
  assert.match(car, /Onix 2019/); assert.match(car, /DEF3C45/); assert.match(car, /13\/12 às 14:32/);
  const ent = P.photoCaption('floricultura', 'entrega', order({ status: 'saiu' }), { storeName: 'Flora', at });
  assert.match(ent, /Entregue às 14:32/);
  const semNome = P.photoCaption('petshop', 'pronto', order({ customerName: '', petName: '' }), { storeName: 'X', at });
  assert.ok(!/undefined|null/.test(semNome));
});

test('nome do arquivo seguro', () => {
  assert.strictEqual(P.photoFileName('oficina', 'entrada', 'OS/12:<x>', 2), 'oficina-entrada-OS12x-3.jpg');
});

test('compartilhar: usa Web Share com arquivo quando dá; senão baixa e abre o WhatsApp', async () => {
  const file = { name: 'a.jpg', type: 'image/jpeg' };
  const shared = [];
  const nav = { canShare: (d) => Array.isArray(d.files), share: async (d) => { shared.push(d); } };
  assert.strictEqual(await P.sharePhotos({ files: [file], text: 'oi', nav }), 'shared');
  assert.strictEqual(shared[0].text, 'oi');
  assert.strictEqual(shared[0].files.length, 1);
  const cancel = { canShare: () => true, share: async () => { const e = new Error('x'); e.name = 'AbortError'; throw e; } };
  assert.strictEqual(await P.sharePhotos({ files: [file], text: 'oi', nav: cancel }), 'cancelled');
  const calls = [];
  const old = { canShare: () => false };
  assert.strictEqual(await P.sharePhotos({ files: [file], text: 'oi', nav: old, fallback: (f, t) => calls.push([f.length, t]) }), 'fallback');
  assert.deepStrictEqual(calls, [[1, 'oi']]);
  const broken = { canShare: () => true, share: async () => { throw new Error('NotAllowed'); } };
  assert.strictEqual(await P.sharePhotos({ files: [file], text: 'oi', nav: broken, fallback: () => {} }), 'fallback');
});

test('LGPD e espaço: fotos de clientes apagados e fotos antigas saem', () => {
  const now = Date.parse('2026-12-13T12:00:00Z');
  const recs = [
    { id: 'a', orderId: 'P-1', at: '2026-12-10T12:00:00Z' },
    { id: 'b', orderId: 'P-2', at: '2026-08-01T12:00:00Z' },
    { id: 'c', orderId: 'P-3', at: '2026-12-12T12:00:00Z' },
  ];
  assert.deepStrictEqual(P.prunable(recs, now, 90), ['b']);
  assert.deepStrictEqual(P.recordsForOrders(recs, ['P-3', 'P-9']), ['c']);
});

test('contador no pedido: soma e limite por momento', () => {
  const o = order({ photos: { pronto: 2 } });
  assert.strictEqual(P.photoCount(o, 'pronto'), 2);
  assert.strictEqual(P.photoCount(o, 'entrada'), 0);
  assert.strictEqual(P.canAddPhoto('petshop', 'pronto', o), true);
  assert.strictEqual(P.canAddPhoto('petshop', 'pronto', order({ photos: { pronto: 3 } })), false);
  assert.deepStrictEqual(P.bumpPhotos(o, 'pronto', 1), { pronto: 3 });
  assert.deepStrictEqual(P.bumpPhotos(o, 'pronto', -5), { pronto: 0 });
});

test('bug do print: com a saída travada pela foto, o card não mostra o botão de foto duas vezes', () => {
  const ui = require('node:fs').readFileSync(require.resolve('../src/admin/admin-ui.js'), 'utf8');
  const block = ui.slice(ui.indexOf('function photoBlock('), ui.indexOf('async function hydrateThumbs'));
  assert.match(block, /requiredMoment\(/, 'photoBlock esconde o "tirar foto" quando o botão principal já pede a foto');
});
