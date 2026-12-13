/*
 * VitrineZap v20 — Orçamento por link com aprovação (lógica pura, sem DOM).
 * Estudo de mercado: OficinaTop/Onmotor (oficina), Floranext (eventos), encomendas de bolo.
 * Fluxo: lojista monta -> link #orcamento= vai ao cliente pelo WhatsApp -> cliente desmarca
 * opcionais e toca "Aprovo" -> volta ao lojista um link #aprovacao= que a Gestão reconhece.
 * Tudo que chega por link é não-confiável: lista branca de campos, texto saneado, limites,
 * e o total aprovado é recalculado com os preços guardados no aparelho do lojista.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VitrineQuote = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const QUOTE_SPECS = {
    oficina: { label: 'Orçamento', newLabel: 'Novo orçamento', validityDays: 7, depositPct: 0, approveStatus: 'aprovado', vehicle: true,
      itemHint: 'Ex.: Pastilha de freio dianteira', intro: 'Monte o orçamento, mande o link e o cliente aprova pelo celular, item por item. A aprovação volta pelo WhatsApp e a OS passa sozinha para Aprovado.' },
    padaria: { label: 'Orçamento de encomenda', newLabel: 'Novo orçamento de encomenda', validityDays: 5, depositPct: 50, approveStatus: 'novo', vehicle: false,
      itemHint: 'Ex.: Bolo 3 kg recheio de ninho', intro: 'Bolo de festa, kit festa, salgados: o cliente vê os itens no link, aprova e já recebe o Pix do sinal de 50%. A encomenda aprovada entra na produção.' },
    floricultura: { label: 'Proposta de evento', newLabel: 'Nova proposta de evento', validityDays: 10, depositPct: 50, approveStatus: 'novo', vehicle: false,
      itemHint: 'Ex.: Arranjo de mesa (10 un.)', intro: 'Casamento, formatura, decoração: a noiva vê a proposta no link, tira os opcionais que não quer e aprova com o Pix do sinal de 50%.' },
  };
  const QUOTE_MAX_ITEMS = 20;
  const LINK_MAX = 4000;
  const UNSAFE = /[<>"`]/g;

  const quoteSpec = (vertical) => QUOTE_SPECS[vertical] || null;
  const round2 = (n) => Math.round(Number(n || 0) * 100) / 100;
  const clean = (v, max) => String(v == null ? '' : v).replace(UNSAFE, '').replace(/\s+/g, ' ').trim().slice(0, max);
  const clamp = (n, lo, hi, dflt) => { const x = Number(n); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : dflt; };
  const firstName = (name) => clean(name, 40).split(' ')[0] || '';

  function localIsoDate(dateLike) {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function addDaysIso(iso, days) {
    const [y, m, d] = String(iso).split('-').map(Number);
    const dt = new Date(y, m - 1, d + Number(days || 0));
    return localIsoDate(dt);
  }
  function diffDaysIso(fromIso, toIso) {
    const [a, b] = [fromIso, toIso].map(s => { const [y, m, d] = String(s).split('-').map(Number); return Date.UTC(y, m - 1, d); });
    return Math.round((b - a) / 86400000);
  }
  const brDate = (iso) => { const [, m, d] = String(iso || '').split('-'); return d && m ? `${d}/${m}` : ''; };
  const defaultBrl = (n) => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  function cleanItems(items) {
    return (Array.isArray(items) ? items : [])
      .map(i => ({ name: clean(i && i.name, 80), price: round2(clamp(i && i.price, 0, 1000000, 0)), qty: Math.round(clamp(i && i.qty, 1, 99, 1)), optional: !!(i && i.optional) }))
      .filter(i => i.name)
      .slice(0, QUOTE_MAX_ITEMS);
  }

  // Opcionais só contam se escolhidos; obrigatórios sempre.
  function normalizeSelected(items, selected) {
    const set = new Set((Array.isArray(selected) ? selected : []).map(Number));
    return items.map((it, idx) => idx).filter(idx => items[idx].optional && set.has(idx));
  }
  function quoteTotals(items, selected) {
    const sel = new Set(normalizeSelected(items || [], selected));
    let total = 0; let optionalOff = 0;
    (items || []).forEach((it, idx) => {
      const line = round2(it.price * it.qty);
      if (!it.optional || sel.has(idx)) total += line; else optionalOff += line;
    });
    return { total: round2(total), optionalOff: round2(optionalOff) };
  }
  const chosenItems = (items, selected) => {
    const sel = new Set(normalizeSelected(items, selected));
    return items.filter((it, idx) => !it.optional || sel.has(idx));
  };

  function randomId(len, alphabet) {
    const chars = alphabet || 'abcdefghjkmnpqrstuvwxyz23456789';
    const bytes = new Uint8Array(len);
    const c = (typeof crypto !== 'undefined' && crypto.getRandomValues) ? crypto : null;
    if (c) c.getRandomValues(bytes); else for (let i = 0; i < len; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes, b => chars[b % chars.length]).join('');
  }
  const newQuoteIds = () => ({ id: `ORC-${randomId(4, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789')}`, nonce: randomId(8) });

  function buildQuote(p) {
    const spec = quoteSpec(p.vertical) || QUOTE_SPECS.oficina;
    const createdAt = p.createdAt || new Date().toISOString();
    const validityDays = Math.round(clamp(p.validityDays, 1, 60, spec.validityDays));
    const items = cleanItems(p.items);
    const all = items.map((_, idx) => idx);
    return {
      id: clean(p.id, 24), nonce: clean(p.nonce, 16), vertical: p.vertical, state: 'enviado', createdAt,
      storeName: clean(p.storeName, 60), storeWhatsapp: String(p.storeWhatsapp || '').replace(/\D/g, '').slice(0, 15),
      pixKey: spec.depositPct ? clean(p.pixKey, 77) : '',
      customerName: clean(p.customerName, 60), customerPhone: String(p.customerPhone || '').replace(/\D/g, '').slice(0, 15),
      vehicleModel: spec.vehicle ? clean(p.vehicleModel, 40) : '', vehiclePlate: spec.vehicle ? clean(p.vehiclePlate, 8).toUpperCase() : '',
      eventDate: clean(p.eventDate, 10), sourceOrderId: clean(p.sourceOrderId, 24),
      items, validityDays, validUntil: addDaysIso(localIsoDate(createdAt), validityDays),
      note: clean(p.note, 200), depositPct: spec.depositPct,
      total: quoteTotals(items, all).total,
    };
  }

  function toB64Url(json) {
    let b64;
    if (typeof Buffer !== 'undefined') b64 = Buffer.from(json, 'utf8').toString('base64');
    else { let bin = ''; new TextEncoder().encode(json).forEach(b => { bin += String.fromCharCode(b); }); b64 = btoa(bin); }
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromB64Url(token) {
    let b64 = String(token).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64').toString('utf8');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function parseToken(token) {
    if (!token || typeof token !== 'string' || token.length > LINK_MAX || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
    try { const raw = JSON.parse(fromB64Url(token)); return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null; } catch { return null; }
  }

  // Link do cliente: só o necessário (sem telefone do cliente — minimização LGPD).
  function encodeQuoteLink(q) {
    const compact = { v: 1, i: q.id, n: q.nonce, vt: q.vertical, s: q.storeName, w: q.storeWhatsapp, k: q.pixKey || undefined,
      c: firstName(q.customerName), m: [q.vehicleModel, q.vehiclePlate].filter(Boolean).join(' • ') || undefined, e: q.eventDate || undefined,
      u: q.validUntil, o: q.note || undefined, d: q.depositPct || undefined,
      it: q.items.map(i => [i.name, i.price, i.qty, i.optional ? 1 : 0]) };
    return toB64Url(JSON.stringify(compact));
  }
  function decodeQuoteLink(token) {
    const raw = parseToken(token);
    if (!raw || !raw.i || !raw.n || !Array.isArray(raw.it) || !raw.it.length) return null;
    const items = cleanItems(raw.it.map(a => (Array.isArray(a) ? { name: a[0], price: a[1], qty: a[2], optional: a[3] === 1 } : null)));
    if (!items.length) return null;
    const vertical = QUOTE_SPECS[raw.vt] ? raw.vt : 'oficina';
    const until = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.u || '')) ? raw.u : '';
    return {
      id: clean(raw.i, 24), nonce: clean(raw.n, 16), vertical, storeName: clean(raw.s, 60), storeWhatsapp: String(raw.w || '').replace(/\D/g, '').slice(0, 15),
      pixKey: clean(raw.k, 77), customerFirstName: firstName(raw.c), vehicle: clean(raw.m, 60), eventDate: clean(raw.e, 10),
      validUntil: until, note: clean(raw.o, 200), depositPct: Math.round(clamp(raw.d, 0, 100, 0)), items,
    };
  }

  // Aprovação de volta ao lojista. Leva itens e total só como apoio (aparelho que não tem o orçamento).
  function encodeApproval(linkQuote, selected) {
    const sel = normalizeSelected(linkQuote.items, selected);
    const t = quoteTotals(linkQuote.items, sel);
    return toB64Url(JSON.stringify({ v: 1, i: linkQuote.id, n: linkQuote.nonce, s: sel, c: linkQuote.customerFirstName || undefined,
      vt: linkQuote.vertical, t: t.total, it: chosenItems(linkQuote.items, sel).map(i => [i.name, i.price, i.qty]) }));
  }
  function decodeApproval(token) {
    const raw = parseToken(token);
    if (!raw || !raw.i || !raw.n) return null;
    return {
      id: clean(raw.i, 24), nonce: clean(raw.n, 16), selected: (Array.isArray(raw.s) ? raw.s : []).map(Number).filter(n => Number.isInteger(n) && n >= 0 && n < QUOTE_MAX_ITEMS),
      customerFirstName: firstName(raw.c), vertical: QUOTE_SPECS[raw.vt] ? raw.vt : '', total: round2(clamp(raw.t, 0, 1e7, 0)),
      items: cleanItems((Array.isArray(raw.it) ? raw.it : []).map(a => (Array.isArray(a) ? { name: a[0], price: a[1], qty: a[2] } : null))),
    };
  }

  function applyApproval(quotes, appr, atIso) {
    const list = Array.isArray(quotes) ? quotes : [];
    if (!appr) return { quotes: list, quote: null, result: 'invalid' };
    const q = list.find(x => x.id === appr.id);
    if (!q) return { quotes: list, quote: null, result: 'unknown' };
    if (q.nonce !== appr.nonce) return { quotes: list, quote: q, result: 'bad-code' };
    if (q.state === 'aprovado') return { quotes: list, quote: q, result: 'already' };
    const selected = normalizeSelected(q.items, appr.selected);
    const at = atIso || new Date().toISOString();
    const updated = { ...q, state: 'aprovado', selected, total: quoteTotals(q.items, selected).total, approvedAt: at,
      late: !!q.validUntil && localIsoDate(at) > q.validUntil };
    return { quotes: list.map(x => (x.id === q.id ? updated : x)), quote: updated, result: 'approved' };
  }

  function quoteToOrder(q) {
    const spec = quoteSpec(q.vertical) || QUOTE_SPECS.oficina;
    const items = chosenItems(q.items, q.selected || []).map(i => ({ name: i.name, qty: i.qty, price: i.price }));
    return {
      id: q.id, kind: 'quote', quoteId: q.id, status: spec.approveStatus, createdAt: q.approvedAt || new Date().toISOString(),
      customerName: q.customerName, customerPhone: q.customerPhone, channel: 'WhatsApp', paymentMethod: spec.depositPct ? 'Pix' : 'A combinar',
      items, itemCount: items.reduce((a, i) => a + i.qty, 0), total: quoteTotals(q.items, q.selected || []).total,
      ...(spec.vehicle ? { vehicleModel: q.vehicleModel, vehiclePlate: q.vehiclePlate } : {}),
      ...(q.eventDate ? { scheduleDate: q.eventDate } : {}),
      ...(spec.depositPct === 50 ? { payDeposit50: true } : {}),
      ...(q.note ? { notes: q.note } : {}),
    };
  }

  function quoteSendMessage(q, link, brl = defaultBrl) {
    const t = quoteTotals(q.items, q.items.map((_, i) => i));
    const base = quoteTotals(q.items, []);
    const what = [q.vehicleModel, q.vehiclePlate ? `(${q.vehiclePlate})` : ''].filter(Boolean).join(' ');
    const price = base.total !== t.total ? `de ${brl(base.total)} a ${brl(t.total)} (você escolhe os opcionais)` : brl(t.total);
    return `Olá${firstName(q.customerName) ? ', ' + firstName(q.customerName) : ''}! Segue o orçamento ${q.id}${what ? ' do ' + what : ''}: ${price}. Vale até ${brDate(q.validUntil)}.\n`
      + `Veja os itens e aprove por aqui: ${link}${q.storeName ? `\n${q.storeName}` : ''}`;
  }

  function approvalMessage(linkQuote, selected, adminUrl, brl = defaultBrl) {
    const sel = normalizeSelected(linkQuote.items, selected);
    const t = quoteTotals(linkQuote.items, sel);
    const left = linkQuote.items.filter((it, idx) => it.optional && !sel.includes(idx)).map(i => i.name);
    const dep = depositAmount(linkQuote, sel);
    return `Aprovo o orçamento ${linkQuote.id}${linkQuote.vehicle ? ` (${linkQuote.vehicle})` : ''}. Total: ${brl(t.total)}.`
      + `${left.length ? `\nSem: ${left.join(', ')}` : ''}${dep ? `\nSinal de ${brl(dep)} via Pix.` : ''}`
      + `\nRegistrar na Gestão: ${adminUrl}`;
  }

  function depositAmount(linkQuote, selected) {
    if (!linkQuote || !linkQuote.depositPct) return 0;
    return round2(quoteTotals(linkQuote.items, selected).total * (linkQuote.depositPct / 100));
  }

  function quoteBoard(quotes, todayIso) {
    const list = Array.isArray(quotes) ? quotes : [];
    const waiting = list.filter(q => q.state === 'enviado').map(q => {
      const daysLeft = diffDaysIso(todayIso, q.validUntil);
      return { ...q, daysLeft, expired: daysLeft < 0 };
    }).sort((a, b) => a.daysLeft - b.daysLeft);
    const approved = list.filter(q => q.state === 'aprovado').sort((a, b) => String(b.approvedAt).localeCompare(String(a.approvedAt)));
    const closed = list.filter(q => q.state === 'recusado');
    return { waiting, approved, closed };
  }

  // Mesma regra do link da Gestão (admin-core buildWhatsAppLink): 10–11 dígitos ganham o 55 do país (DDD 55 incluso).
  function waNumber(phone) {
    const d = String(phone || '').replace(/\D/g, '');
    return d.length >= 10 && d.length <= 11 ? `55${d}` : d;
  }
  // O cliente só abre links até LINK_MAX; confere antes de mandar.
  function fitsLink(q) { return encodeQuoteLink(q).length <= LINK_MAX; }
  const quoteKey = (q) => String(q.customerPhone || '').replace(/\D/g, '') || String(q.customerName || '').trim().toLowerCase();
  // Clientes que aparecem nos orçamentos (para "Apagar dados" mesmo sem pedido).
  function quoteCustomers(quotes) {
    const map = new Map();
    (quotes || []).filter(q => !q.anonymized).forEach(q => {
      const key = quoteKey(q);
      if (key && !map.has(key)) map.set(key, { key, name: q.customerName || 'Cliente', phone: String(q.customerPhone || '').replace(/\D/g, '') });
    });
    return Array.from(map.values());
  }

  function anonymizeQuotes(quotes, key) {
    const k = String(key || '').toLowerCase();
    return (quotes || []).map(q => {
      return quoteKey(q) === k ? { ...q, customerName: '', customerPhone: '', vehicleModel: '', vehiclePlate: '', note: '', anonymized: true } : q;
    });
  }

  // Tela do cliente (HTML puro; tudo escapado mesmo após o saneamento da borda).
  const escHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function renderQuoteView(q, selected, deps = {}) {
    const brl = (n) => escHtml((deps.formatBrl || defaultBrl)(n));
    const spec = quoteSpec(q.vertical) || QUOTE_SPECS.oficina;
    const sel = new Set(normalizeSelected(q.items, selected));
    const t = quoteTotals(q.items, [...sel]);
    const dep = depositAmount(q, [...sel]);
    const expired = !!q.validUntil && !!deps.todayIso && deps.todayIso > q.validUntil;
    const rows = q.items.map((it, idx) => {
      const line = brl(round2(it.price * it.qty));
      const label = `${it.qty > 1 ? `${it.qty}× ` : ''}${escHtml(it.name)}`;
      return it.optional
        ? `<li class="qv-item is-optional"><label><input type="checkbox" data-quote-opt="${idx}" ${sel.has(idx) ? 'checked' : ''}> <span>${label} <small class="qv-tag">opcional</small></span></label><strong class="num-tabular">${line}</strong></li>`
        : `<li class="qv-item"><span>${label}</span><strong class="num-tabular">${line}</strong></li>`;
    }).join('');
    return `<header class="qv-head"><p class="qv-store">${escHtml(q.storeName || 'Orçamento')}</p>
      <h2 id="qv-title">${escHtml(spec.label)} ${escHtml(q.id)}</h2>
      ${q.customerFirstName ? `<p>Para ${escHtml(q.customerFirstName)}${q.vehicle ? ` • ${escHtml(q.vehicle)}` : ''}${q.eventDate ? ` • evento em ${escHtml(brDate(q.eventDate))}` : ''}</p>` : ''}
      ${q.validUntil ? `<p class="${expired ? 'qv-expired' : 'qv-muted'}">${expired ? 'Venceu em' : 'Vale até'} ${escHtml(brDate(q.validUntil))}${expired ? ' — confirme os valores com a loja' : ''}</p>` : ''}</header>
      <ul class="qv-items">${rows}</ul>
      ${q.items.some(i => i.optional) ? '<p class="qv-muted">Desmarque os opcionais que não quer: o total muda na hora.</p>' : ''}
      <div class="qv-total"><span>Total</span><strong class="num-tabular" id="qv-total-value">${brl(t.total)}</strong></div>
      ${dep ? `<p class="qv-deposit">Sinal para confirmar: <strong class="num-tabular">${brl(dep)}</strong> (${q.depositPct}%) via Pix</p>` : ''}
      ${q.note ? `<p class="qv-note">${escHtml(q.note)}</p>` : ''}`;
  }

  function buildDemoQuotes(vertical, nowIso) {
    const now = new Date(nowIso || Date.now());
    const daysAgo = (n) => new Date(now.getTime() - n * 86400000).toISOString();
    const demo = {
      oficina: [
        { id: 'ORC-D1', customerName: 'Carla Mendes', customerPhone: '15991112222', vehicleModel: 'Onix 2019', vehiclePlate: 'DEF3C45', createdAt: daysAgo(2),
          items: [{ name: 'Pastilha de freio dianteira', price: 180 }, { name: 'Mão de obra freio', price: 120 }, { name: 'Fluido de freio DOT4', price: 45, qty: 2, optional: true }], note: 'Peças com 3 meses de garantia.' },
        { id: 'ORC-D2', customerName: 'Diego Alves', customerPhone: '15993334444', vehicleModel: 'HB20 2021', vehiclePlate: 'GHK2B34', createdAt: daysAgo(1),
          items: [{ name: 'Troca de óleo 5W30', price: 160 }, { name: 'Filtro de ar', price: 55, optional: true }], approved: [1] },
      ],
      padaria: [
        { id: 'ORC-D1', customerName: 'Juliana Prado', customerPhone: '15995556666', createdAt: daysAgo(1), eventDate: addDaysIso(localIsoDate(now), 9),
          items: [{ name: 'Bolo 3 kg recheio de ninho com morango', price: 260 }, { name: 'Cento de brigadeiro', price: 110 }, { name: 'Topo de bolo personalizado', price: 45, optional: true }] },
      ],
      floricultura: [
        { id: 'ORC-D1', customerName: 'Mariana Lopes', customerPhone: '15997778888', createdAt: daysAgo(3), eventDate: addDaysIso(localIsoDate(now), 30),
          items: [{ name: 'Buquê da noiva (rosas brancas)', price: 380 }, { name: 'Arranjo de mesa', price: 85, qty: 12 }, { name: 'Arco de flores na entrada', price: 1200, optional: true }] },
      ],
    }[vertical] || [];
    return demo.map((d, i) => {
      const q = buildQuote({ ...d, vertical, nonce: `demo${i}abc`, storeName: '' });
      return d.approved ? { ...q, state: 'aprovado', selected: d.approved, total: quoteTotals(q.items, d.approved).total, approvedAt: daysAgo(0) } : q;
    });
  }

  return {
    QUOTE_SPECS, QUOTE_MAX_ITEMS, quoteSpec, quoteTotals, normalizeSelected, chosenItems, newQuoteIds, buildQuote,
    encodeQuoteLink, decodeQuoteLink, encodeApproval, decodeApproval, applyApproval, quoteToOrder,
    quoteSendMessage, approvalMessage, depositAmount, quoteBoard, anonymizeQuotes, waNumber, fitsLink, quoteCustomers, renderQuoteView, buildDemoQuotes,
    localIsoDate, brDate,
  };
}));
