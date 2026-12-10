// v19 r3 — P0 (sonda de segurança): HTML digitado no nome do pet virava código na carteirinha do petshop.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const EVIL = '<img src=x onerror=alert(1)>';

function fakeSlot() {
  const stub = { addEventListener() {} };
  return { innerHTML: '', classList: { remove() {}, add() {} }, querySelectorAll: () => [], querySelector: () => stub };
}

test('R3 P0 (C-PET-*): nome e raça do pet com HTML não viram código na carteirinha', () => {
  const pet = require(path.join(ROOT, 'src/home/petshop.js'));
  const slot = fakeSlot();
  pet.renderContext(slot, { petProfile: { petName: EVIL, petBreed: EVIL, petSize: 'Médio' }, mechanics: {}, petClubActive: false });
  assert.doesNotMatch(slot.innerHTML, /<img/);
  assert.match(slot.innerHTML, /&lt;img/);
});

test('R3 P0: o perfil do cliente passa pelo filtro de marcação ao ser lido e gravado', () => {
  const { createStore } = require(path.join(ROOT, 'src/store.js'));
  const mem = new Map();
  const store = createStore({ getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) });
  store.saveCustomerProfile({ name: EVIL, petName: EVIL, petSize: 'Médio' });
  const p = store.loadCustomerProfile();
  assert.doesNotMatch(p.petName + p.name, /[<>]/);
});

test('R3 P0: as 7 homes não interpolam texto do lojista/cliente sem escape', () => {
  const raw = /\$\{(?:item|i|d|sev|activePack|comboItem|profile)\.(?:name|description|category|label|prepTime|yieldLabel|petName|petBreed)(?: \|\| [^}?]*)?\}/;
  fs.readdirSync(path.join(ROOT, 'src/home')).filter(f => f.endsWith('.js')).forEach(f => {
    const src = fs.readFileSync(path.join(ROOT, 'src/home', f), 'utf8');
    const bad = src.split('\n').map((l, n) => [n + 1, l]).filter(([, l]) => raw.test(l));
    assert.deepEqual(bad.map(([n]) => `${f}:${n}`), [], f);
  });
});
