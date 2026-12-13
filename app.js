(function () {
  'use strict';

  const {
    generatePixBrCode,
    resolveCouponDiscount,
    calculateFreeDeliveryProgress,
    calculateDepositAmount,
    calculateSplitBill,
    calculateCartTotals,
    formatBrl,
    parseBrlInput,
    searchMatches,
    formatBrDate,
    applyLinkContactSafety,
    evaluateStoreOpenStatus,
    buildWhatsAppOrderUrl,
  } = window.VitrineIntegrations;
  const { renderQrSvg } = window.VitrineQrCode;
  const {
    SOROCABA_STORES_COORDS,
    lookupBrazilianCep,
    calculateRouteAndDeliveryFee,
    fetchSorocabaWeather,
    searchFipeVehicles,
  } = window.VitrineGeoApis;
  const {
    fetchFipeBrands,
    fetchFipeModels,
    fetchFipeYears,
    fetchFipeVehicleDetail,
    estimateMaintenanceByVehicleAndMileage,
    inferPetSizeFromBreed,
    fetchDogBreedsCatalog,
    fetchUpcomingHolidaysBR,
  } = window.VitrineCategoryApis;
  const { getDesignSystemForCategory, resolveBrandColors, boxRadiusFor } = window.VitrineDesignSystems;
  const { getItemSwatches, renderRichItemArt } = window.VitrineIllustrations || {
    getItemSwatches: () => [],
    renderRichItemArt: () => '',
  };
  const { getPdpMode, getItemGallerySlides, getFloralTiers, getCategoryPdpSpec } = window.VitrinePdp || {
    getPdpMode: () => 'craving-sheet',
    getItemGallerySlides: () => [],
    getFloralTiers: () => [],
    getCategoryPdpSpec: () => ({ mode: 'craving-sheet', requiresNote: true }),
  };
  const { loadCategoryHome } = window.VitrineHomeLoader || {
    loadCategoryHome: () => Promise.resolve(null),
  };
  const {
    generateBrandTokens,
    validateBrandConfig,
    encodeMagicHash,
    decodeMagicHash,
  } = window.VitrineBrandEngine;
  const {
    MECHANIC_LABELS,
    getAllowedMechanicsForCategory,
    resolveActiveMechanics,
    loadMechanicsOnDemand,
  } = window.VitrineMechanicsRegistry;
  const { createStore, decodeStoreConfig, parseBrandUrlParams, exportOrdersCsv, escapeHtml, encodeOrderImport, decodeOrderImport, sanitizeUntrusted, reconcileCart, encodeCatalogPayload, decodeCatalogPayload, applyCatalogPayload, CATALOG_MAX_ITEMS } = window.VitrineStore;
  const { NICHE_PRESETS } = window.VitrinePresets;

  window.VitrineMechanics = window.VitrineMechanics || {};

  const store = createStore(window.localStorage);
  let state = loadInitialState();
  let activeMechanics = resolveActiveMechanics(state);
  let cart = [];
  let activeCategory = 'Todos';
  let activeOccasion = 'Todas';
  let activeSeverityFilter = 'todos';
  let sortMode = 'featured';
  let deliveryMode = 'Retirada';
  let paymentMethod = 'Pix';
  let activeCouponCode = '';
  let splitPeople = 1;
  let payDeposit50Flag = false;
  let surpriseGiftFlag = false;
  function todayIsoLocal() { return toLocalIsoDate(new Date()); }

  function toLocalIsoDate(dateObj = new Date()) {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function isDemoModeActive() {
    const params = new URLSearchParams(window.location.search);
    const explicit = params.get('demo');
    if (explicit === '0') return false;
    if (explicit === '1') return true;
    return state?.isDemo !== false;
  }

  let selectedBookingDayIso = toLocalIsoDate(new Date());
  let selectedBarberFilter = 'Todos';
  let globalBookingSlot = '';
  let padariaMode = 'agora';
  let modaSizeFilter = 'Todos';
  let activeSpySec = '';
  let petGroomingOnly = false;
  let pendingPhotoDataUrl = '';
  let routeInfo = null;
  let weatherInfo = null;
  let holidayInfo = null;
  let dogBreedsList = [];
  let selectedFipeVehicle = null;
  let lastMaintenanceEstimate = null;
  let manualThemeOverride = null;
  let petClubActive = false;
  let cockpitMileageKm = 40000;
  const selectedSwatchMap = {};
  const selectedPackIdxMap = {};
  const selectedSlotMap = {};
  const selectedSizeMap = {};
  const osApprovedMap = {};
  let lastFocusedTrigger = null;
  let prevRenderedCartCount = 0;
  let modalState = { item: null, qty: 1, selectedExtras: [], selectedVariant: '', packOverride: null, activeSlide: 0, customPriceOverride: null, customPackLabel: '' };

  const NICHE_EMBLEMS = {
    lanchonete: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 11h18"/><path d="M5 11a7 7 0 0 1 14 0"/><path d="M4 15h16a1 1 0 0 1 1 1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1a1 1 0 0 1 1-1z"/></svg>',
    padaria: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>',
    petshop: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>',
    oficina: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
    barbearia: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>',
    moda: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>',
    floricultura: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 7.5a4.5 4.5 0 1 1 4.5 4.5M12 7.5A4.5 4.5 0 1 0 7.5 12M12 7.5V9m-4.5 3a4.5 4.5 0 1 0 4.5 4.5M7.5 12H9m3 4.5a4.5 4.5 0 1 0 4.5-4.5M12 16.5V15m4.5-3H15"/><circle cx="12" cy="12" r="2"/></svg>',
  };

  function hasMech(id) {
    return activeMechanics.includes(id);
  }

  function mergePresetWithBrand(basePreset, brandPatch) {
    const merged = JSON.parse(JSON.stringify(basePreset));
    if (brandPatch.name) {
      merged.identity = { ...(merged.identity || {}), name: brandPatch.name };
      merged.storeName = brandPatch.name;
      merged.logoInitials = brandPatch.name.slice(0, 2).toUpperCase();
    }
    if (brandPatch.identity) {
      merged.identity = { ...(merged.identity || {}), ...brandPatch.identity };
      merged.storeName = merged.identity.name || merged.storeName;
      merged.tagline = merged.identity.tagline || merged.tagline;
      merged.logoInitials = merged.identity.logo?.initials || merged.logoInitials;
    }
    if (typeof brandPatch.color === 'string') {
      merged.color = { ...(merged.color || {}), seed: brandPatch.color };
      merged.primaryColor = brandPatch.color;
    } else if (brandPatch.color && typeof brandPatch.color === 'object') {
      merged.color = { ...(merged.color || {}), ...brandPatch.color };
      merged.primaryColor = merged.color.seed || merged.primaryColor;
    }
    if (brandPatch.font) merged.type = { ...(merged.type || {}), stack: brandPatch.font };
    else if (brandPatch.type) merged.type = { ...(merged.type || {}), ...brandPatch.type };
    if (brandPatch.radius) merged.shape = { ...(merged.shape || {}), radius: brandPatch.radius };
    else if (brandPatch.shape) merged.shape = { ...(merged.shape || {}), ...brandPatch.shape };
    if (typeof brandPatch.layout === 'string') {
      merged.layout = { ...(merged.layout || {}), catalog: brandPatch.layout };
      merged.layoutMode = brandPatch.layout;
    } else if (brandPatch.layout && typeof brandPatch.layout === 'object') {
      merged.layout = { ...(merged.layout || {}), ...brandPatch.layout };
      merged.layoutMode = merged.layout.catalog || merged.layoutMode;
    }
    if (brandPatch.whatsapp) {
      merged.contact = { ...(merged.contact || {}), whatsapp: brandPatch.whatsapp };
      merged.whatsapp = brandPatch.whatsapp;
    }
    if (brandPatch.vocabulary) merged.vocabulary = { ...(merged.vocabulary || {}), ...brandPatch.vocabulary };
    if (brandPatch.modules) merged.modules = { ...(merged.modules || {}), ...brandPatch.modules };
    if (brandPatch.geo) {
      merged.geo = { ...(merged.geo || {}), ...brandPatch.geo };
      merged.neighborhood = [merged.geo.neighborhood, merged.geo.city].filter(Boolean).join(' • ') || merged.neighborhood;
    }
    if (brandPatch.contact) {
      merged.contact = { ...(merged.contact || {}), ...brandPatch.contact };
      if (merged.contact.whatsapp) merged.whatsapp = merged.contact.whatsapp;
    }
    return merged;
  }

  // v19 r24: tudo que o lojista edita marca a loja como dele; antes de qualquer troca (nicho, link), ela vai para um backup.
  function saveOwnerState() {
    state.ownerEdited = true;
    store.saveState(state);
  }
  function restoreOwnerStore() {
    if (!store.restoreOwnerBackup()) return;
    window.location.replace(window.location.pathname);
  }
  function clearMap(map) { Object.keys(map).forEach(k => { delete map[k]; }); }

  // v19 r28: link da loja (e de um produto, F2) com o catálogo do lojista. Contato de exemplo não vai.
  function buildStoreLink(itemId) {
    const vKey = state.vertical || state.id || 'lanchonete';
    const preset = NICHE_PRESETS[vKey] || {};
    const whatsapp = state.whatsapp && state.whatsapp !== preset.whatsapp ? state.whatsapp : '';
    return encodeMagicHash(window.location.href, {
      vertical: vKey,
      identity: state.identity || { name: state.storeName, tagline: state.tagline, logo: { initials: state.logoInitials } },
      color: state.color || { seed: state.primaryColor },
      type: state.type || { stack: 'geometric' },
      shape: state.shape || { radius: 'soft' },
      layout: state.layout || { catalog: state.layoutMode || 'list-thumb' },
      geo: state.geo,
      contact: { whatsapp },
    }, { catalog: encodeCatalogPayload(state, NICHE_PRESETS[vKey] || {}), item: itemId || '' });
  }

  // F2: o link de um produto abre direto a ficha dele.
  function openLinkedItem() {
    const h = window.location.hash || '';
    if (!h.includes('brand=')) return;
    const id = new URLSearchParams(h.slice(h.indexOf('brand=') + 6)).get('item');
    const item = id && (state.items || []).find(i => i.id === id && !i.paused);
    if (item) openItemModal(item);
    else if (id) showToast('Esse produto não está mais disponível. Veja os outros da loja.');
  }

  function loadInitialState() {
    if (window.location.hash && window.location.hash.includes('brand=')) {
      const decodedHash = decodeMagicHash(window.location.hash);
      if (decodedHash) {
        const base = NICHE_PRESETS[decodedHash.vertical] || NICHE_PRESETS.lanchonete;
        // v19 r28: o link traz o catálogo do lojista (cat=); sem ele, o cliente veria os produtos de exemplo.
        const catTok = new URLSearchParams(window.location.hash.slice(window.location.hash.indexOf('brand=') + 6)).get('cat');
        const catalog = catTok ? decodeCatalogPayload(catTok) : null;
        let withBrand = mergePresetWithBrand(base, decodedHash);
        if (catalog) withBrand = applyCatalogPayload(withBrand, catalog);
        const merged = applyLinkContactSafety(withBrand, { whatsapp: decodedHash.whatsapp || decodedHash.contact?.whatsapp || '', pixKey: catalog?.pixKey || '' });
        store.protectOwnerState();
        store.saveState(merged);
        return merged;
      }
    }

    const search = window.location.search;
    const params = new URLSearchParams(search);
    const verticalParam = params.get('vertical');
    if (verticalParam && NICHE_PRESETS[verticalParam]) {
      const fresh = JSON.parse(JSON.stringify(NICHE_PRESETS[verticalParam]));
      store.protectOwnerState();
      store.saveState(fresh);
      return fresh;
    }

    const brandOverrides = parseBrandUrlParams(search);
    if (brandOverrides) {
      const basePreset = NICHE_PRESETS[brandOverrides.id] || NICHE_PRESETS.lanchonete;
      const merged = { ...JSON.parse(JSON.stringify(basePreset)), ...brandOverrides };
      if (brandOverrides.storeName && merged.identity) merged.identity.name = brandOverrides.storeName;
      if (brandOverrides.primaryColor && merged.color) merged.color.seed = brandOverrides.primaryColor;
      const safe = applyLinkContactSafety(merged, { whatsapp: brandOverrides.whatsapp || '', pixKey: brandOverrides.pixKey || '' });
      store.protectOwnerState();
      store.saveState(safe);
      return safe;
    }

    const shared = params.get('loja');
    if (shared) {
      const decoded = decodeStoreConfig(shared);
      if (decoded) {
        store.protectOwnerState();
        store.saveState(decoded);
        return decoded;
      }
    }
    return store.loadState(NICHE_PRESETS.lanchonete);
  }

  // v19 r7: toast com ação opcional ("Desfazer"); com ação fica 6s para dar tempo de tocar.
  function showToast(msg, { actionLabel = '', onAction = null } = {}) {
    const wrap = document.getElementById('toast-container');
    wrap.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'toast';
    const text = document.createElement('span');
    text.textContent = msg;
    el.appendChild(text);
    if (actionLabel && typeof onAction === 'function') {
      el.classList.add('toast-has-action');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => { el.remove(); onAction(); });
      el.appendChild(btn);
    }
    wrap.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, actionLabel ? 6000 : 2500);
  }

  function initTheme() {
    const saved = window.localStorage.getItem('vitrine_theme');
    document.documentElement.setAttribute('data-theme', saved || 'light');
  }

  function syncBodyScrollLock() {
    const drawerOpen = document.getElementById('cart-aside').classList.contains('drawer-open');
    const modalOpen = !document.getElementById('item-modal').classList.contains('hidden');
    const studioOpen = !document.getElementById('merchant-studio-modal').classList.contains('hidden');
    const guideOpen = !document.getElementById('size-guide-modal').classList.contains('hidden');
    const fipeOpen = !document.getElementById('fipe-estimator-modal').classList.contains('hidden');
    document.body.classList.toggle('sheet-lock', drawerOpen || modalOpen || studioOpen || guideOpen || fipeOpen);
  }

  function setWizardStep(step) {
    const isExpressBooking = hasMech('slot-picker');
    document.getElementById('checkout-step-1').classList.toggle('hidden', step !== 1);
    document.getElementById('checkout-step-2').classList.toggle('hidden', step !== 2);
    document.getElementById('wizard-back-btn').classList.toggle('hidden', isExpressBooking && cart.length <= 1 && step === 2);
    document.getElementById('wizard-step-label').textContent = isExpressBooking && step === 2
      ? 'Reserva Expressa'
      : `Etapa ${step}/2`;
  }

  function pushOverlayHistory(tag) {
    try { window.history.pushState({ overlay: tag }, ''); } catch { /* ignore */ }
  }

  // v19 r9: janelas modais de verdade para teclado e leitor de tela.
  // Ao abrir: o resto da página fica `inert` (o Tab não escapa) e o foco vai para o primeiro controle visível
  // (no PC o "x" some e o botão é "← Fechar"). Ao fechar: devolve o foco a quem abriu, mesmo que a vitrine
  // tenha sido redesenhada (procura o card pelo data-open-id). Pilha para janela dentro de janela.
  const dialogStack = [];
  // Quem abriu a janela: o clique (ou Enter) é registrado antes de qualquer redesenho tirar o foco do botão.
  let lastActivatedEl = null;
  document.addEventListener('click', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('button, a[href], [role="button"], [data-open-id]') : null;
    if (el) lastActivatedEl = el;
  }, true);

  function setBackgroundInert(dialog, on) {
    [...document.body.children].forEach((node) => {
      if (node === dialog || node.contains(dialog) || node.tagName === 'SCRIPT') return;
      if (node.id === 'toast-container' || /-backdrop$/.test(node.id || '')) return;
      if (on) {
        if (!node.inert) { node.inert = true; node.dataset.vzInert = '1'; }
      } else if (node.dataset.vzInert) {
        node.inert = false;
        delete node.dataset.vzInert;
      }
    });
  }

  function focusFirstVisible(container, preferred) {
    const isVisible = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const list = [preferred, ...container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')];
    const target = list.find(e => isVisible(e) && !e.disabled);
    if (target) { try { target.focus({ preventScroll: true }); } catch { target.focus(); } }
    return target;
  }

  function rememberFocusAndMoveTo(targetSelector) {
    const trigger = document.activeElement && document.activeElement !== document.body ? document.activeElement : lastActivatedEl;
    lastFocusedTrigger = trigger;
    const el = document.querySelector(targetSelector);
    const dialog = el ? el.closest('[aria-modal="true"], [role="dialog"]') : null;
    if (dialog) {
      const card = trigger && trigger.closest ? trigger.closest('[data-open-id]') : null;
      // Reabrir a mesma janela (ex.: outro produto sugerido dentro dela) não empilha de novo.
      if (!dialogStack.length || dialogStack[dialogStack.length - 1].dialog !== dialog) {
        dialogStack.push({ dialog, trigger, openId: card ? card.dataset.openId : '' });
      }
      setBackgroundInert(dialog, true);
      if (!focusFirstVisible(dialog, el)) requestAnimationFrame(() => focusFirstVisible(dialog, el));
      return;
    }
    if (el && typeof el.focus === 'function') {
      requestAnimationFrame(() => { try { el.focus({ preventScroll: true }); } catch { el.focus(); } });
    }
  }

  function restoreRememberedFocus() {
    let target = lastFocusedTrigger;
    let openId = '';
    if (dialogStack.length) {
      const top = dialogStack.pop();
      setBackgroundInert(top.dialog, false);
      // Descarta janelas que já não estão abertas (nunca deixar a página travada em inert).
      const isOpen = (d) => !d.classList.contains('hidden') && !d.hidden;
      while (dialogStack.length && !isOpen(dialogStack[dialogStack.length - 1].dialog)) dialogStack.pop();
      if (dialogStack.length) setBackgroundInert(dialogStack[dialogStack.length - 1].dialog, true);
      target = top.trigger;
      openId = top.openId;
    }
    lastFocusedTrigger = null;
    if ((!target || !document.contains(target)) && openId) {
      const card = document.querySelector(`[data-open-id="${CSS.escape(openId)}"]`);
      target = card && (card.querySelector('.card-open-btn') || card.querySelector('button, [href]'));
    }
    if (target && typeof target.focus === 'function' && document.contains(target)) {
      requestAnimationFrame(() => { try { target.focus({ preventScroll: true }); } catch { target.focus(); } });
    }
  }

  function openCartDrawer(initialStep = 1) {
    setWizardStep(initialStep);
    document.getElementById('cart-aside').classList.add('drawer-open');
    document.getElementById('cart-backdrop').classList.remove('hidden');
    syncBodyScrollLock();
    pushOverlayHistory('cart');
    rememberFocusAndMoveTo(initialStep === 2 ? '#cust-name' : '#close-cart-drawer-btn');
  }

  function closeCartDrawer() {
    const wasOpen = document.getElementById('cart-aside').classList.contains('drawer-open');
    document.getElementById('cart-aside').classList.remove('drawer-open');
    document.getElementById('cart-backdrop').classList.add('hidden');
    syncBodyScrollLock();
    if (wasOpen) restoreRememberedFocus();
  }

  function openStudioModal() {
    renderStudioPanel();
    document.getElementById('studio-backdrop').classList.remove('hidden');
    document.getElementById('merchant-studio-modal').classList.remove('hidden');
    syncBodyScrollLock();
    pushOverlayHistory('studio');
    rememberFocusAndMoveTo('#niche-switcher');
  }

  function closeStudioModal() {
    const wasOpen = !document.getElementById('merchant-studio-modal').classList.contains('hidden');
    document.getElementById('studio-backdrop').classList.add('hidden');
    document.getElementById('merchant-studio-modal').classList.add('hidden');
    syncBodyScrollLock();
    if (wasOpen) restoreRememberedFocus();
  }

  function updateVirtualFitRecommendation() {
    const h = Number(document.getElementById('fit-height-cm')?.value || 175);
    const w = Number(document.getElementById('fit-weight-kg')?.value || 76);
    const ratio = w / Math.max(1.4, h / 100);
    let rec = 'M';
    if (w < 64 && h < 173) rec = 'P';
    else if (ratio > 47 || w >= 92) rec = 'GG';
    else if (w >= 80 || h >= 182) rec = 'G';
    const el = document.getElementById('fit-recommendation-pill');
    if (el) el.innerHTML = `Tamanho sugerido: <strong>${rec}</strong> (${h} cm • ${w} kg)`;
  }

  function openSizeGuideModal() {
    const mod = window.VitrineMechanics['variant-picker'];
    const html = mod ? mod.renderSizeGuideTableHtml() : '<p>Medidas P (92-96cm) a GG (114-120cm).</p>';
    document.getElementById('size-guide-body').innerHTML = html;
    updateVirtualFitRecommendation();
    document.getElementById('size-guide-backdrop').classList.remove('hidden');
    document.getElementById('size-guide-modal').classList.remove('hidden');
    syncBodyScrollLock();
    pushOverlayHistory('size-guide');
    rememberFocusAndMoveTo('#fit-height-cm');
  }

  function closeSizeGuideModal() {
    const wasOpen = !document.getElementById('size-guide-modal').classList.contains('hidden');
    document.getElementById('size-guide-backdrop').classList.add('hidden');
    document.getElementById('size-guide-modal').classList.add('hidden');
    syncBodyScrollLock();
    if (wasOpen) restoreRememberedFocus();
  }

  function renderFipeEstimateBox() {
    const km = Number(document.getElementById('fipe-km-input')?.value || 40000);
    const veh = selectedFipeVehicle || {
      brand: 'Veículo',
      model: document.getElementById('quick-veh-model')?.value || 'Chevrolet Onix 1.0 Turbo',
      year: 2022,
      fuel: 'Flex',
      fipePriceNumber: 76500,
      fipePriceBrl: 'R$ 76.500,00',
      source: 'offline-fipe',
    };
    const est = estimateMaintenanceByVehicleAndMileage({
      vehicleName: `${veh.brand} ${veh.model}`.trim(),
      fipePriceNumber: veh.fipePriceNumber,
      fuel: veh.fuel,
      year: veh.year,
      mileageKm: km,
    });
    lastMaintenanceEstimate = { veh, est };

    const outEl = document.getElementById('fipe-est-result');
    const addBtn = document.getElementById('fipe-add-pack-btn');
    if (outEl) {
      outEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:6px;">
          <strong>${est.vehicleName} (${veh.year})</strong>
          <span class="ds-badge-chip mono">${veh.fipePriceBrl || ''}</span>
        </div>
        <div class="cart-row-sub" style="margin-bottom:8px;">
          Porte/Fator: <strong>${est.tierLabel}</strong> • ${est.milestoneLabel}
        </div>
        ${est.recommendedServices.map(s => `
          <div class="fipe-srv-row">
            <span>${s.name}</span>
            <strong class="mono">${formatBrl(s.avgPrice)}</strong>
          </div>`).join('')}
        <div style="display:flex;justify-content:space-between;margin-top:8px;font-weight:700;">
          <span>Faixa Estimada (${km.toLocaleString('pt-BR')} km):</span>
          <span class="mono">${formatBrl(est.totalMin)} – ${formatBrl(est.totalMax)}</span>
        </div>`;
    }
    if (addBtn) {
      addBtn.classList.remove('hidden');
      addBtn.textContent = `+ Incluir Revisão Prevista (${formatBrl(est.totalAvg)}) na OS`;
    }
  }

  async function openFipeEstimatorModal() {
    document.getElementById('fipe-estimator-backdrop').classList.remove('hidden');
    document.getElementById('fipe-estimator-modal').classList.remove('hidden');
    syncBodyScrollLock();
    pushOverlayHistory('fipe-est');
    rememberFocusAndMoveTo('#fipe-brand-select');

    const brandSel = document.getElementById('fipe-brand-select');
    if (brandSel && brandSel.dataset.loaded !== '1') {
      const { brands } = await fetchFipeBrands();
      brandSel.innerHTML = '<option value="">Selecione a marca...</option>' +
        brands.slice(0, 60).map(b => `<option value="${b.codigo}">${b.nome}</option>`).join('');
      brandSel.dataset.loaded = '1';
    }
    renderFipeEstimateBox();
  }

  function closeFipeEstimatorModal() {
    const wasOpen = !document.getElementById('fipe-estimator-modal').classList.contains('hidden');
    document.getElementById('fipe-estimator-backdrop').classList.add('hidden');
    document.getElementById('fipe-estimator-modal').classList.add('hidden');
    syncBodyScrollLock();
    if (wasOpen) restoreRememberedFocus();
  }

  function downloadIcsFile(icsContent, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([icsContent], { type: 'text/calendar;charset=utf-8;' }));
    a.download = filename;
    a.click();
  }

  function compressImageToWebp(file) {
    return new Promise((resolve) => {
      if (!file) { resolve(''); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 320;
          canvas.height = 320;
          const ctx = canvas.getContext('2d');
          const scale = Math.max(320 / img.width, 320 / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          ctx.drawImage(img, (320 - w) / 2, (320 - h) / 2, w, h);
          try { resolve(canvas.toDataURL('image/webp', 0.78)); }
          catch { resolve(canvas.toDataURL('image/jpeg', 0.8)); }
        };
        img.onerror = () => resolve('');
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function getItemUnitPrice(item) {
    const extrasSum = Array.isArray(item.selectedExtras)
      ? item.selectedExtras.reduce((s, ex) => s + Number(ex.price || 0), 0)
      : 0;
    return Number(item.price || 0) + extrasSum;
  }

  function getCartKey(item, extras = [], itemNote = '', variant = '', packLabel = '') {
    const exKey = (extras || []).map(e => e.id).sort().join(',');
    return `${item.id}::${packLabel}::${variant}::${exKey}::${itemNote.trim()}`;
  }

  function addItemToCart(item, qty = 1, selectedExtras = [], itemNote = '', selectedVariant = '', packOverride = null) {
    const chosenPrice = packOverride ? Number(packOverride.price) : Number(item.price || 0);
    const chosenPack = packOverride ? packOverride.label : '';
    const cartKey = getCartKey(item, selectedExtras, itemNote, selectedVariant, chosenPack);
    const existing = cart.find(c => c.cartKey === cartKey);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({
        ...item,
        price: chosenPrice,
        selectedPack: chosenPack,
        cartKey,
        selectedExtras,
        selectedVariant,
        itemNote: itemNote.trim(),
        qty,
      });
      osApprovedMap[cartKey] = true;
    }
    renderCatalog();
    renderCart();
  }

  function renderPdpGallery(vKey, item) {
    const galleryEl = document.getElementById('pdp-gallery-slot');
    const photoWrap = document.getElementById('modal-item-photo');
    photoWrap.classList.add('hidden');
    photoWrap.innerHTML = '';

    const swatches = vKey === 'moda' ? getItemSwatches(item) : [];
    const currSwatch = swatches.length ? (selectedSwatchMap[item.id] || swatches[0]) : null;
    const slides = getItemGallerySlides(vKey, item, { swatchHex: currSwatch?.hex });
    if (!slides.length) {
      galleryEl.classList.add('hidden');
      galleryEl.innerHTML = '';
      return;
    }

    const activeIdx = Math.min(modalState.activeSlide || 0, slides.length - 1);
    const activeSlide = slides[activeIdx];
    const thumbsHtml = slides.length > 1
      ? `<div class="pdp-thumbs-row" role="tablist" aria-label="Fotos e ângulos do produto">${slides.map((sl, idx) =>
          `<button type="button" role="tab" aria-selected="${idx === activeIdx ? 'true' : 'false'}" class="pdp-thumb-btn ${idx === activeIdx ? 'active' : ''}" data-slide="${idx}" aria-label="${sl.caption}">${sl.artHtml}</button>`
        ).join('')}</div>`
      : '';

    galleryEl.classList.remove('hidden');
    galleryEl.innerHTML = `
      <div class="pdp-gallery-stage card-art-svg">
        ${activeSlide.artHtml}
        <span class="pdp-gallery-caption">${activeSlide.caption}${slides.length > 1 ? ` (${activeIdx + 1}/${slides.length})` : ''}</span>
      </div>
      ${thumbsHtml}`;

    galleryEl.querySelectorAll('.pdp-thumb-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        modalState.activeSlide = Number(btn.dataset.slide);
        renderPdpGallery(vKey, item);
      });
    });
  }

  function renderPdpDynamicArea(vKey, item, spec) {
    const dyn = document.getElementById('pdp-dynamic-slot');
    const petMod = window.VitrineMechanics['autoship-reminder'];
    const inspMod = window.VitrineMechanics['inspection-checklist'];
    const parts = [];

    if (Array.isArray(spec.benefits) && spec.benefits.length) {
      parts.push(`<div class="pdp-benefits-row">${spec.benefits.map(b => `<span class="pdp-benefit-pill">${b}</span>`).join('')}</div>`);
    }

    if (vKey === 'moda') {
      const swatches = getItemSwatches(item);
      const currSwatch = swatches.length ? (selectedSwatchMap[item.id] || swatches[0]) : null;
      if (swatches.length) {
        parts.push(`<div class="modal-extras"><h3 class="modal-sub-h">Cor: ${currSwatch.name}</h3>
          <div class="swatch-dots-row" role="radiogroup" aria-label="Cores disponíveis">${swatches.map(sw =>
            `<button type="button" role="radio" aria-checked="${sw.name === currSwatch.name ? 'true' : 'false'}" class="swatch-dot-btn pdp-sw-btn ${sw.name === currSwatch.name ? 'active' : ''}" data-sw="${sw.name}" aria-label="${sw.name}"><span class="swatch-circle" style="background:${sw.hex}"></span></button>`
          ).join('')}</div></div>`);
      }
      parts.push(`<button type="button" id="pdp-open-size-guide" class="btn btn-secondary btn-sm full-width">Provador Virtual (Altura × Peso) &amp; Tabela cm</button>`);
    }

    if (spec.supportsFloralTiers) {
      const tiers = getFloralTiers(item.price);
      const activeId = modalState.floralTierId || 'classic';
      parts.push(`<div><h3 class="modal-sub-h">Tamanho &amp; Complemento</h3>
        <div class="pdp-tiers-grid" role="radiogroup" aria-label="Tamanho do arranjo">
          ${tiers.map(t => `<button type="button" role="radio" aria-checked="${t.id === activeId ? 'true' : 'false'}" class="pdp-tier-card ${t.id === activeId ? 'active' : ''}" data-tier="${t.id}" data-price="${t.finalPrice}" data-label="${t.label}">
            <div><strong>${t.label}</strong><div class="cart-row-sub">${t.sub}</div></div>
            <strong class="mono">${formatBrl(t.finalPrice)}</strong>
          </button>`).join('')}
        </div></div>`);
    }

    if (spec.supportsInlineFloralCard) {
      parts.push(`<div class="field-label">
        <label for="pdp-floral-msg" class="field-label-text">Mensagem do Cartão Dedicatória (Grátis)</label>
        <input type="text" id="pdp-floral-msg" maxlength="160" class="text-input" value="${escapeHtml(modalState.floralMsg || '')}" placeholder="Escreva sua mensagem para ir no cartão..." />
        <div id="pdp-card-preview" class="floral-card-preview">${modalState.floralMsg ? `"${escapeHtml(modalState.floralMsg)}"` : 'Prévia do cartão impresso aparece aqui.'}</div>
      </div>`);
    }

    if (vKey === 'oficina') {
      const sevKey = inspMod ? inspMod.getItemSeverity(item) : 'rotina';
      const sevMeta = inspMod ? inspMod.SEVERITY_MAP[sevKey] : { label: 'Rotina', badgeClass: 'sev-ok' };
      parts.push(`<div class="dvi-predict-chip">${spec.vehicleHint} • <span class="sev-badge ${sevMeta.badgeClass}">${sevMeta.label}</span></div>`);
      parts.push(`<div class="quick-tags">${(spec.techFlags || []).map(f => `<button type="button" class="quick-tag-btn pdp-flag-btn" data-flag="${f}">+ ${f}</button>`).join('')}</div>`);
    }

    if (vKey === 'barbearia') {
      parts.push(`<div class="ds-badge-chip">${item.prepTime || '40 min'} • ${item.barber || 'Equipe'}</div>`);
      parts.push(`<ol class="pdp-steps-list">${(spec.groomingSteps || []).map(s => `<li>${s}</li>`).join('')}</ol>`);
      parts.push(`<div class="quick-tags">${(spec.groomingTags || []).map(t => `<button type="button" class="quick-tag-btn pdp-flag-btn" data-flag="${t}">+ ${t}</button>`).join('')}</div>`);
    }

    if (vKey === 'petshop') {
      const profile = store.loadCustomerProfile();
      const petSize = profile.petSize || 'Médio';
      const packs = Array.isArray(item.packOptions) ? item.packOptions : [];
      if (packs.length) {
        const pIdx = selectedPackIdxMap[item.id] ?? item.defaultPackIdx ?? 0;
        parts.push(`<div class="pet-pack-chips" role="radiogroup" aria-label="Peso / Porte">${packs.map((pk, idx) => {
          const kg = petMod ? petMod.extractKgFromLabel(pk.label) : null;
          const dBadge = kg && petMod ? ` (${petMod.calculateFoodDurationDays(kg, petSize)}d)` : '';
          return `<button type="button" role="radio" aria-checked="${idx === pIdx ? 'true' : 'false'}" class="pack-chip pdp-pack-btn ${idx === pIdx ? 'active' : ''}" data-idx="${idx}">${pk.label}${dBadge}</button>`;
        }).join('')}</div>`);
      }
      parts.push(`<button type="button" id="pdp-pet-club-btn" role="switch" aria-checked="${petClubActive ? 'true' : 'false'}" class="pet-club-toggle ${petClubActive ? 'active' : ''}">Clube Recorrente -10% OFF ${petClubActive ? '(Ativo)' : ''}</button>`);
      parts.push(`<p class="cart-row-sub">${spec.nutritionNote}</p>`);
    }

    if (vKey === 'padaria' && spec.bakeBadge) {
      parts.push(`<div class="ds-badge-chip">${spec.bakeBadge}</div>`);
    }

    if (Array.isArray(spec.accordions) && spec.accordions.length) {
      parts.push(spec.accordions.map(a => `<details class="pdp-accordion"><summary>${a.title}<span>+</span></summary><p>${a.body}</p></details>`).join(''));
    }

    if (!parts.length) {
      dyn.classList.add('hidden');
      dyn.innerHTML = '';
      return;
    }
    dyn.classList.remove('hidden');
    dyn.innerHTML = parts.join('');

    dyn.querySelectorAll('.pdp-sw-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = getItemSwatches(item).find(s => s.name === btn.dataset.sw);
        if (chosen) {
          selectedSwatchMap[item.id] = chosen;
          const sz = selectedSizeMap[item.id] || (item.sizes || ['M'])[0];
          modalState.selectedVariant = `Cor ${chosen.name} • Tam. ${sz}`;
          renderPdpGallery(vKey, item);
          renderPdpDynamicArea(vKey, item, spec);
        }
      });
    });
    const fitBtn = dyn.querySelector('#pdp-open-size-guide');
    if (fitBtn) fitBtn.addEventListener('click', openSizeGuideModal);

    dyn.querySelectorAll('.pdp-tier-card').forEach(btn => {
      btn.addEventListener('click', () => {
        modalState.floralTierId = btn.dataset.tier;
        modalState.customPriceOverride = Number(btn.dataset.price);
        modalState.customPackLabel = btn.dataset.label;
        updateModalCta();
        renderPdpDynamicArea(vKey, item, spec);
      });
    });
    const flMsg = dyn.querySelector('#pdp-floral-msg');
    const flPrev = dyn.querySelector('#pdp-card-preview');
    if (flMsg && flPrev) {
      flMsg.addEventListener('input', () => {
        modalState.floralMsg = flMsg.value;
        flPrev.textContent = flMsg.value.trim() ? `"${flMsg.value.trim()}"` : 'Prévia do cartão impresso aparece aqui.';
      });
    }
    dyn.querySelectorAll('.pdp-flag-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const noteEl = document.getElementById('modal-item-note');
        const curr = noteEl.value.trim();
        noteEl.value = curr ? `${curr}, ${btn.dataset.flag}` : btn.dataset.flag;
        document.getElementById('modal-note-accordion').open = true;
      });
    });
    dyn.querySelectorAll('.pdp-pack-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        selectedPackIdxMap[item.id] = idx;
        modalState.packOverride = item.packOptions[idx];
        renderCatalog();
        updateModalCta();
        renderPdpDynamicArea(vKey, item, spec);
      });
    });
    const pClubBtn = dyn.querySelector('#pdp-pet-club-btn');
    if (pClubBtn) {
      pClubBtn.addEventListener('click', () => {
        petClubActive = !petClubActive;
        renderVerticalContextSlot();
        renderCatalog();
        updateModalCta();
        renderPdpDynamicArea(vKey, item, spec);
      });
    }
  }

  function openItemModal(item) {
    const vKey = state.vertical || state.id || 'lanchonete';
    const profile = store.loadCustomerProfile();
    const spec = getCategoryPdpSpec(vKey, item, {
      vehicleName: selectedFipeVehicle ? `${selectedFipeVehicle.brand} ${selectedFipeVehicle.model}` : '',
      mileageKm: cockpitMileageKm,
      petSize: profile.petSize || 'Médio',
    });

    let variants = Array.isArray(item.variants) ? [...item.variants] : [];
    let variantLabel = item.variantLabel || 'Selecione uma opção';
    let defaultVariant = variants[0] || '';
    if (!variants.length && Array.isArray(item.slots) && item.slots.length) {
      variants = item.slots.map(s => `Horário ${s}`);
      variantLabel = 'Escolha o horário';
      defaultVariant = `Horário ${selectedSlotMap[item.id] || item.slots[0]}`;
    } else if (!variants.length && Array.isArray(item.sizes) && item.sizes.length) {
      variants = item.sizes.map(sz => `Tam. ${sz}`);
      variantLabel = 'Tamanho';
      const sz = selectedSizeMap[item.id] || item.sizes[0];
      const sw = vKey === 'moda' ? (selectedSwatchMap[item.id] || getItemSwatches(item)[0]) : null;
      defaultVariant = sw ? `Cor ${sw.name} • Tam. ${sz}` : `Tam. ${sz}`;
    }

    const packIdx = selectedPackIdxMap[item.id] ?? item.defaultPackIdx ?? 0;
    const chosenPack = Array.isArray(item.packOptions) ? item.packOptions[packIdx] : null;
    modalState = {
      item, qty: 1, selectedExtras: [], selectedVariant: defaultVariant, packOverride: chosenPack,
      activeSlide: 0, customPriceOverride: null, customPackLabel: '', floralTierId: 'classic', floralMsg: '',
    };

    const modalEl = document.getElementById('item-modal');
    const isFull = spec.mode === 'full-page';
    modalEl.classList.toggle('pdp-fullpage', isFull);
    document.getElementById('pdp-sheet-handle').classList.toggle('hidden', isFull);
    const backBtn = document.getElementById('pdp-full-back-btn');
    backBtn.classList.toggle('hidden', !isFull);
    backBtn.textContent = `← ${spec.backLabel || 'Voltar'}`;

    document.getElementById('modal-item-cat').textContent = item.sku ? `${item.sku} • ${item.category}` : item.category;
    document.getElementById('modal-item-title').textContent = item.name;
    document.getElementById('modal-item-desc').textContent = item.description || '';
    let shareBtn = document.getElementById('share-item-btn');
    if (!shareBtn) {
      shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.id = 'share-item-btn';
      shareBtn.className = 'btn btn-ghost btn-sm share-item-btn';
      shareBtn.addEventListener('click', async () => {
        const it = modalState && modalState.item;
        if (!it) return;
        const url = buildStoreLink(it.id);
        const title = `${it.name} — ${state.storeName || ''}`.trim();
        try {
          if (navigator.share) { await navigator.share({ title, url }); return; }
        } catch (err) { if (err && err.name === 'AbortError') return; }
        if (navigator.clipboard) await navigator.clipboard.writeText(url);
        showToast('Link do produto copiado! Cole no WhatsApp ou no direct.');
      });
      document.getElementById('modal-item-desc').insertAdjacentElement('afterend', shareBtn);
    }
    shareBtn.textContent = 'Enviar este produto';
    shareBtn.setAttribute('aria-label', `Enviar o link de ${item.name}`);
    document.getElementById('modal-item-note').value = '';
    document.getElementById('modal-item-note').placeholder = spec.notePlaceholder || 'Ex: Detalhe...';
    document.getElementById('modal-qty-val').textContent = '1';
    const qtyStepper = document.querySelector('#pdp-sticky-footer .qty-inline');
    if (qtyStepper) {
      qtyStepper.classList.toggle('hidden', spec.mode === 'technical-sheet' || spec.mode === 'booking-sheet');
    }

    const noteAcc = document.getElementById('modal-note-accordion');
    noteAcc.classList.toggle('hidden', Boolean(spec.supportsInlineFloralCard));
    noteAcc.open = Boolean(spec.requiresNote);
    document.getElementById('modal-note-summary').textContent = spec.optionalNoteSummary || 'Observação neste item';

    renderPdpGallery(vKey, item);
    renderPdpDynamicArea(vKey, item, spec);

    const varWrap = document.getElementById('modal-variants-wrap');
    const varList = document.getElementById('modal-variants-list');
    if (variants.length) {
      varWrap.classList.remove('hidden');
      document.getElementById('modal-variant-label').textContent = variantLabel;
      varList.setAttribute('role', 'radiogroup');
      varList.innerHTML = variants.map(v => {
        const isChecked = defaultVariant.includes(v);
        return `<button type="button" role="radio" aria-checked="${isChecked ? 'true' : 'false'}" class="variant-pill ${isChecked ? 'active' : ''}" data-var="${v}">${v}</button>`;
      }).join('');
      varList.querySelectorAll('.variant-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          varList.querySelectorAll('.variant-pill').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-checked', 'false'); });
          btn.classList.add('active');
          btn.setAttribute('aria-checked', 'true');
          if (vKey === 'moda') {
            selectedSizeMap[item.id] = btn.dataset.var.replace('Tam. ', '');
            const sw = selectedSwatchMap[item.id] || getItemSwatches(item)[0];
            modalState.selectedVariant = sw ? `Cor ${sw.name} • ${btn.dataset.var}` : btn.dataset.var;
          } else {
            modalState.selectedVariant = btn.dataset.var;
          }
        });
      });
    } else {
      varWrap.classList.add('hidden');
    }

    const extrasWrap = document.getElementById('modal-extras-wrap');
    const extrasList = document.getElementById('modal-extras-list');
    const extras = Array.isArray(item.extras) ? item.extras : [];
    if (extras.length) {
      extrasWrap.classList.remove('hidden');
      extrasList.innerHTML = extras.map(ex => `
        <label class="extra-option">
          <span class="extra-option-left"><input type="checkbox" class="extra-check" value="${ex.id}" /><span>${ex.name}</span></span>
          <strong class="mono">+${formatBrl(ex.price)}</strong>
        </label>`).join('');
      extrasList.querySelectorAll('.extra-check').forEach(chk => {
        chk.addEventListener('change', () => {
          const checkedIds = [...extrasList.querySelectorAll('.extra-check:checked')].map(c => c.value);
          modalState.selectedExtras = extras.filter(e => checkedIds.includes(e.id));
          updateModalCta();
        });
      });
    } else {
      extrasWrap.classList.add('hidden');
    }

    updateModalCta();
    document.getElementById('item-modal-backdrop').classList.remove('hidden');
    modalEl.classList.remove('hidden');
    syncBodyScrollLock();
    pushOverlayHistory('item');
    rememberFocusAndMoveTo('#close-item-modal-btn');
  }

  function closeItemModal() {
    const modalEl = document.getElementById('item-modal');
    const wasOpen = !modalEl.classList.contains('hidden');
    document.getElementById('item-modal-backdrop').classList.add('hidden');
    modalEl.classList.add('hidden');
    modalEl.classList.remove('pdp-fullpage');
    syncBodyScrollLock();
    if (wasOpen) restoreRememberedFocus();
  }

  function updateModalCta() {
    if (!modalState.item) return;
    const vKey = state.vertical || state.id || 'lanchonete';
    let base = modalState.customPriceOverride != null
      ? Number(modalState.customPriceOverride)
      : (modalState.packOverride ? Number(modalState.packOverride.price) : Number(modalState.item.price || 0));
    if (petClubActive && vKey === 'petshop') base = Number((base * 0.9).toFixed(2));
    const sheetMod = window.VitrineMechanics['item-sheet-addons'];
    const unit = sheetMod
      ? sheetMod.calculateModalUnitTotal(base, modalState.selectedExtras)
      : (base + modalState.selectedExtras.reduce((s, e) => s + Number(e.price || 0), 0));
    const total = unit * modalState.qty;
    document.getElementById('modal-qty-val').textContent = String(modalState.qty);
    const ctaPrefix = vKey === 'barbearia' ? 'Confirmar Horário' : (vKey === 'oficina' ? 'Incluir no orçamento' : 'Adicionar');
    document.getElementById('modal-add-btn').textContent = `${ctaPrefix} • ${formatBrl(total)}`;
  }

  function updateCockpitPrediction() {
    const veh = selectedFipeVehicle || {
      brand: 'Veículo',
      model: document.getElementById('quick-veh-model')?.value || 'Chevrolet Onix 1.0',
      year: 2022,
      fuel: 'Flex',
      fipePriceNumber: 76500,
    };
    const rawEst = estimateMaintenanceByVehicleAndMileage({
      vehicleName: `${veh.brand} ${veh.model}`.trim(),
      fipePriceNumber: veh.fipePriceNumber,
      fuel: veh.fuel,
      year: veh.year,
      mileageKm: cockpitMileageKm,
    });
    const closedOs = store.loadHistory().filter(o => o.domainMode === 'service-quote');
    const calFn = window.VitrineCategoryApis?.calibrateMaintenanceEstimate;
    const est = calFn ? calFn(rawEst, closedOs) : rawEst;
    const chip = document.getElementById('cockpit-predict-chip');
    if (chip) {
      chip.textContent = `${(cockpitMileageKm / 1000).toFixed(0)}k km • Est. ${formatBrl(est.totalMin)}–${formatBrl(est.totalMax)}`;
    }
    return { veh, est };
  }

  function renderVerticalContextSlot() {
    const slot = document.getElementById('vertical-context-slot');
    const vKey = state.vertical || state.id || 'lanchonete';
    const customHome = window.VitrineHomes && window.VitrineHomes[vKey];
    if (customHome && typeof customHome.renderContext === 'function') {
      const { est } = updateCockpitPrediction();
      customHome.renderContext(slot, {
        state,
        items: state.items || [],
        mechanics: window.VitrineMechanics || {},
        demoMode: isDemoModeActive(),
        selectedVehicle: selectedFipeVehicle,
        selectedPlate: document.getElementById('cust-plate')?.value || '',
        mileageKm: cockpitMileageKm,
        estimate: est,
        formatBrl,
        holidayInfo,
        weatherInfo,
        selectedBarber: selectedBarberFilter,
        selectedDayIso: selectedBookingDayIso,
        globalSelectedSlot: globalBookingSlot,
        padariaMode,
        modaSizeFilter,
        activeSpySec,
        petProfile: store.loadCustomerProfile(),
        petClubActive,
        petGroomingOnly,
        activeOccasion,
        openFipeModal: openFipeEstimatorModal,
        openSizeGuide: openSizeGuideModal,
        onMileageChange: (km) => {
          cockpitMileageKm = Number(km || 40000);
          const fKm = document.getElementById('fipe-km-input');
          if (fKm) fKm.value = String(cockpitMileageKm);
          updateCockpitPrediction();
        },
        onBarberChange: (b) => {
          selectedBarberFilter = b;
          renderVerticalContextSlot();
          renderCatalog();
        },
        onDayChange: (dayIso) => {
          selectedBookingDayIso = dayIso;
          renderVerticalContextSlot();
          renderCatalog();
        },
        setGlobalSlot: (sl) => { globalBookingSlot = sl; },
        onPadariaModeChange: (m) => {
          padariaMode = m;
          renderVerticalContextSlot();
          renderCatalog();
        },
        onModaSizeChange: (sz) => {
          modaSizeFilter = sz;
          renderVerticalContextSlot();
          renderCatalog();
        },
        onQuickAddCombo: (comboItem) => {
          addItemToCart(comboItem, 1, [], '', '', null);
          showToast(`${comboItem.name} adicionado!`);
        },
        onScrollSpySelect: (cat) => {
          activeSpySec = cat;
          renderVerticalContextSlot();
          const secEl = document.querySelector(`[data-sec-heading="${cat}"]`);
          if (secEl) secEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        },
        onPetSizeChange: (sz) => {
          const prev = store.loadCustomerProfile();
          store.saveCustomerProfile({ ...prev, petSize: sz });
          renderVerticalContextSlot();
          renderCatalog();
          showToast(`Cálculo ajustado para Porte ${sz}`);
        },
        onTogglePetClub: () => {
          petClubActive = !petClubActive;
          renderVerticalContextSlot();
          renderCatalog();
          renderCart();
          showToast(petClubActive ? 'Clube Pet ativo: 10% OFF!' : 'Preços avulsos restaurados.');
        },
        onTogglePetGrooming: () => {
          petGroomingOnly = !petGroomingOnly;
          renderVerticalContextSlot();
          renderCatalog();
        },
        onOccasionChange: (occ) => {
          activeOccasion = occ;
          renderVerticalContextSlot();
          renderCatalog();
        },
      });
      return;
    }

    if (hasMech('inspection-checklist')) {
      slot.classList.remove('hidden');
      slot.innerHTML = `
        <div class="dvi-cockpit-stage">
          <div class="container">
            <div class="auto-vehicle-grid-v12" style="margin-bottom:4px;">
              <input type="text" id="quick-veh-model" list="fipe-vehicles-list" class="text-input compact-input" value="${selectedFipeVehicle ? `${selectedFipeVehicle.brand} ${selectedFipeVehicle.model}` : ''}" placeholder="Modelo (Ex: Onix 1.0)" aria-label="Modelo do veículo" />
              <input type="text" id="quick-veh-plate" class="text-input compact-input mono" placeholder="Placa / KM" aria-label="Placa ou quilometragem" />
              <button type="button" id="open-fipe-est-btn" class="btn btn-primary fipe-open-btn">FIPE + KM</button>
            </div>
            <div class="dvi-km-row">
              <label for="cockpit-km-slider" class="sr-only">Quilometragem estimada</label>
              <input type="range" id="cockpit-km-slider" class="dvi-km-slider" min="10000" max="120000" step="10000" value="${cockpitMileageKm}" aria-label="Quilometragem para predição de revisão" />
              <span id="cockpit-predict-chip" class="dvi-predict-chip"></span>
            </div>
          </div>
          <datalist id="fipe-vehicles-list"></datalist>
        </div>`;
      updateCockpitPrediction();
      slot.querySelector('#open-fipe-est-btn').addEventListener('click', openFipeEstimatorModal);
      slot.querySelector('#cockpit-km-slider').addEventListener('input', (e) => {
        cockpitMileageKm = Number(e.target.value || 40000);
        const fKm = document.getElementById('fipe-km-input');
        if (fKm) fKm.value = String(cockpitMileageKm);
        updateCockpitPrediction();
      });
      return;
    }

    if (hasMech('slot-picker')) {
      const spMod = window.VitrineMechanics['slot-picker'];
      const days = spMod ? spMod.getUpcomingDays(4) : [{ iso: selectedBookingDayIso, label: 'Hoje' }];
      const barbers = ['Todos', ...new Set((state.items || []).flatMap(i => String(i.barber || '').split('/').map(s => s.trim())).filter(Boolean))];
      slot.classList.remove('hidden');
      slot.innerHTML = `
        <div class="barber-funnel-stage">
          <div class="container">
            <div class="barber-step-track">
              <span>1. Barbeiro → 2. Data → 3. Horário</span>
              <span>★ 5.0 Clube</span>
            </div>
            <div class="barber-avatars-row" role="radiogroup" aria-label="Escolher barbeiro" style="margin-bottom:6px;">
              ${barbers.map(b => `<button type="button" role="radio" aria-checked="${b === selectedBarberFilter ? 'true' : 'false'}" class="barber-avatar-pill ${b === selectedBarberFilter ? 'active' : ''}" data-barber="${b}">
                <span class="barber-avatar-circle" aria-hidden="true">${b === 'Todos' ? '★' : b.slice(0, 2).toUpperCase()}</span>
                <span>${b}</span>
              </button>`).join('')}
            </div>
            <div class="barber-days-row" role="radiogroup" aria-label="Data do agendamento">
              ${days.map(d => `<button type="button" role="radio" aria-checked="${d.iso === selectedBookingDayIso ? 'true' : 'false'}" class="barber-day-pill ${d.iso === selectedBookingDayIso ? 'active' : ''}" data-bday="${d.iso}">${d.label}</button>`).join('')}
            </div>
          </div>
        </div>`;
      slot.querySelectorAll('[data-barber]').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedBarberFilter = btn.dataset.barber;
          renderVerticalContextSlot();
          renderCatalog();
        });
      });
      slot.querySelectorAll('[data-bday]').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedBookingDayIso = btn.dataset.bday;
          renderVerticalContextSlot();
        });
      });
      return;
    }

    if (hasMech('autoship-reminder')) {
      const profile = store.loadCustomerProfile();
      const currSize = profile.petSize || 'Médio';
      slot.classList.remove('hidden');
      slot.innerHTML = `
        <div class="container pet-reorder-strip">
          <div class="pet-reorder-card">
            <button type="button" id="pet-quick-repeat-btn" class="btn-pet-repeat">Repetir ${profile.petName ? 'de ' + profile.petName : 'pedido'}</button>
            <button type="button" id="pet-club-toggle" role="switch" aria-checked="${petClubActive ? 'true' : 'false'}" class="pet-club-toggle ${petClubActive ? 'active' : ''}">Clube -10%</button>
            <div class="pet-size-pills" role="radiogroup" aria-label="Porte do Pet">
              <button type="button" role="radio" aria-checked="${currSize === 'Pequeno' ? 'true' : 'false'}" class="pet-size-chip ${currSize === 'Pequeno' ? 'active' : ''}" data-petsize="Pequeno" aria-label="Porte Pequeno">P</button>
              <button type="button" role="radio" aria-checked="${currSize === 'Médio' ? 'true' : 'false'}" class="pet-size-chip ${currSize === 'Médio' ? 'active' : ''}" data-petsize="Médio" aria-label="Porte Médio">M</button>
              <button type="button" role="radio" aria-checked="${currSize === 'Grande' ? 'true' : 'false'}" class="pet-size-chip ${currSize === 'Grande' ? 'active' : ''}" data-petsize="Grande" aria-label="Porte Grande">G</button>
            </div>
          </div>
        </div>`;
      slot.querySelector('#pet-quick-repeat-btn').addEventListener('click', () => {
        if (store.loadLastCart(currentStoreId()).length) { repeatLastOrder(); return; }
        const defaultItem = state.items[0];
        if (defaultItem) addItemToCart(defaultItem, 1, [], '', '', (defaultItem.packOptions || [])[2]);
        showToast('Combo padrão do Pet adicionado!');
        openCartDrawer();
      });
      slot.querySelector('#pet-club-toggle').addEventListener('click', () => {
        petClubActive = !petClubActive;
        renderVerticalContextSlot();
        renderCatalog();
        renderCart();
        showToast(petClubActive ? 'Clube Pet ativo: 10% OFF aplicado!' : 'Preços avulsos restaurados.');
      });
      slot.querySelectorAll('.pet-size-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          slot.querySelectorAll('.pet-size-chip').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-checked', 'false'); });
          btn.classList.add('active');
          btn.setAttribute('aria-checked', 'true');
          const prev = store.loadCustomerProfile();
          store.saveCustomerProfile({ ...prev, petSize: btn.dataset.petsize });
          renderCatalog();
          showToast(`Cálculo ajustado para Porte ${btn.dataset.petsize}`);
        });
      });
      return;
    }

    if (hasMech('variant-picker')) {
      slot.classList.remove('hidden');
      slot.innerHTML = `
        <div class="fashion-announce-bar">Frete grátis &gt; R$ 199 • Tecido Tech • 1ª Troca Grátis</div>
        <div class="fashion-tech-bar">
          <div class="fashion-tech-chips">
            <span class="fashion-tech-chip">Antiodor</span>
            <span class="fashion-tech-chip">Térmico</span>
            <span class="fashion-tech-chip">Não Amassa</span>
          </div>
          <button type="button" id="open-size-guide-btn" class="pill-btn" style="flex-shrink:0;">Provador / cm</button>
        </div>`;
      slot.querySelector('#open-size-guide-btn').addEventListener('click', openSizeGuideModal);
      return;
    }

    if (hasMech('occasion-card-message')) {
      const occMod = window.VitrineMechanics['occasion-card-message'];
      const occasions = occMod ? occMod.OCCASIONS : ['Todas', 'Romântico', 'Aniversário', 'Agradecimento'];
      const icons = { Todas: '✿', Romântico: '♥', Aniversário: '✦', Agradecimento: '❀' };
      slot.classList.remove('hidden');
      slot.innerHTML = `
        <div class="floral-trust-strip">
          <span>Entrega Expressa Hoje (até 3h)</span>
          <span>Cartão Dedicatória Grátis</span>
        </div>
        <div class="floral-stories-row" role="radiogroup" aria-label="Ocasião do presente">
          ${occasions.map(o => `<button type="button" role="radio" aria-checked="${o === activeOccasion ? 'true' : 'false'}" class="floral-story-btn ${o === activeOccasion ? 'active' : ''}" data-occ="${o}">
            <span class="floral-story-dot" aria-hidden="true">${icons[o] || '✿'}</span><span>${o}</span>
          </button>`).join('')}
        </div>`;
      slot.querySelectorAll('[data-occ]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeOccasion = btn.dataset.occ;
          renderVerticalContextSlot();
          renderCatalog();
        });
      });
      return;
    }

    if (vKey === 'padaria' || vKey === 'lanchonete') {
      const featured = (state.items || []).filter(i => !i.paused).slice(0, 3);
      const railTitle = vKey === 'padaria' ? 'Fornadas Mais Pedidas' : 'Destaques na Brasa';
      const railTag = vKey === 'padaria' ? 'Fornada 08h / 16h' : 'Entrega Expressa';
      slot.classList.remove('hidden');
      slot.innerHTML = `
        <div class="express-highlights-wrap">
          <div class="container">
            <div class="express-rail-head">
              <span>${railTitle}</span>
              <span class="mono">${railTag}</span>
            </div>
            <div class="express-rail-scroll">
              ${featured.map(it => `<div class="rail-mini-card">
                <div class="rail-mini-art">${renderRichItemArt(vKey, it)}</div>
                <div class="rail-mini-info">
                  <div class="rail-mini-name">${it.name}</div>
                  <div class="rail-mini-price mono">${formatBrl(it.price)}</div>
                </div>
                <button type="button" class="mini-add-btn rail-add-btn" data-id="${it.id}" aria-label="Pedir ${escapeHtml(it.name)}">+</button>
              </div>`).join('')}
            </div>
          </div>
        </div>`;
      slot.querySelectorAll('.rail-add-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const it = (state.items || []).find(i => i.id === btn.dataset.id);
          if (it) addItemToCart(it, 1);
        });
      });
      return;
    }

    slot.classList.add('hidden');
    slot.innerHTML = '';
  }

  function renderDynamicDomainFields() {
    const dm = state.domainMode || 'food-delivery';
    const modules = state.modules || {};
    const box = document.getElementById('dynamic-domain-fields');
    const isBookingOrQuote = dm === 'service-quote' || dm === 'service-booking' || hasMech('slot-picker');
    document.getElementById('delivery-mode-wrap').classList.toggle('hidden', isBookingOrQuote || !modules.freteKm);
    if (!modules.freteKm || isBookingOrQuote) {
      document.getElementById('address-wrap').classList.add('hidden');
    }

    if (hasMech('slot-picker')) {
      const spMod = window.VitrineMechanics['slot-picker'];
      const days = spMod ? spMod.getUpcomingDays(4) : [{ iso: selectedBookingDayIso, label: 'Hoje' }];
      const profs = ['Qualquer profissional', ...new Set((state.items || []).flatMap(i => String(i.barber || '').split('/').map(s => s.trim())).filter(Boolean))];
      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="domain-grid-2">
          <label class="field-label">Dia da Reserva
            <select id="sched-date" class="select-input">
              ${days.map(d => `<option value="${d.iso}" ${d.iso === selectedBookingDayIso ? 'selected' : ''}>${d.label} (${d.iso.slice(5).split('-').reverse().join('/')})</option>`).join('')}
            </select>
          </label>
          <label class="field-label">Profissional
            <select id="sched-window" class="select-input">
              ${profs.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('')}
            </select>
          </label>
        </div>
        <button type="button" id="download-booking-ics-btn" class="btn btn-secondary btn-sm full-width">Salvar Lembrete na Agenda (.ics)</button>`;
      box.querySelector('#sched-date').addEventListener('change', (e) => { selectedBookingDayIso = e.target.value; });
      box.querySelector('#download-booking-ics-btn').addEventListener('click', () => {
        if (!spMod || !cart.length) { showToast('Selecione um serviço antes.'); return; }
        const first = cart[0];
        const slot = String(first.selectedVariant || '').replace('Horário ', '') || '10:00';
        const ics = spMod.buildBookingIcsEvent({
          storeName: state.storeName,
          serviceName: first.name,
          professional: document.getElementById('sched-window').value,
          dateIso: document.getElementById('sched-date').value,
          timeSlot: slot,
        });
        downloadIcsFile(ics, `agendamento-${state.id || 'barbearia'}.ics`);
        showToast('Arquivo .ics gerado offline!');
      });
      return;
    }

    if (hasMech('occasion-card-message')) {
      const occMod = window.VitrineMechanics['occasion-card-message'];
      const pkMod = window.VitrineMechanics['pickup-window'];
      const tmr = pkMod ? pkMod.getTomorrowIso() : toLocalIsoDate(new Date(Date.now() + 86400000));
      const wins = pkMod ? pkMod.resolveAvailableWindows(state.scheduleWindows) : ['08:30 - 11:30', '13:30 - 16:30'];
      const templates = occMod ? occMod.CARD_TEMPLATES : [];
      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="domain-grid-2">
          <label class="field-label">Data Entrega<input type="date" id="sched-date" class="text-input mono" value="${tmr}" min="${todayIsoLocal()}" required /></label>
          <label class="field-label">Período<select id="sched-window" class="select-input">${wins.map(w => `<option value="${w}">${w}</option>`).join('')}</select></label>
        </div>
        <div class="field-label">
          <label for="cake-message" class="field-label-text">Cartão Dedicatória</label>
          <div class="quick-tags">${templates.map(t => `<button type="button" class="quick-tag-btn card-tpl-btn" data-txt="${t.text}">+ ${t.occasion}</button>`).join('')}</div>
          <input type="text" id="cake-message" maxlength="160" class="text-input" placeholder="Escreva sua mensagem..." />
          <div class="char-counter-row"><span>Opcional</span><span id="card-char-count" class="mono" aria-live="polite">0/160</span></div>
          <div id="card-live-preview" class="floral-card-preview">Sua dedicatória aparecerá aqui como no cartão impresso.</div>
        </div>
        <button type="button" id="surprise-gift-switch" role="switch" aria-checked="${surpriseGiftFlag ? 'true' : 'false'}" class="deposit-switch-btn surprise-switch-btn ${surpriseGiftFlag ? 'active' : ''}">
          <span>Presente surpresa (não revelar meu nome)</span>
          <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
        </button>`;
      const msgEl = box.querySelector('#cake-message');
      const cntEl = box.querySelector('#card-char-count');
      const prevEl = box.querySelector('#card-live-preview');
      const syncPreview = () => {
        cntEl.textContent = `${msgEl.value.length}/160`;
        const txt = msgEl.value.trim();
        prevEl.textContent = txt
          ? (surpriseGiftFlag ? `"${txt}" — Presente Surpresa (sem remetente)` : `"${txt}"`)
          : 'Sua dedicatória aparecerá aqui como no cartão impresso.';
      };
      msgEl.addEventListener('input', syncPreview);
      box.querySelectorAll('.card-tpl-btn').forEach(b => b.addEventListener('click', () => {
        msgEl.value = b.dataset.txt;
        syncPreview();
      }));
      const surBtn = box.querySelector('#surprise-gift-switch');
      surBtn.addEventListener('click', () => {
        surpriseGiftFlag = !surpriseGiftFlag;
        surBtn.classList.toggle('active', surpriseGiftFlag);
        surBtn.setAttribute('aria-checked', surpriseGiftFlag ? 'true' : 'false');
        syncPreview();
      });
      return;
    }

    if (hasMech('pickup-window') || dm === 'scheduled-order') {
      const pkMod = window.VitrineMechanics['pickup-window'];
      const tmr = pkMod ? pkMod.getTomorrowIso() : toLocalIsoDate(new Date(Date.now() + 86400000));
      const wins = pkMod ? pkMod.resolveAvailableWindows(state.scheduleWindows) : (state.scheduleWindows || ['08:00 - 10:00', '16:00 - 18:30']);
      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="domain-grid-2">
          <label class="field-label">Data Encomenda<input type="date" id="sched-date" class="text-input mono" value="${tmr}" min="${todayIsoLocal()}" required /></label>
          <label class="field-label">Janela Horário<select id="sched-window" class="select-input">${wins.map(w => `<option value="${w}">${w}</option>`).join('')}</select></label>
        </div>
        <label class="field-label">Dizeres do Topo de Bolo / Cartão
          <input type="text" id="cake-message" class="text-input" placeholder="Ex: Parabéns Júlia!" />
        </label>`;
      return;
    }

    if (hasMech('autoship-reminder')) {
      const profile = store.loadCustomerProfile();
      const breeds = dogBreedsList.length ? dogBreedsList : [{ name: 'Shih Tzu' }, { name: 'Beagle' }, { name: 'Golden Retriever' }];
      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="domain-grid-2">
          <label class="field-label">Nome do Pet<input type="text" id="pet-name" class="text-input" value="${profile.petName || ''}" placeholder="Ex: Thor" /></label>
          <label class="field-label">Raça
            <input type="text" id="pet-breed" list="dog-breeds-list" class="text-input" placeholder="Ex: Golden Retriever" />
            <datalist id="dog-breeds-list">${breeds.map(b => `<option value="${b.name}"></option>`).join('')}</datalist>
          </label>
        </div>
        <div class="domain-grid-2">
          <label class="field-label">Porte (Ajusta Ração)
            <select id="pet-size" class="select-input">
              <option value="Pequeno" ${profile.petSize === 'Pequeno' ? 'selected' : ''}>Pequeno (120g/dia)</option>
              <option value="Médio" ${profile.petSize === 'Médio' ? 'selected' : ''}>Médio (250g/dia)</option>
              <option value="Grande" ${profile.petSize === 'Grande' ? 'selected' : ''}>Grande (450g/dia)</option>
            </select>
          </label>
          <label class="field-label">Lembrete recompra
            <select id="pet-remind-days" class="select-input">
              <option value="30">Em 30 dias</option>
              <option value="15">Em 15 dias</option>
              <option value="45">Em 45 dias</option>
              <option value="">Sem lembrete</option>
            </select>
          </label>
        </div>
        <button type="button" id="download-pet-ics-btn" class="btn btn-secondary btn-sm full-width">Salvar Lembrete na Agenda (.ics)</button>`;
      box.querySelector('#pet-breed').addEventListener('change', (e) => {
        const info = inferPetSizeFromBreed(e.target.value);
        const sel = document.getElementById('pet-size');
        if (sel && info.size) {
          sel.value = info.size;
          const prev = store.loadCustomerProfile();
          store.saveCustomerProfile({ ...prev, petSize: info.size });
          renderCatalog();
          showToast(`Raça ${info.name}: porte ${info.size} (${info.weightKg}) aplicado.`);
        }
      });
      box.querySelector('#download-pet-ics-btn').addEventListener('click', () => {
        const autoMod = window.VitrineMechanics['autoship-reminder'];
        const days = Number(document.getElementById('pet-remind-days').value || 30);
        if (autoMod) {
          downloadIcsFile(autoMod.buildPetReminderIcs(state.storeName, document.getElementById('pet-name').value, days), 'recompra-pet.ics');
          showToast('Lembrete .ics gerado offline!');
        }
      });
      return;
    }

    if (hasMech('inspection-checklist')) {
      const qModelEl = document.getElementById('quick-veh-model');
      const qPlateEl = document.getElementById('quick-veh-plate');
      const qModel = qModelEl ? qModelEl.value : '';
      const qPlate = qPlateEl ? qPlateEl.value : '';
      const sympBtns = (state.symptoms || ['Barulho ao frear', 'Revisão preventiva'])
        .map(s => `<button type="button" class="quick-tag-btn symp-btn" data-symp="${s}">${s}</button>`).join('');
      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="domain-grid-2">
          <label class="field-label">Veículo / Modelo *<input type="text" id="veh-model" list="fipe-vehicles-list" class="text-input" value="${qModel}" placeholder="Ex: Onix 1.0" /></label>
          <label class="field-label">Placa / KM<input type="text" id="veh-plate" class="text-input mono" value="${qPlate}" placeholder="ABC-1D23" /></label>
        </div>
        <div class="field-label">
          <label for="veh-symptom" class="field-label-text">Sintoma Relatado</label>
          <div class="quick-tags">${sympBtns}</div>
          <input type="text" id="veh-symptom" class="text-input" placeholder="Descreva o barulho ou revisão" />
        </div>`;
      box.querySelectorAll('.symp-btn').forEach(btn => {
        btn.addEventListener('click', () => { document.getElementById('veh-symptom').value = btn.dataset.symp; });
      });
      return;
    }

    box.classList.add('hidden');
    box.innerHTML = '';
  }

  function applyTheme() {
    const root = document.documentElement;
    const verticalKey = state.vertical || state.id || 'lanchonete';
    const ds = getDesignSystemForCategory(verticalKey);
    const archetype = state.brandArchetype || 'high-energy-food';
    const layoutMode = state.layout?.catalog || state.layoutMode || 'food-list';
    root.setAttribute('data-archetype', archetype);
    root.setAttribute('data-ds', ds.dsId);
    document.body.setAttribute('data-ds', ds.dsId);
    document.body.setAttribute('data-layout', layoutMode);

    const activeScheme = manualThemeOverride || ds.colorScheme || 'light';
    root.setAttribute('data-theme', activeScheme);

    const brandInput = {
      color: { seed: state.color?.seed || state.primaryColor || '#B42318' },
      type: state.type || { stack: 'geometric' },
      shape: state.shape || { radius: 'soft', density: 'regular' },
    };
    const tokens = generateBrandTokens(brandInput);
    const surf = ds.surfaces || {};

    root.style.setProperty('--canvas', surf.canvas || '#FFFFFF');
    root.style.setProperty('--surface-card', surf.card || '#FFFFFF');
    root.style.setProperty('--surface-muted', surf.muted || '#F1F5F9');
    root.style.setProperty('--surface-subtle', surf.subtle || '#F8FAFC');
    root.style.setProperty('--hairline', surf.hairline || 'rgba(15, 23, 42, 0.12)');
    root.style.setProperty('--text-primary', surf.textPrimary || '#0F172A');
    root.style.setProperty('--text-muted', surf.textMuted || '#334155');
    root.style.setProperty('--shadow-sm', surf.shadowCard || '0 1px 3px rgba(15, 23, 42, 0.06)');

    const brand = resolveBrandColors(ds, tokens.semantics, Boolean(state.colorCustomized));
    root.style.setProperty('--brand-primary', brand.primary);
    root.style.setProperty('--brand-on-primary', brand.onPrimary);
    root.style.setProperty('--brand-ink-accent', brand.inkAccent);
    root.style.setProperty('--brand-surface-tint', brand.surfaceTint);
    root.style.setProperty('--brand-border-tint', brand.borderTint);

    root.style.setProperty('--font-heading', ds.fontHeading || tokens.vertical.fontHeading);
    root.style.setProperty('--font-body', ds.fontBody || tokens.vertical.fontBody);
    root.style.setProperty('--ds-heading-weight', ds.headingWeight || '700');
    root.style.setProperty('--ds-heading-tracking', ds.letterSpacingHeading || '-0.02em');
    root.style.setProperty('--radius-sm', ds.controlRadius || tokens.vertical.radii.sm || '8px');
    root.style.setProperty('--radius-md', ds.cardRadius || tokens.vertical.radii.md || '12px');
    root.style.setProperty('--radius-box', boxRadiusFor(ds));
    root.style.setProperty('--radius-lg', tokens.vertical.radii.lg || '18px');

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', brand.primary);
    }

    const wcagBadge = document.getElementById('wcag-badge');
    if (wcagBadge) {
      wcagBadge.textContent = `${ds.label} • WCAG AA ${tokens.semantics.contrastWithSurface}:1`;
    }

    const name = state.identity?.name || state.storeName || 'VitrineZap';
    const initials = state.identity?.logo?.initials || state.logoInitials || name.slice(0, 2);
    document.getElementById('brand-mark-icon').textContent = initials.toUpperCase();
    document.getElementById('topbar-store-name').textContent = name;

    const geo = state.geo || {};
    const cityLabel = [geo.neighborhood, geo.city].filter(Boolean).join(' • ') || state.neighborhood || 'Atendimento Local';
    document.getElementById('topbar-city-badge').textContent = geo.city ? `${geo.city}${geo.state ? '-' + geo.state : ''}` : 'Local';
    document.getElementById('footer-store-info').textContent = `${name} • ${cityLabel}`;

    const hoursStr = `${state.openHour || '08:00'} - ${state.closeHour || '22:00'}`;
    const demoMode = isDemoModeActive();
    const openH = Number(String(state.openHour || '08:00').split(':')[0]) || 8;
    const demoHour = String(Math.min(23, openH + 1)).padStart(2, '0');
    const openEval = demoMode
      ? evaluateStoreOpenStatus(hoursStr, new Date(`2026-11-16T${demoHour}:30:00`))
      : evaluateStoreOpenStatus(hoursStr);
    const statusPill = document.getElementById('store-status-pill');
    statusPill.classList.toggle('closed', !openEval.isOpen);
    document.getElementById('store-status-text').textContent = demoMode && openEval.isOpen ? 'Aberto • Demo' : openEval.statusLabel;

    const modules = state.modules || {};
    const freeTxt = Number(state.freeDeliveryThreshold || 0) > 0 ? ` (Grátis > ${formatBrl(state.freeDeliveryThreshold)})` : '';
    const delivTxt = modules.osTecnica
      ? `Orçamento válido ${state.quoteValidityDays || 7} dias`
      : (modules.agendamento && !modules.freteKm
        ? 'Agendamento direto pelo WhatsApp'
        : (Number(state.deliveryFee || 0) > 0 ? `Entrega ${formatBrl(state.deliveryFee)}${freeTxt}` : 'Retirada no local'));
    const holidayTag = (holidayInfo?.nextHoliday && (verticalKey === 'floricultura' || verticalKey === 'barbearia'))
      ? ` • Próx: ${holidayInfo.nextHoliday.name}` : '';
    document.getElementById('store-meta-text').textContent = `${state.rating || '4.9'} • ${state.etaLabel || 'Hoje'} • ${delivTxt}${holidayTag}`;

    const promo = (state.coupons || [])[0];
    const heroCouponBtn = document.getElementById('hero-coupon-pill');
    if (promo) {
      const label = promo.type === 'percent' ? `${promo.value}% OFF` : `${formatBrl(promo.value)} OFF`;
      heroCouponBtn.textContent = `${promo.code} (${label})`;
      heroCouponBtn.dataset.code = promo.code;
      heroCouponBtn.classList.remove('hidden');
    } else {
      heroCouponBtn.classList.add('hidden');
    }

    renderVerticalContextSlot();

    const vocab = state.vocab || {};
    document.getElementById('cart-title').textContent = vocab.cartTitle || state.vocabulary?.cart || 'Sua Sacola';
    document.getElementById('send-wa-label').textContent = vocab.ctaBtn || state.vocabulary?.cta || 'Enviar no WhatsApp';
    document.getElementById('print-pdf-btn').textContent = vocab.pdfBtn || 'Resumo PDF';

    const tagsWrap = document.getElementById('quick-tags-wrap');
    const tags = state.quickTags || ['Nota Fiscal'];
    tagsWrap.innerHTML = tags.map(t => `<button type="button" class="quick-tag-btn" data-tag="${t}">+ ${t}</button>`).join('');
    tagsWrap.querySelectorAll('.quick-tag-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById('cust-notes');
        const curr = input.value.trim();
        input.value = curr ? `${curr}, ${btn.dataset.tag}` : btn.dataset.tag;
      });
    });

    renderDynamicDomainFields();
  }

  function hydrateCustomerProfile() {
    const profile = store.loadCustomerProfile();
    if (profile.name) document.getElementById('cust-name').value = profile.name;
    if (profile.phone) document.getElementById('cust-phone').value = profile.phone;
    if (profile.address) document.getElementById('cust-address').value = profile.address;
  }

  function forgetCustomerData() {
    if (!window.confirm('Apagar seus dados e pedidos salvos neste aparelho? Isso não pode ser desfeito.')) return;
    store.forgetCustomerData();
    ['cust-name', 'cust-phone', 'cust-address', 'cust-cep', 'cust-notes', 'cust-change', 'pet-name', 'pet-breed',
      'veh-plate', 'veh-model', 'veh-symptom', 'cake-message'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    renderReorderBanner();
    showToast('Seus dados foram apagados deste aparelho.');
  }

  function persistCustomerProfile() {
    const petNameEl = document.getElementById('pet-name');
    const petSizeEl = document.getElementById('pet-size');
    const prev = store.loadCustomerProfile();
    store.saveCustomerProfile({
      name: document.getElementById('cust-name').value.trim(),
      phone: document.getElementById('cust-phone').value.trim(),
      address: document.getElementById('cust-address').value.trim(),
      petName: petNameEl ? petNameEl.value.trim() : prev.petName,
      petSize: petSizeEl ? petSizeEl.value : prev.petSize,
    });
  }

  function initSwitcher() {
    const sel = document.getElementById('niche-switcher');
    sel.innerHTML = Object.values(NICHE_PRESETS)
      .map(p => `<option value="${p.id}" ${p.id === state.id ? 'selected' : ''}>${p.label} — ${p.storeName}</option>`)
      .join('');
    sel.addEventListener('change', async (e) => {
      const preset = NICHE_PRESETS[e.target.value];
      if (!preset) return;
      if (state.ownerEdited) store.saveState(state);
      store.protectOwnerState();
      state = JSON.parse(JSON.stringify(preset));
      activeMechanics = resolveActiveMechanics(state);
      cart = [];
      clearMap(selectedSlotMap);
      clearMap(selectedSizeMap);
      clearMap(osApprovedMap);
      globalBookingSlot = '';
      selectedBookingDayIso = toLocalIsoDate(new Date());
      document.getElementById('search-input').value = '';
      activeCategory = 'Todos';
      activeOccasion = 'Todas';
      activeSeverityFilter = 'todos';
      activeCouponCode = '';
      splitPeople = 1;
      payDeposit50Flag = false;
      surpriseGiftFlag = false;
      manualThemeOverride = null;
      selectedFipeVehicle = null;
      petClubActive = false;
      selectedBarberFilter = 'Todos';
      routeInfo = null;
      document.getElementById('coupon-input').value = '';
      store.saveState(state);
      await loadMechanicsOnDemand(activeMechanics);
      initOpenApisBackground();
      renderAll();
      window.scrollTo({ top: 0 });
      showToast(store.loadOwnerBackup() ? `Mostrando o exemplo "${preset.storeName}". Sua loja ficou guardada.` : `Mostrando o exemplo "${preset.storeName}".`,
        store.loadOwnerBackup() ? { actionLabel: 'Voltar para minha loja', onAction: restoreOwnerStore } : {});
    });
  }

  function renderCategories() {
    const activeItems = (state.items || []).filter(i => !i.paused);
    const cats = ['Todos', ...new Set(activeItems.map(i => i.category))];
    const wrap = document.getElementById('category-pills');
    wrap.innerHTML = cats.map(c =>
      `<button type="button" role="tab" aria-selected="${c === activeCategory ? 'true' : 'false'}" class="pill-btn ${c === activeCategory ? 'active' : ''}" data-cat="${c}">${c}</button>`
    ).join('');
    wrap.querySelectorAll('.pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat;
        renderCategories();
        renderCatalog();
        const freshBtn = wrap.querySelector(`.pill-btn[data-cat="${CSS.escape(activeCategory)}"]`);
        if (freshBtn && freshBtn.scrollIntoView) {
          freshBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
    });
  }

  function renderItemStepperOrBtn(item, customLabel, isMini = false) {
    const qtyInCart = cart.filter(c => c.id === item.id).reduce((s, c) => s + c.qty, 0);
    if (qtyInCart > 0 && !hasMech('slot-picker')) {
      return `<div class="qty-inline">
        <button type="button" class="card-dec-btn" data-id="${item.id}" aria-label="Remover 1 ${item.name}">-</button>
        <span>${qtyInCart}</span>
        <button type="button" class="card-inc-btn" data-id="${item.id}" aria-label="Adicionar 1 ${item.name}">+</button>
      </div>`;
    }
    if (isMini) return `<button type="button" class="mini-add-btn add-btn" data-id="${item.id}" aria-label="Adicionar ${escapeHtml(item.name)}">+</button>`;
    return `<button type="button" class="btn btn-primary btn-sm add-btn" data-id="${item.id}" aria-label="${escapeHtml(customLabel)}: ${escapeHtml(item.name)}">${customLabel}</button>`;
  }

  function renderCatalog() {
    // Loja grande (mais de 8 itens) sempre mostra a busca, mesmo nas homes que escondem a barra.
    document.body.dataset.catalogSize = (state.items || []).filter(i => !i.paused).length > 8 ? 'large' : 'small';
    const rawQ = (document.getElementById('search-input').value || '').trim();
    const q = rawQ;
    const verticalKey = state.vertical || state.id || 'lanchonete';
    let list = (state.items || []).filter(item => {
      if (item.paused) return false;
      const matchCat = activeCategory === 'Todos' || item.category === activeCategory;
      const matchText = searchMatches(item, q);
      if (hasMech('slot-picker') && selectedBarberFilter !== 'Todos') {
        if (!String(item.barber || '').includes(selectedBarberFilter)) return false;
      }
      if (hasMech('occasion-card-message') && activeOccasion !== 'Todas') {
        const occHay = `${item.name} ${item.description} ${item.category} ${item.yieldLabel || ''}`.toLowerCase();
        if (activeOccasion === 'Romântico' && !/rosa|orqu[ií]dea|buqu[eê]/i.test(occHay)) return false;
        if (activeOccasion === 'Aniversário' && !/girassol|buqu[eê]|orqu[ií]dea/i.test(occHay)) return false;
        if (activeOccasion === 'Agradecimento' && !/jiboia|orqu[ií]dea|cesta/i.test(occHay)) return false;
      }
      return matchCat && matchText;
    });

    if (sortMode === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    if (sortMode === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    if (sortMode === 'az') list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

    const grid = document.getElementById('catalog-grid');
    grid.className = 'catalog-grid';
    if (!list.length) {
      grid.innerHTML = rawQ
        ? `<div class="cart-empty">Nada encontrado para “${escapeHtml(rawQ)}”. Tente outra palavra ou pergunte para a loja no WhatsApp.
            <button type="button" id="clear-search-btn" class="btn btn-secondary btn-sm">Limpar busca</button></div>`
        : '<div class="cart-empty">Nenhum item nesta categoria agora.</div>';
      document.getElementById('clear-search-btn')?.addEventListener('click', () => {
        const input = document.getElementById('search-input');
        input.value = '';
        renderCatalog();
        input.focus();
      });
      return;
    }

    const layoutMode = state.layout?.catalog || state.layoutMode || 'list-thumb';
    const customHome = window.VitrineHomes && window.VitrineHomes[verticalKey];
    if (customHome && typeof customHome.renderCatalog === 'function') {
      customHome.renderCatalog(grid, list, {
        state,
        formatBrl,
        mechanics: window.VitrineMechanics || {},
        osApprovedMap,
        padariaMode,
        modaSizeFilter,
        petProfile: store.loadCustomerProfile(),
        petClubActive,
        petGroomingOnly,
        selectedPackIdxMap,
        getItemSwatches,
        renderRichItemArt,
        hasInCart: (id) => cart.some(c => c.id === id),
      });
    } else {
    const emblem = NICHE_EMBLEMS[verticalKey] || NICHE_EMBLEMS.lanchonete;
    const petMod = window.VitrineMechanics['autoship-reminder'];
    const inspMod = window.VitrineMechanics['inspection-checklist'];
    const petProfile = store.loadCustomerProfile();

    grid.innerHTML = list.map(item => {
      const swatches = verticalKey === 'moda' ? getItemSwatches(item) : [];
      const currSwatch = swatches.length ? (selectedSwatchMap[item.id] || swatches[0]) : null;
      if (currSwatch) selectedSwatchMap[item.id] = currSwatch;
      const richArt = !item.photoDataUrl ? renderRichItemArt(verticalKey, item, { swatchHex: currSwatch?.hex }) : '';
      const visualContent = item.photoDataUrl ? `<img src="${item.photoDataUrl}" alt="${escapeHtml(item.name)}" />` : (richArt || emblem);

      if (layoutMode === 'agenda-slots') {
        const slots = Array.isArray(item.slots) && item.slots.length ? item.slots : (state.scheduleWindows || ['09:30', '14:00']);
        const currSlot = selectedSlotMap[item.id] || slots[0];
        selectedSlotMap[item.id] = currSlot;
        return `<article class="agenda-card" data-open-id="${item.id}">
          <div class="agenda-card-head">
            <div>
              <h3>${item.name}</h3>
              <p class="food-desc">${item.description || ''}</p>
            </div>
            <div class="agenda-meta-col">
              <span class="agenda-duration mono">${item.prepTime || '40 min'}</span>
              ${item.barber ? `<div class="cart-row-sub" style="margin-top:4px;">${item.barber}</div>` : ''}
            </div>
          </div>
          <div class="agenda-slots-row" role="radiogroup" aria-label="Horários para ${item.name}">
            ${slots.map(sl => `<button type="button" role="radio" aria-checked="${sl === currSlot ? 'true' : 'false'}" class="slot-chip ${sl === currSlot ? 'active' : ''}" data-item="${item.id}" data-slot="${sl}">${sl}</button>`).join('')}
          </div>
          <div class="agenda-card-foot">
            <strong class="food-price mono">${formatBrl(item.price)}</strong>
            ${renderItemStepperOrBtn(item, `Agendar ${currSlot}`, false)}
          </div>
        </article>`;
      }

      if (layoutMode === 'variant-grid') {
        const sizes = Array.isArray(item.sizes) && item.sizes.length ? item.sizes : ['P', 'M', 'G'];
        const currSize = selectedSizeMap[item.id] || sizes[0];
        selectedSizeMap[item.id] = currSize;
        const swatchesHtml = swatches.length
          ? `<div class="swatch-dots-row" role="radiogroup" aria-label="Cores de ${item.name}">${swatches.map(sw =>
              `<button type="button" role="radio" aria-checked="${sw.name === currSwatch?.name ? 'true' : 'false'}" class="swatch-dot-btn ${sw.name === currSwatch?.name ? 'active' : ''}" data-item="${item.id}" data-sw="${sw.name}" aria-label="${sw.name}"><span class="swatch-circle" style="background:${sw.hex}"></span></button>`
            ).join('')}</div>`
          : '';
        return `<article class="fashion-card" data-open-id="${item.id}">
          <div class="fashion-visual card-art-svg">${visualContent}</div>
          <div class="fashion-body">
            ${currSwatch ? `<span class="fashion-color-tag">${currSwatch.name}</span>` : (item.colorTag ? `<span class="fashion-color-tag">${item.colorTag}</span>` : '')}
            <h3>${item.name}</h3>
            <span class="fashion-fabric-tag">${item.category} • Tech Respirável</span>
            ${swatchesHtml}
            <div class="size-chips-row" role="radiogroup" aria-label="Tamanhos de ${item.name}">
              ${sizes.map(sz => `<button type="button" role="radio" aria-checked="${sz === currSize ? 'true' : 'false'}" class="size-chip ${sz === currSize ? 'active' : ''}" data-item="${item.id}" data-size="${sz}">${sz}</button>`).join('')}
            </div>
            <strong class="bakery-price mono">${formatBrl(item.price)}</strong>
            <button type="button" class="bakery-cta add-btn" data-id="${item.id}" aria-label="Adicionar (${escapeHtml(currSize)}): ${escapeHtml(item.name)}">Adicionar (${currSize})</button>
          </div>
        </article>`;
      }

      if (layoutMode === 'bakery-editorial' || layoutMode === 'editorial-grid' || layoutMode === 'botanical-editorial') {
        return `<article class="bakery-card" data-open-id="${item.id}">
          <div class="bakery-top-art card-art-svg">${visualContent}</div>
          <div class="bakery-body">
            ${item.yieldLabel ? `<span class="bakery-yield">${item.yieldLabel}</span>` : ''}
            <h3>${item.name}</h3>
            <span class="bakery-price mono">${formatBrl(item.price)}</span>
            <button type="button" class="bakery-cta add-btn" data-id="${item.id}" aria-label="${escapeHtml((state.vocab && state.vocab.addBtn) || 'Encomendar')}: ${escapeHtml(item.name)}">${(state.vocab && state.vocab.addBtn) || 'Encomendar'}</button>
          </div>
        </article>`;
      }

      if (layoutMode === 'pet-recurring' || layoutMode === 'pet-packs') {
        const packs = Array.isArray(item.packOptions) ? item.packOptions : [];
        const pIdx = selectedPackIdxMap[item.id] ?? item.defaultPackIdx ?? 0;
        const activePack = packs[pIdx] || null;
        const baseP = activePack ? activePack.price : item.price;
        const dispPrice = petClubActive ? Number((baseP * 0.9).toFixed(2)) : baseP;
        let durationBadge = item.cycleLabel || '';
        if (hasMech('autoship-reminder') && petMod && activePack) {
          const kg = petMod.extractKgFromLabel(activePack.label);
          if (kg) {
            const days = petMod.calculateFoodDurationDays(kg, petProfile.petSize || 'Médio');
            durationBadge = `Dura ~${days} dias (${petProfile.petSize || 'Médio'})`;
          }
        }
        const chipsHtml = packs.length
          ? `<div class="pet-pack-chips" role="radiogroup" aria-label="Opções de ${item.name}">${packs.map((pk, idx) =>
              `<button type="button" role="radio" aria-checked="${idx === pIdx ? 'true' : 'false'}" class="pack-chip ${idx === pIdx ? 'active' : ''}" data-item="${item.id}" data-idx="${idx}">${pk.label}</button>`
            ).join('')}</div>`
          : '';
        return `<article class="pet-card" data-open-id="${item.id}">
          <div class="pet-card-head">
            <div>
              <h3>${item.name}</h3>
              <p class="food-desc">${item.description || ''}</p>
            </div>
            ${durationBadge ? `<span class="pet-cycle-badge">${durationBadge}</span>` : ''}
          </div>
          ${chipsHtml}
          <div class="pet-card-foot">
            <strong class="food-price mono">${formatBrl(dispPrice)}</strong>
            ${renderItemStepperOrBtn(item, '+ Selecionar', false)}
          </div>
        </article>`;
      }

      if (layoutMode === 'auto-blueprint' || layoutMode === 'checklist-table') {
        const sevKey = inspMod ? inspMod.getItemSeverity(item) : 'rotina';
        const sevMeta = inspMod ? inspMod.SEVERITY_MAP[sevKey] : { label: 'Rotina', badgeClass: 'sev-ok' };
        return `<article class="auto-card" data-open-id="${item.id}">
          <div class="auto-card-top">
            <div style="display:flex;gap:6px;align-items:center;">
              <span class="auto-sku">[${item.sku || 'OS-SRV'}]</span>
              ${hasMech('inspection-checklist') ? `<span class="sev-badge ${sevMeta.badgeClass}">${sevMeta.label}</span>` : ''}
            </div>
            <span class="auto-warranty">${item.warranty || 'Garantia 90 dias'}</span>
          </div>
          <h3>${item.name}</h3>
          <p class="food-desc">${item.description || ''}</p>
          <div class="auto-breakdown mono">
            <span>Peça: ${formatBrl(item.partsPrice || 0)}</span>
            <span>Mão de Obra: ${formatBrl(item.laborPrice ?? item.price)}</span>
            <span>${item.prepTime || '45 min'}</span>
          </div>
          <div class="auto-card-foot">
            <strong class="food-price mono">${formatBrl(item.price)}</strong>
            ${renderItemStepperOrBtn(item, '+ Incluir no orçamento', false)}
          </div>
        </article>`;
      }

      return `<article class="food-card" data-open-id="${item.id}">
        <div class="food-card-info">
          ${item.badge ? `<span class="food-badge">${item.badge}</span>` : ''}
          <h3>${item.name}</h3>
          <p class="food-desc">${item.description || ''}</p>
          <strong class="food-price mono">${formatBrl(item.price)}</strong>
        </div>
        <div class="food-thumb-wrap">
          ${visualContent}
          <div class="food-add-overlay">${renderItemStepperOrBtn(item, '+', true)}</div>
        </div>
      </article>`;
    }).join('');
    }

    grid.querySelectorAll('.os-approve-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = (state.items || []).find(i => i.id === btn.dataset.approveId && !i.paused);
        if (!item) return;
        const existing = cart.find(c => c.id === item.id);
        if (existing) {
          cart = cart.filter(c => c.id !== item.id);
          delete osApprovedMap[item.id];
        } else {
          osApprovedMap[item.id] = true;
          addItemToCart(item, 1, [], '', '', null);
        }
        renderCatalog();
        renderCart();
      });
    });

    // v19 r3: teclado e leitor de tela. O card inteiro so responde a toque/mouse; o nome do item
    // vira um botao focavel que abre os detalhes (vale para as 7 homes e o layout generico).
    grid.querySelectorAll('[data-open-id]').forEach(card => {
      const title = card.querySelector('h3, h4, [class*="-name"], [class*="-title"]');
      const item = (state.items || []).find(i => i.id === card.dataset.openId);
      if (!title || !item || title.querySelector('.card-open-btn')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card-open-btn';
      btn.setAttribute('aria-label', `Ver detalhes de ${item.name}`);
      while (title.firstChild) btn.appendChild(title.firstChild);
      title.appendChild(btn);
      btn.addEventListener('click', (e) => { e.stopPropagation(); openItemModal(item); });
    });

    grid.querySelectorAll('[data-open-id]').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const item = (state.items || []).find(i => i.id === card.dataset.openId);
        if (item) openItemModal(item);
      });
    });

    grid.querySelectorAll('.pack-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedPackIdxMap[btn.dataset.item] = Number(btn.dataset.idx);
        renderCatalog();
      });
    });

    grid.querySelectorAll('.slot-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedSlotMap[btn.dataset.item] = btn.dataset.slot;
        renderCatalog();
      });
    });

    grid.querySelectorAll('.size-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedSizeMap[btn.dataset.item] = btn.dataset.size;
        renderCatalog();
      });
    });

    grid.querySelectorAll('.swatch-dot-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const it = (state.items || []).find(i => i.id === btn.dataset.item);
        const listSw = it ? getItemSwatches(it) : [];
        const chosen = listSw.find(s => s.name === btn.dataset.sw);
        if (chosen) {
          selectedSwatchMap[btn.dataset.item] = chosen;
          renderCatalog();
        }
      });
    });

    grid.querySelectorAll('.add-btn, .card-inc-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = (state.items || []).find(i => i.id === btn.dataset.id && !i.paused);
        if (!item) return;
        const packs = Array.isArray(item.packOptions) ? item.packOptions : [];
        const pIdx = selectedPackIdxMap[item.id] ?? item.defaultPackIdx ?? 0;
        let pack = packs[pIdx] || null;
        let itemToAdd = item;
        if (petClubActive && verticalKey === 'petshop') {
          if (pack) pack = { ...pack, label: `${pack.label} (Clube -10%)`, price: Number((pack.price * 0.9).toFixed(2)) };
          else itemToAdd = { ...item, price: Number((item.price * 0.9).toFixed(2)) };
        }
        let variant = '';
        if (verticalKey === 'barbearia' && globalBookingSlot) variant = `Horário ${globalBookingSlot}`;
        else if (selectedSlotMap[item.id]) variant = `Horário ${selectedSlotMap[item.id]}`;
        else if (verticalKey === 'moda') {
          const chosenSz = selectedSizeMap[item.id] || (modaSizeFilter !== 'Todos' ? modaSizeFilter : (item.sizes || ['M'])[0]);
          const sw = selectedSwatchMap[item.id] || getItemSwatches(item)[0];
          variant = sw ? `Cor ${sw.name} • Tam. ${chosenSz}` : `Tam. ${chosenSz}`;
        } else if (selectedSizeMap[item.id]) {
          const sw = selectedSwatchMap[item.id];
          variant = sw ? `Cor ${sw.name} • Tam. ${selectedSizeMap[item.id]}` : `Tam. ${selectedSizeMap[item.id]}`;
        }

        addItemToCart(itemToAdd, 1, [], '', variant, pack);
        // Fluxo expresso (3-4 toques) na Barbearia via slot-picker
        if (hasMech('slot-picker')) {
          openCartDrawer(2);
        }
      });
    });

    grid.querySelectorAll('.card-dec-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const existing = cart.find(c => c.id === btn.dataset.id);
        if (existing) {
          existing.qty -= 1;
          if (existing.qty <= 0) cart = cart.filter(c => c.cartKey !== existing.cartKey);
          renderCatalog();
          renderCart();
        }
      });
    });
  }

  function getApprovedCartItems() {
    if (!hasMech('inspection-checklist')) return cart;
    return cart.filter(c => osApprovedMap[c.cartKey] !== false);
  }

  function getTotalsWithPromos() {
    const modules = state.modules || {};
    const activeItems = getApprovedCartItems();
    const rawSubtotal = activeItems.reduce((acc, item) => acc + Number(item.qty || 0) * getItemUnitPrice(item), 0);
    const dynamicBaseFee = routeInfo ? Number(routeInfo.deliveryFee) : Number(state.deliveryFee || 0);
    const freeProg = calculateFreeDeliveryProgress(rawSubtotal, state.freeDeliveryThreshold || 0, dynamicBaseFee);
    const fee = (deliveryMode === 'Entrega' && modules.freteKm) ? freeProg.effectiveDeliveryFee : 0;
    const { applied, discountAmount } = resolveCouponDiscount(rawSubtotal, activeCouponCode, state.coupons || []);
    const totals = calculateCartTotals(activeItems, fee, discountAmount);
    const payDeposit50 = Boolean((hasMech('deposit-pix') || modules.sinalPix) && payDeposit50Flag);
    const depositInfo = calculateDepositAmount(totals.total, 0.5);
    const split = calculateSplitBill(totals.total, splitPeople);
    return { totals, applied, freeProg, payDeposit50, depositInfo, split, activeItems };
  }

  // v19: "Pedir de novo" — reconstroi o ultimo carrinho desta loja com precos/disponibilidade atuais.
  function repeatLastOrder() {
    const rec = reconcileCart(store.loadLastCart(currentStoreId()), state.items);
    if (!rec.items.length) {
      showToast(rec.dropped.length ? 'Os itens do seu último pedido não estão disponíveis agora.' : 'Nenhum pedido anterior nesta loja.');
      return false;
    }
    cart = rec.items;
    cart.forEach(i => { if (i.cartKey) osApprovedMap[i.cartKey] = true; });
    const verticalKey = state.vertical || state.id || 'lanchonete';
    // v19 r22: agenda — usa o horário escolhido agora na agenda; sem escolha, avisa para escolher.
    if (verticalKey === 'barbearia' || rec.needsSlot) {
      cart.forEach(i => { if (!i.selectedVariant && Array.isArray(i.slots) && i.slots.length) i.selectedVariant = globalBookingSlot ? `Horário ${globalBookingSlot}` : ''; });
    }
    renderCatalog();
    renderCart();
    const notes = [];
    if (rec.needsSlot) notes.push(globalBookingSlot ? `horário ${globalBookingSlot} (confira na agenda)` : 'escolha o horário na agenda');
    if (rec.dropped.length) notes.push(`${rec.dropped.length} item(ns) indisponível(is) removido(s)`);
    if (rec.repriced) notes.push('preços atualizados');
    showToast(notes.length ? `Último pedido carregado: ${notes.join(', ')}.` : 'Último pedido carregado!');
    openCartDrawer();
    return true;
  }

  function renderReorderBanner() {
    const el = document.getElementById('reorder-banner');
    if (!el) return;
    // Orcamento de oficina depende de diagnostico: repetir nao faz sentido.
    const last = cart.length || state.domainMode === 'service-quote' ? [] : store.loadLastCart(currentStoreId());
    const rec = last.length ? reconcileCart(last, state.items) : { items: [] };
    if (!rec.items.length) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    const count = rec.items.reduce((n, i) => n + Number(i.qty || 1), 0);
    const total = rec.items.reduce((n, i) => n + Number(i.qty || 1) * getItemUnitPrice(i), 0);
    const names = rec.items.slice(0, 2).map(i => escapeHtml(i.name)).join(', ') + (rec.items.length > 2 ? '…' : '');
    el.innerHTML = `<div class="reorder-card">
        <div class="reorder-text"><strong>Pedir de novo?</strong> <span>${count} ${count === 1 ? 'item' : 'itens'} • ${formatBrl(total)} • ${names}</span></div>
        <button type="button" class="btn btn-primary btn-sm" id="reorder-btn">Repetir pedido</button>
      </div>`;
    el.classList.remove('hidden');
    el.querySelector('#reorder-btn').addEventListener('click', repeatLastOrder);
  }

  function renderCart() {
    renderReorderBanner();
    const wrap = document.getElementById('cart-items');
    const modules = state.modules || {};
    const { totals, applied, freeProg, payDeposit50, depositInfo, split } = getTotalsWithPromos();

    const topSlot = document.getElementById('cart-modules-top');
    let topHtml = '';
    if (hasMech('free-shipping-progress') && freeProg.enabled) {
      const fMod = window.VitrineMechanics['free-shipping-progress'];
      if (fMod) {
        topHtml += fMod.renderFreeBarHtml({
          enabled: freeProg.enabled,
          unlocked: freeProg.unlocked,
          remainingFormatted: formatBrl(freeProg.remaining),
          percent: freeProg.percent,
        });
      }
    }
    if (hasMech('deposit-pix')) {
      const dMod = window.VitrineMechanics['deposit-pix'];
      topHtml += dMod
        ? dMod.renderDepositSwitchHtml(payDeposit50Flag)
        : `<button type="button" id="pay-deposit-50" role="switch" aria-checked="${payDeposit50Flag ? 'true' : 'false'}" class="deposit-switch-btn ${payDeposit50Flag ? 'active' : ''}"><span>Pagar sinal de 50% via Pix agora</span><span class="switch-track"><span class="switch-thumb"></span></span></button>`;
    }
    topSlot.innerHTML = topHtml;

    const depBtn = document.getElementById('pay-deposit-50');
    if (depBtn) {
      depBtn.addEventListener('click', () => {
        payDeposit50Flag = !payDeposit50Flag;
        renderCart();
      });
    }

    const splitSlot = document.getElementById('cart-split-slot');
    if (modules.splitBill) {
      splitSlot.innerHTML = `<div id="split-bill-box" class="split-bill-box">
        <span class="split-label">Dividir entre:</span>
        <div class="split-controls">
          <button type="button" id="split-dec-btn" class="qty-btn" aria-label="Menos pessoas">-</button>
          <strong id="split-people-val" class="mono">${split.peopleCount}</strong>
          <span class="split-unit">pessoa(s)</span>
          <button type="button" id="split-inc-btn" class="qty-btn" aria-label="Mais pessoas">+</button>
        </div>
        <strong id="split-per-person-val" class="num-tabular split-amount">${split.perPersonFormatted}/pessoa</strong>
      </div>`;
      splitSlot.querySelector('#split-dec-btn').addEventListener('click', () => { if (splitPeople > 1) { splitPeople -= 1; renderCart(); } });
      splitSlot.querySelector('#split-inc-btn').addEventListener('click', () => { splitPeople += 1; renderCart(); });
    } else {
      splitSlot.innerHTML = '';
    }

    document.getElementById('cart-badge-count').textContent = String(totals.itemCount);
    document.getElementById('subtotal-val').textContent = formatBrl(totals.subtotal);
    document.getElementById('delivery-val').textContent = freeProg.unlocked && deliveryMode === 'Entrega' ? 'GRÁTIS' : formatBrl(totals.deliveryFee);
    document.getElementById('total-val').textContent = formatBrl(totals.total);
    document.getElementById('delivery-row').classList.toggle('hidden', !modules.freteKm || (deliveryMode !== 'Entrega' && totals.deliveryFee === 0));

    document.getElementById('deposit-summary-row').classList.toggle('hidden', !payDeposit50 || totals.total <= 0);
    document.getElementById('deposit-val').textContent = formatBrl(depositInfo.deposit);

    const discRow = document.getElementById('discount-row');
    if (totals.discount > 0 && applied) {
      discRow.classList.remove('hidden');
      document.getElementById('discount-code-label').textContent = `(${applied.code})`;
      document.getElementById('discount-val').textContent = `-${formatBrl(totals.discount)}`;
    } else {
      discRow.classList.add('hidden');
      document.getElementById('discount-code-label').textContent = '';
    }

    document.getElementById('clear-cart-btn').classList.toggle('hidden', cart.length === 0);

    const barCta = (state.vocab && state.vocab.barCta) || `Ver ${state.vocabulary?.cart || 'Sacola'}`;
    const mobileBarEl = document.getElementById('mobile-cart-bar');
    const mobileBadgeEl = document.getElementById('mobile-bar-badge');
    if (mobileBarEl) {
      mobileBarEl.setAttribute('data-empty', totals.itemCount === 0 ? 'true' : 'false');
    }
    mobileBadgeEl.textContent = String(totals.itemCount);
    if (totals.itemCount > prevRenderedCartCount) {
      mobileBadgeEl.classList.remove('badge-bump');
      void mobileBadgeEl.offsetWidth;
      mobileBadgeEl.classList.add('badge-bump');
    }
    prevRenderedCartCount = totals.itemCount;
    document.getElementById('mobile-cart-label').textContent = barCta;
    document.getElementById('mobile-cart-total').textContent = formatBrl(totals.total);

    if (!cart.length) {
      wrap.innerHTML = `<div class="cart-empty">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
        <span>Sua lista ainda está vazia. Escolha um item no catálogo para começar.</span>
        <button type="button" id="empty-explore-btn" class="btn btn-secondary btn-sm mobile-only-btn">Explorar vitrine</button>
      </div>`;
      const exploreBtn = wrap.querySelector('#empty-explore-btn');
      if (exploreBtn) exploreBtn.addEventListener('click', closeCartDrawer);
      document.getElementById('pix-box').classList.add('hidden');
      return;
    }

    const isOsApproval = hasMech('inspection-checklist');
    wrap.innerHTML = cart.map(c => {
      const packHtml = c.selectedPack ? `<div class="cart-row-sub">Opção: ${c.selectedPack}</div>` : '';
      const varHtml = c.selectedVariant ? `<div class="cart-row-sub">${c.selectedVariant}</div>` : '';
      const extrasNames = Array.isArray(c.selectedExtras) && c.selectedExtras.length
        ? `<div class="cart-row-sub">+ ${c.selectedExtras.map(e => escapeHtml(e.name)).join(', ')}</div>` : '';
      const osApproved = osApprovedMap[c.cartKey] !== false;
      const rightControl = isOsApproval
        ? `<button type="button" class="os-approve-btn" role="switch" aria-checked="${osApproved ? 'true' : 'false'}" data-key="${c.cartKey}" aria-label="${osApproved ? 'Aprovado' : 'Adiado'}: ${escapeHtml(c.name)}">${osApproved ? 'Aprovado' : 'Adiado'}</button>`
        : `<div class="qty-controls">
            <button type="button" class="qty-btn dec" data-key="${c.cartKey}" aria-label="Diminuir ${escapeHtml(c.name)}">-</button>
            <strong class="mono">${c.qty}</strong>
            <button type="button" class="qty-btn inc" data-key="${c.cartKey}" aria-label="Aumentar ${escapeHtml(c.name)}">+</button>
          </div>`;
      return `
        <div class="cart-row">
          <div>
            <div class="cart-row-name">${c.name}</div>
            ${packHtml}${varHtml}${extrasNames}
            <div class="cart-row-sub mono">${formatBrl(getItemUnitPrice(c))} un.</div>
          </div>
          ${rightControl}
        </div>`;
    }).join('');

    wrap.querySelectorAll('.os-approve-btn').forEach(b => b.addEventListener('click', () => {
      const curr = osApprovedMap[b.dataset.key] !== false;
      osApprovedMap[b.dataset.key] = !curr;
      renderCart();
    }));

    wrap.querySelectorAll('.inc').forEach(b => b.addEventListener('click', () => {
      const found = cart.find(c => c.cartKey === b.dataset.key);
      if (found) { found.qty += 1; renderCatalog(); renderCart(); }
    }));
    wrap.querySelectorAll('.dec').forEach(b => b.addEventListener('click', () => {
      const found = cart.find(c => c.cartKey === b.dataset.key);
      if (found) {
        found.qty -= 1;
        if (found.qty <= 0) cart = cart.filter(c => c.cartKey !== b.dataset.key);
        renderCatalog(); renderCart();
      }
    }));
  }

  function getCheckoutPayload() {
    const { totals, applied, freeProg, payDeposit50, activeItems } = getTotalsWithPromos();
    const dm = state.domainMode || 'food-delivery';
    const valOf = (id) => {
      const el = document.getElementById(id);
      return el ? String(el.value || '').trim() : '';
    };
    let cakeMessage = valOf('cake-message');
    if (hasMech('occasion-card-message')) {
      const occMod = window.VitrineMechanics['occasion-card-message'];
      cakeMessage = occMod ? occMod.formatCardSummary(cakeMessage, surpriseGiftFlag) : cakeMessage;
    }
    return {
      storeName: state.identity?.name || state.storeName,
      storeWhatsapp: storeWhatsapp(),
      customerName: valOf('cust-name'),
      customerPhone: valOf('cust-phone'),
      deliveryMode,
      address: valOf('cust-address'),
      paymentMethod,
      changeFor: valOf('cust-change'),
      splitPeople,
      notes: valOf('cust-notes'),
      deliveryFee: deliveryMode === 'Entrega' ? freeProg.effectiveDeliveryFee : 0,
      discount: totals.discount,
      couponCode: applied ? applied.code : '',
      items: activeItems,
      routeInfo,
      mode: state.mode,
      domainMode: dm,
      scheduleDate: valOf('sched-date'),
      scheduleWindow: valOf('sched-window'),
      cakeMessage,
      payDeposit50,
      petName: valOf('pet-name'),
      petSize: valOf('pet-size'),
      petRemindDays: valOf('pet-remind-days'),
      vehicleModel: valOf('veh-model') || valOf('quick-veh-model'),
      vehiclePlate: valOf('veh-plate') || valOf('quick-veh-plate'),
      vehicleSymptom: valOf('veh-symptom'),
    };
  }

  // v19 r4: o erro fica junto do campo (visível e anunciado pelo leitor de tela) e some quando a pessoa corrige.
  function markFieldError(id, message) {
    const field = document.getElementById(id);
    if (!field) return;
    const errId = `${id}-error`;
    let err = document.getElementById(errId);
    if (!err) {
      err = document.createElement('p');
      err.id = errId;
      err.className = 'field-error';
      err.setAttribute('role', 'alert');
      (field.closest('label') || field).insertAdjacentElement('afterend', err);
    }
    err.textContent = message;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', errId);
    field.addEventListener('input', () => {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
      err.remove();
    }, { once: true });
    field.focus();
  }

  function validateOrder() {
    const { activeItems } = getTotalsWithPromos();
    if (!activeItems.length) { showToast('Escolha pelo menos 1 item antes de enviar.'); return false; }
    if (hasMech('slot-picker') && activeItems.some(i => Array.isArray(i.slots) && i.slots.length && !/^Horário /.test(i.selectedVariant || ''))) {
      showToast('Escolha um horário na agenda antes de reservar.');
      return false;
    }
    const custName = document.getElementById('cust-name').value.trim();
    if (!custName) { markFieldError('cust-name', 'Escreva seu nome para a loja saber de quem é o pedido.'); return false; }
    if (paymentMethod === 'Dinheiro') {
      const changeRaw = (document.getElementById('cust-change')?.value || '').trim();
      const change = parseBrlInput(changeRaw);
      const total = getTotalsWithPromos().totals.total;
      if (changeRaw && !Number.isNaN(change) && change < total) {
        markFieldError('cust-change', `O troco precisa ser para um valor acima do total (${formatBrl(total)}).`);
        return false;
      }
    }
    const sched = document.getElementById('sched-date');
    if (sched && (!sched.value || sched.value < todayIsoLocal())) { markFieldError('sched-date', 'Escolha uma data a partir de hoje.'); return false; }
    persistCustomerProfile();
    return true;
  }

  // v19: pedidos "para agora" feitos fora do horario. Modos agendados/orcamento nao dependem do horario.
  const SCHEDULED_MODES = ['scheduled-order', 'floral-scheduled', 'service-booking', 'service-quote'];
  function closedOpensAtFor(payload) {
    if (isDemoModeActive() || SCHEDULED_MODES.includes(payload.domainMode) || payload.scheduleDate) return '';
    const status = evaluateStoreOpenStatus(`${state.openHour || '08:00'} - ${state.closeHour || '22:00'}`);
    return status.isOpen ? '' : status.openHour;
  }

  function handleSendWhatsApp() {
    if (!validateOrder()) return;
    const payload = getCheckoutPayload();
    const closedOpensAt = closedOpensAtFor(payload);
    // 1a passada so para os totais; o pedido e gravado e vira link de importacao para o lojista.
    const { totals } = buildWhatsAppOrderUrl(payload);
    store.saveLastCart(cart, currentStoreId());
    const record = store.recordOrder({ ...buildOrderRecord(payload, totals, 'WhatsApp'), ...(closedOpensAt ? { afterHours: true, opensAt: closedOpensAt } : {}) });
    const adminImportUrl = `${window.location.origin}${window.location.pathname}?admin=1#pedido=${encodeOrderImport(record)}`;
    const { url } = buildWhatsAppOrderUrl({ ...payload, adminImportUrl, closedOpensAt });
    renderStudioPanel();
    window.open(url, '_blank', 'noopener');
    showToast(closedOpensAt ? `Enviado. A loja está fechada: seu pedido será atendido a partir das ${closedOpensAt}.` : 'Aberto no WhatsApp!');
  }

  // v19 r6: contato da loja tem uma fonte só. O Estúdio grava em state.whatsapp/state.pixKey; o contact
  // do modelo de demonstração é só o valor inicial. Chave Pix apagada pelo lojista ('') não volta à da demo.
  function storeWhatsapp() {
    return state.whatsapp || state.contact?.whatsapp || '';
  }

  function storePixKey() {
    return typeof state.pixKey === 'string' ? state.pixKey : (state.contact?.pixKey || '');
  }

  function currentStoreId() {
    return state.vertical || state.id || 'lanchonete';
  }

  // v17: pedido salvo com os dados que a Area Admin de cada nicho precisa (fila, agenda, OS, entregas).
  function buildOrderRecord(payload, totals, channel) {
    return {
      storeId: currentStoreId(),
      status: 'novo',
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      channel,
      paymentMethod: payload.paymentMethod,
      deliveryMode: payload.deliveryMode,
      address: payload.address,
      itemCount: totals.itemCount,
      total: totals.total,
      items: (payload.items || []).slice(0, 30).map(i => ({
        id: i.id, name: i.name, category: i.category, qty: Number(i.qty || 1),
        variant: i.selectedVariant || '', pack: i.selectedPack || '', note: i.itemNote || '',
        price: getItemUnitPrice(i),
      })),
      scheduleDate: payload.scheduleDate,
      scheduleWindow: payload.scheduleWindow,
      cakeMessage: payload.cakeMessage,
      payDeposit50: Boolean(payload.payDeposit50),
      petName: payload.petName,
      petSize: payload.petSize,
      petRemindDays: payload.petRemindDays,
      vehicleModel: payload.vehicleModel,
      vehiclePlate: payload.vehiclePlate,
      vehicleSymptom: payload.vehicleSymptom,
      notes: payload.notes,
    };
  }

  function handleGeneratePix() {
    const { totals, payDeposit50, depositInfo, activeItems } = getTotalsWithPromos();
    if (!activeItems.length) { showToast('Adicione itens à sacola.'); return; }
    const pixKey = storePixKey();
    if (!pixKey) { showToast('Esta loja combina o pagamento pelo WhatsApp.'); return; }
    const pixValue = payDeposit50 ? depositInfo.deposit : totals.total;
    const merchantCity = state.geo?.city || 'Sorocaba';
    const merchantName = state.identity?.name || state.storeName;
    const code = generatePixBrCode({ pixKey, merchantName, merchantCity, amount: pixValue });
    document.getElementById('pix-box-title').textContent = payDeposit50 ? 'Sinal Pix 50%' : 'Pague com Pix';
    document.getElementById('pix-amount-badge').textContent = formatBrl(pixValue);
    document.getElementById('pix-qr-svg').innerHTML = renderQrSvg(code, 176);
    document.getElementById('pix-code-output').value = code;
    document.getElementById('pix-box').classList.remove('hidden');
  }

  // v19 r18: comprovante limpo (só ele vai para o papel/PDF), com itens, data e contato; não grava pedido no caixa.
  function handlePrintPdf() {
    if (!validateOrder()) return;
    const payload = getCheckoutPayload();
    const { totals, payDeposit50, depositInfo, activeItems } = getTotalsWithPromos();
    store.saveLastCart(cart, currentStoreId());

    const esc = escapeHtml;
    const pixKey = storePixKey();
    const merchantName = state.identity?.name || state.storeName || '';
    const merchantCity = state.geo?.city || 'Sorocaba';
    let pixQrHtml = '';
    if (pixKey) {
      const amt = payDeposit50 ? depositInfo.deposit : totals.total;
      pixQrHtml = `<div class="print-pix-qr"><p><strong>Pix (${formatBrl(amt)}):</strong></p>${renderQrSvg(generatePixBrCode({ pixKey, merchantName, merchantCity, amount: amt }), 140)}</div>`;
    }
    const docTitle = payload.domainMode === 'service-quote' ? 'Orçamento preliminar (válido 7 dias)' : 'Comprovante de pedido';
    const when = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    const wa = storeWhatsapp();
    const rows = activeItems.map(item => {
      const unit = getItemUnitPrice(item);
      const opt = [item.selectedVariant, ...(item.selectedExtras || []).map(e => `+ ${e.name}`)].filter(Boolean).join(' • ');
      return `<tr><td>${Number(item.qty || 1)}×</td><td>${esc(item.name)}${opt ? `<br><small>${esc(opt)}</small>` : ''}</td><td class="num">${formatBrl(unit * Number(item.qty || 1))}</td></tr>`;
    }).join('');
    let host = document.getElementById('print-receipt');
    if (!host) {
      host = document.createElement('div');
      host.id = 'print-receipt';
      host.className = 'print-receipt-host';
      document.body.appendChild(host);
    }
    host.innerHTML = `
      <h2>${esc(merchantName)}</h2>
      <p class="receipt-meta">${esc(docTitle)} • ${esc(when)}${wa ? ` • WhatsApp ${esc(wa)}` : ''}</p>
      <p><strong>Cliente:</strong> ${esc(payload.customerName)}${payload.customerPhone ? ` (${esc(payload.customerPhone)})` : ''}</p>
      ${payload.vehicleModel ? `<p><strong>Veículo:</strong> ${esc(payload.vehicleModel)}${payload.vehiclePlate ? ` | ${esc(payload.vehiclePlate)}` : ''}</p>` : ''}
      ${payload.scheduleDate ? `<p><strong>Data:</strong> ${esc(formatBrDate(payload.scheduleDate))}${payload.scheduleWindow ? `, ${esc(payload.scheduleWindow)}` : ''}</p>` : ''}
      <table class="receipt-items"><tbody>${rows}</tbody></table>
      ${totals.deliveryFee > 0 ? `<p>Entrega: ${formatBrl(totals.deliveryFee)}</p>` : ''}
      ${totals.discount > 0 ? `<p>Desconto: -${formatBrl(totals.discount)}</p>` : ''}
      <p class="receipt-total"><strong>Total: ${formatBrl(totals.total)}</strong></p>
      ${payDeposit50 ? `<p>Sinal (50%): ${formatBrl(depositInfo.deposit)} • Saldo na retirada: ${formatBrl(depositInfo.balance)}</p>` : ''}
      <p><strong>Pagamento:</strong> ${esc(payload.paymentMethod)}</p>
      ${pixQrHtml}`;
    document.body.classList.remove('printing-tent');
    document.body.classList.add('printing-receipt');
    const done = () => { document.body.classList.remove('printing-receipt'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000);
  }

  function renderStudioMechanicsComposer() {
    const wrap = document.getElementById('studio-mechanics-list');
    if (!wrap) return;
    const cat = state.vertical || state.id || 'lanchonete';
    const allowed = getAllowedMechanicsForCategory(cat);
    wrap.innerHTML = allowed.map(id => {
      const on = hasMech(id);
      return `<button type="button" class="mech-toggle-btn" data-mech="${id}" aria-pressed="${on ? 'true' : 'false'}">
        <span>${MECHANIC_LABELS[id] || id}</span>
        <strong class="mono">${on ? 'Ligado' : 'Desligado'}</strong>
      </button>`;
    }).join('');
    wrap.querySelectorAll('[data-mech]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.mech;
        const nextSet = new Set(activeMechanics);
        if (nextSet.has(id)) nextSet.delete(id);
        else nextSet.add(id);
        state.enabledMechanics = Array.from(nextSet);
        activeMechanics = resolveActiveMechanics(state);
        await loadMechanicsOnDemand(activeMechanics);
        saveOwnerState();
        renderAll();
      });
    });
  }

  function renderStudioPanel() {
    const today = toLocalIsoDate(new Date());
    const summary = store.getDailySummary(today, { storeId: currentStoreId() });
    document.getElementById('stat-today-count').textContent = String(summary.count);
    document.getElementById('stat-today-total').textContent = formatBrl(summary.totalRevenue);
    document.getElementById('stat-today-avg').textContent = formatBrl(summary.avgTicket);

    const city = state.geo?.city || 'Local';
    document.getElementById('studio-weather-badge').textContent = weatherInfo ? `${weatherInfo.label}` : `Clima ${city} (Open-Meteo)`;
    const stampEl = document.getElementById('studio-build-stamp');
    const buildMeta = document.querySelector('meta[name="build"]');
    if (stampEl) {
      stampEl.textContent = `Build ${buildMeta ? buildMeta.getAttribute('content') : 'v15-p0'} • ${(buildMeta && buildMeta.getAttribute('data-repo')) || 'vitrine-zap-local'}`;
    }
    document.getElementById('studio-pitch-callout').textContent = state.pitchTip || '';

    document.getElementById('cfg-name').value = state.identity?.name || state.storeName || '';
    document.getElementById('cfg-neighborhood').value = state.geo?.neighborhood || state.neighborhood || '';
    document.getElementById('cfg-tagline').value = state.identity?.tagline || state.tagline || '';
    document.getElementById('cfg-layout').value = state.layout?.catalog || state.layoutMode || 'list-thumb';
    document.getElementById('cfg-typestack').value = state.type?.stack || 'geometric';
    document.getElementById('cfg-radius').value = state.shape?.radius || 'soft';
    document.getElementById('cfg-whatsapp').value = storeWhatsapp();
    document.getElementById('cfg-pix').value = storePixKey();
    document.getElementById('cfg-delivery').value = Number(state.deliveryFee || 0);
    document.getElementById('cfg-free-threshold').value = Number(state.freeDeliveryThreshold || 0);
    document.getElementById('cfg-open').value = state.openHour || '08:00';
    document.getElementById('cfg-close').value = state.closeHour || '22:00';
    document.getElementById('cfg-color').value = state.color?.seed || state.primaryColor || '#B42318';

    renderStudioMechanicsComposer();

    const shareUrl = encodeMagicHash(window.location.href, {
      vertical: state.vertical || state.id || 'lanchonete',
      identity: {
        name: state.identity?.name || state.storeName,
        tagline: state.identity?.tagline || state.tagline,
        logo: { initials: state.logoInitials || (state.storeName || 'VZ').slice(0, 2) },
      },
      color: { seed: state.color?.seed || state.primaryColor || '#B42318' },
      type: { stack: state.type?.stack || 'geometric' },
      shape: { radius: state.shape?.radius || 'soft' },
      layout: { catalog: state.layout?.catalog || state.layoutMode || 'list-thumb' },
      geo: state.geo || { city: 'Sorocaba', state: 'SP', neighborhood: state.neighborhood },
      contact: { whatsapp: state.whatsapp },
    });

    document.getElementById('store-counter-qr').innerHTML = renderQrSvg(shareUrl, 132);
    document.getElementById('tent-store-name').textContent = state.identity?.name || state.storeName;
    document.getElementById('tent-qr-wrap').innerHTML = renderQrSvg(shareUrl, 210);
    document.getElementById('tent-store-phone').textContent = `WhatsApp: ${state.whatsapp || ''}`;

    const listEl = document.getElementById('admin-items-list');
    listEl.innerHTML = (state.items || []).map(item => `
      <div class="admin-item-row">
        <div><strong>${escapeHtml(item.name)}</strong> <span class="cart-row-sub">(${escapeHtml(item.category)}${item.paused ? ' • Pausado' : ''})</span></div>
        <div class="inline-actions">
          <input type="number" step="0.01" min="0" class="inline-price-input mono" data-id="${item.id}" value="${Number(item.price).toFixed(2)}" aria-label="Preço de ${escapeHtml(item.name)}" />
          <button type="button" class="btn btn-secondary btn-sm toggle-pause-btn" data-id="${item.id}">${item.paused ? 'Ativar' : 'Pausar'}</button>
          <button type="button" class="btn btn-secondary btn-sm remove-item-btn" data-id="${item.id}">Remover</button>
        </div>
      </div>`).join('');

    listEl.querySelectorAll('.inline-price-input').forEach(inp => {
      inp.addEventListener('change', () => {
        state.items = (state.items || []).map(i => i.id === inp.dataset.id ? { ...i, price: Math.max(0, Number(inp.value || 0)) } : i);
        saveOwnerState();
        renderCatalog();
        showToast('Preço atualizado.');
      });
    });
    listEl.querySelectorAll('.toggle-pause-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.items = (state.items || []).map(i => i.id === btn.dataset.id ? { ...i, paused: !i.paused } : i);
        saveOwnerState();
        renderAll();
      });
    });
    listEl.querySelectorAll('.remove-item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const items = state.items || [];
        const idx = items.findIndex(i => i.id === btn.dataset.id);
        if (idx < 0) return;
        const removed = items[idx];
        state.items = items.filter(i => i.id !== btn.dataset.id);
        saveOwnerState();
        renderAll();
        showToast(`"${removed.name}" removido.`, {
          actionLabel: 'Desfazer',
          onAction: () => {
            const next = [...(state.items || [])];
            next.splice(idx, 0, removed);
            state.items = next;
            saveOwnerState();
            renderAll();
            showToast('Produto de volta na vitrine.');
          },
        });
      });
    });

    const histEl = document.getElementById('order-history-list');
    const history = store.loadHistory({ storeId: currentStoreId() });
    histEl.innerHTML = history.length
      ? history.slice(0, 20).map(o => `
        <div class="admin-item-row">
          <div><strong>${escapeHtml(o.customerName)}</strong> <span class="cart-row-sub">(${escapeHtml(o.channel)} • ${escapeHtml(o.paymentMethod || 'Pix')})</span></div>
          <strong class="mono">${formatBrl(o.total)}</strong>
        </div>`).join('')
      : '<div class="cart-empty">Nenhum pedido registrado ainda.</div>';
  }

  function renderAll() {
    activeMechanics = resolveActiveMechanics(state);
    // v19 r6: sem chave Pix cadastrada o cliente nem vê o botão (o pagamento é combinado no WhatsApp).
    document.getElementById('gen-pix-btn').hidden = !storePixKey();
    const vKey = state.vertical || state.id || 'lanchonete';
    loadCategoryHome(vKey).then((mod) => {
      if (mod && (state.vertical || state.id) === vKey) {
        renderVerticalContextSlot();
        renderCatalog();
      }
    });
    applyTheme();
    renderCategories();
    renderCatalog();
    renderCart();
    renderStudioPanel();
  }

  function applyCouponCode(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) { activeCouponCode = ''; renderCart(); return; }
    const rawSubtotal = cart.reduce((acc, i) => acc + Number(i.qty || 0) * getItemUnitPrice(i), 0);
    const { applied } = resolveCouponDiscount(rawSubtotal || 100, clean, state.coupons || []);
    if (!applied) { showToast('Cupom não encontrado.'); return; }
    activeCouponCode = applied.code;
    document.getElementById('coupon-input').value = applied.code;
    renderCart();
    showToast(`Cupom ${applied.code} aplicado!`);
  }

  function setupVoiceDictation() {
    const btn = document.getElementById('voice-dictate-btn');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      btn.addEventListener('click', () => showToast('Ditado por voz não suportado neste navegador.'));
      return;
    }
    btn.addEventListener('click', () => {
      const rec = new SpeechRec();
      rec.lang = 'pt-BR';
      rec.interimResults = false;
      btn.classList.add('listening');
      rec.onresult = (evt) => {
        const transcript = evt.results[0][0].transcript;
        const target = document.getElementById('veh-symptom') || document.getElementById('cust-notes');
        target.value = target.value ? `${target.value}, ${transcript}` : transcript;
        showToast('Ditado capturado!');
      };
      rec.onend = () => btn.classList.remove('listening');
      rec.onerror = () => { btn.classList.remove('listening'); showToast('Não foi possível ouvir o áudio.'); };
      rec.start();
    });
  }

  function bindVisualViewportFix() {
    if (!window.visualViewport) return;
    window.visualViewport.addEventListener('resize', () => {
      const kb = Math.max(0, window.innerHeight - window.visualViewport.height);
      const aside = document.getElementById('cart-aside');
      if (aside.classList.contains('drawer-open')) aside.style.paddingBottom = `${22 + kb}px`;
    });
  }

  async function resolveGeoDelivery(customerCoords) {
    if (!customerCoords) return;
    const geo = state.geo || {};
    const storeCoords = (Number.isFinite(Number(geo.lat)) && Number.isFinite(Number(geo.lon)))
      ? { lat: Number(geo.lat), lng: Number(geo.lon) }
      : (SOROCABA_STORES_COORDS[state.id] || SOROCABA_STORES_COORDS.lanchonete);

    routeInfo = await calculateRouteAndDeliveryFee(storeCoords, customerCoords, {
      baseFee: Math.max(4, Number(state.deliveryFee || 4)),
      feeTable: geo.feeTable,
    });
    const card = document.getElementById('route-preview-card');
    card.classList.remove('hidden');
    document.getElementById('route-distance-label').textContent = `${routeInfo.distanceKm} km • ~${routeInfo.durationMinutes} min`;
    document.getElementById('route-fee-source').textContent = `Frete calculado: ${formatBrl(routeInfo.deliveryFee)} (${routeInfo.source})`;
    document.getElementById('route-svg-path').setAttribute('d', routeInfo.polylineSvgPath);
    document.getElementById('route-gmaps-link').href = routeInfo.googleMapsUrl;
    document.getElementById('route-waze-link').href = routeInfo.wazeUrl;
    renderCart();
  }

  async function initOpenApisBackground() {
    weatherInfo = await fetchSorocabaWeather(undefined, state.geo || {});
    holidayInfo = await fetchUpcomingHolidaysBR();
    const vKey = state.vertical || state.id;
    if (vKey === 'petshop') {
      const cat = await fetchDogBreedsCatalog();
      dogBreedsList = cat.breeds || [];
    }
    const dl = document.getElementById('fipe-vehicles-list');
    if (dl) {
      const vehicles = await searchFipeVehicles('');
      dl.innerHTML = vehicles.map(v => `<option value="${v}"></option>`).join('');
    }
    applyTheme();
  }

  function bindEvents() {
    bindVisualViewportFix();
    setupVoiceDictation();
    initOpenApisBackground();

    window.addEventListener('popstate', () => {
      if (adminUI) adminUI.close();
      closeFipeEstimatorModal();
      closeSizeGuideModal();
      closeItemModal();
      closeStudioModal();
      closeCartDrawer();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (document.getElementById('quote-view')) {
        closeQuoteView();
      } else if (adminUI && adminUI.isOpen()) {
        adminUI.close();
      } else if (!document.getElementById('size-guide-modal').classList.contains('hidden')) {
        closeSizeGuideModal();
      } else if (!document.getElementById('fipe-estimator-modal').classList.contains('hidden')) {
        closeFipeEstimatorModal();
      } else if (!document.getElementById('item-modal').classList.contains('hidden')) {
        closeItemModal();
      } else if (!document.getElementById('merchant-studio-modal').classList.contains('hidden')) {
        closeStudioModal();
      } else if (document.getElementById('cart-aside').classList.contains('drawer-open')) {
        closeCartDrawer();
      }
    });

    window.addEventListener('hashchange', async () => {
      if (window.location.hash && window.location.hash.includes('brand=')) {
        state = loadInitialState();
        activeMechanics = resolveActiveMechanics(state);
        await loadMechanicsOnDemand(activeMechanics);
        cart = [];
        activeCategory = 'Todos';
        renderAll();
        openLinkedItem();
      }
    });

    document.getElementById('lookup-cep-btn').addEventListener('click', async () => {
      try {
        const res = await lookupBrazilianCep(document.getElementById('cust-cep').value, undefined, state.geo || {});
        const addrEl = document.getElementById('cust-address');
        addrEl.value = `${res.street}${res.neighborhood ? ', ' + res.neighborhood : ''} — ${res.city}/${res.state}`;
        if (res.coords) {
          await resolveGeoDelivery(res.coords);
          showToast(`CEP encontrado (${res.source}): rota ${routeInfo.distanceKm} km`);
        } else {
          showToast(`Endereço preenchido (${res.source}).`);
        }
      } catch (err) {
        showToast(err.message || 'CEP inválido.');
      }
    });

    document.getElementById('use-gps-btn').addEventListener('click', () => {
      if (!navigator.geolocation) {
        showToast('GPS indisponível neste dispositivo.');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          document.getElementById('cust-address').value = `GPS (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)})`;
          await resolveGeoDelivery(coords);
          showToast(`Rota GPS calculada: ${routeInfo.distanceKm} km`);
        },
        () => showToast('Permita acesso à localização ou informe o CEP.')
      );
    });

    document.getElementById('search-input').addEventListener('input', renderCatalog);
    document.getElementById('sort-select').addEventListener('change', (e) => { sortMode = e.target.value; renderCatalog(); });
    document.getElementById('hero-coupon-pill').addEventListener('click', (e) => applyCouponCode(e.currentTarget.dataset.code));

    document.getElementById('open-studio-btn').addEventListener('click', openStudioModal);
    document.getElementById('close-studio-btn').addEventListener('click', closeStudioModal);
    document.getElementById('studio-backdrop').addEventListener('click', closeStudioModal);

    document.getElementById('close-size-guide-btn').addEventListener('click', closeSizeGuideModal);
    document.getElementById('size-guide-backdrop').addEventListener('click', closeSizeGuideModal);
    document.getElementById('fit-height-cm').addEventListener('input', updateVirtualFitRecommendation);
    document.getElementById('fit-weight-kg').addEventListener('input', updateVirtualFitRecommendation);

    document.getElementById('close-fipe-est-btn').addEventListener('click', closeFipeEstimatorModal);
    document.getElementById('fipe-estimator-backdrop').addEventListener('click', closeFipeEstimatorModal);
    document.getElementById('fipe-brand-select').addEventListener('change', async (e) => {
      const brandCode = e.target.value;
      const modSel = document.getElementById('fipe-model-select');
      const yrSel = document.getElementById('fipe-year-select');
      yrSel.innerHTML = '<option value="">Selecione o modelo</option>';
      yrSel.disabled = true;
      if (!brandCode) { modSel.disabled = true; return; }
      modSel.disabled = false;
      modSel.innerHTML = '<option value="">Carregando modelos...</option>';
      const { models } = await fetchFipeModels(brandCode);
      modSel.innerHTML = '<option value="">Selecione o modelo...</option>' +
        models.slice(0, 80).map(m => `<option value="${m.codigo}">${m.nome}</option>`).join('');
    });
    document.getElementById('fipe-model-select').addEventListener('change', async (e) => {
      const brandCode = document.getElementById('fipe-brand-select').value;
      const modelCode = e.target.value;
      const yrSel = document.getElementById('fipe-year-select');
      if (!modelCode) { yrSel.disabled = true; return; }
      yrSel.disabled = false;
      yrSel.innerHTML = '<option value="">Carregando anos...</option>';
      const { years } = await fetchFipeYears(brandCode, modelCode);
      yrSel.innerHTML = '<option value="">Selecione o ano...</option>' +
        years.map(y => `<option value="${y.codigo}">${y.nome}</option>`).join('');
    });
    document.getElementById('fipe-year-select').addEventListener('change', async (e) => {
      const brandCode = document.getElementById('fipe-brand-select').value;
      const modelCode = document.getElementById('fipe-model-select').value;
      const yearCode = e.target.value;
      if (!yearCode) return;
      selectedFipeVehicle = await fetchFipeVehicleDetail(brandCode, modelCode, yearCode);
      const qEl = document.getElementById('quick-veh-model');
      if (qEl && selectedFipeVehicle) {
        qEl.value = `${selectedFipeVehicle.brand} ${selectedFipeVehicle.model} (${selectedFipeVehicle.year})`;
      }
      renderFipeEstimateBox();
    });
    document.getElementById('fipe-km-input').addEventListener('input', renderFipeEstimateBox);
    document.getElementById('fipe-add-pack-btn').addEventListener('click', () => {
      if (!lastMaintenanceEstimate) return;
      const { veh, est } = lastMaintenanceEstimate;
      addItemToCart({
        id: `os-pred-${Date.now()}`,
        sku: 'OS-PRED',
        category: 'Revisão Preventiva',
        name: `${est.milestoneLabel} — ${est.vehicleName}`,
        price: est.totalAvg,
        partsPrice: Number((est.totalAvg * 0.62).toFixed(2)),
        laborPrice: Number((est.totalAvg * 0.38).toFixed(2)),
        severity: est.mileageKm >= 60000 ? 'critico' : 'atencao',
      }, 1);
      const qp = document.getElementById('quick-veh-plate');
      if (qp && !qp.value) qp.value = `${est.mileageKm.toLocaleString('pt-BR')} km`;
      const qm = document.getElementById('quick-veh-model');
      if (qm && !qm.value) qm.value = `${veh.brand} ${veh.model}`;
      closeFipeEstimatorModal();
      openCartDrawer(1);
      showToast('Pacote preditivo adicionado à OS!');
    });

    document.getElementById('theme-toggle-btn').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      manualThemeOverride = next;
      document.documentElement.setAttribute('data-theme', next);
      window.localStorage.setItem('vitrine_theme', next);
      applyTheme();
    });

    document.getElementById('wizard-next-btn').addEventListener('click', () => {
      const { activeItems } = getTotalsWithPromos();
      if (!activeItems.length) { showToast('Adicione pelo menos 1 item antes de continuar.'); return; }
      renderDynamicDomainFields();
      setWizardStep(2);
    });
    document.getElementById('wizard-back-btn').addEventListener('click', () => setWizardStep(1));

    document.getElementById('apply-coupon-btn').addEventListener('click', () => applyCouponCode(document.getElementById('coupon-input').value));
    document.getElementById('clear-cart-btn').addEventListener('click', () => { cart = []; renderCatalog(); renderCart(); });

    document.querySelectorAll('.seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        deliveryMode = btn.dataset.delivery;
        document.getElementById('address-wrap').classList.toggle('hidden', deliveryMode !== 'Entrega' || !state.modules?.freteKm);
        renderCart();
      });
    });

    document.querySelectorAll('.pay-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.pay-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        paymentMethod = btn.dataset.pay;
        document.getElementById('change-wrap').classList.toggle('hidden', paymentMethod !== 'Dinheiro');
      });
    });

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        document.querySelector(`.tab-pane[data-pane="${btn.dataset.tab}"]`).classList.add('active');
      });
    });

    document.getElementById('mobile-cart-bar').addEventListener('click', () => {
      openCartDrawer(hasMech('slot-picker') && cart.length > 0 ? 2 : 1);
    });
    document.getElementById('close-cart-drawer-btn').addEventListener('click', closeCartDrawer);
    document.getElementById('cart-backdrop').addEventListener('click', closeCartDrawer);

    document.getElementById('pdp-full-back-btn').addEventListener('click', closeItemModal);
    document.getElementById('close-item-modal-btn').addEventListener('click', closeItemModal);
    document.getElementById('item-modal-backdrop').addEventListener('click', closeItemModal);
    document.getElementById('modal-dec-btn').addEventListener('click', () => { if (modalState.qty > 1) { modalState.qty -= 1; updateModalCta(); } });
    document.getElementById('modal-inc-btn').addEventListener('click', () => { modalState.qty += 1; updateModalCta(); });
    document.getElementById('modal-add-btn').addEventListener('click', () => {
      if (!modalState.item) return;
      const vKey = state.vertical || state.id || 'lanchonete';
      let itemToAdd = modalState.item;
      let chosenPack = modalState.packOverride;
      if (modalState.customPriceOverride != null) {
        chosenPack = { label: modalState.customPackLabel || 'Personalizado', price: modalState.customPriceOverride };
      }
      if (petClubActive && vKey === 'petshop') {
        if (chosenPack) chosenPack = { ...chosenPack, label: `${chosenPack.label} (Clube -10%)`, price: Number((chosenPack.price * 0.9).toFixed(2)) };
        else itemToAdd = { ...itemToAdd, price: Number((itemToAdd.price * 0.9).toFixed(2)) };
      }
      const noteVal = modalState.floralMsg ? `Cartão: ${modalState.floralMsg}` : document.getElementById('modal-item-note').value;
      addItemToCart(itemToAdd, modalState.qty, modalState.selectedExtras, noteVal, modalState.selectedVariant, chosenPack);
      const savedFloralMsg = modalState.floralMsg;
      closeItemModal();
      if (savedFloralMsg) {
        const cakeEl = document.getElementById('cake-message');
        if (cakeEl) cakeEl.value = savedFloralMsg;
      }
      if (hasMech('slot-picker')) openCartDrawer(2);
      else showToast(`${itemToAdd.name} adicionado!`);
    });

    document.getElementById('send-wa-btn').addEventListener('click', handleSendWhatsApp);
    document.getElementById('gen-pix-btn').addEventListener('click', handleGeneratePix);
    document.getElementById('print-pdf-btn').addEventListener('click', handlePrintPdf);

    document.getElementById('copy-pix-btn').addEventListener('click', async () => {
      if (navigator.clipboard) await navigator.clipboard.writeText(document.getElementById('pix-code-output').value);
      showToast('Código Pix copiado.');
    });

    document.getElementById('copy-store-link-btn').addEventListener('click', async () => {
      const url = buildStoreLink();
      if (navigator.clipboard) await navigator.clipboard.writeText(url);
      const tooMany = (state.items || []).length > CATALOG_MAX_ITEMS;
      showToast(!state.whatsapp ? 'Link copiado, mas a loja ainda está sem WhatsApp: os pedidos não vão chegar. Coloque seu número no Estúdio.'
        : tooMany ? `Link copiado! Para caber no WhatsApp, o link leva os ${CATALOG_MAX_ITEMS} primeiros produtos (deixe os mais vendidos no topo).`
          : 'Link da loja copiado! Mande para seus clientes pelo WhatsApp ou Instagram.');
    });

    document.getElementById('print-table-tent-btn').addEventListener('click', () => {
      document.body.classList.add('printing-tent');
      window.print();
      setTimeout(() => document.body.classList.remove('printing-tent'), 500);
    });

    document.getElementById('item-photo-input').addEventListener('change', async (e) => {
      pendingPhotoDataUrl = await compressImageToWebp(e.target.files[0]);
      if (pendingPhotoDataUrl) showToast('Foto pronta para salvar (já reduzida para abrir rápido no celular).');
    });

    document.getElementById('store-config-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.storeName = document.getElementById('cfg-name').value.trim();
      state.neighborhood = document.getElementById('cfg-neighborhood').value.trim();
      state.tagline = document.getElementById('cfg-tagline').value.trim();
      state.layoutMode = document.getElementById('cfg-layout').value;
      state.whatsapp = document.getElementById('cfg-whatsapp').value.trim();
      state.pixKey = document.getElementById('cfg-pix').value.trim();
      state.contact = { ...(state.contact || {}), whatsapp: state.whatsapp, pixKey: state.pixKey };
      state.deliveryFee = Number(document.getElementById('cfg-delivery').value || 0);
      state.freeDeliveryThreshold = Number(document.getElementById('cfg-free-threshold').value || 0);
      state.openHour = document.getElementById('cfg-open').value || '08:00';
      state.closeHour = document.getElementById('cfg-close').value || '22:00';
      const pickedColor = document.getElementById('cfg-color').value;
      if (pickedColor.toLowerCase() !== String(state.color?.seed || state.primaryColor || '').toLowerCase()) state.colorCustomized = true;
      state.primaryColor = pickedColor;

      state.identity = {
        ...(state.identity || {}),
        name: state.storeName,
        tagline: state.tagline,
        logo: { ...(state.identity?.logo || {}), initials: state.storeName.slice(0, 2).toUpperCase() },
      };
      state.color = { ...(state.color || {}), seed: state.primaryColor };
      state.type = { ...(state.type || {}), stack: document.getElementById('cfg-typestack').value };
      state.shape = { ...(state.shape || {}), radius: document.getElementById('cfg-radius').value };
      state.layout = { ...(state.layout || {}), catalog: state.layoutMode };
      state.geo = { ...(state.geo || {}), neighborhood: state.neighborhood };

      saveOwnerState();
      renderAll();
      showToast('Identidade da marca salva!');
    });

    document.getElementById('add-item-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.items = [...(state.items || []), {
        id: 'item-' + Date.now(),
        sku: 'OS-' + Date.now().toString().slice(-3),
        category: document.getElementById('item-category').value.trim(),
        name: document.getElementById('item-name').value.trim(),
        price: Number(document.getElementById('item-price').value || 0),
        prepTime: document.getElementById('item-prep').value.trim(),
        description: document.getElementById('item-desc').value.trim(),
        photoDataUrl: pendingPhotoDataUrl,
        paused: false,
      }];
      pendingPhotoDataUrl = '';
      saveOwnerState();
      e.target.reset();
      renderAll();
      showToast('Produto adicionado!');
    });

    document.getElementById('export-csv-btn').addEventListener('click', () => {
      const csv = exportOrdersCsv(store.loadHistory({ storeId: currentStoreId() }));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      a.download = `pedidos-${state.id || 'vitrinezap'}.csv`;
      a.click();
    });
    document.getElementById('clear-history-btn').addEventListener('click', () => { store.clearHistory(); renderStudioPanel(); });
    document.getElementById('export-json-btn').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
      a.download = `vitrine-zap-${state.id || 'loja'}.json`;
      a.click();
    });
    document.getElementById('import-json-input').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = sanitizeUntrusted(JSON.parse(reader.result));
          const check = validateBrandConfig(parsed);
          if (!check.valid) {
            showToast(`Config inválida: ${check.errors[0]}`);
            return;
          }
          state = mergePresetWithBrand(state, parsed);
          if (Array.isArray(parsed.items)) state.items = parsed.items;
          saveOwnerState();
          renderAll();
          showToast('Backup validado e importado!');
        } catch {
          showToast('Esse arquivo não é uma cópia da loja.');
        }
      };
      reader.readAsText(file);
    });
  }

  // v18: Area do Negocio (gestao por nicho) — logica em src/admin/admin-core.js, UI em src/admin/admin-ui.js.
  // Carregado sob demanda: o cliente final nunca baixa o JS/CSS da gestao (performance/LCP).
  let adminUI = null;
  let adminLoading = null;

  function loadAsset(tag, attrs) {
    return new Promise((resolve, reject) => {
      const node = document.createElement(tag);
      Object.assign(node, attrs);
      node.onload = resolve;
      node.onerror = () => reject(new Error(`Falha ao carregar ${attrs.src || attrs.href}`));
      document.head.appendChild(node);
    });
  }

  function ensureAdminUI() {
    if (adminUI) return Promise.resolve(adminUI);
    if (!adminLoading) {
      adminLoading = Promise.all([
        loadAsset('link', { rel: 'stylesheet', href: './styles/admin.css' }),
        loadAsset('script', { src: './src/photos.js' }),
        loadAsset('script', { src: './src/admin/admin-core.js' }).then(() => loadAsset('script', { src: './src/admin/admin-ui.js' })),
      ]).then(() => {
        adminUI = window.VitrineAdminUI.create({
          store,
          getState: () => state,
          setItems: (items) => { state.items = items; saveOwnerState(); renderAll(); },
          formatBrl,
          escapeHtml,
          showToast,
          isDemo: () => isDemoModeActive(),
        });
        adminUI.bind();
        return adminUI;
      }).catch((err) => {
        adminLoading = null;
        showToast('Não foi possível abrir a Gestão. Verifique a conexão.');
        throw err;
      });
    }
    return adminLoading;
  }

  async function openBusinessAdmin(tab) {
    try { await ensureAdminUI(); } catch { return; }
    closeStudioModal();
    closeCartDrawer();
    adminUI.open(tab);
    pushOverlayHistory('admin');
  }

  // v20: orçamento por link — tela do cliente (#orcamento=...). Nada sai daqui sem o toque do cliente.
  let quoteViewOpener = null;
  function closeQuoteView() {
    const wrap = document.getElementById('quote-view');
    if (!wrap) return;
    setBackgroundInert(wrap, false);
    wrap.remove();
    document.body.classList.remove('qv-lock');
    const back = quoteViewOpener;
    quoteViewOpener = null;
    if (back && document.contains(back)) { try { back.focus({ preventScroll: true }); } catch { /* ignore */ } }
  }
  function openQuoteView(token) {
    const Q = window.VitrineQuote;
    const q = Q && Q.decodeQuoteLink(token);
    if (!q) { closeQuoteView(); showToast('Link de orçamento inválido ou incompleto. Peça um novo à loja.'); return false; }
    closeQuoteView();
    quoteViewOpener = document.activeElement && document.activeElement !== document.body ? document.activeElement : lastActivatedEl;
    const selected = new Set(q.items.map((it, idx) => (it.optional ? idx : -1)).filter(i => i >= 0));
    const wrap = document.createElement('div');
    wrap.id = 'quote-view';
    wrap.className = 'quote-view';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'qv-title');
    wrap.innerHTML = `<div class="qv-sheet"><button type="button" class="qv-close btn btn-ghost" aria-label="Fechar orçamento">✕</button>
      <div id="qv-body"></div>
      <div class="qv-actions" id="qv-actions">
        <button type="button" class="btn btn-primary btn-block" id="qv-approve">Aprovar e avisar a loja</button>
        <button type="button" class="btn btn-secondary btn-block" id="qv-doubt">Tenho uma dúvida</button>
      </div>
      <div id="qv-done" class="qv-done" hidden></div></div>`;
    document.body.appendChild(wrap);
    document.body.classList.add('qv-lock');
    setBackgroundInert(wrap, true);
    const body = wrap.querySelector('#qv-body');
    const paint = () => { body.innerHTML = Q.renderQuoteView(q, [...selected], { formatBrl, todayIso: todayIsoLocal() }); };
    paint();
    const waTo = (text) => `https://wa.me/${Q.waNumber(q.storeWhatsapp)}?text=${encodeURIComponent(text)}`;
    body.addEventListener('change', (e) => {
      const idx = e.target.dataset && e.target.dataset.quoteOpt;
      if (idx === undefined) return;
      if (e.target.checked) selected.add(Number(idx)); else selected.delete(Number(idx));
      const total = Q.quoteTotals(q.items, [...selected]).total;
      paint();
      body.querySelector(`[data-quote-opt="${Number(idx)}"]`)?.focus();
      showToast(`Total: ${formatBrl(total)}`);
    });
    wrap.querySelector('#qv-doubt').addEventListener('click', () => {
      window.open(waTo(`Olá! Tenho uma dúvida sobre o orçamento ${q.id}${q.vehicle ? ` (${q.vehicle})` : ''}:`), '_blank', 'noopener');
    });
    wrap.querySelector('#qv-approve').addEventListener('click', () => {
      const sel = [...selected];
      const adminUrl = `${window.location.origin}${window.location.pathname}?admin=1#aprovacao=${Q.encodeApproval(q, sel)}`;
      const approveUrl = waTo(Q.approvalMessage(q, sel, adminUrl, formatBrl));
      window.open(approveUrl, '_blank', 'noopener');
      const dep = Q.depositAmount(q, sel);
      const done = wrap.querySelector('#qv-done');
      let pix = '';
      if (dep > 0 && q.pixKey) {
        try {
          const code = generatePixBrCode({ pixKey: q.pixKey, merchantName: q.storeName || 'Loja', amount: dep, txid: q.id.replace(/[^A-Za-z0-9]/g, '') });
          pix = `<p>Para confirmar, pague o sinal de <strong class="num-tabular">${escapeHtml(formatBrl(dep))}</strong> por Pix:</p>
            <div class="qv-qr">${renderQrSvg(code, 168)}</div>
            <p class="qv-pix-to">Pix para: <strong>${escapeHtml(q.pixKey)}</strong>. Confira se o recebedor é ${escapeHtml(q.storeName || 'a loja')} no app do banco antes de pagar.</p>
            <label class="field-label-text" for="qv-pix">Pix copia e cola</label>
            <textarea id="qv-pix" class="text-input" rows="3" readonly>${escapeHtml(code)}</textarea>
            <button type="button" class="btn btn-secondary btn-block" id="qv-copy">Copiar código Pix</button>`;
        } catch { pix = ''; }
      }
      // window.open com noopener não diz se o WhatsApp abriu: não afirmamos envio e deixamos reenviar.
      done.innerHTML = `<p class="qv-ok" tabindex="-1">Abrimos o WhatsApp com sua aprovação: toque em Enviar para avisar a loja.</p>
        <a class="btn btn-secondary btn-block" id="qv-resend" href="${escapeHtml(approveUrl)}" target="_blank" rel="noopener">Não abriu? Enviar aprovação de novo</a>${pix}`;
      done.hidden = false;
      wrap.querySelector('#qv-actions').hidden = true;
      body.querySelectorAll('[data-quote-opt]').forEach(i => { i.disabled = true; });
      done.querySelector('#qv-copy')?.addEventListener('click', () => {
        const ta = done.querySelector('#qv-pix');
        (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(() => showToast('Código Pix copiado ✔')).catch(() => { ta.select(); showToast('Selecione e copie o código.'); });
      });
      done.querySelector('.qv-ok').focus();
    });
    wrap.querySelector('.qv-close').addEventListener('click', () => {
      closeQuoteView();
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch { /* ignore */ }
    });
    requestAnimationFrame(() => { const t = wrap.querySelector('#qv-title'); if (t) { t.setAttribute('tabindex', '-1'); t.focus(); } });
    return true;
  }

  // Cliente tocou num segundo link de orçamento com a aba já aberta: só o # muda, sem recarregar.
  window.addEventListener('hashchange', async () => {
    const h = window.location.hash;
    if (h.startsWith('#orcamento=')) {
      openQuoteView(h.slice('#orcamento='.length));
    } else if (h.startsWith('#aprovacao=')) {
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch { /* ignore */ }
      try { await ensureAdminUI(); adminUI.applyApprovalToken(h.slice('#aprovacao='.length)); openBusinessAdmin('quotes'); } catch { /* já avisou */ }
    }
  });

  async function bootstrap() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    initTheme();
    try { store.applyRetention(); } catch { /* armazenamento indisponivel */ }
    hydrateCustomerProfile();
    document.getElementById('forget-me-btn')?.addEventListener('click', forgetCustomerData);
    await loadMechanicsOnDemand(activeMechanics);
    await loadCategoryHome(state.vertical || state.id || 'lanchonete');
    initSwitcher();
    bindEvents();
    renderAll();
    document.body.classList.remove('booting');
    openLinkedItem();
    if (store.loadOwnerBackup() && !state.ownerEdited) {
      showToast('Sua loja ficou guardada neste aparelho.', { actionLabel: 'Voltar para minha loja', onAction: restoreOwnerStore });
    }
    document.getElementById('open-admin-btn').addEventListener('click', () => openBusinessAdmin());
    document.getElementById('studio-open-admin-btn').addEventListener('click', () => openBusinessAdmin());
    // v18: lojista tocou em "registrar na Gestao" no WhatsApp -> importa o pedido neste aparelho.
    if (window.location.hash.startsWith('#pedido=')) {
      const imported = decodeOrderImport(window.location.hash.slice('#pedido='.length));
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch { /* ignore */ }
      if (imported) {
        const res = store.importOrder(imported, { storeId: currentStoreId() });
        showToast(res.created ? `Pedido ${imported.id} registrado na Gestão` : `Pedido ${imported.id} já estava registrado`);
        openBusinessAdmin('orders');
        return;
      }
      showToast('Link de pedido inválido.');
    }
    if (window.location.hash.startsWith('#orcamento=')) {
      if (openQuoteView(window.location.hash.slice('#orcamento='.length))) return;
    }
    // v20: lojista tocou em "Registrar na Gestão" na aprovação do cliente.
    if (window.location.hash.startsWith('#aprovacao=')) {
      const token = window.location.hash.slice('#aprovacao='.length);
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search.replace(/[?&]admin=1/, '')); } catch { /* ignore */ }
      try {
        await ensureAdminUI();
        adminUI.applyApprovalToken(token);
        openBusinessAdmin('quotes');
      } catch { /* ensureAdminUI já avisou */ }
      return;
    }
    const bootParams = new URLSearchParams(window.location.search);
    if (bootParams.get('studio') === '1') {
      openStudioModal();
    }
    if (bootParams.get('admin') === '1' || window.location.hash === '#admin') {
      openBusinessAdmin(bootParams.get('aba') || undefined);
    }
  }

  bootstrap();
})();
