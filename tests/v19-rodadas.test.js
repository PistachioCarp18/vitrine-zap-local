// Ciclo v19 — testes das correções das rodadas com personas (cada um reproduzia a falha antes da correção).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('R1 P1 (E-OFI, E-BAR, E-MOD, E-FLO): cor escolhida pelo lojista vence a cor padrão do design system', () => {
  const { getDesignSystemForCategory, resolveBrandColors } = require('../src/brand/design-systems');
  const tokens = { primary: '#7A2E0E', onPrimary: '#FFFFFF', inkAccent: '#7A2E0E', surfaceTint: 't', borderTint: 'b' };
  ['oficina', 'barbearia', 'moda', 'floricultura'].forEach(n => {
    const ds = getDesignSystemForCategory(n);
    assert.equal(resolveBrandColors(ds, tokens, false).primary, ds.surfaces.primaryOverride, `${n} padrão`);
    assert.equal(resolveBrandColors(ds, tokens, true).primary, '#7A2E0E', `${n} personalizada`);
    assert.equal(resolveBrandColors(ds, tokens, true).onPrimary, '#FFFFFF', `${n} contraste do texto no botão`);
  });
  const app = read('app.js');
  assert.match(app, /state\.colorCustomized = true/);
  assert.match(app, /resolveBrandColors\(ds, tokens\.semantics, Boolean\(state\.colorCustomized\)\)/);
});

test('R1 P1 (C-BAR-1, C-BAR-2, todos E-* no celular): campos sem zoom automático no iPhone', () => {
  assert.match(read('styles/home-barbearia.css'), /\.barb-select \{[^}]*font-size: 16px/);
  assert.match(read('styles.css'), /\.color-input \{[^}]*font-size: 16px/);
});

test('R1 P2 (C-PET-*): sem jargão "API" no checkout do pet shop', () => {
  assert.doesNotMatch(read('app.js'), /Raça \(API Pet\)/);
});

test('R1 P2 (E-*): Estúdio explica o link mágico sem falar "hash"', () => {
  const html = read('index.html');
  const pane = html.slice(html.indexOf('data-pane="settings"'), html.indexOf('data-pane="catalog"'));
  assert.doesNotMatch(pane, /\bhash\b/i);
});

test('R1 P2 (C-OFI-3): oficina fala "orçamento" com o cliente, não "OS"', () => {
  assert.doesNotMatch(read('app.js'), /Incluir na OS/);
});

test('R2 P2 (C-BAR-3, C-FLO-3, C-MOD-3, C-PAD-3 baixa visão): nenhum texto abaixo de 11px no CSS', () => {
  const files = ['styles.css', ...fs.readdirSync(path.join(ROOT, 'styles')).map(f => 'styles/' + f)];
  const bad = [];
  files.forEach(f => {
    const css = read(f);
    for (const m of css.matchAll(/font-size:\s*([\d.]+)(rem|px)/g)) {
      const px = m[2] === 'rem' ? Number(m[1]) * 16 : Number(m[1]);
      if (px < 11) bad.push(`${f}: ${m[0]}`);
    }
  });
  assert.deepEqual(bad, []);
});

test('R2 P2 (E-*): backup do Estúdio sem a palavra "JSON" para o lojista', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, />[^<]*\bJSON\b[^<]*</);
  assert.doesNotMatch(read('app.js'), /showToast\('JSON inválido\.'\)/);
});

test('R2 P2 (C-OFI-1/2/3): detalhe do serviço da oficina sem "OS" e sem "laudo"/"motorista" no texto ao cliente', () => {
  const pdp = read('src/pdp.js');
  const start = pdp.indexOf("if (v === 'oficina') {", pdp.indexOf("if (v === 'floricultura') {", 60));
  const block = pdp.slice(start, pdp.indexOf('if (v ===', start + 10));
  assert.doesNotMatch(block, /Transparência OS|Fechar Laudo|técnica do motorista/);
});

test('R2 P2 (C-MOD-1, C-PET-1...): loja com mais de 8 itens mostra a busca em todos os nichos', () => {
  const app = read('app.js');
  assert.match(app, /document\.body\.dataset\.catalogSize = \(state\.items \|\| \[\]\)\.filter\(i => !i\.paused\)\.length > 8 \? 'large' : 'small'/);
  fs.readdirSync(path.join(ROOT, 'styles')).filter(f => f.startsWith('home-')).forEach(f => {
    const css = read('styles/' + f);
    assert.match(css, /:not\(\[data-catalog-size="large"\]\) \.sticky-filter-bar/, f);
  });
});

