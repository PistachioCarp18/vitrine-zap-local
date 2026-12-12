'use strict';
// v20: nos nichos com botão em pílula (controlRadius 9999px), caixas de conteúdo usavam o mesmo
// --radius-sm e viravam ovais (linhas de cliente, carrinho, totais, KPIs). Visto no print de antes
// da aba Clientes do petshop. Caixas passam a usar --radius-box; botões e chips seguem pílula.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { boxRadiusFor, getDesignSystemForCategory } = require('../src/brand/design-systems.js');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('boxRadiusFor: pílula vira raio de card limitado a 14px; demais seguem o controle', () => {
  assert.strictEqual(boxRadiusFor({ controlRadius: '9999px', cardRadius: '22px' }), '14px');
  assert.strictEqual(boxRadiusFor({ controlRadius: '9999px', cardRadius: '10px' }), '10px');
  assert.strictEqual(boxRadiusFor({ controlRadius: '8px', cardRadius: '8px' }), '8px');
  assert.strictEqual(boxRadiusFor({ controlRadius: '0px', cardRadius: '0px' }), '0px');
  assert.strictEqual(boxRadiusFor({ controlRadius: '16px 4px 16px 4px', cardRadius: '18px 4px 18px 4px' }), '16px 4px 16px 4px');
  assert.strictEqual(boxRadiusFor(null), '8px');
});

test('boxRadiusFor: nenhum nicho gera caixa oval', () => {
  ['lanchonete', 'padaria', 'petshop', 'oficina', 'barbearia', 'moda', 'floricultura'].forEach(v => {
    const r = boxRadiusFor(getDesignSystemForCategory(v));
    assert.ok(!/9999/.test(r), `${v}: ${r}`);
  });
});

test('app aplica --radius-box a partir do design system', () => {
  assert.match(read('app.js'), /setProperty\('--radius-box', boxRadiusFor\(ds\)\)/);
  assert.match(read('styles.css'), /--radius-box:\s*8px/);
});

test('caixas de conteúdo usam --radius-box, não o raio de botão', () => {
  const admin = read('styles/admin.css');
  ['.biz-demo-banner', '.biz-attention li', '.biz-row', '.biz-alert', '.biz-stock-cell'].forEach(sel => {
    const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = admin.match(new RegExp(`${esc}\\s*\\{[^}]*\\}`));
    assert.ok(m, sel);
    assert.match(m[0], /border-radius:\s*var\(--radius-box\)/, sel);
  });
  const css = read('styles.css');
  ['.cart-row', '.totals-box', '.kpi-card', '.pdp-accordion', '.pdp-tier-card', '.free-bar-card', '.mechanics-composer',
    '.split-bill-box', '.domain-block', '.pitch-callout', '.route-preview-card', '.fipe-est-result', '.auto-card', '.deposit-toggle-box'].forEach(sel => {
    const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = css.match(new RegExp(`${esc}\\s*\\{[^}]*\\}`));
    assert.ok(m, sel);
    assert.match(m[0], /border-radius:\s*var\(--radius-box\)/, sel);
  });
});
