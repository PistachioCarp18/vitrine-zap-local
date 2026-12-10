// Ciclo v19 — testes das correções das rodadas com personas (cada um reproduzia a falha antes da correção).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('R1 P1 (E-OFI, E-BAR, E-MOD, E-FLO): cor escolhida pelo lojista vence a cor padrão do design system', () => {
  const { getDesignSystemForCategory, resolveBrandColors } = require('../src/brand/design-systems');
  const tokens = { primary: '#7A2E0E', onPrimary: '#FFFFFF', inkAccent: '#7A2E0E', surfaceTint: 't', borderTint: 'b' };
  ['oficina', 'barbearia', 'moda', 'floricultura'].forEach(n => {
    const ds = getDesignSystemForCategory(n);
    assert.equal(resolveBrandColors(ds, tokens, false).primary, ds.surfaces.primaryOverride, `${n} padrão`);
    assert.equal(resolveBrandColors(ds, tokens, true).primary, '#7A2E0E', `${n} personalizada`);
    assert.equal(resolveBrandColors(ds, tokens, true).onPrimary, '#FFFFFF', `${n} contraste do texto no botão`);
  });
  const app = read('app.js');
  assert.match(app, /state\.colorCustomized = true/);
  assert.match(app, /resolveBrandColors\(ds, tokens\.semantics, Boolean\(state\.colorCustomized\)\)/);
});

test('R1 P1 (C-BAR-1, C-BAR-2, todos E-* no celular): campos sem zoom automático no iPhone', () => {
  assert.match(read('styles/home-barbearia.css'), /\.barb-select \{[^}]*font-size: 16px/);
  assert.match(read('styles.css'), /\.color-input \{[^}]*font-size: 16px/);
});

test('R1 P2 (C-PET-*): sem jargão "API" no checkout do pet shop', () => {
  assert.doesNotMatch(read('app.js'), /Raça \(API Pet\)/);
});

test('R1 P2 (E-*): Estúdio explica o link mágico sem falar "hash"', () => {
  const html = read('index.html');
  const pane = html.slice(html.indexOf('data-pane="settings"'), html.indexOf('data-pane="catalog"'));
  assert.doesNotMatch(pane, /\bhash\b/i);
});

test('R1 P2 (C-OFI-3): oficina fala "orçamento" com o cliente, não "OS"', () => {
  assert.doesNotMatch(read('app.js'), /Incluir na OS/);
});