test('R3 P1 (C-OFI-3 teclado, C-PET-3/C-MOD-2 leitor de tela): nome do item vira botão focável que abre os detalhes', () => {
  const app = read('app.js');
  const i = app.indexOf("grid.querySelectorAll('[data-open-id]').forEach(card => {\n      const title");
  assert.ok(i > 0, 'realce dos cards no ponto comum aos 7 nichos');
  const block = app.slice(i, i + 900);
  assert.match(block, /btn\.className = 'card-open-btn'/);
  assert.match(block, /aria-label', `Ver detalhes de \$\{item\.name\}`/);
  assert.match(block, /openItemModal\(item\)/);
  assert.match(read('styles.css'), /\.card-open-btn:focus-visible \{/);
});

test('R3 P2 (E-MOD): números do estoque por grade com pelo menos 11px', () => {
  assert.match(read('styles/admin.css'), /\.biz-stock-cell small \{[^}]*font-size: 0\.75rem/);
});

test('R3 P2 (E-BAR, E-FLO em Android 360): seletor de cor não encolhe abaixo de 44px', () => {
  assert.match(read('styles.css'), /\.color-input \{[^}]*flex: 0 0 auto;[^}]*min-width: 56px/);
});

test('R4 P2 (C-MOD-2, C-PET-3 leitor de tela; C-*): erro de checkout fica no campo, não só no aviso que some', () => {
  const app = read('app.js');
  const fn = app.slice(app.indexOf('function markFieldError'), app.indexOf('function markFieldError') + 900);
  assert.match(fn, /setAttribute\('aria-invalid', 'true'\)/);
  assert.match(fn, /setAttribute\('aria-describedby'/);
  assert.match(fn, /addEventListener\('input'/);
  assert.match(app, /markFieldError\('cust-name', 'Escreva seu nome para a loja saber de quem é o pedido\.'\)/);
  assert.doesNotMatch(app, /Selecione\/aprove/);
  const css = read('styles.css');
  assert.match(css, /\.field-error \{/);
  assert.match(css, /\[aria-invalid="true"\]/);
});

test('R5 P3 (C-*-iPhone offline): todo arquivo local carregado pelo index.html está no pré-cache', () => {
  const html = read('index.html');
  const sw = read('sw.js');
  const local = [...html.matchAll(/(?:src|href)="\.\/([^"?#]+)/g)].map(m => m[1]);
  const missing = [...new Set(local)].filter(f => !sw.includes(`'./${f}'`));
  assert.deepEqual(missing, []);
});

test('R5 P0 (offline, todas as personas): pré-cache sem duplicados e só com arquivos que existem (addAll rejeita duplicado e o SW fica redundant)', () => {
  const sw = read('sw.js');
  const list = sw.slice(sw.indexOf('const ASSETS'), sw.indexOf('];', sw.indexOf('const ASSETS')));
  const paths = [...list.matchAll(/'(\.\/[^']*)'/g)].map(m => m[1]);
  const dups = paths.filter((p, i) => paths.indexOf(p) !== i);
  assert.deepEqual(dups, []);
  const missing = paths.filter(p => p !== './' && !fs.existsSync(path.join(ROOT, p)));
  assert.deepEqual(missing, []);
});

test('R6 P2 (C-*): Pix sem jargão e loja sem chave Pix não manda o cliente "configurar o Estúdio"', () => {
  const app = read('app.js');
  assert.doesNotMatch(read('index.html') + app, /Pix Offline/);
  assert.doesNotMatch(app, /showToast\('Configure a Chave Pix no Estúdio\.'\)/);
  assert.match(app, /document\.getElementById\('gen-pix-btn'\)\.hidden = !storePixKey\(\)/);
  assert.match(read('styles.css'), /\[hidden\] \{ display: none !important; \}/);
});

test('R6 P0 (E-* + todas as clientes): WhatsApp e Pix salvos no Estúdio valem para o pedido (antes iam para o contato do modelo de demonstração)', () => {
  const app = read('app.js');
  assert.match(app, /function storeWhatsapp\(\) \{\s*return state\.whatsapp \|\| state\.contact\?\.whatsapp \|\| '';/);
  assert.match(app, /function storePixKey\(\) \{\s*return typeof state\.pixKey === 'string' \? state\.pixKey : \(state\.contact\?\.pixKey \|\| ''\);/);
  assert.doesNotMatch(app, /state\.contact\?\.whatsapp \|\| state\.whatsapp/);
  assert.doesNotMatch(app, /state\.pixKey \|\| state\.contact\?\.pixKey/);
  assert.match(app, /state\.contact = \{ \.\.\.\(state\.contact \|\| \{\}\), whatsapp: state\.whatsapp, pixKey: state\.pixKey \};/);
});

test('R7 P1 (E-LAN, E-PAD uma mão no celular): remover produto tem "Desfazer" e a lista do Estúdio escapa o texto', () => {
  const app = read('app.js');
  const toast = app.slice(app.indexOf('function showToast'), app.indexOf('function showToast') + 1200);
  assert.match(toast, /actionLabel/);
  assert.match(toast, /onAction/);
  const rm = app.slice(app.indexOf("listEl.querySelectorAll('.remove-item-btn')"), app.indexOf("listEl.querySelectorAll('.remove-item-btn')") + 900);
  assert.match(rm, /actionLabel: 'Desfazer'/);
  assert.match(rm, /splice\(idx, 0, removed\)/);
  const list = app.slice(app.indexOf("listEl.innerHTML = (state.items || []).map(item => `"), app.indexOf("listEl.querySelectorAll('.inline-price-input')"));
  assert.doesNotMatch(list, /\$\{item\.(name|category)\}/);
});

test('R7 P2 (E-PAD, E-BAR): Estúdio sem "WebP"/"offline" no rótulo da foto', () => {
  assert.doesNotMatch(read('index.html'), /WebP|320x320 offline/);
});

test('R8 P2 (C-*-iPhone/Android): teclado certo em cada campo e recuo do notch com o celular deitado', () => {
  const html = read('index.html');
  const tag = (id) => (html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`)) || [''])[0];
  assert.match(tag('cust-change'), /inputmode="decimal"/);
  assert.match(tag('coupon-input'), /autocapitalize="characters"/);
  assert.match(tag('coupon-input'), /spellcheck="false"/);
  assert.match(tag('coupon-input'), /autocomplete="off"/);
  ['cust-name', 'cust-phone', 'cust-cep', 'cust-address'].forEach(id => assert.match(tag(id), /enterkeyhint="next"/, id));
  assert.match(tag('cfg-pix'), /spellcheck="false"/);
  assert.match(tag('cfg-whatsapp'), /autocomplete="tel"/);
  const css = read('styles.css');
  assert.match(css, /padding-left: env\(safe-area-inset-left\)/);
  assert.match(css, /padding-right: env\(safe-area-inset-right\)/);
  assert.match(css, /left: calc\(10px \+ env\(safe-area-inset-left\)\); right: calc\(10px \+ env\(safe-area-inset-right\)\)/);
});

test('R9 P1 (C-OFI-3 só teclado, C-MOD-2 leitor de tela, PC): janela do produto prende o foco e devolve ao card', () => {
  const app = read('app.js');
  const open = app.slice(app.indexOf('function rememberFocusAndMoveTo'), app.indexOf('function restoreRememberedFocus'));
  assert.match(open, /\.closest\('\[aria-modal="true"\], \[role="dialog"\]'\)/);
  assert.match(open, /setBackgroundInert\(dialog, true\)/);
  assert.match(open, /focusFirstVisible\(/);
  const close = app.slice(app.indexOf('function restoreRememberedFocus'), app.indexOf('function restoreRememberedFocus') + 1200);
  assert.match(close, /dialogStack\.pop\(\)/);
  assert.match(close, /data-open-id/);
  const inert = app.slice(app.indexOf('function setBackgroundInert'), app.indexOf('function setBackgroundInert') + 900);
  assert.match(inert, /\.inert = true/);
  assert.match(inert, /-backdrop/);
  assert.match(inert, /toast-container/);
  assert.match(read('index.html'), /id="merchant-studio-modal"[^>]*aria-modal="true"/);
});

test('R9 P2 (C-OFI-3/C-PET-3 leitor de tela): botões "+ Incluir" dizem qual item', () => {
  const app = read('app.js') + fs.readdirSync(path.join(ROOT, 'src/home')).map(f => read('src/home/' + f)).join('\n');
  const btns = [...app.matchAll(/<button[^>]*class="[^"]*(os-approve-btn|quick-add-btn|add-btn)[^"]*"[^>]*>/g)].map(m => m[0]);
  assert.ok(btns.length > 0);
  btns.forEach(b => assert.match(b, /aria-label="/, b.slice(0, 80)));
});

test('R11 P2 (E-*, dados reais): nome de produto sem espaço quebra em vez de sair da tela', () => {
  assert.match(read('styles.css'), /h1, h2, h3, h4, p, li, td, strong, \.card-open-btn, \.cart-row-name \{ overflow-wrap: anywhere; \}/);
});
