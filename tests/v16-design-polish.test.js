const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

test('v16 Design & Accessibility Craft Floor: skip-link, SVG close icons, autocomplete & tabular numerals', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  // 1. Skip link acessivel para navegacao por teclado (WCAG 2.4.1)
  assert.match(html, /class="skip-link[^"]*"[^>]*href="#catalog-section"|href="#catalog-section"[^>]*class="skip-link/);

  // 2. Zero glifos Unicode '✕' como icones nos botoes de fechar modal (craft-floor)
  assert.doesNotMatch(html, />✕</);

  // 3. Autocomplete semantico nos campos pessoais do checkout (WCAG 1.3.5)
  assert.match(html, /id="cust-name"[^>]*autocomplete="name"/);
  assert.match(html, /id="cust-phone"[^>]*autocomplete="tel"/);
  assert.match(html, /id="cust-cep"[^>]*autocomplete="postal-code"/);
  assert.match(html, /id="cust-address"[^>]*autocomplete="street-address"/);

  // 4. Barra flutuante inferior inicia em estado discreto data-empty="true" com num-tabular (sem monospace nos precos)
  assert.match(html, /id="mobile-cart-bar"[^>]*data-empty="true"/);
  assert.match(html, /id="mobile-cart-total"[^>]*class="num-tabular"/);
});

test('v16 CSS Motion & Craft Floor: custom easings, reduced-motion, focus-visible, no one-sided rounded borders', () => {
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  const oficinaCss = fs.readFileSync(path.join(ROOT, 'styles/home-oficina.css'), 'utf8');

  // 1. Curvas fisicas customizadas (emil-design-eng)
  assert.match(css, /--ease-out:\s*cubic-bezier\(0\.23,\s*1,\s*0\.32,\s*1\)/);
  assert.match(css, /--ease-drawer:\s*cubic-bezier\(0\.32,\s*0\.72,\s*0,\s*1\)/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /::selection/);

  // 2. Zero barra lateral unilateral em cards arredondados (craft-floor ban)
  assert.doesNotMatch(css, /\.auto-card\s*\{[^}]*border-left:\s*[45]px/s);
  assert.doesNotMatch(oficinaCss, /border-left:\s*[45]px\s+solid/);

  // 3. Respiro inferior mobile suficiente (>= 96px) para nao cobrir buyer-footer
  assert.match(css, /padding-bottom:\s*calc\(102px\s*\+\s*env\(safe-area-inset-bottom\)\)/);
});

test('v16 Keyboard Escape & Focus Restoration in app.js', () => {
  const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  assert.match(appJs, /e\.key !== 'Escape'/);
  assert.match(appJs, /rememberFocusAndMoveTo/);
  assert.match(appJs, /restoreRememberedFocus/);
  assert.match(appJs, /setAttribute\('data-empty'/);
});
