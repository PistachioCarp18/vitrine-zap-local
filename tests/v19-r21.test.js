// v19 r21 — busca do catálogo como o cliente digita no celular.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../src/integrations.js');

const item = (name, extra = {}) => ({ name, description: '', category: '', ...extra });

test('R21 P1 (C-PET-*, C-PAD-*, C-FLO-*): busca sem acento acha produto com acento', () => {
  assert.ok(I.searchMatches(item('Ração Golden Adulto 15kg'), 'racao'));
  assert.ok(I.searchMatches(item('Pão de Queijo'), 'pao de queijo'));
  assert.ok(I.searchMatches(item('Orquídea Phalaenopsis'), 'ORQUIDEA'));
  assert.ok(I.searchMatches(item('Cafe coado'), 'café'), 'e o contrário também');
});

test('R21 P2: palavras em qualquer ordem, hífen e espaços extras', () => {
  assert.ok(I.searchMatches(item('Bolo de Morango com Chantilly'), 'morango bolo'));
  assert.ok(I.searchMatches(item('X-Burguer da Casa'), 'x burguer'));
  assert.ok(I.searchMatches(item('X-Burguer da Casa'), '  xburguer  ') === false, 'não inventa resultado');
  assert.ok(I.searchMatches(item('Troca de óleo', { category: 'Revisão' }), 'oleo revisao'), 'categoria também conta');
  assert.ok(I.searchMatches(item('Vestido Midi', { sku: 'VM-204' }), 'vm204') === false);
  assert.ok(I.searchMatches(item('Vestido Midi', { sku: 'VM-204' }), 'vm 204'));
  assert.ok(I.searchMatches(item('Qualquer'), '   '), 'busca vazia mostra tudo');
});

test('R21: catálogo usa searchMatches', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.match(app, /const matchText = searchMatches\(item, q\);/);
});

test('R21 P2: sem resultado, o cliente vê o termo (escapado) e um botão para limpar a busca', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.match(app, /Nada encontrado para “\$\{escapeHtml\(rawQ\)\}”/);
  assert.match(app, /id="clear-search-btn"/);
});

test('R21 P2 (C-BAR-*, barbearia grande): a busca aparece quando a lista é grande', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  assert.doesNotMatch(css, /^\[data-ds="heritage-grooming"\] \.toolbar-top \{ display: none; \}/m);
  assert.match(css, /body\[data-ds="heritage-grooming"\]:not\(\[data-catalog-size="large"\]\) \.toolbar-top \{ display: none; \}/);
});
