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

  // v18: pedido compacto para o link "registrar na Gestao" enviado ao lojista pelo WhatsApp.
  const ORDER_IMPORT_FIELDS = ['id', 'storeId', 'createdAt', 'customerName', 'customerPhone', 'paymentMethod',
    'deliveryMode', 'address', 'itemCount', 'total', 'scheduleDate', 'scheduleWindow', 'cakeMessage',
    'payDeposit50', 'petName', 'petSize', 'petRemindDays', 'vehicleModel', 'vehiclePlate', 'vehicleSymptom', 'notes'];

  function encodeOrderImport(order) {
    const compact = {};
    ORDER_IMPORT_FIELDS.forEach(k => {
      const v = order[k];
      if (v !== undefined && v !== '' && v !== null && v !== false) compact[k] = typeof v === 'string' ? v.slice(0, 160) : v;
    });
    compact.items = (order.items || []).slice(0, 15).map(i => ({
      id: i.id, name: String(i.name || '').slice(0, 80), qty: Number(i.qty || 1),
      ...(i.variant ? { variant: String(i.variant).slice(0, 60) } : {}), price: Number(i.price || 0),
    }));
    return toBase64Url(JSON.stringify(compact));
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

  function exportOrdersCsv(orders) {
    const header = 'ID,Data,Cliente,Canal,Pagamento,Itens,Total';
    const rows = (orders || []).map(o => [
      o.id || '',
      o.createdAt || '',
      csvCell(o.customerName),
      csvCell(o.channel),
      csvCell(o.paymentMethod),
      Number(o.itemCount || 0),
      Number(o.total || 0).toFixed(2),
    ].join(','));
    return [header, ...rows].join('\n');
  }

  function createStore(storageAdapter, keys = {}) {
    const stateKey = keys.stateKey || 'vitrine_zap_local_state_v8';
    const historyKey = keys.historyKey || 'vitrine_zap_order_history_v1';
    const customerKey = keys.customerKey || 'vitrine_zap_customer_profile_v1';
    const lastOrderKey = keys.lastOrderKey || 'vitrine_zap_last_cart_v1';
    const adminKeyPrefix = keys.adminKeyPrefix || 'vitrine_zap_admin_v1_';

    function loadState(fallbackPreset) {
      try {
        const raw = storageAdapter.getItem(stateKey);
        if (raw) return JSON.parse(raw);
      } catch { /* fallback */ }
      return JSON.parse(JSON.stringify(fallbackPreset));
    }

    function saveState(state) {
      storageAdapter.setItem(stateKey, JSON.stringify(state));
    }

    function loadCustomerProfile() {
      try {
        const raw = storageAdapter.getItem(customerKey);
        return raw ? JSON.parse(raw) : { name: '', phone: '', address: '', petName: '', petSize: 'Médio' };
      } catch {
        return { name: '', phone: '', address: '', petName: '', petSize: 'Médio' };
      }
    }

    function saveCustomerProfile(profile) {
      storageAdapter.setItem(customerKey, JSON.stringify(profile));
    }

    function saveLastCart(items) {
      storageAdapter.setItem(lastOrderKey, JSON.stringify(items || []));
    }

    function loadLastCart() {
      try {
        const raw = storageAdapter.getItem(lastOrderKey);
        return raw ? JSON.parse(raw) : [];
      } catch {
        return [];
      }
    }

    function getLastOrder() {
      return { items: loadLastCart(), record: loadHistory()[0] || null };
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
    function importOrder(order) {
      const list = loadAllHistory();
      const existing = list.find(o => o.id === order.id);
      if (existing) return { created: false, order: existing };
      const record = { createdAt: new Date().toISOString(), ...order };
      storageAdapter.setItem(historyKey, JSON.stringify([record, ...list].slice(0, 300)));
      return { created: true, order: record };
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
      getDailySummary,
      loadAdminData,
      saveAdminData,
    };
  }

  return {
    createStore,
    encodeStoreConfig,
    decodeStoreConfig,
    parseBrandUrlParams,
    exportOrdersCsv,
    escapeHtml,
    sanitizeUntrusted,
    encodeOrderImport,
    decodeOrderImport,
    localIsoDate,
  };
}));
