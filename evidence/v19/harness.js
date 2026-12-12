/* VitrineZap — harness de teste com personas simuladas (ciclo v19).
 * Uso na prévia local: const h = await import('/evidence/v19/harness.js?v=' + Date.now());
 *   await h.runCustomer('C-LAN-1')   |   await h.runOwner('E-LAN')   |   await h.runAll()
 * Cada jornada roda num iframe na largura do aparelho da persona e devolve medições e achados.
 */
// PC200 = notebook 1366x768 com zoom de 200% (baixa visão): a página enxerga 683x384.
export const DEVICES = { A360: [360, 800], I390: [390, 844], PC: [1366, 768], PC200: [683, 384] };
export const PERSONAS = {
  'E-BAR': ['barbearia', 'E', 'A360'], 'E-FLO': ['floricultura', 'E', 'A360'], 'E-LAN': ['lanchonete', 'E', 'I390'],
  'E-MOD': ['moda', 'E', 'I390'], 'E-OFI': ['oficina', 'E', 'PC'], 'E-PAD': ['padaria', 'E', 'A360'], 'E-PET': ['petshop', 'E', 'I390'],
  'C-BAR-1': ['barbearia', 'C', 'A360'], 'C-BAR-2': ['barbearia', 'C', 'I390', 'one-hand'], 'C-BAR-3': ['barbearia', 'C', 'PC200', 'low-vision'],
  'C-FLO-1': ['floricultura', 'C', 'I390'], 'C-FLO-2': ['floricultura', 'C', 'PC', 'color-blind'], 'C-FLO-3': ['floricultura', 'C', 'A360', 'low-vision'],
  'C-LAN-1': ['lanchonete', 'C', 'A360'], 'C-LAN-2': ['lanchonete', 'C', 'I390', 'one-hand'], 'C-LAN-3': ['lanchonete', 'C', 'PC', 'tremor'],
  'C-MOD-1': ['moda', 'C', 'I390'], 'C-MOD-2': ['moda', 'C', 'PC', 'screen-reader'], 'C-MOD-3': ['moda', 'C', 'A360', 'low-vision'],
  'C-OFI-1': ['oficina', 'C', 'A360'], 'C-OFI-2': ['oficina', 'C', 'I390', 'one-hand'], 'C-OFI-3': ['oficina', 'C', 'PC200', 'keyboard'],
  'C-PAD-1': ['padaria', 'C', 'I390'], 'C-PAD-2': ['padaria', 'C', 'A360'], 'C-PAD-3': ['padaria', 'C', 'A360', 'low-vision'],
  'C-PET-1': ['petshop', 'C', 'A360'], 'C-PET-2': ['petshop', 'C', 'I390', 'one-hand'], 'C-PET-3': ['petshop', 'C', 'PC', 'screen-reader'],
};
const JARGON = /\b(API|JSON|localStorage|undefined|NaN|null|SVG|PWA|WebP|cache|token|hash|mock|lorem|Zero-API|wa\.me|payload|\[object)\b/;
const wait = (ms) => new Promise(r => setTimeout(r, ms));

function lum(rgb) {
  const m = (rgb.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
  const c = m.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

async function frame(url, w, h) {
  const f = document.createElement('iframe');
  f.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;opacity:0;pointer-events:none;border:0`;
  f.src = url;
  document.body.appendChild(f);
  await Promise.race([new Promise(r => (f.onload = r)), wait(8000)]);
  await wait(900);
  const W = f.contentWindow;
  const errors = [];
  W.addEventListener('error', e => errors.push(String(e.message).slice(0, 120)));
  W.addEventListener('unhandledrejection', e => errors.push('promise: ' + String(e.reason).slice(0, 100)));
  W.__opened = [];
  W.open = (u) => { W.__opened.push(String(u)); return null; };
  W.confirm = () => true;
  return { f, W, D: f.contentDocument, errors };
}

function visible(W, e) {
  const r = e.getBoundingClientRect();
  const s = W.getComputedStyle(e);
  return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05;
}
function solidBg(W, e) {
  for (let n = e; n && n.nodeType === 1; n = n.parentElement) {
    const s = W.getComputedStyle(n);
    if (s.backgroundImage && s.backgroundImage !== 'none') return null;
    const bg = s.backgroundColor;
    const a = (bg.match(/[\d.]+/g) || [])[3];
    if (bg && bg !== 'transparent' && (a === undefined || Number(a) > 0.95)) return bg;
  }
  return 'rgb(255, 255, 255)';
}
const label = (e) => (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : '') || e.tagName.toLowerCase();

// Inspeção estática da tela visível (escopo = elemento raiz).
export function inspect(ctx, root, screen, w) {
  const { W, D } = ctx;
  const out = [];
  // Transições de cor/escala em andamento (paradas com o painel oculto) distorcem contraste e tamanho: conclui antes de medir.
  try { D.getAnimations().forEach(a => { if (a instanceof W.CSSTransition) a.finish(); }); } catch { /* navegador sem getAnimations */ }
  const vw = D.documentElement.clientWidth;
  const scrollers = '[class*=scroll], [class*=chips], [class*=rail], [class*=carousel], [class*=strip], [class*=row-x], .category-bar, .biz-chips, .biz-tabs';
  const all = [...root.querySelectorAll('*')].filter(e => visible(W, e));
  const over = all.filter(e => { const r = e.getBoundingClientRect(); return r.right > vw + 1 && !e.closest(scrollers); });
  if (over.length) out.push({ sev: 'P1', type: 'overflow', screen, w, detail: `${over.length} elemento(s) passam da tela (${label(over[0])})` });
  if (D.documentElement.scrollWidth > vw + 1) out.push({ sev: 'P1', type: 'h-scroll', screen, w, detail: `página rola na horizontal (${D.documentElement.scrollWidth}px > ${vw}px)` });
  const small = all.filter(e => e.matches('button, a[href], input:not([type=hidden]), select, [role=button], [role=tab], [role=radio]'))
    .filter(e => { const r = e.getBoundingClientRect(); return (r.height < 43 || r.width < 43) && !e.matches('input[type=checkbox], input[type=radio]') && !e.closest('.made-with') && !e.matches('.card-open-btn'); });
  if (small.length) out.push({ sev: w < 768 ? 'P2' : 'P3', type: 'small-target', screen, w, detail: `${small.length} alvo(s) < 44px: ${[...new Set(small.slice(0, 4).map(label))].join(', ')}` });
  // Hotfix 2026-12-11 (bug achado pelo usuário): um botão pode medir 44px e ainda assim estar escondido
  // por um ancestral com overflow que foi esmagado (flex-shrink). Mede a parte realmente visível.
  const clipped = all.filter(e => e.matches('button, a[href], [role=tab], [role=button]')).filter(e => {
    const r = e.getBoundingClientRect(); if (r.height < 20) return false;
    for (let p = e.parentElement; p && p !== root.parentElement; p = p.parentElement) {
      const cs = W.getComputedStyle(p); if (cs.overflowY === 'visible' && cs.overflowX === 'visible') continue;
      const pr = p.getBoundingClientRect(); if (pr.height < 20 && pr.height < r.height / 2) return true;
    }
    return false;
  });
  if (clipped.length) out.push({ sev: 'P1', type: 'clipped', screen, w, detail: `${clipped.length} controle(s) escondido(s) por bloco esmagado: ${[...new Set(clipped.slice(0, 4).map(e => label(e.parentElement)))].join(', ')}` });
  if (w < 768) {
    const zoom = all.filter(e => e.matches('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]), select, textarea') && parseFloat(W.getComputedStyle(e).fontSize) < 16);
    if (zoom.length) out.push({ sev: 'P1', type: 'ios-zoom', screen, w, detail: `${zoom.length} campo(s) com fonte < 16px dão zoom no iPhone: ${[...new Set(zoom.slice(0, 4).map(label))].join(', ')}` });
  }
  const unlabeled = all.filter(e => e.matches('input:not([type=hidden]), select, textarea') && !(e.labels && e.labels.length) && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby') && !e.title);
  if (unlabeled.length) out.push({ sev: 'P2', type: 'no-label', screen, w, detail: `${unlabeled.length} campo(s) sem rótulo: ${unlabeled.slice(0, 4).map(label).join(', ')}` });
  const nameless = all.filter(e => e.matches('button, a[href], [role=button]') && !(e.getAttribute('aria-label') || e.textContent.trim() || e.title || e.querySelector('img[alt]:not([alt=""]), svg[aria-label], title')));
  if (nameless.length) out.push({ sev: 'P1', type: 'no-name', screen, w, detail: `${nameless.length} botão(ões) sem nome para leitor de tela: ${nameless.slice(0, 4).map(label).join(', ')}` });
  const lowc = [];
  all.forEach(e => {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) return;
    const s = W.getComputedStyle(e);
    const bg = solidBg(W, e);
    if (!bg) return;
    const size = parseFloat(s.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
    const r = ratio(s.color, bg);
    const op = Number(s.opacity);
    if (op > 0.95 && r < (large ? 3 : 4.5)) lowc.push(`${label(e)} ${r.toFixed(2)}:1 “${e.textContent.trim().slice(0, 24)}”`);
  });
  if (lowc.length) out.push({ sev: 'P1', type: 'contrast', screen, w, detail: `${lowc.length} texto(s) abaixo de AA: ${lowc.slice(0, 3).join(' | ')}` });
  const tiny = all.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 2) && parseFloat(W.getComputedStyle(e).fontSize) < 11);
  if (tiny.length) out.push({ sev: 'P2', type: 'tiny-text', screen, w, detail: `${tiny.length} texto(s) com menos de 11px: ${[...new Set(tiny.slice(0, 4).map(label))].join(', ')}` });
  const text = root.innerText || '';
  const j = text.match(JARGON);
  if (j) out.push({ sev: 'P2', type: 'jargon', screen, w, detail: `termo técnico na tela: “${j[0]}”` });
  return out;
}

// Espera a condição por até `ms` (animações e rAF podem atrasar quando o painel do navegador está oculto).
async function until(fn, ms = 1500) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (fn()) return true; await wait(60); }
  return !!fn();
}

async function click(ctx, el, metrics) {
  if (!el) return false;
  el.click();
  metrics.clicks += 1;
  await wait(260);
  return true;
}

// Checagens de acessibilidade para quem usa teclado, leitor de tela ou fonte grande.
async function a11yChecks(ctx, need, w) {
  const { W, D } = ctx;
  const F = [];
  const cards = [...D.querySelectorAll('[data-open-id]')].filter(e => visible(W, e));
  const reachable = cards.filter(c => c.matches('a[href], button, [tabindex]') || c.querySelector('[data-open-id] a[href], .card-open-btn, [data-action="open-item"]') || c.querySelector('h3 button, h4 button, h3 a, h4 a'));
  if (cards.length && !reachable.length) F.push({ sev: 'P1', type: 'keyboard', screen: 'vitrine', w, detail: 'detalhes do produto só abrem com mouse/toque (card sem botão focável)' });
  const card = cards[0];
  if (card) {
    (card.querySelector('h3, h4, img') || card).click();
    await wait(300);
    const modal = D.getElementById('item-modal');
    if (modal && !modal.classList.contains('hidden')) {
      await until(() => modal.contains(D.activeElement), 1200);
      if (!modal.contains(D.activeElement)) F.push({ sev: 'P1', type: 'focus', screen: 'produto', w, detail: 'ao abrir o produto o foco não vai para a janela (teclado/leitor de tela ficam para trás)' });
      if (!modal.getAttribute('role') && !modal.querySelector('[role=dialog]')) F.push({ sev: 'P2', type: 'aria', screen: 'produto', w, detail: 'janela do produto sem role="dialog"' });
      D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      D.activeElement && D.activeElement.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await wait(250);
      if (!modal.classList.contains('hidden')) F.push({ sev: 'P2', type: 'keyboard', screen: 'produto', w, detail: 'Esc não fecha o produto' });
    }
  }
  const live = D.querySelector('.toast-container[role=status], .toast-container[aria-live], #toast[aria-live], [role=status]');
  if (!live) F.push({ sev: 'P2', type: 'aria', screen: 'geral', w, detail: 'avisos (toast) não são anunciados ao leitor de tela' });
  if (need === 'low-vision' && w < 768) {
    // Fonte do sistema em 130% (Android "fonte grande").
    D.documentElement.style.fontSize = '130%';
    await wait(250);
    const vw = D.documentElement.clientWidth;
    if (D.documentElement.scrollWidth > vw + 1) F.push({ sev: 'P1', type: 'text-scale', screen: 'vitrine', w, detail: `com fonte grande (130%) a página rola na horizontal (${D.documentElement.scrollWidth}px)` });
    D.documentElement.style.fontSize = '';
    await wait(150);
  }
  return F;
}

export async function runCustomer(id, opts = {}) {
  const [niche, , dev, need] = PERSONAS[id];
  const [w, h] = opts.size || DEVICES[dev];
  const t0 = performance.now();
  const ctx = await frame(`/?vertical=${niche}&demo=0&h=${Date.now()}`, w, h);
  const { W, D } = ctx;
  const m = { clicks: 0, steps: {}, ms: 0 };
  let F = [];
  F.push(...inspect(ctx, D.body, 'vitrine', w));
  W.localStorage.removeItem('vitrine_zap_order_history_v1');
  if (['keyboard', 'screen-reader', 'low-vision'].includes(need)) F.push(...(await a11yChecks(ctx, need, w)));

  // Busca
  const items = (JSON.parse(W.localStorage.getItem('vitrine_zap_local_state_v8') || '{}').items || []).filter(i => !i.paused);
  const target = items[1] || items[0];
  const search = D.getElementById('search-input');
  if (search && target && visible(W, search)) {
    const word = target.name.split(/\s+/).find(x => x.length > 3) || target.name;
    search.value = word; search.dispatchEvent(new W.Event('input', { bubbles: true }));
    await wait(350);
    const hits = [...D.querySelectorAll('#catalog-grid [data-open-id], #catalog-grid article, #catalog-grid .card')].filter(e => visible(W, e));
    m.steps.search = hits.length;
    if (!hits.length) F.push({ sev: 'P1', type: 'search', screen: 'busca', w, detail: `busca por “${word}” não mostra nenhum item` });
    search.value = ''; search.dispatchEvent(new W.Event('input', { bubbles: true }));
    await wait(250);
  } else {
    m.steps.search = 'sem busca visível';
    // Catalogo demo tem 4-5 itens; loja real tem dezenas. Sem busca vira P1 a partir de 9 itens.
    F.push({ sev: items.length > 8 ? 'P1' : 'P3', type: 'search', screen: 'busca', w, detail: `vitrine sem campo de busca (${items.length} itens)` });
  }

  // Produto
  const card = [...D.querySelectorAll('[data-open-id]')].find(e => visible(W, e));
  if (card) {
    const clickable = card.querySelector('h3, h4, img, .card-title, [class*=name]') || card;
    await click(ctx, clickable, m);
    const modal = D.getElementById('item-modal');
    const open = await until(() => { modal?.getAnimations?.().forEach(x => x.finish()); return modal && !modal.classList.contains('hidden') && visible(W, modal); });
    m.steps.product = !!open;
    if (open) {
      F.push(...inspect(ctx, modal, 'produto', w));
      const add = [...modal.querySelectorAll('button')].filter(b => visible(W, b)).find(b => /adicion|reserv|agend|sacola|carrinho|escolher|aprovar|confirmar|incluir/i.test(b.textContent));
      if (!(await click(ctx, add, m))) F.push({ sev: 'P1', type: 'add', screen: 'produto', w, detail: 'sem botão claro para pôr na sacola' });
      const close = D.getElementById('close-item-modal-btn');
      if (!modal.classList.contains('hidden') && close && visible(W, close)) await click(ctx, close, m);
    } else {
      F.push({ sev: 'P2', type: 'product', screen: 'produto', w, detail: 'tocar no card não abre os detalhes do produto' });
    }
  }
  // Garante 1 item na sacola mesmo sem PDP (botão rápido do card)
  const cartCount = () => (D.getElementById('cart-badge-count')?.textContent || '') + (D.getElementById('mobile-cart-label')?.textContent || '');
  if (!/[1-9]/.test(cartCount())) {
    const quick = D.querySelector('.os-approve-btn') || [...D.querySelectorAll('#catalog-grid button, #vertical-context-slot button')].filter(b => visible(W, b)).find(b => /^\+|adicion|selecion|reserv|agend|aprovar/i.test(b.textContent.trim()));
    await click(ctx, quick, m);
  }
  m.steps.cartCount = cartCount();

  // Sacola + checkout
  const openCart = [...D.querySelectorAll('#mobile-cart-bar, #mobile-cart-bar button, [data-open-cart], #open-cart-btn')].find(e => visible(W, e));
  if (openCart) await click(ctx, openCart, m);
  const aside = D.getElementById('cart-aside');
  F.push(...inspect(ctx, aside, 'sacola', w));
  const next = D.getElementById('wizard-next-btn');
  if (next && visible(W, next)) await click(ctx, next, m);
  F.push(...inspect(ctx, aside, 'checkout', w));
  const name = D.getElementById('cust-name');
  const phone = D.getElementById('cust-phone');
  if (name) { name.value = 'Persona ' + id; m.clicks += 1; }
  if (phone) { phone.value = '(15) 99123-4567'; m.clicks += 1; }
  const send = D.getElementById('send-wa-btn');
  if (!(send && visible(W, send))) F.push({ sev: 'P1', type: 'send', screen: 'checkout', w, detail: 'botão de enviar pelo WhatsApp não está visível no checkout' });
  await click(ctx, send, m);
  const wa = W.__opened.find(u => u.includes('wa.me'));
  m.steps.whatsapp = !!wa;
  if (!wa) {
    const toast = D.querySelector('.toast-container')?.textContent.trim().slice(-80);
    F.push({ sev: 'P0', type: 'order', screen: 'checkout', w, detail: `pedido não abre o WhatsApp (${toast || 'sem aviso'})` });
  } else {
    const msg = decodeURIComponent(wa.split('?text=')[1] || '');
    m.msgLines = msg.split('\n').length;
    if (!/R\$\s?\d/.test(msg)) F.push({ sev: 'P1', type: 'msg', screen: 'whatsapp', w, detail: 'mensagem sem valor em R$' });
    if (/undefined|NaN|null/.test(msg)) F.push({ sev: 'P1', type: 'msg', screen: 'whatsapp', w, detail: 'mensagem com “undefined/NaN”' });
    if (!/^\d{12,13}$/.test((wa.match(/wa\.me\/(\d+)/) || [])[1] || '')) F.push({ sev: 'P1', type: 'msg', screen: 'whatsapp', w, detail: 'número da loja inválido no link' });
  }
  // Pix
  const gen = D.getElementById('gen-pix-btn');
  if (gen && visible(W, gen)) {
    await click(ctx, gen, m);
    const code = D.getElementById('pix-code-output')?.value || D.getElementById('pix-code-output')?.textContent || '';
    m.steps.pix = /^000201/.test(code.trim());
    if (!m.steps.pix) F.push({ sev: 'P1', type: 'pix', screen: 'pix', w, detail: 'Pix copia e cola não foi gerado' });
  } else m.steps.pix = 'sem botão Pix';
  m.ms = Math.round(performance.now() - t0);
  if (ctx.errors.length) F.push({ sev: 'P1', type: 'js-error', screen: 'geral', w, detail: ctx.errors.slice(0, 2).join(' | ') });
  W.localStorage.removeItem('vitrine_zap_order_history_v1');
  if (!opts.keep) ctx.f.remove();
  return { id, niche, kind: 'cliente', w, metrics: m, findings: dedupe(F, id, niche) };
}

export async function runOwner(id, opts = {}) {
  const [niche, , dev] = PERSONAS[id];
  const [w, h] = opts.size || DEVICES[dev];
  const t0 = performance.now();
  const ctx = await frame(`/?vertical=${niche}&admin=1&h=${Date.now()}`, w, h);
  const { W, D } = ctx;
  const m = { clicks: 0, tasks: {} };
  const F = [];
  const admin = D.getElementById('business-admin');
  if (!admin || admin.classList.contains('hidden')) {
    F.push({ sev: 'P0', type: 'admin', screen: 'gestão', w, detail: 'Área do Negócio não abre' });
  } else {
    const ids = [...D.querySelectorAll('.biz-tab')].map(t => t.dataset.tab);
    m.tabs = [...D.querySelectorAll('.biz-tab')].map(t => t.textContent.trim());
    const tab = (id) => D.querySelector(`.biz-tab[data-tab="${id}"]`); // as abas sao recriadas a cada render
    for (const id of ids) {
      await click(ctx, tab(id), m);
      await wait(60);
      F.push(...inspect(ctx, D.getElementById('biz-admin-body'), 'gestão:' + id, w));
      if (/undefined|NaN|\[object/.test(D.getElementById('biz-admin-body').textContent)) F.push({ sev: 'P1', type: 'badtext', screen: 'gestão:' + id, w, detail: 'texto quebrado (undefined/NaN)' });
    }
    m.clicks = 0;
    // Tarefa: avançar status de um pedido
    const c0 = m.clicks;
    await click(ctx, D.getElementById('open-admin-btn') && tab('orders'), m);
    const adv = [...D.querySelectorAll('#biz-admin-body [data-action="set-status"].btn-primary')].find(b => visible(W, b));
    if (adv) { await click(ctx, adv, m); m.tasks.avancarPedido = m.clicks - c0; } else F.push({ sev: 'P1', type: 'task', screen: 'gestão:orders', w, detail: 'nenhuma ação para avançar pedido' });
    await click(ctx, D.getElementById('close-admin-btn'), m);
  }
  // Tarefa: cadastrar produto no Estúdio
  const c1 = m.clicks;
  const studioBtn = D.getElementById('open-studio-btn');
  await click(ctx, studioBtn, m);
  const settingsPane = D.querySelector('.tab-pane[data-pane="settings"]');
  if (settingsPane) F.push(...inspect(ctx, settingsPane, 'estúdio:marca', w));
  await click(ctx, D.querySelector('.tab-btn[data-tab="catalog"]'), m);
  const form = D.getElementById('add-item-form');
  if (form && visible(W, form.closest('section, div') || form)) {
    F.push(...inspect(ctx, D.querySelector('.tab-pane[data-pane="catalog"]') || form, 'estúdio:produtos', w));
    const set = (sel, v) => { const e = D.getElementById(sel); if (e) { e.value = v; e.dispatchEvent(new W.Event('input', { bubbles: true })); m.clicks += 1; } };
    set('item-name', 'Produto Teste ' + id); set('item-price', '19.90'); set('item-desc', 'Cadastro feito pela persona');
    const cat = D.getElementById('item-category'); if (cat && !cat.value) set('item-category', 'Teste');
    form.requestSubmit ? form.requestSubmit() : form.submit(); m.clicks += 1;
    await wait(300);
    const st = JSON.parse(W.localStorage.getItem('vitrine_zap_local_state_v8') || '{}');
    m.tasks.cadastrarProduto = (st.items || []).some(i => String(i.name).includes('Produto Teste')) ? m.clicks - c1 : 'falhou';
    if (m.tasks.cadastrarProduto === 'falhou') F.push({ sev: 'P1', type: 'task', screen: 'estúdio', w, detail: 'cadastro de produto não salvou' });
  } else F.push({ sev: 'P1', type: 'task', screen: 'estúdio', w, detail: 'formulário de produto não encontrado' });
  // Tarefa: mudar a cor da marca
  await click(ctx, D.querySelector('.tab-btn[data-tab="settings"]'), m);
  const color = D.getElementById('cfg-color');
  if (color) {
    const before = W.getComputedStyle(D.documentElement).getPropertyValue('--brand-primary').trim();
    color.value = '#7A2E0E'; color.dispatchEvent(new W.Event('input', { bubbles: true })); color.dispatchEvent(new W.Event('change', { bubbles: true }));
    const save = [...D.querySelectorAll('button[type=submit]')].find(b => /salvar marca/i.test(b.textContent));
    await click(ctx, save, m);
    const after = W.getComputedStyle(D.documentElement).getPropertyValue('--brand-primary').trim();
    m.tasks.corDaMarca = before !== after ? 'ok' : 'sem efeito visível';
    if (before === after) F.push({ sev: 'P2', type: 'task', screen: 'estúdio', w, detail: 'trocar a cor da marca não muda a vitrine' });
  }
  m.ms = Math.round(performance.now() - t0);
  if (ctx.errors.length) F.push({ sev: 'P1', type: 'js-error', screen: 'geral', w, detail: ctx.errors.slice(0, 2).join(' | ') });
  // limpa o que a persona mudou
  W.localStorage.removeItem('vitrine_zap_local_state_v8');
  W.localStorage.removeItem('vitrine_zap_admin_v1_' + niche);
  if (!opts.keep) ctx.f.remove();
  return { id, niche, kind: 'empreendedor', w, metrics: m, findings: dedupe(F, id, niche) };
}

let GAPS = null;
async function gapsFor(id) {
  if (!GAPS) { try { GAPS = (await (await fetch('/evidence/v19/gaps.json?v=' + Date.now(), { cache: 'reload' })).json()).gaps; } catch { GAPS = []; } }
  return GAPS.filter(g => g.persona === id && g.status === 'open')
    .map(g => ({ sev: 'P3', type: 'gap', screen: 'funcionalidade', w: 0, detail: `${g.id}: falta ${g.need.charAt(0).toLowerCase()}${g.need.slice(1)}` }));
}

function dedupe(F, id, niche) {
  const seen = new Set();
  return F.filter(f => { const k = f.type + f.screen + f.detail; if (seen.has(k)) return false; seen.add(k); return true; })
    .map(f => ({ ...f, persona: id, niche }));
}

export const PENALTY = { P0: 4, P1: 2, P2: 0.75, P3: 0.25 };
export function score(findings) {
  return Math.max(0, Math.round((10 - findings.reduce((s, f) => s + PENALTY[f.sev], 0)) * 10) / 10);
}

export async function runAll(filter = () => true) {
  const out = [];
  for (const id of Object.keys(PERSONAS).filter(filter)) {
    const r = PERSONAS[id][1] === 'E' ? await runOwner(id) : await runCustomer(id);
    r.findings.push(...(await gapsFor(id)).map(f => ({ ...f, w: r.w, persona: id, niche: r.niche })));
    r.score = score(r.findings);
    out.push(r);
  }
  return out;
}

// Gate de regressão: 7 nichos × larguras, vitrine e Gestão.
export async function gate(widths = [320, 360, 390, 430, 1366, 1920]) {
  const niches = ['lanchonete', 'padaria', 'petshop', 'oficina', 'barbearia', 'moda', 'floricultura'];
  const res = {};
  for (const w of widths) for (const n of niches) {
    const ctx = await frame(`/?vertical=${n}&admin=1&g=${Date.now()}`, w, 800);
    const { W, D } = ctx;
    const issues = [];
    for (const t of [...D.querySelectorAll('.biz-tab')]) {
      t.click(); await wait(40);
      const body = D.getElementById('biz-admin-body');
      const vw = D.documentElement.clientWidth;
      if ([...body.querySelectorAll('*')].some(e => { const r = e.getBoundingClientRect(); return r.width && r.right > vw + 1 && !e.closest('.biz-chips'); })) issues.push(t.dataset.tab + ':overflow');
    }
    D.getElementById('close-admin-btn')?.click(); await wait(200);
    if (D.documentElement.scrollWidth > D.documentElement.clientWidth + 1) issues.push('vitrine:h-scroll');
    if (ctx.errors.length) issues.push('js:' + ctx.errors[0]);
    res[`${n}@${w}`] = issues.length ? issues : 'ok';
    ctx.f.remove();
  }
  return res;
}

// Rodada completa em segundo plano: personas + gate + gravacao no receptor local (porta 4174).
export async function save(rel, data) {
  try { return (await fetch('http://127.0.0.1:4174/save?path=' + encodeURIComponent(rel), { method: 'POST', body: typeof data === 'string' ? data : JSON.stringify(data, null, 1) })).status; } catch (e) { return String(e); }
}
export function pack(a) {
  return a.map(r => ({ id: r.id, niche: r.niche, kind: r.kind, w: r.w, score: r.score, m: { clicks: r.metrics.clicks, ms: r.metrics.ms, steps: r.metrics.steps, tasks: r.metrics.tasks }, f: r.findings.map(f => [f.sev, f.screen, f.type, f.detail]) }));
}
export function startRound(n, { personas = () => true, gateWidths = [320, 360, 390, 430, 844, 1366, 1920], label = 'gate' } = {}) {
  window.__round = { n, status: 'running', startedAt: Date.now() }; GAPS = null;
  (async () => {
    try {
      const results = await runAll(personas);
      window.__round.results = results;
      const g = gateWidths.length ? await gate(gateWidths) : {};
      // Sonda de escape: HTML digitado em todos os campos, nos 7 nichos.
      for (const niche of ['lanchonete', 'padaria', 'petshop', 'oficina', 'barbearia', 'moda', 'floricultura']) {
        const x = await xssProbe(niche);
        g[`xss:${niche}`] = x.length ? x[0].detail : 'ok';
        const st = await errorStates(niche);
        g[`estados:${niche}`] = st.filter(f => f.sev !== 'P3').length ? st.map(f => f.detail).join(' | ') : 'ok';
      }
      for (const niche of ['lanchonete', 'padaria', 'petshop', 'oficina', 'barbearia', 'moda', 'floricultura']) {
        const L = await linkCheck(niche);
        g[`links:${niche}`] = L.filter(f => f.sev !== 'P3').length ? L.map(f => f.detail).join(' | ') : 'ok';
      }
      for (const niche of ['lanchonete', 'padaria', 'petshop', 'oficina', 'barbearia', 'moda', 'floricultura']) {
        g[`janela:${niche}`] = await dialogCheck(niche);
        g[`importar:${niche}`] = await importCheck(niche);
        if (niche === 'padaria' || niche === 'floricultura') g[`data-encomenda:${niche}`] = await schedDateCheck(niche);
        if (niche === 'lanchonete') g[`troco:${niche}`] = await changeCheck(niche);
        g[`link-loja:${niche}`] = await brandLinkCheck(niche);
        g[`busca:${niche}`] = await searchCheck(niche);
        if (niche === 'barbearia') g[`repetir-horário:${niche}`] = await reorderSlotCheck(niche);
        g[`planilha:${niche}`] = await csvCheck(niche);
        if (niche === 'padaria' || niche === 'moda') g[`trocar-nicho:${niche}`] = await ownerSwitchCheck(niche);
        if (['barbearia', 'petshop', 'padaria', 'floricultura'].includes(niche)) g[`lembrete-véspera:${niche}`] = await eveReminderCheck(niche);
        g[`link-catálogo:${niche}`] = await catalogLinkCheck(niche);
        if (niche === 'floricultura') g['cartões-do-dia'] = await dayCardsCheck();
        if (niche === 'oficina') g['histórico-placa'] = await plateHistoryCheck();
        if (niche === 'petshop' || niche === 'oficina') g[`lgpd-gestão:${niche}`] = await forgetCustomerCheck(niche);
        const wc = (await worstCase(niche)).filter(f => f.sev !== 'P3');
        g[`extremos:${niche}`] = wc.length ? wc.map(f => `${f.screen}: ${f.detail}`).join(' | ') : 'ok';
        g[`gestão-modal:${niche}`] = await adminDialogCheck(niche);
        const sr = [...(await srCheck(niche)), ...(await srCheck(niche, 390, 'gestão'))].filter(f => f.sev !== 'P3');
        g[`leitor:${niche}`] = sr.length ? sr.map(f => `${f.screen}: ${f.detail}`).join(' | ') : 'ok';
      }
      g.contato = await contactCheck('padaria');
      g.desfazer = await undoCheck('padaria');
      g.offline = await swCheck();
      window.__round.gate = g;
      await save(`evidence/v19/r${n}/${label}.json`, { round: n, at: new Date().toISOString(), note: 'personas simuladas', results: pack(results), gate: g });
      window.__round.status = 'done';
    } catch (e) { window.__round.status = 'error: ' + e; }
  })();
  return 'started';
}
export function summary() {
  const R = window.__round || {};
  if (R.status !== 'done') return R.status || 'idle';
  const gateFail = Object.entries(R.gate || {}).filter(([, v]) => v !== 'ok');
  const sev = { P0: 0, P1: 0, P2: 0, P3: 0 };
  R.results.forEach(r => r.findings.forEach(f => { sev[f.sev] += 1; }));
  const byNiche = {};
  R.results.forEach(r => { const k = r.niche; byNiche[k] = byNiche[k] || { C: [], E: [] }; byNiche[k][r.kind === 'cliente' ? 'C' : 'E'].push(r.score); });
  const avg = (a) => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null;
  return {
    sev, gateFail,
    niches: Object.fromEntries(Object.entries(byNiche).map(([k, v]) => [k, { cliente: avg(v.C), empreendedor: avg(v.E) }])),
    findings: [...new Set(R.results.flatMap(r => r.findings.map(f => `${f.sev} ${f.niche} ${f.screen} ${f.type}: ${f.detail}`)))].sort(),
  };
}

// Segurança: digita HTML malicioso em todos os campos de texto das jornadas e verifica se executa
// (flag global) ou vira elemento de verdade na página.
export async function xssProbe(niche, w = 390) {
  const PAY = '<img src=x onerror="parent.__xss=(parent.__xss||[]).concat(\'' + niche + '\')">';
  window.__xss = [];
  const out = [];
  const ctx = await frame(`/?vertical=${niche}&demo=0&x=${Date.now()}`, w, 844);
  const { W, D } = ctx;
  const type = (el, v) => { if (!el) return; el.value = v; el.dispatchEvent(new W.Event('input', { bubbles: true })); el.dispatchEvent(new W.Event('change', { bubbles: true })); };
  // Cliente: observação do item, nome, endereço, observações do pedido
  const card = D.querySelector('[data-open-id]');
  if (card) {
    (card.querySelector('.card-open-btn') || card).click(); await wait(300);
    const note = D.querySelector('#item-modal textarea, #item-modal input[type=text]');
    type(note, PAY);
    D.getElementById('modal-add-btn')?.click(); await wait(300);
  }
  D.getElementById('mobile-cart-bar')?.click(); await wait(250);
  D.getElementById('wizard-next-btn')?.click(); await wait(250);
  [...D.querySelectorAll('#cart-aside input[type=text], #cart-aside textarea, #cart-aside input:not([type])')].forEach(i => type(i, PAY));
  D.getElementById('send-wa-btn')?.click(); await wait(300);
  // Lojista: nome da loja, tagline, produto novo
  D.getElementById('open-studio-btn')?.click(); await wait(250);
  type(D.getElementById('cfg-name'), 'Loja ' + PAY); type(D.getElementById('cfg-tagline'), PAY);
  [...D.querySelectorAll('button[type=submit]')].find(b => /salvar marca/i.test(b.textContent))?.click(); await wait(300);
  D.querySelector('.tab-btn[data-tab="catalog"]')?.click(); await wait(150);
  type(D.getElementById('item-name'), 'Item ' + PAY); type(D.getElementById('item-price'), '10'); type(D.getElementById('item-desc'), PAY);
  const form = D.getElementById('add-item-form'); form?.requestSubmit?.(); await wait(400);
  D.getElementById('close-studio-btn')?.click(); await wait(200);
  D.getElementById('open-admin-btn')?.click(); await wait(900);
  const injected = D.querySelectorAll('img[src="x"]').length;
  if ((window.__xss || []).length || injected) out.push({ sev: 'P0', type: 'xss', screen: 'campos digitados', w, detail: `HTML digitado virou código na página (${injected} elemento(s), executou: ${(window.__xss || []).length ? 'sim' : 'não'})`, persona: 'segurança', niche });
  W.localStorage.removeItem('vitrine_zap_local_state_v8'); W.localStorage.removeItem('vitrine_zap_order_history_v1');
  ctx.f.remove();
  return out;
}

// Estados de erro e vazio, como o cliente encontra: busca sem resultado, sacola vazia, enviar sem nome, CEP inválido.
export async function errorStates(niche, w = 360) {
  const F = [];
  const ctx = await frame(`/?vertical=${niche}&demo=0&e=${Date.now()}`, w, 800);
  const { W, D } = ctx;
  const type = (el, v) => { if (!el) return; el.value = v; el.dispatchEvent(new W.Event('input', { bubbles: true })); el.dispatchEvent(new W.Event('change', { bubbles: true })); };
  const toastText = () => [...D.querySelectorAll('.toast, .toast-container > *')].map(t => t.textContent.trim()).join(' | ');
  // 1. busca sem resultado (mesmo com a barra escondida, o filtro é o mesmo)
  type(D.getElementById('search-input'), 'zzzxxqq');
  await wait(250);
  const grid = D.getElementById('catalog-grid');
  const msg = grid && grid.textContent.trim();
  if (!msg) F.push({ sev: 'P2', type: 'empty', screen: 'busca', w, detail: 'busca sem resultado deixa a vitrine em branco, sem mensagem' });
  else if (JARGON.test(msg)) F.push({ sev: 'P2', type: 'jargon', screen: 'busca', w, detail: `mensagem de busca vazia com jargão: ${msg.slice(0, 60)}` });
  type(D.getElementById('search-input'), ''); await wait(250);
  // 2. sacola vazia
  D.getElementById('mobile-cart-bar')?.click(); await wait(300);
  const aside = D.getElementById('cart-aside');
  const asideTxt = aside ? aside.textContent : '';
  if (!/vazia|nada|nenhum|escolha|adicione/i.test(asideTxt)) F.push({ sev: 'P2', type: 'empty', screen: 'sacola', w, detail: 'sacola vazia sem orientação do que fazer' });
  D.getElementById('close-cart-drawer-btn')?.click(); await wait(250);
  // 3. enviar sem nome
  const card = D.querySelector('[data-open-id]');
  (card.querySelector('.card-open-btn') || card).click(); await wait(300);
  D.getElementById('item-modal')?.getAnimations?.().forEach(a => a.finish());
  const add = D.getElementById('modal-add-btn') || [...D.querySelectorAll('#item-modal button')].find(b => /adicion|reserv|agend|sacola|escolher|aprovar|confirmar|incluir/i.test(b.textContent));
  add?.click(); await wait(300);
  if (!D.getElementById('item-modal').classList.contains('hidden')) D.getElementById('close-item-modal-btn')?.click();
  await wait(200);
  D.getElementById('mobile-cart-bar')?.click(); await wait(300);
  D.getElementById('wizard-next-btn')?.click(); await wait(300);
  type(D.getElementById('cust-name'), '');
  const before = W.__waOpened = 0;
  const origOpen = W.open; W.open = () => { W.__waOpened += 1; return null; };
  D.getElementById('send-wa-btn')?.click(); await wait(400);
  const name = D.getElementById('cust-name');
  const t = toastText();
  if (W.__waOpened > before) F.push({ sev: 'P1', type: 'validation', screen: 'checkout', w, detail: 'pedido enviado sem o nome do cliente' });
  if (!t && D.activeElement !== name) F.push({ sev: 'P2', type: 'validation', screen: 'checkout', w, detail: 'sem aviso ao tentar enviar sem nome' });
  if (name && name.getAttribute('aria-invalid') !== 'true') F.push({ sev: 'P2', type: 'a11y-error', screen: 'checkout', w, detail: 'campo com erro não é marcado (aria-invalid) — leitor de tela não sabe qual campo corrigir' });
  // 4. CEP inválido (sem rede: só checa formato e mensagem)
  const cep = D.getElementById('cust-cep');
  if (cep && visible(W, cep)) {
    type(cep, '123');
    const btn = D.getElementById('cep-lookup-btn') || [...D.querySelectorAll('#cart-aside button')].find(b => /cep|buscar/i.test(b.textContent));
    btn?.click(); await wait(600);
    const t2 = toastText() + ' ' + (D.getElementById('cep-status')?.textContent || '');
    if (!/cep|8 d[ií]gitos|inv[aá]lid/i.test(t2)) F.push({ sev: 'P3', type: 'validation', screen: 'checkout', w, detail: 'CEP incompleto sem mensagem clara' });
    if (JARGON.test(t2)) F.push({ sev: 'P2', type: 'jargon', screen: 'checkout', w, detail: `mensagem de CEP com jargão: ${t2.slice(0, 80)}` });
  }
  W.open = origOpen;
  W.localStorage.removeItem('vitrine_zap_order_history_v1');
  ctx.f.remove();
  return F.map(f => ({ ...f, niche, persona: 'estados' }));
}

// Offline: o service worker precisa instalar (addAll falha com item repetido ou 404) e servir tudo do index.html.
export async function swCheck() {
  for (const k of await caches.keys()) await caches.delete(k);
  const reg = await navigator.serviceWorker.register('/sw.js?gate=' + Date.now());
  const sw = reg.installing || reg.waiting || reg.active;
  await new Promise(res => { if (sw.state === 'activated') return res(); sw.addEventListener('statechange', () => { if (['activated', 'redundant'].includes(sw.state)) res(); }); setTimeout(res, 15000); });
  const state = sw.state;
  const keys = await caches.keys();
  const c = keys.length ? await caches.open(keys[0]) : null;
  const html = await (await fetch('/index.html', { cache: 'reload' })).text();
  const locals = [...new Set([...html.matchAll(/(?:src|href)="\.\/([^"?#]+)/g)].map(m => '/' + m[1]))];
  const miss = [];
  for (const u of locals) if (!c || !(await c.match(u))) miss.push(u);
  await reg.unregister();
  for (const k of await caches.keys()) await caches.delete(k);
  return state === 'activated' && !miss.length ? 'ok' : `SW ${state}; fora do cache: ${miss.join(', ')}`;
}

// Links de saída: WhatsApp (número, itens, total) e Pix (EMV/BR Code: CRC, valor, nome <= 25, cidade <= 15).
function crc16(str) {
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
function tlv(s) { const o = {}; let i = 0; while (i + 4 <= s.length) { const id = s.slice(i, i + 2); const n = Number(s.slice(i + 2, i + 4)); o[id] = s.slice(i + 4, i + 4 + n); i += 4 + n; } return o; }
const brl = (t) => Number(String(t).replace(/[^\d,]/g, '').replace(',', '.'));

export async function linkCheck(niche, w = 390, { pixKey = true } = {}) {
  const F = [];
  const ctx = await frame(`/?vertical=${niche}&demo=0&l=${Date.now()}`, w, 844);
  const { W, D } = ctx;
  const type = (el, v) => { if (!el) return; el.value = v; el.dispatchEvent(new W.Event('input', { bubbles: true })); el.dispatchEvent(new W.Event('change', { bubbles: true })); };
  const card = D.querySelector('[data-open-id]');
  const itemName = (card.querySelector('.card-open-btn') || card).textContent.trim();
  (card.querySelector('.card-open-btn') || card).click(); await wait(300);
  D.getElementById('item-modal')?.getAnimations?.().forEach(a => a.finish());
  D.getElementById('modal-add-btn')?.click(); await wait(300);
  if (!D.getElementById('item-modal').classList.contains('hidden')) D.getElementById('close-item-modal-btn')?.click();
  D.getElementById('mobile-cart-bar')?.click(); await wait(300);
  D.getElementById('wizard-next-btn')?.click(); await wait(300);
  type(D.getElementById('cust-name'), 'Maria Teste');
  let url = '';
  W.open = (u) => { url = String(u); return null; };
  D.getElementById('send-wa-btn')?.click(); await wait(400);
  const totalTxt = (D.getElementById('mobile-cart-total')?.textContent || '').trim();
  if (!url) F.push({ sev: 'P0', type: 'whatsapp', screen: 'checkout', w, detail: 'botão do WhatsApp não abriu link' });
  else {
    const m = url.match(/^https:\/\/wa\.me\/(\d+)\?text=(.*)$/);
    if (!m) F.push({ sev: 'P1', type: 'whatsapp', screen: 'checkout', w, detail: `link fora do formato wa.me: ${url.slice(0, 60)}` });
    else {
      const txt = decodeURIComponent(m[2]);
      if (!/^55\d{10,11}$/.test(m[1])) F.push({ sev: 'P1', type: 'whatsapp', screen: 'checkout', w, detail: `número inválido: ${m[1]}` });
      if (/undefined|NaN|null|\[object/.test(txt)) F.push({ sev: 'P1', type: 'whatsapp', screen: 'mensagem', w, detail: 'mensagem com undefined/NaN' });
      const short = itemName.slice(0, 18);
      if (!txt.includes(short)) F.push({ sev: 'P1', type: 'whatsapp', screen: 'mensagem', w, detail: `mensagem sem o item "${short}"` });
      const tot = brl(totalTxt);
      const inMsg = [...txt.matchAll(/R\$\s?([\d.]+,\d{2})/g)].map(x => brl(x[1]));
      if (tot && !inMsg.some(v => Math.abs(v - tot) < 0.01)) F.push({ sev: 'P1', type: 'whatsapp', screen: 'mensagem', w, detail: `total da sacola (${totalTxt}) não aparece na mensagem` });
      if (url.length > 6000) F.push({ sev: 'P2', type: 'whatsapp', screen: 'mensagem', w, detail: `link longo demais (${url.length} caracteres)` });
    }
  }
  // Pix
  if (!pixKey) { const st = JSON.parse(W.localStorage.getItem('vitrine_zap_local_state_v8') || '{}'); }
  D.getElementById('gen-pix-btn')?.click(); await wait(300);
  const toasts = [...D.querySelectorAll('.toast, .toast-container > *')].map(t => t.textContent.trim()).join(' | ');
  const code = D.getElementById('pix-code-output')?.value || '';
  const boxTitle = D.getElementById('pix-box-title')?.textContent || '';
  if (/offline|est[uú]dio|configure/i.test(boxTitle + ' ' + toasts)) F.push({ sev: 'P2', type: 'jargon', screen: 'pix', w, detail: `texto de bastidor na tela do cliente: "${(boxTitle + ' ' + toasts).trim().slice(0, 70)}"` });
  if (code) {
    const body = code.slice(0, -4);
    if (crc16(body) !== code.slice(-4)) F.push({ sev: 'P0', type: 'pix', screen: 'pix', w, detail: 'CRC do Pix inválido (banco recusa o código)' });
    const t = tlv(code);
    if (t['59'] && t['59'].length > 25) F.push({ sev: 'P1', type: 'pix', screen: 'pix', w, detail: 'nome no Pix acima de 25 caracteres' });
    if (t['60'] && t['60'].length > 15) F.push({ sev: 'P1', type: 'pix', screen: 'pix', w, detail: 'cidade no Pix acima de 15 caracteres' });
    if (/[^\x20-\x7E]/.test(code)) F.push({ sev: 'P1', type: 'pix', screen: 'pix', w, detail: 'Pix com acento/caractere fora do ASCII' });
    const badge = brl(D.getElementById('pix-amount-badge')?.textContent || '0');
    if (t['54'] && Math.abs(Number(t['54']) - badge) > 0.009) F.push({ sev: 'P0', type: 'pix', screen: 'pix', w, detail: `valor do Pix (${t['54']}) diferente do mostrado (${badge})` });
  } else if (pixKey) F.push({ sev: 'P2', type: 'pix', screen: 'pix', w, detail: 'Pix não gerado' });
  W.localStorage.removeItem('vitrine_zap_order_history_v1');
  ctx.f.remove();
  return F.map(f => ({ ...f, niche, persona: 'links' }));
}

// Lojista troca o WhatsApp e apaga a chave Pix no Estúdio: o pedido tem de ir para o número novo, sem Pix.
export async function contactCheck(niche = 'lanchonete') {
  const ctx = await frame(`/?vertical=${niche}&demo=0&c=${Date.now()}`, 390, 844);
  let { W, D } = ctx;
  const type = (el, v) => { el.value = v; el.dispatchEvent(new W.Event('input', { bubbles: true })); };
  D.getElementById('open-studio-btn').click(); await wait(300);
  type(D.getElementById('cfg-whatsapp'), '15981112222'); type(D.getElementById('cfg-pix'), '');
  [...D.querySelectorAll('button[type=submit]')].find(b => /salvar marca/i.test(b.textContent)).click(); await wait(400);
  D.getElementById('close-studio-btn').click(); await wait(200);
  const c = D.querySelector('.card-open-btn'); c.click(); await wait(300);
  D.getElementById('item-modal')?.getAnimations?.().forEach(a => a.finish());
  D.getElementById('modal-add-btn').click(); await wait(300);
  if (!D.getElementById('item-modal').classList.contains('hidden')) D.getElementById('close-item-modal-btn').click();
  D.getElementById('mobile-cart-bar').click(); await wait(300);
  D.getElementById('wizard-next-btn')?.click(); await wait(300);
  D.getElementById('cust-name').value = 'Ana';
  let url = ''; W.open = (u) => { url = String(u); return null; };
  D.getElementById('send-wa-btn').click(); await wait(300);
  const pixVisible = W.getComputedStyle(D.getElementById('gen-pix-btn')).display !== 'none';
  W.localStorage.removeItem('vitrine_zap_local_state_v8'); W.localStorage.removeItem('vitrine_zap_order_history_v1');
  ctx.f.remove();
  const bad = [];
  if (!/wa\.me\/5515981112222\b/.test(url)) bad.push(`pedido foi para ${(url.match(/wa\.me\/(\d+)/) || [])[1]}`);
  if (pixVisible) bad.push('botão de Pix aparece sem chave');
  return bad.length ? bad.join('; ') : 'ok';
}

// Remover produto por engano: "Desfazer" devolve na mesma posição e grava.
export async function undoCheck(niche = 'padaria') {
  const ctx = await frame(`/?vertical=${niche}&demo=0&u=${Date.now()}`, 360, 800);
  const { W, D } = ctx;
  D.getElementById('open-studio-btn').click(); await wait(300);
  D.querySelector('.tab-btn[data-tab="catalog"]')?.click(); await wait(150);
  const names = () => [...D.querySelectorAll('#admin-items-list .admin-item-row strong')].map(s => s.textContent);
  const before = JSON.stringify(names());
  D.querySelectorAll('.remove-item-btn')[1]?.click(); await wait(200);
  const act = D.querySelector('.toast-action');
  act?.click(); await wait(200);
  const saved = JSON.stringify((JSON.parse(W.localStorage.getItem('vitrine_zap_local_state_v8') || '{}').items || []).map(i => i.name));
  const ok = act && JSON.stringify(names()) === before && saved === before;
  W.localStorage.removeItem('vitrine_zap_local_state_v8');
  ctx.f.remove();
  return ok ? 'ok' : 'remover produto sem desfazer';
}

// Leitor de tela: o que o NVDA/TalkBack anunciaria. Nome acessível de botões/links/campos, h1, landmarks, alt.
function accName(W, D, el) {
  const lb = el.getAttribute('aria-labelledby');
  if (lb) return lb.split(/\s+/).map(id => D.getElementById(id)?.textContent || '').join(' ').trim();
  if (el.getAttribute('aria-label')) return el.getAttribute('aria-label').trim();
  if (el.matches('input, select, textarea')) {
    if (el.id) { const l = D.querySelector(`label[for="${el.id}"]`); if (l) return l.textContent.trim(); }
    const wrap = el.closest('label'); if (wrap) return wrap.textContent.trim();
    if (el.title) return el.title;
    return '';
  }
  const t = (el.innerText || el.textContent || '').trim();
  if (t) return t;
  const img = el.querySelector('img[alt]'); if (img) return img.alt.trim();
  return el.title || '';
}
export async function srCheck(niche, w = 390, scope = 'vitrine') {
  const F = [];
  const ctx = await frame(`/?vertical=${niche}&demo=0&s=${Date.now()}${scope === 'gestão' ? '&admin=1' : ''}`, w, 844);
  const { W, D } = ctx;
  if (scope === 'gestão') { D.getElementById('open-admin-btn')?.click(); await wait(900); }
  const root = scope === 'gestão' ? (D.getElementById('biz-admin') || D.querySelector('.biz-admin') || D.body) : D.body;
  const vis = (e) => visible(W, e) && !e.closest('[aria-hidden="true"], .hidden, [hidden]');
  const noName = [...root.querySelectorAll('button, a[href], [role=button], [role=tab], [role=switch], [role=radio]')].filter(vis).filter(e => !accName(W, D, e));
  if (noName.length) F.push({ sev: 'P1', type: 'sr-name', screen: scope, w, detail: `${noName.length} controle(s) sem nome falado: ${noName.slice(0, 3).map(e => e.id || e.className).join(', ')}` });
  const fields = [...root.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(vis).filter(e => !accName(W, D, e) && !(e.placeholder && e.type === 'search'));
  if (fields.length) F.push({ sev: 'P2', type: 'sr-label', screen: scope, w, detail: `${fields.length} campo(s) sem rótulo: ${fields.slice(0, 4).map(e => e.id || e.className).join(', ')}` });
  const imgs = [...root.querySelectorAll('img')].filter(vis).filter(i => !i.hasAttribute('alt'));
  if (imgs.length) F.push({ sev: 'P2', type: 'sr-alt', screen: scope, w, detail: `${imgs.length} imagem(ns) sem alt` });
  if (scope === 'vitrine') {
    const h1 = [...D.querySelectorAll('h1')].filter(vis);
    if (h1.length !== 1) F.push({ sev: 'P2', type: 'sr-heading', screen: scope, w, detail: `${h1.length} títulos principais (h1) — o leitor de tela não acha o nome da loja de primeira` });
    if (!D.querySelector('main, [role=main]')) F.push({ sev: 'P2', type: 'sr-landmark', screen: scope, w, detail: 'sem região principal (main)' });
    const svgs = [...D.querySelectorAll('svg')].filter(vis).filter(s => !s.closest('[aria-hidden="true"]') && s.getAttribute('aria-hidden') !== 'true' && !s.getAttribute('role') && !s.getAttribute('aria-label') && !s.querySelector('title'));
    if (svgs.length > 2) F.push({ sev: 'P3', type: 'sr-svg', screen: scope, w, detail: `${svgs.length} ilustrações SVG lidas como gráfico sem nome` });
  }
  W.localStorage.removeItem('vitrine_zap_order_history_v1');
  ctx.f.remove();
  return F.map(f => ({ ...f, niche, persona: 'leitor de tela' }));
}

// Janela modal no PC: fundo inerte, foco dentro, Esc fecha e o foco volta ao card que abriu.
export async function dialogCheck(niche, w = 1366) {
  const ctx = await frame(`/?vertical=${niche}&demo=0&d=${Date.now()}`, w, 768);
  const { W, D } = ctx;
  const bad = [];
  const btn = D.querySelectorAll('.card-open-btn')[1] || D.querySelector('.card-open-btn');
  const name = btn ? btn.textContent.trim() : '';
  btn.focus(); btn.click();
  const modal = D.getElementById('item-modal');
  await until(() => { modal.getAnimations?.().forEach(a => a.finish()); return !modal.classList.contains('hidden') && modal.contains(D.activeElement); }, 1500);
  if (!modal.contains(D.activeElement)) bad.push('foco não entra na janela');
  if (!D.querySelector('[data-vz-inert]')) bad.push('fundo não fica inerte');
  D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await until(() => modal.classList.contains('hidden') && D.activeElement && D.activeElement.textContent.trim() === name, 1500);
  if (!modal.classList.contains('hidden')) bad.push('Esc não fecha');
  if (D.querySelector('[data-vz-inert]')) bad.push('página ficou inerte depois de fechar');
  if (!D.activeElement || D.activeElement.textContent.trim() !== name) bad.push('foco não volta ao item');
  ctx.f.remove();
  return bad.length ? bad.join('; ') : 'ok';
}

// Gestão aberta: página por trás inerte; Esc fecha e devolve o foco ao botão que abriu.
export async function adminDialogCheck(niche, w = 1366) {
  const ctx = await frame(`/?vertical=${niche}&demo=0&ad=${Date.now()}`, w, 768);
  const { W, D } = ctx;
  const bad = [];
  const btn = D.getElementById('open-admin-btn');
  btn.focus(); btn.click();
  const adm = D.getElementById('business-admin');
  await until(() => adm && !adm.classList.contains('hidden'), 3000);
  await wait(200);
  const leaks = [...D.body.children].filter(n => !n.contains(adm) && n.id !== 'toast-container' && n.tagName !== 'SCRIPT' && !n.inert && n.querySelector('button, a[href], input, select, textarea'));
  if (leaks.length) bad.push(`Tab escapa para: ${leaks.map(n => n.id || n.className).slice(0, 3).join(', ')}`);
  D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await until(() => adm.classList.contains('hidden'), 1500);
  if (D.querySelector('[data-biz-inert]')) bad.push('página ficou inerte depois de fechar');
  if (D.activeElement !== btn) bad.push('foco não volta ao botão da Gestão');
  ctx.f.remove();
  return bad.length ? bad.join('; ') : 'ok';
}

// Dados extremos: o que o lojista real cadastra. Nome enorme sem espaço, emoji, preço alto, descrição longa,
// loja com nome gigante, 0 itens e 200 itens. Mede rolagem horizontal, texto cortado sem reticências e tempo.
export async function worstCase(niche, w = 360) {
  const F = [];
  const key = 'vitrine_zap_local_state_v8';
  const ctx0 = await frame(`/?vertical=${niche}&demo=0&wc0=${Date.now()}`, w, 800);
  const base = JSON.parse(ctx0.W.localStorage.getItem(key));
  ctx0.f.remove();
  const item0 = base.items[0];
  const evil = [
    { ...item0, id: 'wc-1', name: 'Supercalifragilisticexpialidocious_SemEspaçoNenhumNoNomeDoProduto', price: 99999.99 },
    { ...item0, id: 'wc-2', name: '🍔🔥 Combo Família Gigante com Batata, Refri 2L e Sobremesa da Casa 🎉', description: 'Lorem '.repeat(80) },
    { ...item0, id: 'wc-3', name: 'Ç', price: 0.01, category: 'Categoria com um nome realmente comprido demais' },
  ];
  const scenarios = [
    ['nome e itens extremos', { ...base, storeName: 'Empório e Lanchonete do Seu Zé da Esquina — Desde 1987 — Delivery', identity: { ...(base.identity || {}), name: 'Empório e Lanchonete do Seu Zé da Esquina — Desde 1987 — Delivery' }, items: [...evil, ...base.items] }],
    ['loja sem itens', { ...base, items: [] }],
    ['200 itens', { ...base, items: Array.from({ length: 200 }, (_, i) => ({ ...item0, id: 'big-' + i, name: `${item0.name} ${i + 1}`, price: 10 + i })) }],
  ];
  for (const [label, st] of scenarios) {
    localStorage.setItem(key, JSON.stringify(st));
    const t0 = performance.now();
    const ctx = await frame(`/?demo=0&wc=${Date.now()}`, w, 800);
    const { W, D } = ctx;
    const ms = Math.round(performance.now() - t0);
    const vw = D.documentElement.clientWidth;
    if (D.documentElement.scrollWidth > vw + 1) F.push({ sev: 'P1', type: 'overflow', screen: label, w, detail: `rolagem horizontal (${D.documentElement.scrollWidth}px)` });
    const wide = [...D.querySelectorAll('h1, h2, h3, h4, .card-open-btn, [class*=price], [class*=name], [class*=title]')]
      .filter(e => visible(W, e)).filter(e => { const r = e.getBoundingClientRect(); return r.right > vw + 1 && !e.closest('[class*=scroll], [class*=rail], [class*=chips], [class*=carousel], .category-bar'); });
    if (wide.length) F.push({ sev: 'P2', type: 'overflow', screen: label, w, detail: `${wide.length} texto(s) saindo da tela: ${wide.slice(0, 2).map(e => e.textContent.trim().slice(0, 25)).join(' | ')}` });
    if (label === 'loja sem itens') {
      const g = D.getElementById('catalog-grid');
      if (!g || !g.textContent.trim()) F.push({ sev: 'P2', type: 'empty', screen: label, w, detail: 'vitrine vazia sem mensagem' });
      if (/undefined|NaN|null/.test(D.body.innerText)) F.push({ sev: 'P1', type: 'badtext', screen: label, w, detail: 'undefined/NaN na loja vazia' });
    }
    if (label === '200 itens' && ms > 4000) F.push({ sev: 'P2', type: 'perf', screen: label, w, detail: `vitrine com 200 itens levou ${ms}ms` });
    if (/undefined|NaN|\[object/.test(D.body.innerText)) F.push({ sev: 'P1', type: 'badtext', screen: label, w, detail: 'texto quebrado' });
    ctx.f.remove();
  }
  localStorage.removeItem(key);
  return F.map(f => ({ ...f, niche, persona: 'dados extremos' }));
}

// Link da loja (#brand=): o cliente que abre o link num aparelho limpo tem de falar com o lojista certo.
// O link não leva a chave Pix (decisão da auditoria P2); então o Pix nunca pode sair com a chave da demonstração.
export async function brandLinkCheck(niche = 'padaria') {
  const key = 'vitrine_zap_local_state_v8';
  const owner = await frame(`/?vertical=${niche}&demo=0&own=${Date.now()}`, 390, 844);
  let { W, D } = owner;
  const type = (el, v) => { el.value = v; el.dispatchEvent(new W.Event('input', { bubbles: true })); };
  D.getElementById('open-studio-btn').click(); await wait(300);
  type(D.getElementById('cfg-whatsapp'), '15981112222'); type(D.getElementById('cfg-pix'), 'dono@lojareal.com.br');
  [...D.querySelectorAll('button[type=submit]')].find(b => /salvar marca/i.test(b.textContent)).click(); await wait(400);
  let link = '';
  try { Object.defineProperty(W.navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { link = String(t); } } }); } catch { /* sem clipboard */ }
  const copyBtn = D.getElementById('copy-store-link-btn');
  copyBtn?.click(); await wait(300);
  owner.f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  if (!link) return 'link da loja não encontrado no Estúdio';
  const u = new URL(link);
  const cust = await frame(`/${u.search || '?'}&c=${Date.now()}${u.hash}`, 390, 844);
  W = cust.W; D = cust.D;
  const c = D.querySelector('.card-open-btn'); c.click(); await wait(300);
  D.getElementById('item-modal')?.getAnimations?.().forEach(a => a.finish());
  D.getElementById('modal-add-btn').click(); await wait(300);
  if (!D.getElementById('item-modal').classList.contains('hidden')) D.getElementById('close-item-modal-btn').click();
  D.getElementById('mobile-cart-bar').click(); await wait(300);
  D.getElementById('wizard-next-btn')?.click(); await wait(300);
  D.getElementById('cust-name').value = 'Cliente do link';
  let url = ''; W.open = (x) => { url = String(x); return null; };
  D.getElementById('send-wa-btn').click(); await wait(300);
  const pixBtn = D.getElementById('gen-pix-btn');
  const pixVisible = W.getComputedStyle(pixBtn).display !== 'none';
  let pix = '';
  if (pixVisible) { pixBtn.click(); await wait(300); pix = D.getElementById('pix-code-output').value; }
  cust.f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  const bad = [];
  if (!/wa\.me\/5515981112222\b/.test(url)) bad.push(`pedido do link foi para ${(url.match(/wa\.me\/(\d+)/) || [])[1]}`);
  if (pix && !pix.includes('dono@lojareal.com.br')) bad.push(`Pix do cliente sai com outra chave (${(pix.match(/0114([^]{0,40}?)5204/) || [])[1] || 'demo'})`);
  return bad.length ? bad.join('; ') : 'ok';
}

// Link "registrar na Gestão" (#pedido=) de um pedido enorme: tem de entrar na Gestão, sem ser recusado.
export async function importCheck(niche = 'padaria') {
  const S = await import('/src/store.js?ic=' + Date.now()).catch(() => null);
  const enc = (S && (S.encodeOrderImport || S.default?.encodeOrderImport)) || window.VitrineStore?.encodeOrderImport;
  if (!enc) return 'encodeOrderImport indisponível no navegador';
  const id = 'VZ-IMP-' + Date.now().toString(36).toUpperCase();
  const items = Array.from({ length: 20 }, (_, i) => ({ id: 'it' + i, name: 'Bolo Brigadeiro Belga com Morangos Frescos e Ganache '.repeat(2) + i, qty: 2, variant: 'Recheio Duplo de Ninho com Nutella '.repeat(2), price: 129.9 }));
  const token = enc({ id, createdAt: new Date().toISOString(), customerName: 'Cliente Teste', total: 5196, notes: 'Capricha no embrulho, é presente. '.repeat(6), items });
  const { f, D } = await frame(`/?vertical=${niche}&demo=0&imp=1#pedido=${token}`, 390, 844);
  await until(() => D.getElementById('business-admin') && !D.getElementById('business-admin').hidden, 4000);
  const toast = [...D.querySelectorAll('.toast')].map(t => t.textContent).join(' | ');
  const listed = (D.getElementById('business-admin')?.textContent || '').includes(id);
  f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  if (/inválido/i.test(toast)) return `link de ${token.length} caracteres recusado`;
  return listed || /registrado/i.test(toast) ? 'ok' : `pedido não apareceu na Gestão (${toast || 'sem aviso'})`;
}

// Encomenda/entrega agendada: data passada não pode virar pedido; o aviso aparece no próprio campo.
export async function schedDateCheck(niche = 'padaria') {
  const { f, W, D } = await frame(`/?vertical=${niche}&demo=0&sd=${Date.now()}`, 390, 844);
  D.querySelector('.card-open-btn').click(); await wait(300);
  D.getElementById('item-modal')?.getAnimations?.().forEach(a => a.finish());
  D.getElementById('modal-add-btn').click(); await wait(300);
  if (!D.getElementById('item-modal').classList.contains('hidden')) D.getElementById('close-item-modal-btn').click();
  D.getElementById('mobile-cart-bar').click(); await wait(300);
  D.getElementById('wizard-next-btn')?.click(); await wait(300);
  const sched = D.getElementById('sched-date');
  if (!sched) { f.remove(); return 'sem campo de data'; }
  D.getElementById('cust-name').value = 'Cliente';
  sched.value = '2020-01-01';
  let opened = ''; W.open = (x) => { opened = String(x); return null; };
  D.getElementById('send-wa-btn').click();
  await until(() => sched.getAttribute('aria-invalid') === 'true' || opened, 3000);
  const err = sched.getAttribute('aria-invalid') === 'true' && /a partir de hoje/.test(D.getElementById(sched.getAttribute('aria-describedby') || '_')?.textContent || '');
  const min = sched.min;
  const diag = [...D.querySelectorAll('[aria-invalid="true"]')].map(e => e.id).join(',') + ' | ' + [...D.querySelectorAll('.toast')].map(t => t.textContent).join('/') + ' | pay=' + (D.querySelector('.pay-pill.active')?.dataset.pay || '');
  f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  const bad = [];
  if (opened) bad.push('pedido com data passada foi enviado');
  if (!err) bad.push(`sem aviso no campo de data [${diag}]`);
  if (!min) bad.push('calendário sem data mínima');
  return bad.length ? bad.join('; ') : 'ok';
}

// Dinheiro com troco menor que o total: não envia, avisa no campo; troco válido envia.
export async function changeCheck(niche = 'lanchonete') {
  const { f, W, D } = await frame(`/?vertical=${niche}&demo=0&ch=${Date.now()}`, 390, 844);
  D.querySelector('.card-open-btn').click(); await wait(300);
  D.getElementById('item-modal')?.getAnimations?.().forEach(a => a.finish());
  D.getElementById('modal-add-btn').click(); await wait(300);
  if (!D.getElementById('item-modal').classList.contains('hidden')) D.getElementById('close-item-modal-btn').click();
  D.getElementById('mobile-cart-bar').click(); await wait(300);
  D.getElementById('wizard-next-btn')?.click(); await wait(300);
  D.getElementById('cust-name').value = 'Cliente';
  D.querySelector('.pay-pill[data-pay="Dinheiro"]')?.click(); await wait(200);
  const ch = D.getElementById('cust-change');
  let opened = ''; W.open = (x) => { opened = String(x); return null; };
  ch.value = '1'; D.getElementById('send-wa-btn').click(); await wait(300);
  const blocked = !opened && ch.getAttribute('aria-invalid') === 'true';
  ch.value = 'R$ 5.000,00'; ch.dispatchEvent(new W.Event('input', { bubbles: true }));
  D.getElementById('send-wa-btn').click(); await wait(300);
  const msg = decodeURIComponent((opened.split('text=')[1] || '').replace(/\+/g, ' '));
  f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  const bad = [];
  if (!blocked) bad.push('troco de R$ 1 foi aceito');
  if (!/Troco para:\*? R\$ 5\.000,00/.test(msg)) bad.push('troco válido não chegou na mensagem');
  return bad.length ? bad.join('; ') : 'ok';
}

export async function seq(list) { const out = []; for (const [fn, ...a] of list) out.push(`${fn}(${a}): ${await ({ changeCheck, schedDateCheck, importCheck, worstCase, dialogCheck })[fn](...a)}`); return out; }

// LGPD: lojista apaga os dados de um cliente na aba Clientes; somem nome/telefone/endereço, ficam total e itens.
export async function forgetCustomerCheck(niche = 'petshop') {
  const S = window.VitrineStore || (await import('/src/store.js?fc=' + Date.now()));
  const enc = S.encodeOrderImport || S.default?.encodeOrderImport;
  const mk = (id, name, phone) => enc({ id, createdAt: new Date().toISOString(), storeId: niche, customerName: name, customerPhone: phone, address: 'Rua Secreta, 99', total: 77.5, items: [{ id: 'i', name: 'Ração', qty: 1, price: 77.5 }] });
  for (const [id, n, p] of [['LG-A', 'Ana Privada', '15981112222'], ['LG-B', 'Bruno Fica', '15990000000']]) {
    const { f } = await frame(`/?vertical=${niche}&demo=0&lg=${id}#pedido=${mk(id, n, p)}`, 390, 844);
    await wait(600); f.remove();
  }
  const { f, W, D } = await frame(`/?vertical=${niche}&demo=0&admin=1&aba=customers&lg2=1`, 390, 844);
  await until(() => D.querySelector('[data-action="forget-customer"]'), 4000);
  W.confirm = () => true;
  const btn = [...D.querySelectorAll('[data-action="forget-customer"]')].find(b => /Ana Privada/.test(b.getAttribute('aria-label')));
  if (!btn) { f.remove(); return 'botão Apagar dados não encontrado para o cliente'; }
  btn.click(); await wait(400);
  const listText = D.getElementById('business-admin').textContent;
  const raw = Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap_order_history')).map(k => localStorage.getItem(k)).join('');
  const focusOk = D.getElementById('business-admin').contains(D.activeElement);
  f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  const bad = [];
  if (/Ana Privada/.test(listText)) bad.push('cliente continua na lista');
  if (/Ana Privada|15981112222|Rua Secreta, 99"[^]*LG-A/.test(raw) && /Ana Privada|15981112222/.test(raw)) bad.push('nome/telefone continuam guardados');
  if (!/Bruno Fica/.test(listText)) bad.push('apagou o cliente errado');
  if (!/77\.5/.test(raw)) bad.push('valor da venda sumiu');
  if (!focusOk) bad.push('foco saiu da Gestão');
  return bad.length ? bad.join('; ') : 'ok';
}

// Busca como o cliente digita: nome do 1º produto sem acento, em minúsculas e com as palavras trocadas.
export async function searchCheck(niche = 'petshop') {
  // A busca só aparece em loja com mais de 8 itens (r2): monta uma loja de 12 itens a partir do preset.
  const f0 = await frame(`/?vertical=${niche}&demo=0&sc0=${Date.now()}`, 390, 844);
  const st0 = JSON.parse(f0.W.localStorage.getItem('vitrine_zap_local_state_v8'));
  f0.f.remove();
  st0.items = [...st0.items, ...Array.from({ length: 12 }, (_, i) => ({ ...st0.items[i % st0.items.length], id: 'extra-' + i, name: `Produto extra ${i + 1}` }))];
  localStorage.setItem('vitrine_zap_local_state_v8', JSON.stringify(st0));
  const { f, W, D } = await frame(`/?demo=0&sc=${Date.now()}`, 390, 844);
  const st = JSON.parse(W.localStorage.getItem('vitrine_zap_local_state_v8'));
  const target = (st.items || []).find(i => !i.paused && /[à-úÀ-Ú]/.test(i.name)) || st.items[0];
  const words = target.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[\s-]+/).filter(w => w.length > 2);
  const typed = words.slice(0, 2).reverse().join(' ');
  const input = D.getElementById('search-input');
  input.value = typed; input.dispatchEvent(new W.Event('input', { bubbles: true })); await wait(200);
  const found = [...D.querySelectorAll('.card-open-btn')].some(b => b.textContent.includes(target.name) || (b.getAttribute('aria-label') || '').includes(target.name));
  input.value = 'zzz<b>x'; input.dispatchEvent(new W.Event('input', { bubbles: true })); await wait(200);
  const empty = D.getElementById('catalog-grid').textContent;
  const injected = !!D.querySelector('#catalog-grid b');
  const clear = D.getElementById('clear-search-btn');
  clear?.click(); await wait(200);
  const back = D.querySelectorAll('.card-open-btn').length;
  const focusOk = D.activeElement === input;
  const chain = (() => { const out = []; let e = input; while (e && e !== D.body) { const cs = W.getComputedStyle(e); if (cs.display === 'none' || cs.visibility !== 'visible') out.push((e.id || e.className || e.tagName) + ':' + cs.display + '/' + cs.visibility); e = e.parentElement; } return out.join(' > '); })();
  const diag = `ativo=${D.activeElement?.id || D.activeElement?.className || D.activeElement?.tagName} visivel=${!!input.offsetParent} display=${W.getComputedStyle(input.closest('.sticky-filter-bar') || input).display} size=${D.body.dataset.catalogSize}`;
  f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  const bad = [];
  if (!found) bad.push(`"${typed}" não achou "${target.name}"`);
  if (!/Nada encontrado/.test(empty) || injected) bad.push('vazio sem mensagem ou com HTML injetado');
  if (!clear || !back || !focusOk) bad.push(`Limpar busca: botão=${!!clear} cards=${back} foco=${focusOk}`);
  return bad.length ? bad.join('; ') : 'ok';
}

// "Pedir de novo" na barbearia: não pode reaproveitar o horário da última reserva.
export async function reorderSlotCheck(niche = 'barbearia') {
  const f0 = await frame(`/?vertical=${niche}&demo=0&ro0=${Date.now()}`, 390, 844);
  const st = JSON.parse(f0.W.localStorage.getItem('vitrine_zap_local_state_v8'));
  f0.f.remove();
  const it = st.items.find(i => Array.isArray(i.slots) && i.slots.length) || st.items[0];
  const keys = Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap_last_cart_v1'));
  const saved = [{ id: it.id, name: it.name, price: it.price, qty: 1, cartKey: it.id + '|old', selectedVariant: 'Horário 06:00' }];
  (keys.length ? keys : ['vitrine_zap_last_cart_v1', `vitrine_zap_last_cart_v1_${niche}`]).forEach(k => localStorage.setItem(k, JSON.stringify(saved)));
  const { f, W, D } = await frame(`/?demo=0&ro=${Date.now()}`, 390, 844);
  const btn = D.querySelector('#reorder-banner button');
  if (!btn) { f.remove(); return 'banner Pedir de novo não apareceu'; }
  btn.click(); await wait(400);
  const toast = [...D.querySelectorAll('.toast')].map(t => t.textContent).join(' ');
  D.getElementById('wizard-next-btn')?.click(); await wait(200);
  D.getElementById('cust-name').value = 'Cliente';
  let opened = ''; W.open = (x) => { opened = String(x); return null; };
  D.getElementById('send-wa-btn').click(); await wait(300);
  const msg = decodeURIComponent((opened.split('text=')[1] || '').replace(/\+/g, ' '));
  f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  if (/06:00/.test(msg)) return 'reserva repetida saiu com o horário antigo 06:00';
  if (!/horário/i.test(toast) && !/Horário \d\d:\d\d/.test(msg)) return `sem aviso de horário (${toast})`;
  return 'ok';
}

// Planilha baixada pela Gestão: BOM UTF-8, ";" e vírgula decimal, data local, acentos intactos.
export async function csvCheck(niche = 'padaria') {
  const { f, W, D } = await frame(`/?vertical=${niche}&admin=1&aba=cash&csv=${Date.now()}`, 1366, 768);
  await until(() => D.querySelector('[data-action="export-csv"]'), 4000);
  let blob = null;
  const orig = W.URL.createObjectURL;
  W.URL.createObjectURL = (b) => { blob = b; return orig.call(W.URL, b); };
  W.HTMLAnchorElement.prototype.click = function () {};
  D.querySelector('[data-action="export-csv"]').click(); await wait(200);
  const bytes = blob ? new Uint8Array(await blob.arrayBuffer()) : new Uint8Array();
  const hasBom = bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF;
  const text = blob ? await blob.text() : '';
  f.remove();
  if (!text) return 'nenhum arquivo gerado';
  const lines = text.replace(/^\uFEFF/, '').split('\n');
  const bad = [];
  if (!hasBom) bad.push('sem BOM UTF-8');
  if (!lines[0].startsWith('ID;Data;Cliente;Status')) bad.push('cabeçalho fora do padrão');
  if (lines.length < 2) bad.push('sem pedidos');
  if (lines.slice(1).some(l => !/^[^;]*;\d\d\/\d\d\/\d{4} \d\d:\d\d;/.test(l))) bad.push('data fora do formato local');
  if (lines.slice(1).some(l => !/;\d+,\d\d$/.test(l))) bad.push('total sem vírgula decimal');
  return bad.length ? bad.join('; ') : 'ok';
}

// Lojista personaliza a loja, troca de nicho no Estúdio e volta: a loja dele não pode se perder.
export async function ownerSwitchCheck(niche = 'padaria') {
  const { f, W, D } = await frame(`/?vertical=${niche}&demo=0&os=${Date.now()}`, 390, 844);
  const type = (el, v) => { el.value = v; el.dispatchEvent(new W.Event('input', { bubbles: true })); };
  D.getElementById('open-studio-btn').click(); await wait(300);
  const nameInput = D.getElementById('cfg-name') || D.querySelector('#store-config-form input[type="text"]');
  type(nameInput, 'Loja Real da Ana');
  [...D.querySelectorAll('button[type=submit]')].find(b => /salvar marca/i.test(b.textContent)).click(); await wait(300);
  D.getElementById('cust-name').value = 'Cliente';
  const sel = D.getElementById('niche-switcher');
  sel.value = niche === 'moda' ? 'padaria' : 'moda'; sel.dispatchEvent(new W.Event('change', { bubbles: true })); await wait(800);
  const toastBtn = D.querySelector('.toast-action');
  const toastText = D.querySelector('.toast')?.textContent || '';
  const searchEmpty = D.getElementById('search-input').value === '';
  let restored = false;
  if (toastBtn) {
    toastBtn.click(); await wait(300);
    const st = JSON.parse(W.localStorage.getItem('vitrine_zap_local_state_v8'));
    restored = (st.identity?.name || st.storeName) === 'Loja Real da Ana';
  }
  f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  const bad = [];
  if (!toastBtn) bad.push(`sem "Voltar para minha loja" (${toastText})`);
  if (toastBtn && !restored) bad.push('loja do lojista não voltou');
  if (/Vertical/i.test(toastText)) bad.push('aviso com jargão');
  if (!searchEmpty) bad.push('busca vazou para o outro nicho');
  return bad.length ? bad.join('; ') : 'ok';
}

// F1: lembrete da véspera na Gestão (agenda/produção/entregas).
export async function eveReminderCheck(niche = 'barbearia') {
  const S = window.VitrineStore || (await import('/src/store.js?ev=' + Date.now()));
  const enc = S.encodeOrderImport || S.default?.encodeOrderImport;
  const d = new Date(); d.setDate(d.getDate() + 1);
  const tomorrow = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const variant = niche === 'barbearia' || niche === 'petshop' ? 'Horário 14:00' : '';
  const tok = enc({ id: 'EVE-1', createdAt: new Date().toISOString(), storeId: niche, customerName: 'Ana Lembrete', customerPhone: '15981112222', scheduleDate: tomorrow, scheduleWindow: variant ? '' : '08:00 - 10:00', total: 50, items: [{ id: 'i', name: 'Serviço X', qty: 1, price: 50, variant }] });
  const { f } = await frame(`/?vertical=${niche}&demo=0&ev0=1#pedido=${tok}`, 390, 844); await wait(600); f.remove();
  const tab = niche === 'padaria' ? 'production' : (niche === 'floricultura' ? 'deliveries' : 'agenda');
  const ctx = await frame(`/?vertical=${niche}&demo=0&admin=1&aba=dashboard&ev=1`, 390, 844);
  let { W, D } = ctx;
  await until(() => D.getElementById('business-admin') && !D.getElementById('business-admin').hidden, 4000);
  const alert = /para lembrar de amanhã/.test(D.getElementById('business-admin').textContent);
  ctx.f.remove();
  const c2 = await frame(`/?vertical=${niche}&demo=0&admin=1&aba=${tab}&ev2=1`, 390, 844);
  W = c2.W; D = c2.D;
  await until(() => D.querySelector('[data-action="remind"]'), 4000);
  let opened = ''; W.open = (x) => { opened = String(x); return null; };
  D.querySelector('[data-action="remind"]')?.click(); await wait(300);
  const msg = decodeURIComponent((opened.split('text=')[1] || ''));
  const marked = /✓ Lembrado/.test(D.getElementById('business-admin').textContent);
  const focusIn = D.getElementById('business-admin').contains(D.activeElement);
  c2.f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  const bad = [];
  if (!alert) bad.push('painel sem aviso de lembretes');
  if (!/wa\.me\/5515981112222/.test(opened)) bad.push('lembrete não abriu o WhatsApp da cliente');
  if (!/Oi, Ana! Lembrete/.test(msg) || !/amanhã/.test(msg)) bad.push(`mensagem errada: ${msg.slice(0, 80)}`);
  if (!marked) bad.push('não marcou como lembrado');
  if (!focusIn) bad.push('foco saiu da Gestão');
  return bad.length ? bad.join('; ') : 'ok';
}

// O link da loja precisa levar o catálogo do lojista: nome e preço alterados no Estúdio chegam no aparelho do cliente.
export async function catalogLinkCheck(niche = 'lanchonete') {
  const owner = await frame(`/?vertical=${niche}&demo=0&cl=${Date.now()}`, 390, 844);
  let { W, D } = owner;
  const st = JSON.parse(W.localStorage.getItem('vitrine_zap_local_state_v8'));
  st.items[0] = { ...st.items[0], name: 'Produto Exclusivo da Ana', price: 77.7 };
  // petshop: o preço do card vem do pacote escolhido.
  if (Array.isArray(st.items[0].packOptions)) st.items[0].packOptions = st.items[0].packOptions.map((p, i) => (i === (st.items[0].defaultPackIdx || 0) ? { ...p, price: 77.7 } : p));
  st.ownerEdited = true;
  W.localStorage.setItem('vitrine_zap_local_state_v8', JSON.stringify(st));
  owner.f.remove();
  const o2 = await frame(`/?demo=0&cl2=${Date.now()}`, 390, 844);
  W = o2.W; D = o2.D;
  let link = '';
  try { Object.defineProperty(W.navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { link = String(t); } } }); } catch { /* */ }
  D.getElementById('open-studio-btn').click(); await wait(300);
  D.getElementById('copy-store-link-btn').click(); await wait(400);
  o2.f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  if (!link) return 'link não copiado';
  const u = new URL(link);
  const cust = await frame(`/${u.search || '?'}&c=${Date.now()}${u.hash}`, 390, 844);
  await until(() => cust.D.querySelector('.card-open-btn'), 4000);
  const text = cust.D.getElementById('catalog-grid')?.textContent || '';
  cust.f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  const bad = [];
  if (!text.includes('Produto Exclusivo da Ana')) bad.push('cliente não vê o produto do lojista (vê o catálogo de exemplo)');
  if (!/77,70/.test(text)) bad.push('preço do lojista não chegou');
  // F2: link do produto abre a ficha dele.
  const first = JSON.parse(localStorage.getItem('vitrine_zap_local_state_v8') || 'null');
  const itemLink = link.replace(/#brand=/, '#brand=item=' + encodeURIComponent(st.items[0].id) + '&');
  const c3 = await frame(`/?p3=${Date.now()}${new URL(itemLink).hash}`, 390, 844);
  await until(() => c3.D.getElementById('item-modal') && !c3.D.getElementById('item-modal').classList.contains('hidden'), 4000);
  const title = c3.D.getElementById('modal-item-title')?.textContent || '';
  const share = c3.D.getElementById('share-item-btn');
  let shared = '';
  try { Object.defineProperty(c3.W.navigator, 'share', { configurable: true, value: undefined }); } catch { /* */ }
  try { Object.defineProperty(c3.W.navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { shared = String(t); } } }); } catch { /* */ }
  share?.click(); await wait(300);
  c3.f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  void first;
  if (!title.includes('Produto Exclusivo da Ana')) bad.push(`link do produto não abriu a ficha (abriu: "${title}")`);
  if (!share) bad.push('ficha sem "Enviar este produto"');
  else if (!/item=/.test(shared) || !/cat=/.test(shared)) bad.push('link do produto sem item/catálogo');
  return bad.length ? `${bad.join('; ')} [link ${link.length} caracteres]` : 'ok';
}

