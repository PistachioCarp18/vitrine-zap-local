/*
 * VitrineZap v20 — Foto via Web Share (pet pronto, arranjo pronto, entrada do veículo, entrega).
 * O wa.me só leva texto; a foto vai pelo menu de compartilhar do celular (navigator.share com arquivo).
 * As fotos ficam só neste aparelho (IndexedDB), comprimidas, e somem com o cliente apagado ou após 90 dias.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VitrinePhotos = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const first = (name) => String(name || '').trim().split(/\s+/)[0] || '';
  const hi = (o) => (first(o.customerName) ? `Oi, ${first(o.customerName)}! ` : 'Oi! ');
  const pad = (n) => String(n).padStart(2, '0');
  const hhmm = (iso) => { const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const ddmm = (iso) => { const d = new Date(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
  const sign = (o, ctx) => ` (${ctx.storeName ? ctx.storeName + ' • ' : ''}${o.id})`;

  const PHOTO_SPECS = {
    petshop: { moments: [
      { id: 'pronto', label: 'Foto do pet pronto', statuses: ['atendimento', 'pronto'], max: 3,
        caption: (o, c) => `${hi(o)}Olha ${o.petName ? 'o ' + o.petName : 'seu pet'} cheiroso e pronto! 🐾 Pode vir buscar.${sign(o, c)}` },
    ] },
    floricultura: { requireBefore: { status: 'saiu', moment: 'pronto' }, moments: [
      { id: 'pronto', label: 'Foto do arranjo', statuses: ['novo', 'montagem'], max: 3,
        caption: (o, c) => `${hi(o)}Seu presente ficou assim 💐 Já vai sair para entrega.${sign(o, c)}` },
      { id: 'entrega', label: 'Foto da entrega', statuses: ['saiu'], max: 2,
        caption: (o, c) => `${hi(o)}Entregue às ${hhmm(c.at)} 💐 A foto da entrega vai junto como comprovante.${sign(o, c)}` },
    ] },
    oficina: { moments: [
      { id: 'entrada', label: 'Fotos da entrada', statuses: ['novo', 'aprovado', 'servico'], max: 6,
        caption: (o, c) => `${hi(o)}Registro da entrada do ${[o.vehicleModel, o.vehiclePlate ? `(${o.vehiclePlate})` : ''].filter(Boolean).join(' ') || 'veículo'} em ${ddmm(c.at)} às ${hhmm(c.at)}: lataria, painel e km. Guarde estas fotos.${sign(o, c)}` },
      { id: 'pronto', label: 'Foto do serviço', statuses: ['pronto'], max: 3,
        caption: (o, c) => `${hi(o)}Serviço concluído no ${o.vehicleModel || 'seu veículo'} 🔧 Veja como ficou.${sign(o, c)}` },
    ] },
    padaria: { moments: [
      { id: 'pronta', label: 'Foto da encomenda', statuses: ['producao', 'pronta'], max: 3,
        caption: (o, c) => `${hi(o)}Sua encomenda ficou assim 🎂${sign(o, c)}` },
    ] },
    barbearia: { moments: [
      { id: 'corte', label: 'Foto do corte', statuses: ['novo', 'atendido'], max: 2,
        caption: (o, c) => `${hi(o)}Ficou assim! 💈 Valeu pela visita.${sign(o, c)}` },
    ] },
  };
  const PHOTO_MAX_SIDE = 1280;
  const PHOTO_RETENTION_DAYS = 90;

  const photoSpec = (v) => PHOTO_SPECS[v] || null;
  function momentsFor(vertical, status) {
    const s = photoSpec(vertical);
    return s ? s.moments.filter(m => m.statuses.includes(status || 'novo')) : [];
  }
  const momentOf = (vertical, id) => (photoSpec(vertical) || { moments: [] }).moments.find(m => m.id === id) || null;
  const photoCount = (o, moment) => Math.max(0, Number((o && o.photos && o.photos[moment]) || 0));
  function canAddPhoto(vertical, moment, o) { const m = momentOf(vertical, moment); return !!m && photoCount(o, moment) < m.max; }
  function bumpPhotos(o, moment, delta) { return { ...((o && o.photos) || {}), [moment]: Math.max(0, photoCount(o, moment) + delta) }; }

  // Pedido Certinho/Florwise: o arranjo só sai com foto (o lojista pode pular de propósito).
  function requiredMoment(vertical, nextStatus, o) {
    const r = (photoSpec(vertical) || {}).requireBefore;
    if (!r || r.status !== nextStatus) return null;
    if (photoCount(o, r.moment) > 0 || (o.photoSkip && o.photoSkip[r.moment])) return null;
    return r.moment;
  }

  function fitSize(w, h, max = PHOTO_MAX_SIDE) {
    if (!(w > 0) || !(h > 0)) return { w: 0, h: 0 };
    const k = Math.min(1, max / Math.max(w, h));
    return { w: Math.round(w * k), h: Math.round(h * k) };
  }
  function photoCaption(vertical, moment, o, ctx = {}) {
    const m = momentOf(vertical, moment);
    return m ? m.caption(o, { storeName: ctx.storeName || '', at: ctx.at || new Date().toISOString() }) : '';
  }
  const photoFileName = (vertical, moment, orderId, idx) => `${vertical}-${moment}-${String(orderId).replace(/[^A-Za-z0-9-]/g, '')}-${idx + 1}.jpg`;

  async function sharePhotos({ files, text, nav, fallback }) {
    const n = nav || (typeof navigator !== 'undefined' ? navigator : {});
    const data = { files, text };
    if (n.share && n.canShare && n.canShare(data)) {
      try { await n.share(data); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    }
    if (fallback) fallback(files, text);
    return 'fallback';
  }

  function prunable(records, nowMs, days = PHOTO_RETENTION_DAYS) {
    const limit = nowMs - days * 86400000;
    return (records || []).filter(r => Date.parse(r.at) < limit).map(r => r.id);
  }
  function recordsForOrders(records, orderIds) {
    const set = new Set(orderIds || []);
    return (records || []).filter(r => set.has(r.orderId)).map(r => r.id);
  }

  // ---------- navegador: IndexedDB + compressão (não roda no node --test)
  const DB_NAME = 'vitrine_zap_photos';
  let dbPromise = null;
  function db() {
    if (!dbPromise) {
      dbPromise = new Promise((res, rej) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => { const s = req.result.createObjectStore('photos', { keyPath: 'id' }); s.createIndex('orderId', 'orderId'); };
        req.onsuccess = () => res(req.result);
        req.onerror = () => { dbPromise = null; rej(req.error); };
      });
    }
    return dbPromise;
  }
  function tx(mode, fn) {
    return db().then(d => new Promise((res, rej) => {
      const t = d.transaction('photos', mode);
      const out = fn(t.objectStore('photos'));
      t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('abort'));
    }));
  }
  const putPhoto = (rec) => tx('readwrite', s => s.put(rec));
  const listPhotos = (orderId) => tx('readonly', s => s.index('orderId').getAll(orderId));
  const allPhotoMeta = () => tx('readonly', s => s.getAll()).then(list => (list || []).map(r => ({ id: r.id, orderId: r.orderId, at: r.at })));
  const deletePhotos = (ids) => (ids && ids.length ? tx('readwrite', s => { ids.forEach(id => s.delete(id)); }) : Promise.resolve());

  async function compressImage(file, max = PHOTO_MAX_SIDE, quality = 0.8) {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const { w, h } = fitSize(bmp.width, bmp.height, max);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    return new Promise((res, rej) => canvas.toBlob(b => (b ? res(b) : rej(new Error('toBlob'))), 'image/jpeg', quality));
  }

  return {
    PHOTO_SPECS, PHOTO_MAX_SIDE, PHOTO_RETENTION_DAYS, photoSpec, momentsFor, momentOf, photoCount, canAddPhoto, bumpPhotos,
    requiredMoment, fitSize, photoCaption, photoFileName, sharePhotos, prunable, recordsForOrders,
    putPhoto, listPhotos, allPhotoMeta, deletePhotos, compressImage,
  };
}));
