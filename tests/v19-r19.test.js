// v19 r19 — preferências do sistema: movimento reduzido e alto contraste (forced-colors).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');

test('R19 P2 (C-*-baixa visão/vestibular): "reduzir movimento" zera deslocamentos e animações em todo o app', () => {
  const block = css.slice(css.indexOf('/* v19 r19: reduzir movimento'));
  assert.match(block, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(block, /transition-duration: 0\.01ms !important/);
  assert.match(block, /animation-duration: 0\.01ms !important/);
  assert.match(block, /scroll-behavior: auto !important/);
});

test('R19 P2 (alto contraste do Windows): opção escolhida tem borda de sistema, não só cor de fundo', () => {
  const block = css.slice(css.indexOf('/* v19 r19: alto contraste'));
  assert.match(block, /@media \(forced-colors: active\)/);
  assert.match(block, /\.active, \[aria-pressed="true"\], \[aria-checked="true"\], \[aria-selected="true"\]/);
  assert.match(block, /border: 2px solid Highlight !important/);
});
