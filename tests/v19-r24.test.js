// v19 r24 — trocar de nicho / abrir link no aparelho do lojista sem perder a loja dele; sem estado vazando.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../src/store.js');
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

const memStore = () => { const m = {}; return S.createStore({ getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }); };

test('R24 P1 (E-*): loja editada pelo lojista vai para um backup antes de ser trocada', () => {
  const s = memStore();
  const mine = { id: 'padaria', storeName: 'Padaria da Dona Ana', ownerEdited: true, items: [{ id: 'x', name: 'Sonho', price: 6 }] };
  s.saveState(mine);
  assert.equal(s.protectOwnerState(), true);
  s.saveState({ id: 'moda', storeName: 'Demo' });
  assert.equal(s.loadOwnerBackup().storeName, 'Padaria da Dona Ana');
  assert.equal(s.restoreOwnerBackup(), true);
  assert.equal(s.loadState({}).storeName, 'Padaria da Dona Ana');
  assert.equal(s.loadOwnerBackup(), null, 'backup sai depois de restaurar');
});

test('R24: loja de exemplo (nunca editada) não gera backup nem sobrescreve backup bom', () => {
  const s = memStore();
  s.saveState({ id: 'padaria', storeName: 'Doce', ownerEdited: true });
  s.protectOwnerState();
  s.saveState({ id: 'moda', storeName: 'Demo' });
  assert.equal(s.protectOwnerState(), false);
  assert.equal(s.loadOwnerBackup().storeName, 'Doce');
});

test('R24 P1: todos os caminhos que trocam a loja protegem a do lojista antes; edições marcam ownerEdited', () => {
  const load = app.slice(app.indexOf('  function loadInitialState()'), app.indexOf('  // v19 r7: toast'));
  assert.ok((load.match(/store\.protectOwnerState\(\);/g) || []).length >= 4, 'link #brand, ?vertical, ?name e ?loja');
  const sw = app.slice(app.indexOf('  function initSwitcher()'), app.indexOf('  function renderCategories()'));
  assert.match(sw, /store\.protectOwnerState\(\);/);
  assert.ok((app.match(/saveOwnerState\(\)/g) || []).length >= 7, 'Estúdio, produtos, pausa, preço, remover, desfazer, Gestão');
  assert.match(app, /actionLabel: 'Voltar para minha loja'/);
});

test('R24 P2: trocar de nicho zera horário, tamanhos, aprovados da oficina e busca; aviso sem jargão', () => {
  const sw = app.slice(app.indexOf('  function initSwitcher()'), app.indexOf('  function renderCategories()'));
  ['selectedSlotMap', 'selectedSizeMap', 'osApprovedMap'].forEach(m => assert.match(sw, new RegExp(`clearMap\\(${m}\\)`)));
  assert.match(sw, /globalBookingSlot = '';/);
  assert.match(sw, /getElementById\('search-input'\)\.value = '';/);
  assert.doesNotMatch(sw, /Vertical carregada/);
});
