// v19 r10 — P1 (E-OFI, PC só teclado): o Shift+Tab saía da Gestão e andava por botões escondidos da vitrine.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ui = fs.readFileSync(path.join(__dirname, '..', 'src/admin/admin-ui.js'), 'utf8');

test('R10 P1: abrir a Gestão deixa o resto da página inerte e fechar devolve', () => {
  const open = ui.slice(ui.indexOf('function open(tab)'), ui.indexOf('function close()'));
  const close = ui.slice(ui.indexOf('function close()'), ui.indexOf('function bind()'));
  assert.match(open, /setPageInert\(true\)/);
  assert.match(close, /setPageInert\(false\)/);
  const fn = ui.slice(ui.indexOf('function setPageInert'), ui.indexOf('function setPageInert') + 700);
  assert.match(fn, /\.inert = /);
  assert.match(fn, /toast-container/);
  assert.match(fn, /contains\(el\('business-admin'\)\)/);
});
