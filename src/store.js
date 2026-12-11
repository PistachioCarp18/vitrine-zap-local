(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VitrineStore = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // v17 AppSec: tudo que vem de link compartilhado (?loja=, ?name=, #brand=) e nao-confiavel.
  // O app renderiza muito via innerHTML/atributos, entao a borda remove os caracteres que
  // abrem tag/atributo. Texto comum de loja (acentos, &, R$, emoji) passa intacto.
  const UNSAFE_MARKUP_CHARS = /[<>"`]/g;
  const SAFE_IMAGE_DATA_URL = /^data:image\/(png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/;

  const RETENTION_DAYS = 180;
  const PII_FIELDS = ['customerPhone', 'address', 'vehiclePlate', 'vehicleModel', 'vehicleSymptom', 'notes', 'petName', 'cakeMessage', 'customer'];

  function sanitizeUntrusted(value, key = '') {
    if (typeof value === 'string') {
      if (key === 'photoDataUrl') return SAFE_IMAGE_DATA_URL.test(value) ? value : '';
      return value.replace(UNSAFE_MARKUP_CHARS, '');
    }
    if (Array.isArray(value)) return value.map(v => sanitizeUntrusted(v, key));
    if (value && typeof value === 'object') {
      const out = {};
      Object.keys(value).forEach(k => {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
        out[k] = sanitizeUntrusted(value[k], k);
      });
      return out;
    }
    return value;
  }

  // "Repetir pedido": o carrinho salvo e so uma intencao. Preco, extras e disponibilidade vem do
  // catalogo atual (o lojista pode ter mudado preco ou pausado o item desde entao).
  function reconcileCart(savedItems, catalogItems) {
    const byId = new Map((catalogItems || []).map(i => [i.id, i]));
    const items = [];
    const dropped = [];
    let repriced = 0;
    let needsSlot = false;
    (Array.isArray(savedItems) ? savedItems : []).forEach(saved => {
      const current = byId.get(saved && saved.id);
      if (!current || current.paused) { dropped.push((saved && saved.name) || '?'); return; }
      // v19 r22: horário de agenda não se repete (o cliente escolhe um novo); tamanho que saiu do produto não volta.
      let variant = String(saved.selectedVariant || '');
      if (/^Horário /.test(variant)) { variant = ''; needsSlot = true; }
      const size = (variant.match(/Tam\. ([^•]+)/) || [])[1];
      if (size && Array.isArray(current.sizes) && current.sizes.length && !current.sizes.includes(size.trim())) {
        dropped.push(`${saved.name || current.name} (Tam. ${size.trim()})`); return;
      }
      let price = Number(current.price || 0);
      if (saved.selectedPack) {
        const pack = (current.packOptions || []).find(p => p.label === saved.selectedPack);
        if (!pack) { dropped.push(saved.name || current.name); return; }
        price = Number(pack.price || 0);
      }
      const extrasById = new Map((current.extras || []).map(e => [e.id, e]));
      const selectedExtras = (saved.selectedExtras || []).map(e => extrasById.get(e.id)).filter(Boolean).map(e => ({ ...e }));
      const oldExtras = (saved.selectedExtras || []).reduce((s, e) => s + Number(e.price || 0), 0);
      const newExtras = selectedExtras.reduce((s, e) => s + Number(e.price || 0), 0);
      if (price !== Number(saved.price || 0) || oldExtras !== newExtras) repriced += 1;
      const qty = Math.min(99, Math.max(1, Math.floor(Number(saved.qty) || 1)));
      items.push({ ...current, cartKey: saved.cartKey, qty, selectedPack: saved.selectedPack || '', selectedVariant: variant, itemNote: saved.itemNote || '', selectedExtras, price });
    });
    return { items, dropped, repriced, needsSlot };
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function localIsoDate(dateLike) {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function encodeStoreConfig(state) {
    const compact = {
      id: state.id || 'custom',
      domainMode: state.domainMode || 'food-delivery',
      brandArchetype: state.brandArchetype || 'high-energy-food',
      layoutMode: state.layoutMode || 'food-list',
      storeName: state.storeName || '',
      neighborhood: state.neighborhood || '',
      tagline: state.tagline || '',
      whatsapp: state.whatsapp || '',
      pixKey: state.pixKey || '',
      deliveryFee: Number(state.deliveryFee || 0),
      freeDeliveryThreshold: Number(state.freeDeliveryThreshold || 0),
      primaryColor: state.primaryColor || '#EA1D2C',
      logoInitials: state.logoInitials || '',
      openHour: state.openHour || '08:00',
      closeHour: state.closeHour || '22:00',
      mode: state.mode || 'pedido',
      coupons: (state.coupons || []).slice(0, 5),
      items: (state.items || []).slice(0, 30).map(i => ({
        id: i.id,
        category: i.category,
        name: i.name,
        description: i.description || '',
        price: Number(i.price || 0),
        badge: i.badge || '',
        prepTime: i.prepTime || '',
        sku: i.sku || '',
        paused: Boolean(i.paused),
      })),
    };
    const json = JSON.stringify(compact);
    let b64;
    if (typeof Buffer !== 'undefined') {
      b64 = Buffer.from(json, 'utf8').toString('base64');
    } else {
      const bytes = new TextEncoder().encode(json);
      let bin = '';
      bytes.forEach(b => { bin += String.fromCharCode(b); });
      b64 = btoa(bin);
    }
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function toBase64Url(json) {
    let b64;
    if (typeof Buffer !== 'undefined') {
      b64 = Buffer.from(json, 'utf8').toString('base64');
    } else {
      const bytes = new TextEncoder().encode(json);
      let bin = '';
      bytes.forEach(b => { bin += String.fromCharCode(b); });
      b64 = btoa(bin);
    }
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(token) {
    let b64 = String(token).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64').toString('utf8');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  // v19 r28: o catálogo do lojista viaja no link da loja (#brand=...&cat=...). Sem fotos (pesadas) e sem
  // contato de exemplo. Tudo que volta do link é não-confiável: campos em lista branca, texto saneado,
  // preços limitados e quantidade de itens limitada.
  const CATALOG_ITEM_FIELDS = ['id', 'category', 'name', 'description', 'price', 'badge', 'prepTime', 'sku', 'paused',
    'variants', 'variantLabel', 'extras', 'slots', 'barber', 'sizes', 'colorTag', 'yieldLabel', 'partsPrice',
    'laborPrice', 'warranty', 'cycleLabel', 'packOptions', 'defaultPackIdx'];
  const CATALOG_MAX_ITEMS = 60;
  const CATALOG_MAX_TOKEN = 60000;
  const MONEY_FIELDS = ['price', 'partsPrice', 'laborPrice'];
  function clampMoney(v) {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(100000, Math.round(n * 100) / 100);
  }
  function cleanCatalogValue(value, key) {
    if (MONEY_FIELDS.includes(key)) return clampMoney(value);
    if (typeof value === 'string') return value.slice(0, key === 'description' ? 160 : 120);
    if (typeof value === 'number' || typeof value === 'boolean') return value;
    if (Array.isArray(value)) {
      return value.slice(0, 24).map(v => (v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v).slice(0, 8).map(([k, x]) => [k, cleanCatalogValue(x, k)]))
        : cleanCatalogValue(v, ''))).filter(v => v !== undefined);
    }
    return undefined;
  }
  function pickCatalogItem(item) {
    const out = {};
    CATALOG_ITEM_FIELDS.forEach(k => {
      if (item[k] === undefined || item[k] === null || item[k] === '') return;
      const v = cleanCatalogValue(item[k], k);
      if (v !== undefined) out[k] = v;
    });
    if (out.paused !== undefined) out.paused = Boolean(out.paused);
    if (out.defaultPackIdx !== undefined) out.defaultPackIdx = Math.max(0, Math.floor(Number(out.defaultPackIdx) || 0));
    return out;
  }
  function encodeCatalogPayload(state, preset = {}) {
    const out = { items: (state.items || []).slice(0, CATALOG_MAX_ITEMS).map(pickCatalogItem) };
    ['deliveryFee', 'freeDeliveryThreshold'].forEach(k => { if (state[k] !== undefined) out[k] = clampMoney(state[k]); });
    ['openHour', 'closeHour', 'tagline', 'neighborhood'].forEach(k => { if (state[k]) out[k] = String(state[k]).slice(0, 80); });
    if (state.pixKey && state.pixKey !== preset.pixKey) out.pixKey = String(state.pixKey).slice(0, 77);
    if (Array.isArray(state.enabledMechanics)) out.mech = state.enabledMechanics.filter(x => /^[a-z0-9-]{1,40}$/.test(x)).slice(0, 30);
    if (Array.isArray(state.coupons)) out.coupons = state.coupons.slice(0, 5);
    return toBase64Url(JSON.stringify(out));
  }
  function decodeCatalogPayload(token) {
    if (!token || typeof token !== 'string' || token.length > CATALOG_MAX_TOKEN) return null;
    try {
      const parsed = sanitizeUntrusted(JSON.parse(fromBase64Url(token)));
      if (!parsed || !Array.isArray(parsed.items)) return null;
      const out = {
        items: parsed.items.slice(0, CATALOG_MAX_ITEMS)
          .filter(i => i && typeof i === 'object' && i.id && i.name)
          .map(pickCatalogItem)
          .map(i => ({ ...i, id: String(i.id).slice(0, 40), name: String(i.name).slice(0, 80), price: clampMoney(i.price) })),
      };
      ['deliveryFee', 'freeDeliveryThreshold'].forEach(k => { if (parsed[k] !== undefined) out[k] = clampMoney(parsed[k]); });
      ['openHour', 'closeHour'].forEach(k => { if (/^\d{2}:\d{2}$/.test(String(parsed[k] || ''))) out[k] = parsed[k]; });
      ['tagline', 'neighborhood'].forEach(k => { if (typeof parsed[k] === 'string') out[k] = parsed[k].slice(0, 80); });
      if (typeof parsed.pixKey === 'string' && parsed.pixKey.trim()) out.pixKey = parsed.pixKey.trim().slice(0, 77);
      if (Array.isArray(parsed.mech)) out.mech = parsed.mech.filter(x => typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x)).slice(0, 30);
      if (Array.isArray(parsed.coupons)) {
        out.coupons = parsed.coupons.slice(0, 5).filter(c => c && typeof c.code === 'string')
          .map(c => ({ code: c.code.slice(0, 20).toUpperCase(), type: c.type === 'fixed' ? 'fixed' : 'percent',
            value: c.type === 'fixed' ? Math.min(clampMoney(c.value), 500) : Math.min(clampMoney(c.value), 50) }));
      }
      return out;
    } catch {
      return null;
    }
  }
  function applyCatalogPayload(state, catalog) {
    if (!catalog || !Array.isArray(catalog.items)) return state;
    const art = new Map((state.items || []).map(i => [i.id, i]));
    const items = catalog.items.map(i => {
      const base = art.get(i.id) || {};
      const keep = {};
      Object.keys(base).forEach(k => { if (!CATALOG_ITEM_FIELDS.includes(k) && k !== 'photoDataUrl') keep[k] = base[k]; });
      return { ...keep, ...i };
    });
    const out = { ...state, items };
    ['deliveryFee', 'freeDeliveryThreshold', 'openHour', 'closeHour', 'tagline', 'neighborhood', 'coupons'].forEach(k => {
      if (catalog[k] !== undefined) out[k] = catalog[k];
    });
    if (catalog.mech) out.enabledMechanics = catalog.mech;
    out.pixKey = catalog.pixKey || '';
    return out;
  }

  // v18: pedido compacto para o link "registrar na Gestao" enviado ao lojista pelo WhatsApp.
  const ORDER_IMPORT_FIELDS = ['id', 'storeId', 'createdAt', 'customerName', 'customerPhone', 'paymentMethod',
    'deliveryMode', 'address', 'itemCount', 'total', 'scheduleDate', 'scheduleWindow', 'cakeMessage',
    'payDeposit50', 'petName', 'petSize', 'petRemindDays', 'vehicleModel', 'vehiclePlate', 'vehicleSymptom', 'notes', 'afterHours', 'opensAt'];

  // v19 r13: o link "registrar na Gestão" precisa caber no limite que a Gestão aceita (decodeOrderImport).
  // Encolhe em etapas — textos longos primeiro, depois itens — e guarda a contagem real em itemCount.
  const ORDER_IMPORT_MAX = 3800;
  function encodeOrderImport(order) {
    const allItems = order.items || [];
    const steps = [
      { text: 160, name: 80, variant: 60, items: 15 },
      { text: 80, name: 48, variant: 32, items: 15 },
      { text: 48, name: 32, variant: 20, items: 12 },
      { text: 32, name: 24, variant: 0, items: 8 },
      { text: 24, name: 20, variant: 0, items: 4 },
    ];
    let token = '';
    for (const st of steps) {
      const compact = {};
      ORDER_IMPORT_FIELDS.forEach(k => {
        const v = order[k];
        if (v !== undefined && v !== '' && v !== null && v !== false) compact[k] = typeof v === 'string' ? v.slice(0, k === 'id' ? 24 : st.text) : v;
      });
      compact.itemCount = Number(order.itemCount) || allItems.reduce((a, i) => a + Number(i.qty || 1), 0);
      compact.items = allItems.slice(0, st.items).map(i => ({
        id: String(i.id || '').slice(0, 40), name: String(i.name || '').slice(0, st.name), qty: Number(i.qty || 1),
        ...(i.variant && st.variant ? { variant: String(i.variant).slice(0, st.variant) } : {}), price: Number(i.price || 0),
      }));
      token = toBase64Url(JSON.stringify(compact));
      if (token.length <= ORDER_IMPORT_MAX) return token;
    }
    return token;
  }

  function decodeOrderImport(token) {
    if (!token || typeof token !== 'string' || token.length > 4000 || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
    try {
      const raw = JSON.parse(fromBase64Url(token));
      if (!raw || typeof raw !== 'object' || !raw.id || !Array.isArray(raw.items) || !raw.items.length) return null;
      const out = {};
      ORDER_IMPORT_FIELDS.forEach(k => { if (raw[k] !== undefined) out[k] = raw[k]; });
      out.total = Number(out.total) || 0;
      out.itemCount = Number(out.itemCount) || raw.items.length;
      out.items = raw.items.slice(0, 15).map(i => ({ id: String(i.id || ''), name: String(i.name || ''), qty: Math.max(1, Number(i.qty) || 1), variant: String(i.variant || ''), price: Number(i.price) || 0 }));
      const clean = sanitizeUntrusted(out);
      clean.id = String(clean.id).slice(0, 24);
      clean.status = 'novo';
      clean.imported = true;
      clean.channel = 'WhatsApp';
      return clean;
    } catch {
      return null;
    }
  }

  function decodeStoreConfig(token) {
    if (!token || typeof token !== 'string') return null;
    try {
      let b64 = token.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      let json;
      if (typeof Buffer !== 'undefined') {
        json = Buffer.from(b64, 'base64').toString('utf8');
      } else {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
        json = new TextDecoder().decode(bytes);
      }
      const parsed = sanitizeUntrusted(JSON.parse(json));
      if (!parsed || !parsed.storeName || !Array.isArray(parsed.items)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function parseBrandUrlParams(searchString) {
    const raw = String(searchString || '').trim();
    if (!raw) return null;
    const params = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw);
    const hasMagic = ['name', 'phone', 'pix', 'color', 'archetype', 'niche', 'tagline'].some(k => params.has(k));
    if (!hasMagic) return null;

    const cleanHex = (val) => (/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(val || '').trim())
      ? (val.trim().startsWith('#') ? val.trim() : `#${val.trim()}`)
      : undefined);

    const out = {};
    if (params.get('niche')) out.id = params.get('niche').trim().slice(0, 32);
    if (params.get('name')) out.storeName = params.get('name').trim().slice(0, 80);
    if (params.get('phone')) out.whatsapp = params.get('phone').replace(/\D/g, '').slice(0, 15);
    if (params.get('pix')) out.pixKey = params.get('pix').trim().slice(0, 80);
    if (params.get('color')) {
      const hex = cleanHex(params.get('color'));
      if (hex) out.primaryColor = hex;
    }
    if (params.get('archetype')) {
      const allowed = [
        'high-energy-food', 'artisanal-warm', 'playful-soft', 'industrial-precision',
        'barber-atelier', 'fashion-editorial', 'botanical-warm',
      ];
      const arch = params.get('archetype').trim();
      if (allowed.includes(arch)) out.brandArchetype = arch;
    }
    if (params.get('tagline')) out.tagline = params.get('tagline').trim().slice(0, 140);
    return sanitizeUntrusted(out);
  }

  // Celula CSV segura: aspas escapadas e prefixo ' em =,+,-,@ (CSV/Formula Injection no Excel/Sheets).
  function csvCell(value) {
    let s = String(value === null || value === undefined ? '' : value);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  }

  // v19 r23: planilha no padrão do Excel/Google Planilhas em português — separador ";", decimal com vírgula,
  // data/hora local legível, status e o que foi vendido. O BOM UTF-8 é posto no download (admin-ui).
  function csvLocalDateTime(iso) {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return '';
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function exportOrdersCsv(orders, options = {}) {
    const label = typeof options.statusLabel === 'function'
      ? options.statusLabel
      : (s) => { const t = String(s || ''); return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; };
    const header = 'ID;Data;Cliente;Status;Canal;Pagamento;Produtos;Itens;Total';
    const rows = (orders || []).map(o => [
      o.id || '',
      csvLocalDateTime(o.createdAt),
      csvCell(o.customerName),
      csvCell(label(o.status)),
      csvCell(o.channel),
      csvCell(o.paymentMethod),
      csvCell((o.items || []).map(i => `${Number(i.qty || 1)}× ${i.name || ''}${i.variant ? ` (${i.variant})` : ''}`).join(' | ')),
      Number(o.itemCount || (o.items || []).reduce((a, i) => a + Number(i.qty || 1), 0) || 0),
      Number(o.total || 0).toFixed(2).replace('.', ','),
    ].join(';'));
    return [header, ...rows].join('\n');
  }

  function createStore(storageAdapter, keys = {}) {
    const stateKey = keys.stateKey || 'vitrine_zap_local_state_v8';
    const historyKey = keys.historyKey || 'vitrine_zap_order_history_v1';
    const customerKey = keys.customerKey || 'vitrine_zap_customer_profile_v1';
    const lastOrderKey = keys.lastOrderKey || 'vitrine_zap_last_cart_v1';
    const adminKeyPrefix = keys.adminKeyPrefix || 'vitrine_zap_admin_v1_';

    // v19 r24: backup da loja do lojista antes de qualquer troca (nicho, link de outra loja).
    const ownerBackupKey = keys.ownerBackupKey || 'vitrine_zap_owner_backup_v1';
    function protectOwnerState() {
      try {
        const raw = storageAdapter.getItem(stateKey);
        const cur = raw ? JSON.parse(raw) : null;
        if (!cur || !cur.ownerEdited) return false;
        storageAdapter.setItem(ownerBackupKey, JSON.stringify(cur));
        return true;
      } catch { return false; }
    }
    function loadOwnerBackup() {
      try {
        const raw = storageAdapter.getItem(ownerBackupKey);
        return raw ? sanitizeUntrusted(JSON.parse(raw)) : null;
      } catch { return null; }
    }
    function restoreOwnerBackup() {
      const b = loadOwnerBackup();
      if (!b) return false;
      storageAdapter.setItem(stateKey, JSON.stringify(b));
      if (storageAdapter.removeItem) storageAdapter.removeItem(ownerBackupKey); else storageAdapter.setItem(ownerBackupKey, '');
      return true;
    }

    function loadState(fallbackPreset) {
      try {
        const raw = storageAdapter.getItem(stateKey);
        // Estado salvo pode vir de versoes antigas ou de backup importado: tratar como nao-confiavel.
        if (raw) return sanitizeUntrusted(JSON.parse(raw));
      } catch { /* fallback */ }
      return JSON.parse(JSON.stringify(fallbackPreset));
    }

    function saveState(state) {
      storageAdapter.setItem(stateKey, JSON.stringify(state));
    }

    function loadCustomerProfile() {
      try {
        const raw = storageAdapter.getItem(customerKey);
        return raw ? sanitizeUntrusted(JSON.parse(raw)) : { name: '', phone: '', address: '', petName: '', petSize: 'Médio' };
      } catch {
        return { name: '', phone: '', address: '', petName: '', petSize: 'Médio' };
      }
    }

    function saveCustomerProfile(profile) {
      storageAdapter.setItem(customerKey, JSON.stringify(sanitizeUntrusted(profile)));
    }

    // Carrinho salvo por loja: sem storeId usa a chave antiga (compatibilidade).
    const lastCartKey = (storeId) => (storeId ? `${lastOrderKey}_${storeId}` : lastOrderKey);

    function saveLastCart(items, storeId) {
      storageAdapter.setItem(lastCartKey(storeId), JSON.stringify(items || []));
    }

    function loadLastCart(storeId) {
      try {
        const raw = storageAdapter.getItem(lastCartKey(storeId));
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? sanitizeUntrusted(parsed) : [];
      } catch {
        return [];
      }
    }

    function getLastOrder(storeId) {
      return { items: loadLastCart(storeId), record: loadHistory(storeId ? { storeId } : {})[0] || null };
    }

    function loadAllHistory() {
      try {
        const raw = storageAdapter.getItem(historyKey);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch { return []; }
    }

    // opts.storeId filtra os pedidos de uma loja/nicho (pedidos antigos sem storeId aparecem em todas).
    function loadHistory(opts = {}) {
      const all = loadAllHistory();
      if (!opts.storeId) return all;
      return all.filter(o => !o.storeId || o.storeId === opts.storeId);
    }

    let idSeq = 0;
    function nextOrderId() {
      idSeq = (idSeq + 1) % 1000;
      return 'VZ-' + Date.now().toString(36).toUpperCase().slice(-5) + String(idSeq).padStart(3, '0');
    }

    function recordOrder(entry) {
      const list = loadAllHistory();
      const record = {
        id: nextOrderId(),
        createdAt: new Date().toISOString(),
        ...entry,
      };
      const updated = [record, ...list].slice(0, 300);
      storageAdapter.setItem(historyKey, JSON.stringify(updated));
      return record;
    }

    function updateOrder(orderId, patch) {
      const list = loadAllHistory();
      let found = null;
      const updated = list.map(o => {
        if (o.id !== orderId) return o;
        found = { ...o, ...patch, updatedAt: new Date().toISOString() };
        return found;
      });
      if (found) storageAdapter.setItem(historyKey, JSON.stringify(updated));
      return found;
    }

    // Dados da Area Admin (estoque, agenda, OS, caixa...) isolados por loja/nicho.
    function loadAdminData(storeId) {
      try {
        const raw = storageAdapter.getItem(`${adminKeyPrefix}${storeId || 'default'}`);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch { return {}; }
    }

    function saveAdminData(storeId, data) {
      storageAdapter.setItem(`${adminKeyPrefix}${storeId || 'default'}`, JSON.stringify(data || {}));
    }

    // Importa pedido recebido por link; idempotente pelo id (o lojista pode tocar no link mais de uma vez).
    // opts.storeId = loja configurada no aparelho do lojista (o link nao carrega a loja do cliente).
    function importOrder(order, opts = {}) {
      const list = loadAllHistory();
      const existing = list.find(o => o.id === order.id);
      if (existing) return { created: false, order: existing };
      const record = { createdAt: new Date().toISOString(), ...order };
      if (opts.storeId) {
        record.sourceStoreId = order.storeId || '';
        record.storeId = opts.storeId;
      }
      storageAdapter.setItem(historyKey, JSON.stringify([record, ...list].slice(0, 300)));
      return { created: true, order: record };
    }

    // LGPD (minimizacao/retencao): apos RETENTION_DAYS o pedido mantem valores e itens para os
    // relatorios, mas perde o que identifica a pessoa. Roda ao abrir o app; idempotente.
    function applyRetention(now = Date.now()) {
      const cutoff = now - RETENTION_DAYS * 86400000;
      let changed = 0;
      const list = loadAllHistory().map(o => {
        if (o.anonymized || !o.createdAt || new Date(o.createdAt).getTime() >= cutoff) return o;
        changed += 1;
        const out = { ...o, anonymized: true };
        PII_FIELDS.forEach(k => { delete out[k]; });
        out.customerName = o.customerName ? `${String(o.customerName).trim().charAt(0).toUpperCase()}.` : '';
        if (Array.isArray(o.items)) out.items = o.items.map(i => ({ ...i, note: '' }));
        return out;
      });
      if (changed) storageAdapter.setItem(historyKey, JSON.stringify(list));
      return changed;
    }

    // Botao "Apagar meus dados" do cliente: remove perfil, ultimo carrinho e os pedidos feitos
    // neste aparelho. Pedidos importados pelo lojista (imported: true) sao dados da loja e ficam.
    function forgetCustomerData() {
      storageAdapter.setItem(historyKey, JSON.stringify(loadAllHistory().filter(o => o.imported)));
      const cartKeys = [lastOrderKey];
      if (typeof storageAdapter.length === 'number' && storageAdapter.key) {
        for (let i = 0; i < storageAdapter.length; i += 1) {
          const k = storageAdapter.key(i);
          if (k && k.startsWith(`${lastOrderKey}_`)) cartKeys.push(k);
        }
      }
      [customerKey, ...cartKeys].forEach(k => {
        if (storageAdapter.removeItem) storageAdapter.removeItem(k);
        else storageAdapter.setItem(k, '');
      });
    }

    function clearHistory() {
      storageAdapter.setItem(historyKey, JSON.stringify([]));
    }

    function getDailySummary(isoDatePrefix, opts = {}) {
      const prefix = isoDatePrefix || localIsoDate(new Date());
      const todays = loadHistory(opts).filter(o => localIsoDate(o.createdAt) === prefix && o.status !== 'cancelado');
      const totalRevenue = todays.reduce((acc, o) => acc + Number(o.total || 0), 0);
      const avgTicket = todays.length ? totalRevenue / todays.length : 0;
      return {
        count: todays.length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        avgTicket: Number(avgTicket.toFixed(2)),
        orders: todays,
      };
    }

    return {
      loadState,
      saveState,
      protectOwnerState,
      loadOwnerBackup,
      restoreOwnerBackup,
      loadCustomerProfile,
      saveCustomerProfile,
      saveLastCart,
      loadLastCart,
      getLastOrder,
      loadHistory,
      recordOrder,
      importOrder,
      updateOrder,
      clearHistory,
      applyRetention,
      forgetCustomerData,
      getDailySummary,
      loadAdminData,
      saveAdminData,
    };
  }

  return {
    createStore,
    encodeStoreConfig,
    CATALOG_MAX_ITEMS,
    encodeCatalogPayload,
    decodeCatalogPayload,
    applyCatalogPayload,
    decodeStoreConfig,
    parseBrandUrlParams,
    exportOrdersCsv,
    escapeHtml,
    sanitizeUntrusted,
    reconcileCart,
    encodeOrderImport,
    decodeOrderImport,
    localIsoDate,
  };
}));
