// v19 r28 — P0: o link da loja levava só nome/cor (o cliente via o catálogo de EXEMPLO e os preços de exemplo).
// F2: link direto de um produto (#brand=...&item=<id>).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
global.window = global.window || {};
const S = require('../src/store.js');
const B = require('../src/brand/brand-engine.js');
require('../src/presets.js');
const PRESETS = global.window.NICHE_PRESETS || require('../src/presets.js').NICHE_PRESETS;
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function ownerState() {
  const st = JSON.parse(JSON.stringify(PRESETS.moda));
  st.items[0] = { ...st.items[0], name: 'Vestido da Ana', price: 189.9, sizes: ['P', 'M'], photoDataUrl: 'data:image/webp;base64,AAAA' };
  st.items.push({ id: 'novo-1', category: 'Novidades', name: 'Saia nova', price: 99, description: 'x'.repeat(500) });
  st.pixKey = 'ana@loja.com';
  st.deliveryFee = 7;
  st.enabledMechanics = ['size-grid'];
  return st;
}

test('R28 P0: o catálogo do lojista viaja no link (nomes, preços, tamanhos, itens novos), sem fotos pesadas', () => {
  const tok = S.encodeCatalogPayload(ownerState(), PRESETS.moda);
  const cat = S.decodeCatalogPayload(tok);
  assert.equal(cat.items[0].name, 'Vestido da Ana');
  assert.equal(cat.items[0].price, 189.9);
  assert.deepEqual(cat.items[0].sizes, ['P', 'M']);
  assert.equal(cat.items[0].photoDataUrl, undefined, 'foto não vai no link');
  assert.ok(cat.items.some(i => i.id === 'novo-1'));
  assert.ok(cat.items.find(i => i.id === 'novo-1').description.length <= 160);
  assert.equal(cat.pixKey, 'ana@loja.com');
  assert.equal(cat.deliveryFee, 7);
  assert.deepEqual(cat.mech, ['size-grid']);
});

test('R28 P0: chave Pix e WhatsApp de EXEMPLO nunca entram no link', () => {
  const st = JSON.parse(JSON.stringify(PRESETS.moda));
  const cat = S.decodeCatalogPayload(S.encodeCatalogPayload(st, PRESETS.moda));
  assert.equal(cat.pixKey, undefined);
});

test('R28 AppSec: catálogo do link é saneado (markup, protótipo, preço absurdo, limites)', () => {
  const evil = { items: [{ id: 'a', name: '<img src=x onerror=alert(1)>Bolo', price: -5, extras: [{ id: 'e', name: '"x"', price: 'abc' }] },
    { id: 'b', name: 'Caro', price: 1e12 }, { name: 'sem id' }], __proto__: { polluted: 1 }, pixKey: '<b>' };
  const tok = Buffer.from(JSON.stringify(evil)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const cat = S.decodeCatalogPayload(tok);
  assert.equal(cat.items.length, 2);
  assert.doesNotMatch(cat.items[0].name, /[<>"]/);
  assert.equal(cat.items[0].price, 0);
  assert.equal(cat.items[0].extras[0].price, 0);
  assert.equal(cat.items[1].price, 100000);
  assert.equal(cat.pixKey, 'b');
  assert.equal({}.polluted, undefined);
  assert.equal(S.decodeCatalogPayload('%%%'), null);
  assert.equal(S.decodeCatalogPayload('a'.repeat(70000)), null);
});

test('R28 P0: aplicar o catálogo troca os itens de exemplo, mas mantém a arte dos itens de exemplo que continuam', () => {
  const cat = S.decodeCatalogPayload(S.encodeCatalogPayload(ownerState(), PRESETS.moda));
  const out = S.applyCatalogPayload(JSON.parse(JSON.stringify(PRESETS.moda)), cat);
  assert.equal(out.items.length, PRESETS.moda.items.length + 1);
  assert.equal(out.items[0].name, 'Vestido da Ana');
  assert.equal(out.deliveryFee, 7);
  assert.deepEqual(out.enabledMechanics, ['size-grid']);
  assert.equal(out.pixKey, 'ana@loja.com');
});

test('R28: o link (#brand=...&cat=...&item=...) leva catálogo e produto, e o decodificador de marca segue igual', () => {
  const url = B.encodeMagicHash('http://x/', { vertical: 'moda', identity: { name: 'Ana' } }, { catalog: 'TOKEN123', item: 'mod-1' });
  const hash = new URL(url).hash;
  const p = new URLSearchParams(hash.slice(hash.indexOf('brand=') + 6));
  assert.equal(p.get('cat'), 'TOKEN123');
  assert.equal(p.get('item'), 'mod-1');
  assert.equal(B.decodeMagicHash(hash).name, 'Ana');
});

test('R28: app usa o catálogo do link (funções do módulo, não da instância store), copia o link com o catálogo e abre o produto do link (F2)', () => {
  const app = read('app.js');
  assert.match(app, /[^.]decodeCatalogPayload\(catTok\)/);
  assert.match(app, /[^.]applyCatalogPayload\(withBrand, catalog\)/);
  assert.match(app, /function buildStoreLink\(itemId\)/);
  assert.match(app, /catalog: encodeCatalogPayload\(state, NICHE_PRESETS\[/);
  assert.match(app, /function openLinkedItem\(\)/);
  assert.match(app, /shareBtn\.id = 'share-item-btn'/);
  const html = read('index.html');
  assert.doesNotMatch(html, /id="share-item-btn"/, 'botão é criado no modal pelo app');
});

test('R28 (bug achado no navegador): as funções de catálogo vêm do módulo VitrineStore, não da instância createStore()', () => {
  const app = read('app.js');
  assert.doesNotMatch(app, /store\.(encode|decode|apply)CatalogPayload/);
  assert.match(app, /encodeCatalogPayload, decodeCatalogPayload, applyCatalogPayload, CATALOG_MAX_ITEMS \} = window\.VitrineStore/);
});

test('R28: loja com mais de 60 produtos é avisada de que o link leva só os 60 primeiros (o link precisa caber no WhatsApp)', () => {
  assert.equal(S.CATALOG_MAX_ITEMS, 60);
  const app = read('app.js');
  assert.match(app, /\(state\.items \|\| \[\]\)\.length > CATALOG_MAX_ITEMS/);
  assert.match(app, /o link leva os \$\{CATALOG_MAX_ITEMS\} primeiros produtos/);
});