// F7: folha de cartões do dia (floricultura) — escapada, só cartões, surpresa sem remetente.
export async function dayCardsCheck() {
  const S = window.VitrineStore || (await import('/src/store.js?dc=' + Date.now()));
  const enc = S.encodeOrderImport || S.default?.encodeOrderImport;
  const d = new Date();
  const todayIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const mk = (id, name, msg, win) => enc({ id, createdAt: new Date().toISOString(), storeId: 'floricultura', customerName: name, customerPhone: '15981112222', scheduleDate: todayIso, scheduleWindow: win, cakeMessage: msg, total: 120, items: [{ id: 'i', name: 'Buquê', qty: 1, price: 120 }] });
  for (const tok of [mk('DC-1', 'Bruno Alves', 'Feliz <b>aniversário</b>, mãe!', '14:00 - 16:00'), mk('DC-2', 'Carla Dias', '[Presente Surpresa - Sem remetente] Pensando em você', '09:00 - 11:00')]) {
    const { f } = await frame(`/?vertical=floricultura&demo=0&dc=${Date.now()}#pedido=${tok}`, 390, 844); await wait(600); f.remove();
  }
  const c = await frame(`/?vertical=floricultura&demo=0&admin=1&aba=deliveries&dc2=${Date.now()}`, 390, 844);
  const { W, D } = c;
  await until(() => D.querySelector('[data-action="print-cards"]'), 4000);
  let snap = null;
  W.print = () => { const h = D.getElementById('print-cards'); snap = { html: h ? h.innerHTML : '', text: h ? h.textContent : '', cls: D.body.classList.contains('printing-receipt'), cards: h ? h.querySelectorAll('.print-card').length : 0, bold: h ? h.querySelectorAll('b').length : 0 }; };
  const label = D.querySelector('[data-action="print-cards"]').textContent;
  D.querySelector('[data-action="print-cards"]').click(); await wait(200);
  await wait(1100);
  const cleaned = !D.body.classList.contains('printing-receipt');
  c.f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  const bad = [];
  if (!snap) return 'não chamou a impressão';
  if (snap.cards !== 2) bad.push(`folha com ${snap.cards} cartões (esperado 2)`);
  if (snap.bold) bad.push('HTML da mensagem foi injetado');
  // o link de pedido já tira < > na borda (v17); aqui basta a mensagem aparecer como texto, sem tag.
  if (!/Feliz .*aniversário.*mãe!/.test(snap.text)) bad.push('mensagem não apareceu como texto');
  if (/Presente Surpresa/.test(snap.text)) bad.push('marcador técnico de surpresa impresso');
  if (/Com carinho, Carla/.test(snap.text)) bad.push('surpresa revelou o remetente');
  if (!/Com carinho, Bruno/.test(snap.text)) bad.push('cartão normal sem assinatura');
  if (snap.text.indexOf('Pensando') > snap.text.indexOf('Feliz')) bad.push('fora da ordem de entrega');
  if (!snap.cls) bad.push('imprimiu o painel inteiro');
  if (!cleaned) bad.push('tela ficou no modo impressão');
  if (!/\(2\)/.test(label)) bad.push(`botão sem contagem: ${label}`);
  return bad.length ? bad.join('; ') : 'ok';
}

