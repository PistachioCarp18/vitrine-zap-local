'use strict';
// Bug relatado pelo usuário (2026-12-11): na aba Pedidos da Gestão, a fila de filtros
// (.biz-chips) aparecia como um fio de 2px. Causa: .biz-admin-body é uma coluna flex com
// rolagem e .biz-chips tem overflow-x:auto, então o min-height automático vira 0 e o
// navegador encolhe a fila quando a lista de pedidos é maior que a tela.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'styles', 'admin.css'), 'utf8');

function rulesFor(selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(^|[},\\s])${esc}\\s*(,[^{]*)?\\{([^}]*)\\}`, 'g');
  const out = [];
  let m;
  while ((m = re.exec(css))) out.push(m[3]);
  return out.join(';');
}

test('hotfix: filhos do corpo da Gestão não encolhem dentro da coluna flex com rolagem', () => {
  const body = rulesFor('.biz-admin-body');
  assert.match(body, /flex-direction:\s*column/, 'pré-condição: corpo é coluna flex');
  assert.match(body, /overflow-y:\s*auto/, 'pré-condição: corpo rola');
  const children = rulesFor('.biz-admin-body > *');
  assert.match(children, /flex-shrink:\s*0/, '.biz-admin-body > * precisa de flex-shrink: 0');
});

test('hotfix: a fila de filtros reserva a altura dos chips', () => {
  assert.match(rulesFor('.biz-chips'), /flex-shrink:\s*0/, '.biz-chips precisa de flex-shrink: 0');
});

// Bug achado ao validar o hotfix acima: o SW preenchia o cache novo com a cópia velha do
// cache HTTP (servidor sem Cache-Control => frescor heurístico), então trocar CACHE_NAME
// não entregava o CSS corrigido. Instalação e rede-primeiro precisam ignorar o cache HTTP.
const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

test('hotfix SW: pré-cache baixa da rede, sem reaproveitar cache HTTP velho', () => {
  const code = sw.replace(/\/\/.*$/gm, ''); // ignora comentários
  assert.match(code, /const fresh = \(list\) => \[\.\.\.new Set\(list\)\]\.map\(\(u\) => new Request\(u, \{ cache: 'reload' \}\)\)/);
  const install = code.slice(code.indexOf("addEventListener('install'"), code.indexOf("addEventListener('activate'"));
  assert.match(install, /addAll\(fresh\(ASSETS\)\)/, 'install precisa pré-cachear via fresh()');
  const warm = code.slice(code.indexOf("addEventListener('message'"), code.indexOf("addEventListener('fetch'"));
  assert.match(warm, /addAll\(fresh\(LAZY_OFFLINE_ASSETS\)\)/, 'WARM_OFFLINE precisa usar fresh()');
});

test('hotfix SW: rede-primeiro revalida com o servidor', () => {
  const fetchH = sw.replace(/\/\/.*$/gm, '').slice(sw.replace(/\/\/.*$/gm, '').indexOf("addEventListener('fetch'"));
  assert.match(fetchH, /cache:\s*'no-cache'/, "fetch do SW precisa revalidar (cache: 'no-cache')");
});
