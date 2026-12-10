const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('marca-mae: manifest tem icones 192, 512 e maskable que existem em disco', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  const png = m.icons.filter(i => i.type === 'image/png');
  assert.deepEqual(png.map(i => `${i.sizes}:${i.purpose}`).sort(), ['192x192:any', '512x512:any', '512x512:maskable']);
  m.icons.forEach(i => assert.ok(fs.existsSync(path.join(ROOT, i.src)), i.src));
  assert.equal(m.background_color, '#101828');
});

test('marca-mae: PNGs tem o tamanho declarado (assinatura PNG + IHDR)', () => {
  [['assets/icons/icon-192.png', 192], ['assets/icons/icon-512.png', 512], ['assets/icons/maskable-512.png', 512], ['assets/icons/favicon-32.png', 32]].forEach(([f, size]) => {
    const b = fs.readFileSync(path.join(ROOT, f));
    assert.equal(b.toString('hex', 0, 8), '89504e470d0a1a0a', f);
    assert.equal(b.readUInt32BE(16), size, f);
    assert.equal(b.readUInt32BE(20), size, f);
  });
});

test('marca-mae: favicon SVG, rodape "feito com" e cabecalho da Gestao usam a logo escolhida', () => {
  const html = read('index.html');
  assert.match(html, /rel="icon" type="image\/svg\+xml" href="\.\/assets\/brand\/vitrinezap-symbol\.svg"/);
  assert.match(html, /class="made-with"[\s\S]{0,200}aria-label="VitrineZap"/);
  assert.match(html, /class="biz-admin-logo" src="\.\/assets\/brand\/vitrinezap-symbol\.svg"/);
  assert.doesNotMatch(html, /rel="icon" href="data:image/);
});

test('marca-mae: os 3 conceitos ficam guardados com as 4 versoes pedidas', () => {
  ['a-balcao', 'b-moldura', 'c-etiqueta'].forEach(c => ['symbol', 'horizontal', 'mono', 'dark'].forEach(v => {
    const svg = read(`docs/v19/logo/${c}/${v}.svg`);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, `${c}/${v}`);
    assert.match(svg, /<title>/, `${c}/${v}`);
  }));
  assert.equal(read('assets/brand/vitrinezap-symbol.svg'), read('docs/v19/logo/b-moldura/symbol.svg'));
});

test('marca-mae: icones novos entram no precache offline', () => {
  const sw = read('sw.js');
  ['./assets/icons/icon-512.png', './assets/icons/maskable-512.png', './assets/brand/vitrinezap-symbol.svg'].forEach(f => assert.ok(sw.includes(`'${f}'`), f));
});
