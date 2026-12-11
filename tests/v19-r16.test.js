// v19 r16 — link da loja (#brand= e ?name=&phone=): o cliente nunca paga nem escreve para a demonstração.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../src/integrations.js');

const demo = { pixKey: 'demo@vitrinezap.local', whatsapp: '5515999990000', contact: { whatsapp: '5515999990000', pixKey: 'demo@vitrinezap.local' } };

test('R16 P0 (C-*, link da loja): Pix da demonstração nunca sobrevive a uma loja vinda de link sem chave', () => {
  const out = I.applyLinkContactSafety(JSON.parse(JSON.stringify(demo)), { whatsapp: '15981112222' });
  assert.equal(out.pixKey, '');
  assert.equal(out.contact.pixKey, '');
  assert.equal(out.whatsapp, '15981112222');
  assert.equal(out.contact.whatsapp, '15981112222');
});

test('R16 P0: link sem WhatsApp não manda pedido para o número da demonstração', () => {
  const out = I.applyLinkContactSafety(JSON.parse(JSON.stringify(demo)), {});
  assert.equal(out.whatsapp, '');
  assert.equal(out.contact.whatsapp, '');
});

test('R16: chave Pix que o lojista colocou no link antigo (?pix=) é mantida', () => {
  const out = I.applyLinkContactSafety(JSON.parse(JSON.stringify(demo)), { whatsapp: '1598', pixKey: 'dono@loja.com' });
  assert.equal(out.pixKey, 'dono@loja.com');
});

test('R16 P2 (E-*): Estúdio fala "link da loja", não "Magic Link"/"#brand="', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.doesNotMatch(app, /Magic Link seguro/);
  assert.doesNotMatch(html, />Copiar Magic Link</);
  assert.match(html, /id="copy-store-link-btn"[^>]*>Copiar link da loja</);
  // r28: o ramo #brand= passou a aplicar o catálogo antes (withBrand); a regra de contato é a mesma.
  assert.match(app, /applyLinkContactSafety\(withBrand, \{ whatsapp: decodedHash\.whatsapp \|\| decodedHash\.contact\?\.whatsapp \|\| '', pixKey: catalog\?\.pixKey \|\| '' \}\)/);
  assert.match(app, /applyLinkContactSafety\(merged, \{ whatsapp: brandOverrides\.whatsapp/);
});

test('R16 P0: ida e volta real do link #brand= mantém o WhatsApp do lojista e zera o Pix da demo', () => {
  const B = require('../src/brand/brand-engine.js');
  const url = B.encodeMagicHash('http://x/', { vertical: 'padaria', identity: { name: 'Doce' }, contact: { whatsapp: '15981112222' } });
  const decoded = B.decodeMagicHash(new URL(url).hash);
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const m = app.match(/applyLinkContactSafety\(withBrand, \{ whatsapp: ([^,]+), pixKey: ([^}]+) \}\)/);
  const whatsapp = Function('decodedHash', `return ${m[1].trim()};`)(decoded);
  const pixKey = Function('catalog', `return ${m[2].trim()};`)(null);
  const out = I.applyLinkContactSafety(JSON.parse(JSON.stringify(demo)), { whatsapp, pixKey });
  assert.equal(out.whatsapp, '15981112222');
  assert.equal(out.pixKey, '');
});
