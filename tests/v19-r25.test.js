// v19 r25 — varredura final: textos do Estúdio sem jargão técnico.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('R25 P2 (E-*): Estúdio fala com o lojista, não com o programador', () => {
  const html = read('index.html');
  const app = read('app.js');
  const reg = read('src/mechanics/registry.js');
  assert.doesNotMatch(html, /Clean-Room|Mecânicas Ativas/);
  assert.match(html, /Recursos da loja/);
  assert.doesNotMatch(app, /'ATIVA' : 'OFF'/);
  assert.match(app, /on \? 'Ligado' : 'Desligado'/);
  assert.doesNotMatch(app, /WebP 320x320/);
  assert.doesNotMatch(reg, /Sheet|Switch Acessível|Semáforo \+ Aprovação por Item OS|Grade Tamanho\/Cor/);
});