// F5: histórico pela placa (oficina) — digitação, foco preservado, anúncio, placa com traço.
export async function plateHistoryCheck() {
  const S = window.VitrineStore || (await import('/src/store.js?ph=' + Date.now()));
  const enc = S.encodeOrderImport || S.default?.encodeOrderImport;
  const mk = (id, plate, svc, daysAgo) => { const d = new Date(Date.now() - daysAgo * 864e5); return enc({ id, createdAt: d.toISOString(), storeId: 'oficina', customerName: 'Rui Prado', customerPhone: '15981112222', vehiclePlate: plate, vehicleModel: 'Onix 1.0 2019', total: 300, items: [{ id: 'i', name: svc, qty: 1, price: 300 }] }); };
  for (const tok of [mk('PH-1', 'FTR-1A23', 'Troca de óleo', 100), mk('PH-2', 'ftr1a23', 'Pastilhas de freio', 10), mk('PH-3', 'GHK2B34', 'Outro carro', 5)]) {
    const { f } = await frame(`/?vertical=oficina&demo=0&ph=${Date.now()}#pedido=${tok}`, 390, 844); await wait(600); f.remove();
  }
  const c = await frame(`/?vertical=oficina&demo=0&admin=1&aba=os&ph2=${Date.now()}`, 360, 780);
  const { W, D } = c;
  await until(() => D.getElementById('biz-plate-search'), 4000);
  const input = D.getElementById('biz-plate-search');
  input.focus();
  for (const ch of 'ftr 1a2') { input.value += ch; input.dispatchEvent(new W.Event('input', { bubbles: true })); }
  await wait(150);
  const partial = D.getElementById('biz-plate-result').textContent;
  input.value += '3'; input.dispatchEvent(new W.Event('input', { bubbles: true })); await wait(150);
  const res = D.getElementById('biz-plate-result');
  const text = res.textContent;
  const focusKept = D.activeElement === input;
  const live = res.getAttribute('aria-live');
  const labelled = !!D.querySelector('label[for="biz-plate-search"]');
  const overflow = D.documentElement.scrollWidth > W.innerWidth + 1;
  input.value = 'ZZZ9Z99'; input.dispatchEvent(new W.Event('input', { bubbles: true })); await wait(100);
  const none = D.getElementById('biz-plate-result').textContent;
  c.f.remove();
  Object.keys(localStorage).filter(k => k.startsWith('vitrine_zap')).forEach(k => localStorage.removeItem(k));
  const bad = [];
  if (!/2 visita/.test(text)) bad.push(`esperava 2 visitas: ${text.slice(0, 80)}`);
  if (text.indexOf('Pastilhas') < 0 || text.indexOf('Pastilhas') > text.indexOf('Troca de óleo')) bad.push('ordem errada (mais recente primeiro)');
  if (/Outro carro/.test(text)) bad.push('misturou outro carro');
  if (!/2 visita/.test(partial)) bad.push('busca parcial não achou');
  if (!focusKept) bad.push('perdeu o foco ao digitar');
  if (live !== 'polite') bad.push('resultado não é anunciado');
  if (!labelled) bad.push('campo sem rótulo');
  if (overflow) bad.push('estoura a largura em 360px');
  if (!/Nenhum serviço para a placa ZZZ9Z99/.test(none)) bad.push('placa desconhecida sem mensagem');
  return bad.length ? bad.join('; ') : 'ok';
}
