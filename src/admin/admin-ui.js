/*
 * VitrineZap v18 — UI da Area do Negocio.
 * Renderiza o painel de gestao por nicho sobre window.VitrineAdmin (logica pura).
 * Todo dado de pedido/cliente passa por escapeHtml antes de ir para innerHTML.
 */
(function (root) {
  'use strict';

  const STATUS_MESSAGES = {
    lanchonete: { preparo: 'Seu pedido já está na chapa! 🍔', saiu: 'Seu pedido está pronto / saiu para entrega! 🛵', entregue: 'Pedido entregue. Bom apetite e obrigado!' },
    padaria: { producao: 'Sua encomenda entrou em produção! 🎂', pronta: 'Sua encomenda está pronta para retirada.', entregue: 'Obrigado pela preferência!' },
    petshop: { atendimento: 'Seu pet já está no banho! 🛁', pronto: 'Seu pet está cheiroso e pronto para buscar! 🐾', entregue: 'Obrigado! Até o próximo banho.' },
    oficina: { aprovado: 'Orçamento aprovado. Já separamos as peças.', servico: 'Seu veículo está em serviço agora. 🔧', pronto: 'Seu veículo está pronto para retirada!', entregue: 'Obrigado! Garantia registrada na sua OS.' },
    barbearia: { atendido: 'Valeu pela visita! Quer já deixar o próximo horário reservado?', faltou: 'Sentimos sua falta hoje. Quer remarcar seu horário?' },
    moda: { separado: 'Seu pedido foi separado! 👕', enviado: 'Seu pedido foi enviado.', entregue: 'Pedido entregue! Qualquer ajuste de tamanho, é só chamar.' },
    floricultura: { montagem: 'Seu arranjo está sendo montado agora. 💐', saiu: 'Seu presente saiu para entrega!', entregue: 'Entregue com carinho. Obrigado!' },
  };

  function create(deps) {
    const A = root.VitrineAdmin;
    const { store, getState, setItems, formatBrl, escapeHtml: esc, showToast, isDemo } = deps;
    let activeTab = 'dashboard';
    let orderFilter = 'abertos';
    let selectedDay = A.localIsoDate(Date.now());
    let lastTrigger = null;
    let refreshTimer = null;

    const el = (id) => document.getElementById(id);
    const vertical = () => { const s = getState(); return s.vertical || s.id || 'lanchonete'; };
    const spec = () => A.getAdminSpec(vertical());
    const today = () => A.localIsoDate(Date.now());
    const brl = (n) => esc(formatBrl(Number(n || 0)));

    function adminData() { return store.loadAdminData(vertical()); }
    function saveAdminData(patch) { store.saveAdminData(vertical(), { ...adminData(), ...patch }); }

    // Pedidos reais da loja; em modo demo sem pedidos reais, usa um conjunto demo persistido por nicho.
    function loadOrders() {
      const real = store.loadHistory({ storeId: vertical() });
      if (real.length || !isDemo()) return { orders: real, demo: false };
      const data = adminData();
      if (!Array.isArray(data.demoOrders) || !data.demoOrders.length) {
        data.demoOrders = A.buildDemoOrders(vertical(), getState().items || [], Date.now());
        store.saveAdminData(vertical(), data);
      }
      return { orders: data.demoOrders, demo: true };
    }

    function patchOrder(id, patch) {
      const { demo } = loadOrders();
      if (demo) {
        const data = adminData();
        data.demoOrders = (data.demoOrders || []).map(o => (o.id === id ? { ...o, ...patch } : o));
        store.saveAdminData(vertical(), data);
      } else {
        store.updateOrder(id, patch);
      }
    }

    function waLink(order, status, note) {
      const msg = (STATUS_MESSAGES[vertical()] || {})[status];
      if (!order.customerPhone || !msg) return '';
      const name = String(order.customerName || '').split(' ')[0];
      const text = `Olá${name ? ', ' + name : ''}! ${msg}${note ? ' ' + note : ''} (${storeName()} • ${order.id})`;
      return A.buildWhatsAppLink(order.customerPhone, text);
    }

    const storeName = () => getState().identity?.name || getState().storeName || '';

    // v20: pacotes e fidelidade. Em demo, usa um "clube" de exemplo separado do real.
    function loadClub() {
      const { orders, demo } = loadOrders();
      const data = adminData();
      if (demo && !data.demoClub) {
        data.demoClub = A.buildDemoClub(vertical(), orders, getState().items || [], new Date().toISOString());
        store.saveAdminData(vertical(), data);
      }
      const club = data[demo ? 'demoClub' : 'club'] || {};
      return { cfg: {}, packages: [], redemptions: {}, adjust: {}, ...club };
    }
    function saveClub(club) { saveAdminData({ [loadOrders().demo ? 'demoClub' : 'club']: club }); }
    function clubCfg(club) { return A.clubConfig(vertical(), (club || loadClub()).cfg, getState().items || []); }

    // Registra uma venda feita no balcão (ex.: pacote) no histórico certo (real ou demo).
    function addOrder(entry) {
      if (loadOrders().demo) {
        const data = adminData();
        const rec = { id: `DEMO-PK${String((data.demoOrders || []).length + 1).padStart(2, '0')}`, demo: true, storeId: vertical(), createdAt: new Date().toISOString(), ...entry };
        data.demoOrders = [rec, ...(data.demoOrders || [])];
        store.saveAdminData(vertical(), data);
        return rec;
      }
      return store.recordOrder({ storeId: vertical(), ...entry });
    }

    // Contexto do clube calculado uma vez por render (o card de pedido consulta).
    let clubCtx = null;
    function buildClubCtx(orders) {
      const cs = A.clubSpec(vertical());
      if (!cs) return null;
      const club = loadClub();
      return { cs, club, cfg: clubCfg(club), orders };
    }
    function clubBits(o) {
      if (!clubCtx || A.isPackageSale(o)) return { pills: '', pkg: null, note: '' };
      const { cs, club, cfg, orders } = clubCtx;
      const pills = [];
      let note = '';
      const pkg = cs.packages ? A.activePackageFor(club.packages, o) : null;
      if (pkg) {
        const b = A.packageBalance(pkg);
        pills.push(`<span class="biz-pill biz-pill-club">Pacote: ${b.remaining} de ${b.total}</span>`);
        note = A.packageUseNote(b.remaining - 1, vertical());
      } else if (cs.loyalty) {
        const key = A.customerKeyOf(o);
        if (key) {
          const card = A.loyaltyCard(orders, key, club, cfg.loyaltyGoal, vertical());
          pills.push(card.ready ? `<span class="biz-pill biz-pill-club">🎁 Prêmio disponível</span>` : `<span class="biz-pill biz-pill-club">Fidelidade ${card.stamps}/${card.goal}</span>`);
          note = A.loyaltyNote({ stamps: Math.min(card.goal, card.stamps + 1), goal: card.goal, reward: cfg.loyaltyReward });
        }
      }
      return { pills: pills.join(' '), pkg, note };
    }

    function timeOf(iso) {
      const d = new Date(iso);
      return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }

    function dayLabel(iso) {
      if (!iso) return '';
      const diff = A.diffDaysIso(today(), iso);
      if (diff === 0) return 'Hoje';
      if (diff === 1) return 'Amanhã';
      if (diff === -1) return 'Ontem';
      const [y, m, d] = iso.split('-');
      return `${d}/${m}${y !== today().slice(0, 4) ? '/' + y : ''}`;
    }

    function statusPill(status) {
      const st = A.normalizeStatus(vertical(), status);
      return `<span class="biz-pill" data-status="${esc(st)}">${esc(A.statusLabel(vertical(), st))}</span>`;
    }

    function orderDetails(o) {
      const v = vertical();
      const bits = [];
      if (o.afterHours) bits.push(`<strong>Feito com a loja fechada</strong>${o.opensAt ? ' — atender a partir das ' + esc(o.opensAt) : ''}`);
      if (v === 'oficina') {
        if (o.vehiclePlate) bits.push(`<span class="biz-plate">${esc(o.vehiclePlate)}</span>`);
        if (o.vehicleModel) bits.push(esc(o.vehicleModel));
        if (o.vehicleSymptom) bits.push(`Queixa: ${esc(o.vehicleSymptom)}`);
      }
      if (v === 'petshop' && o.petName) bits.push(`Pet: <strong>${esc(o.petName)}</strong>${o.petSize ? ' (' + esc(o.petSize) + ')' : ''}`);
      if (o.scheduleDate) bits.push(`${esc(dayLabel(o.scheduleDate))}${o.scheduleWindow ? ' • ' + esc(o.scheduleWindow) : ''}`);
      if (o.cakeMessage) bits.push(`Cartão: “${esc(o.cakeMessage)}”`);
      if (o.payDeposit50) bits.push(o.balancePaid ? 'Sinal + saldo pagos' : 'Sinal 50% • saldo pendente');
      if (o.deliveryMode === 'Entrega' && o.address) bits.push(`Entrega: ${esc(o.address)}`);
      if (o.notes) bits.push(`Obs.: ${esc(o.notes)}`);
      return bits.length ? `<p class="biz-order-meta">${bits.join(' • ')}</p>` : '';
    }

    function orderCard(o, opts = {}) {
      const v = vertical();
      const next = A.nextStatus(v, o.status);
      const items = (o.items || []).map(i => `${Number(i.qty || 1)}× ${esc(i.name)}${i.variant ? ' <span class="biz-muted">(' + esc(i.variant) + ')</span>' : ''}`).join('<br>');
      const nextLabel = next ? A.statusLabel(v, next) : '';
      const club = clubBits(o);
      const isDone = Boolean(clubCtx && next === clubCtx.cs.doneStatus);
      const usePkg = Boolean(isDone && club.pkg);
      const wa = next ? waLink(o, next, isDone ? club.note : '') : '';
      const canCancel = !['entregue', 'cancelado', 'atendido', 'faltou'].includes(A.normalizeStatus(v, o.status));
      return `<article class="biz-order${opts.late ? ' is-late' : ''}" data-order="${esc(o.id)}">
        <header class="biz-order-head">
          <div>
            <strong class="biz-order-name">${esc(o.customerName || 'Cliente')}</strong>
            <span class="biz-muted num-tabular">${esc(o.id)} • ${esc(timeOf(o.createdAt))}${opts.waitMin !== undefined ? ` • <span class="biz-wait">${Number(opts.waitMin)} min</span>` : ''}</span>
          </div>
          <span class="biz-order-pills">${club.pills}${A.isPackageSale(o) ? '<span class="biz-pill biz-pill-club">Venda de pacote</span>' : ''}${statusPill(o.status)}</span>
        </header>
        <p class="biz-order-items">${items || '<span class="biz-muted">Sem itens</span>'}</p>
        ${orderDetails(o)}
        <footer class="biz-order-foot">
          <strong class="num-tabular">${brl(o.total)}</strong>
          <span class="biz-muted">${esc(o.paymentMethod || 'Pix')}${o.deliveryMode ? ' • ' + esc(o.deliveryMode) : ''}</span>
          <div class="biz-order-actions">
            ${v === 'barbearia' && A.normalizeStatus(v, o.status) === 'novo' ? `<button type="button" class="btn btn-secondary btn-sm" data-action="set-status" data-id="${esc(o.id)}" data-status="faltou">Faltou</button>` : ''}
            ${canCancel ? `<button type="button" class="btn btn-ghost btn-sm" data-action="set-status" data-id="${esc(o.id)}" data-status="cancelado">Cancelar</button>` : ''}
            ${o.payDeposit50 && !o.balancePaid ? `<button type="button" class="btn btn-secondary btn-sm" data-action="balance-paid" data-id="${esc(o.id)}">Saldo recebido</button>` : ''}
            ${next ? `<button type="button" class="btn btn-primary btn-sm" data-action="set-status" data-id="${esc(o.id)}" data-status="${esc(next)}" data-wa="${esc(wa)}"${usePkg ? ` data-pkg="${esc(club.pkg.id)}"` : ''}>${esc(nextLabel)}${usePkg ? ' + usar pacote' : ''}${wa ? ' + avisar' : ''}</button>` : ''}
          </div>
        </footer>
      </article>`;
    }

    // ----------------------------------------------------------------- abas
    function attentionItems(orders) {
      const v = vertical();
      const s = spec();
      const out = [];
      if (v === 'lanchonete') {
        const late = A.kitchenQueue(orders, Date.now(), s.lateAfterMinutes).filter(o => o.late);
        if (late.length) out.push({ tab: 'queue', tone: 'danger', text: `${late.length} pedido(s) esperando há mais de ${s.lateAfterMinutes} min` });
        const paused = (getState().items || []).filter(i => i.paused).length;
        if (paused) out.push({ tab: 'menu', tone: 'info', text: `${paused} item(ns) marcados como esgotados no cardápio` });
      }
      if (v === 'padaria') {
        const plan = A.productionPlan(orders, today());
        if (plan.orders.length) out.push({ tab: 'production', tone: 'info', text: `${plan.orders.length} encomenda(s) para hoje • ${plan.items.reduce((a, i) => a + i.qty, 0)} unidade(s) a produzir` });
        const pending = A.depositsLedger(orders).filter(d => d.balance > 0);
        if (pending.length) out.push({ tab: 'deposits', tone: 'warn', text: `${pending.length} saldo(s) de sinal a receber` });
      }
      const eve = A.eveReminders(orders, today(), v, getState().identity?.name || getState().storeName || '').filter(r => !r.reminded);
      if (eve.length) out.push({ tab: v === 'padaria' ? 'production' : (v === 'floricultura' ? 'deliveries' : 'agenda'), tone: 'warn', text: `${eve.length} cliente(s) para lembrar de amanhã` });
      if (v === 'petshop') {
        const r = A.petReorderReminders(orders, today(), 3);
        if (r.length) out.push({ tab: 'reorder', tone: 'warn', text: `${r.length} cliente(s) para lembrar da recompra` });
        const agenda = A.dayAgenda(orders, today()).filter(o => o.status === 'novo');
        if (agenda.length) out.push({ tab: 'agenda', tone: 'info', text: `${agenda.length} pet(s) agendados hoje` });
      }
      if (v === 'oficina') {
        const q = A.expiringQuotes(orders, today(), getState().quoteValidityDays || s.quoteValidityDays, 2);
        if (q.length) out.push({ tab: 'quotes', tone: 'warn', text: `${q.length} orçamento(s) vencendo — faça o follow-up` });
        const inService = orders.filter(o => o.status === 'servico').length;
        if (inService) out.push({ tab: 'os', tone: 'info', text: `${inService} veículo(s) no elevador agora` });
      }
      if (v === 'barbearia') {
        const agenda = A.dayAgenda(orders, today());
        const conflicts = [...new Set(agenda.filter(a => a.conflict).map(a => a.slot))];
        if (conflicts.length) out.push({ tab: 'agenda', tone: 'danger', text: `Horário duplicado hoje: ${conflicts.join(', ')}` });
        const free = A.freeSlots(getState().items, agenda);
        out.push({ tab: 'agenda', tone: free.length ? 'info' : 'ok', text: free.length ? `${free.length} horário(s) livres hoje: ${free.slice(0, 4).join(', ')}` : 'Agenda de hoje lotada' });
      }
      if (v === 'moda') {
        const data = adminData();
        const stock = A.computeStock(getState().items, data.stockBase, orders);
        const low = A.lowStockAlerts(getState().items, stock, s.lowStockThreshold);
        if (low.length) out.push({ tab: 'stock', tone: low.some(l => l.oversold) ? 'danger' : 'warn', text: `${low.length} tamanho(s) com estoque baixo${low.some(l => l.oversold) ? ' (há venda sem estoque!)' : ''}` });
      }
      if (clubCtx) {
        const { cs, club, cfg } = clubCtx;
        if (cs.loyalty) {
          const ready = A.loyaltyBoard(orders, club, cfg.loyaltyGoal, v).filter(c => c.ready).length;
          if (ready) out.push({ tab: 'club', tone: 'ok', text: `${ready} cliente(s) com prêmio da fidelidade para entregar` });
        }
        if (cs.packages) {
          const last = club.packages.filter(p => A.packageBalance(p).remaining === 1).length;
          if (last) out.push({ tab: 'club', tone: 'warn', text: `${last} pacote(s) no último uso — ofereça a renovação` });
        }
      }
      if (v === 'floricultura') {
        const todayBoard = A.deliveriesBoard(orders, today(), 1)[0];
        if (todayBoard.orders.length) out.push({ tab: 'deliveries', tone: 'info', text: `${todayBoard.orders.length} entrega(s) hoje` });
        const dates = A.upcomingFlowerDates(today(), 30);
        if (dates.length) out.push({ tab: 'dates', tone: 'warn', text: `${dates[0].name} em ${dates[0].daysLeft} dia(s) — reforce estoque e equipe` });
      }
      return out;
    }

    function renderDashboard(orders) {
      const s = A.summarizeOrders(orders, today(), { vertical: vertical() });
      const maxRev = Math.max(1, ...s.daily.map(d => d.revenue));
      const attention = attentionItems(orders);
      return `
        <p class="biz-pain">${esc(spec().ownerPain)}</p>
        <div class="biz-kpis">
          <div class="biz-kpi"><span>Hoje</span><strong class="num-tabular">${s.todayCount}</strong><small>${esc(spec().orderNoun)}(s)</small></div>
          <div class="biz-kpi"><span>Faturamento hoje</span><strong class="num-tabular">${brl(s.todayRevenue)}</strong><small>ticket ${brl(s.avgTicket)}</small></div>
          <div class="biz-kpi"><span>Em aberto</span><strong class="num-tabular">${s.openCount}</strong><small>aguardando ação</small></div>
          <div class="biz-kpi"><span>7 dias</span><strong class="num-tabular">${brl(s.weekRevenue)}</strong><small>${s.weekCount} ${esc(spec().orderNoun)}(s)</small></div>
        </div>
        <section class="biz-card">
          <h3>Atenção agora</h3>
          ${attention.length ? `<ul class="biz-attention">${attention.map(a => `<li data-tone="${esc(a.tone)}"><button type="button" class="biz-link" data-action="go-tab" data-tab="${esc(a.tab)}">${esc(a.text)}</button></li>`).join('')}</ul>` : '<p class="biz-muted">Tudo em dia por aqui. ✔</p>'}
        </section>
        <div class="biz-grid-2">
          <section class="biz-card">
            <h3>Faturamento — últimos 7 dias</h3>
            <ol class="biz-bars" aria-label="Faturamento diário dos últimos 7 dias">
              ${s.daily.map(d => `<li><span class="biz-bar" data-zero="${d.revenue <= 0}" style="--h:${Math.max(4, Math.round((d.revenue / maxRev) * 100))}%" aria-hidden="true"></span><span class="biz-bar-label">${esc(dayLabel(d.day))}</span><span class="sr-only">${esc(d.day)}: ${esc(formatBrl(d.revenue))}, ${d.count} pedidos</span></li>`).join('')}
            </ol>
          </section>
          <section class="biz-card">
            <h3>Mais vendidos (7 dias)</h3>
            ${s.topItems.length ? `<ol class="biz-rank">${s.topItems.map(t => `<li><span>${esc(t.name)}</span><strong class="num-tabular">${t.qty}</strong></li>`).join('')}</ol>` : '<p class="biz-muted">Sem vendas na semana.</p>'}
          </section>
        </div>`;
    }

    function renderOrders(orders) {
      const v = vertical();
      const filters = [{ id: 'abertos', label: 'Em aberto' }, ...spec().statuses, { id: 'todos', label: 'Todos' }];
      const isOpen = (o) => !['entregue', 'cancelado', 'atendido', 'faltou'].includes(A.normalizeStatus(v, o.status));
      const count = (f) => orders.filter(o => (f === 'todos' ? true : f === 'abertos' ? isOpen(o) : A.normalizeStatus(v, o.status) === f)).length;
      const visible = orders
        .filter(o => (orderFilter === 'todos' ? true : orderFilter === 'abertos' ? isOpen(o) : A.normalizeStatus(v, o.status) === orderFilter))
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      return `
        <div class="biz-chips" role="group" aria-label="Filtrar por status">
          ${filters.map(f => `<button type="button" class="biz-chip" data-action="filter" data-filter="${esc(f.id)}" aria-pressed="${orderFilter === f.id}">${esc(f.label)} <span class="num-tabular">${count(f.id)}</span></button>`).join('')}
        </div>
        <div class="biz-list">${visible.length ? visible.map(o => orderCard(o)).join('') : '<p class="biz-empty">Nenhum registro neste filtro.</p>'}</div>`;
    }

    function renderQueue(orders) {
      const q = A.kitchenQueue(orders, Date.now(), spec().lateAfterMinutes);
      const cols = spec().statuses.filter(s => ['novo', 'preparo', 'saiu'].includes(s.id));
      return `<div class="biz-kanban">${cols.map(c => {
        const list = q.filter(o => o.status === c.id);
        return `<section class="biz-col"><h3>${esc(c.label)} <span class="num-tabular">${list.length}</span></h3>
          ${list.length ? list.map(o => orderCard(o, { waitMin: o.waitMin, late: o.late })).join('') : '<p class="biz-empty">Vazio</p>'}</section>`;
      }).join('')}</div>`;
    }

    function renderMenu() {
      const items = getState().items || [];
      return `<p class="biz-muted">Acabou o pão ou o bacon? Marque como esgotado: some do cardápio na hora, sem apagar o item.</p>
        <div class="biz-list">${items.map(i => `<div class="biz-row">
          <div><strong>${esc(i.name)}</strong><span class="biz-muted"> • ${esc(i.category)} • ${brl(i.price)}</span></div>
          <button type="button" class="btn btn-sm ${i.paused ? 'btn-primary' : 'btn-secondary'}" data-action="toggle-paused" data-id="${esc(i.id)}" aria-pressed="${i.paused ? 'true' : 'false'}">${i.paused ? 'Esgotado — reativar' : 'Disponível'}</button>
        </div>`).join('')}</div>`;
    }

    function dayPicker(label) {
      return `<label class="biz-daypick">${esc(label)} <input type="date" class="text-input" data-action="pick-day" value="${esc(selectedDay)}"></label>`;
    }

    function renderProduction(orders) {
      const plan = A.productionPlan(orders, selectedDay);
      return `${renderEveReminders(orders)}${dayPicker('Produção de')}
        <div class="biz-grid-2">
          <section class="biz-card"><h3>Lista de produção</h3>
            ${plan.items.length ? `<ol class="biz-rank">${plan.items.map(i => `<li><span>${esc(i.name)}</span><strong class="num-tabular">${i.qty} un.</strong></li>`).join('')}</ol>` : '<p class="biz-muted">Nada para produzir nesta data.</p>'}
            <button type="button" class="btn btn-secondary btn-sm" data-action="print">Imprimir lista</button>
          </section>
          <section class="biz-card"><h3>Encomendas da data</h3>
            <div class="biz-list">${plan.orders.length ? plan.orders.map(o => orderCard(o)).join('') : '<p class="biz-empty">Sem encomendas.</p>'}</div>
          </section>
        </div>`;
    }

    function renderDeposits(orders) {
      const ledger = A.depositsLedger(orders);
      const pending = ledger.reduce((a, l) => a + l.balance, 0);
      return `<div class="biz-kpis"><div class="biz-kpi"><span>Saldo a receber</span><strong class="num-tabular">${brl(pending)}</strong><small>${ledger.filter(l => l.balance > 0).length} encomenda(s)</small></div></div>
        <div class="biz-list">${ledger.length ? ledger.map(l => `<div class="biz-row">
          <div><strong>${esc(l.customerName)}</strong><span class="biz-muted"> • ${esc(dayLabel(l.scheduleDate))} • sinal ${brl(l.deposit)}</span></div>
          ${l.balance > 0 ? `<button type="button" class="btn btn-primary btn-sm" data-action="balance-paid" data-id="${esc(l.id)}">Receber ${brl(l.balance)}</button>` : '<span class="biz-pill" data-status="entregue">Quitado</span>'}
        </div>`).join('') : '<p class="biz-empty">Nenhuma encomenda com sinal.</p>'}</div>`;
    }

    function renderAgenda(orders) {
      const agenda = A.dayAgenda(orders, selectedDay);
      const free = vertical() === 'barbearia' ? A.freeSlots(getState().items, agenda) : [];
      return `${renderEveReminders(orders)}${dayPicker('Agenda de')}
        ${vertical() === 'barbearia' ? `<p class="biz-muted">Horários livres: ${free.length ? free.map(f => `<span class="biz-slot">${esc(f)}</span>`).join(' ') : 'nenhum — dia cheio!'}</p>` : ''}
        ${agenda.some(a => a.conflict) ? `<p class="biz-alert">Conflito: dois clientes no mesmo horário (${esc([...new Set(agenda.filter(a => a.conflict).map(a => a.slot))].join(', '))}). Remarque um deles pelo WhatsApp.</p>` : ''}
        <ol class="biz-timeline">${agenda.length ? agenda.map(o => `<li${o.conflict ? ' class="is-conflict"' : ''}><span class="biz-time num-tabular">${esc(o.slot || o.scheduleWindow || '--:--')}</span>${orderCard(o)}</li>`).join('') : '<li class="biz-empty">Sem horários marcados.</li>'}</ol>`;
    }

    function renderReorder(orders) {
      const list = A.petReorderReminders(orders, today(), 7);
      return `<p class="biz-muted">Clientes cuja ração/pacote acaba nos próximos 7 dias. Um toque abre o WhatsApp com a mensagem pronta.</p>
        <div class="biz-list">${list.length ? list.map(r => {
          const first = String(r.customerName || '').split(' ')[0];
          const item = (r.items || [])[0];
          const text = `Oi${first ? ', ' + first : ''}! A ${item ? item.name : 'ração'} do ${r.petName || 'seu pet'} deve estar acabando. Quer que a gente já separe a próxima? 🐾`;
          const link = r.customerPhone ? A.buildWhatsAppLink(r.customerPhone, text) : '';
          return `<div class="biz-row">
            <div><strong>${esc(r.customerName)}</strong><span class="biz-muted"> • ${esc(r.petName || 'Pet')} • ${r.overdue ? `<span class="biz-danger">acabou há ${Math.abs(r.daysLeft)} dia(s)</span>` : r.daysLeft === 0 ? 'acaba hoje' : `acaba em ${r.daysLeft} dia(s)`}</span></div>
            ${link ? `<a class="btn btn-primary btn-sm" href="${esc(link)}" target="_blank" rel="noopener">Lembrar no WhatsApp</a>` : ''}
          </div>`;
        }).join('') : '<p class="biz-empty">Ninguém para lembrar nesta semana.</p>'}</div>`;
    }

    // v19 r30 (F5): histórico pela placa.
    let plateQuery = '';
    function plateResultHtml(orders) {
      const h = A.plateHistory(orders, plateQuery);
      if (h.plate.length < 3) return '<p class="biz-muted">Digite ao menos 3 letras ou números da placa.</p>';
      if (!h.visits.length) return `<p class="biz-muted">Nenhum serviço para a placa ${esc(h.plate)} neste aparelho.</p>`;
      return `<p><strong>${h.visits.length} visita(s)</strong>${h.vehicle ? ` • ${esc(h.vehicle)}` : ''} • total ${brl(h.total)}</p>
        <ol class="biz-timeline">${h.visits.map(x => `<li><span class="biz-time num-tabular">${esc(dayLabel(x.day))}</span>
          <div><strong class="mono">${esc(x.plate)}</strong> ${esc(x.services || 'Serviço')} <span class="biz-muted">• ${esc(x.customer)} • ${brl(x.total)} • ${esc(A.statusLabel(vertical(), x.status))}</span></div></li>`).join('')}</ol>`;
    }
    function renderPlateHistory(orders) {
      return `<section class="biz-card biz-plate"><h3>Histórico pela placa</h3>
        <label for="biz-plate-search" class="field-label-text">Placa do carro</label>
        <input type="search" id="biz-plate-search" class="text-input mono" data-action="plate-search" value="${esc(plateQuery)}" placeholder="Ex.: FTR1A23" autocomplete="off" autocapitalize="characters" spellcheck="false" />
        <div id="biz-plate-result" aria-live="polite">${plateResultHtml(orders)}</div>
      </section>`;
    }

    function renderOs(orders) {
      const v = vertical();
      const cols = spec().statuses.filter(s => s.id !== 'cancelado' && s.id !== 'entregue');
      return `${renderPlateHistory(orders)}<div class="biz-kanban biz-kanban-4">${cols.map(c => {
        const list = orders.filter(o => A.normalizeStatus(v, o.status) === c.id);
        return `<section class="biz-col"><h3>${esc(c.label)} <span class="num-tabular">${list.length}</span></h3>${list.length ? list.map(o => orderCard(o)).join('') : '<p class="biz-empty">Vazio</p>'}</section>`;
      }).join('')}</div>`;
    }

    function renderQuotes(orders) {
      const validity = getState().quoteValidityDays || spec().quoteValidityDays;
      const q = A.expiringQuotes(orders, today(), validity, validity);
      return `<p class="biz-muted">Orçamentos valem ${Number(validity)} dias. Quem não respondeu ainda pode virar serviço com um lembrete.</p>
        <div class="biz-list">${q.length ? q.map(o => {
          const text = `Olá, ${String(o.customerName || '').split(' ')[0]}! Seu orçamento ${o.id} para o ${o.vehicleModel || 'veículo'} vale até ${dayLabel(o.expiresIso)}. Podemos agendar o serviço?`;
          const link = o.customerPhone ? A.buildWhatsAppLink(o.customerPhone, text) : '';
          return `<div class="biz-row">
            <div><strong>${esc(o.customerName)}</strong> ${o.vehiclePlate ? `<span class="biz-plate">${esc(o.vehiclePlate)}</span>` : ''}<span class="biz-muted"> • ${brl(o.total)} • ${o.expired ? '<span class="biz-danger">vencido</span>' : o.daysLeft === 0 ? 'vence hoje' : `vence em ${o.daysLeft} dia(s)`}</span></div>
            <div class="biz-order-actions">
              ${link ? `<a class="btn btn-secondary btn-sm" href="${esc(link)}" target="_blank" rel="noopener">Follow-up</a>` : ''}
              <button type="button" class="btn btn-primary btn-sm" data-action="set-status" data-id="${esc(o.id)}" data-status="aprovado">Aprovado</button>
            </div>
          </div>`;
        }).join('') : '<p class="biz-empty">Nenhum orçamento aguardando resposta.</p>'}</div>`;
    }

    function renderCommission(orders) {
      const data = adminData();
      const pct = Number(data.commissionPct ?? spec().defaultCommissionPct);
      const from = A.addDaysIso(today(), -6);
      const c = A.barberCommissions(orders, getState().items, from, today(), pct);
      return `<label class="biz-daypick">Comissão do barbeiro (%) <input type="number" min="0" max="100" step="1" class="text-input num-tabular" data-action="commission-pct" value="${pct}"></label>
        <div class="biz-kpis"><div class="biz-kpi"><span>Taxa de faltas (7 dias)</span><strong class="num-tabular">${c.noShowRate}%</strong><small>${c.noShows} falta(s)</small></div></div>
        <div class="biz-list">${c.rows.length ? c.rows.map(r => `<div class="biz-row"><div><strong>${esc(r.barber)}</strong><span class="biz-muted"> • ${r.services} serviço(s) • ${brl(r.revenue)}</span></div><strong class="num-tabular">${brl(r.commission)}</strong></div>`).join('') : '<p class="biz-empty">Marque atendimentos como “Atendido” para calcular comissões.</p>'}</div>`;
    }

    function renderStock(orders) {
      const items = getState().items || [];
      const data = adminData();
      const stock = A.computeStock(items, data.stockBase, orders);
      const low = A.lowStockAlerts(items, stock, spec().lowStockThreshold);
      return `<p class="biz-muted">Informe o estoque inicial por tamanho. Cada venda baixa a grade automaticamente; cancelamentos devolvem.</p>
        ${low.length ? `<p class="biz-alert">${low.map(l => `${esc(l.name)} ${esc(l.size)}: <strong>${l.qty}</strong>`).join(' • ')}</p>` : ''}
        <div class="biz-list">${items.map(i => {
          const sizes = i.sizes || ['U'];
          return `<div class="biz-stock-row"><strong>${esc(i.name)}</strong>
            <div class="biz-stock-grid">${sizes.map(sz => {
              const base = data.stockBase && data.stockBase[i.id] && data.stockBase[i.id][sz] !== undefined ? data.stockBase[i.id][sz] : 5;
              const left = stock[i.id] ? stock[i.id][sz] : base;
              return `<label class="biz-stock-cell${left <= spec().lowStockThreshold ? ' is-low' : ''}"><span>${esc(sz)}</span>
                <input type="number" min="0" step="1" class="text-input num-tabular" data-action="stock-base" data-id="${esc(i.id)}" data-size="${esc(sz)}" value="${Number(base)}" aria-label="Estoque inicial ${esc(i.name)} tamanho ${esc(sz)}">
                <small class="num-tabular">resta ${left}</small></label>`;
            }).join('')}</div></div>`;
        }).join('')}</div>`;
    }

    // v19 r29 (F7): folha só com os cartões do dia (um por bloco, linha de corte), não o painel inteiro.
    function printDayCards(day) {
      const cards = A.dayCards(loadOrders().orders, day || today());
      if (!cards.length) return;
      const store = getState().identity?.name || getState().storeName || '';
      let host = document.getElementById('print-cards');
      if (!host) {
        host = document.createElement('section');
        host.id = 'print-cards';
        host.className = 'print-receipt-host print-cards-host';
        host.setAttribute('aria-hidden', 'true');
        document.body.appendChild(host);
      }
      host.innerHTML = cards.map(c => `<article class="print-card">
          <p class="print-card-msg">${esc(c.message)}</p>
          ${c.from ? `<p class="print-card-from">Com carinho, ${esc(c.from)}</p>` : ''}
          <p class="print-card-foot">${esc(store)}<span>${esc(c.window)} • ${esc(c.customer)}</span></p>
        </article>`).join('');
      document.body.classList.add('printing-receipt');
      const done = () => { document.body.classList.remove('printing-receipt'); host.innerHTML = ''; window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      window.print();
      setTimeout(done, 1000);
    }

    // v19 r27 (F1): lembrete da véspera em 1 toque.
    function renderEveReminders(orders) {
      const list = A.eveReminders(orders, today(), vertical(), getState().identity?.name || getState().storeName || '');
      if (!list.length) return '';
      const left = list.filter(r => !r.reminded).length;
      return `<section class="biz-card biz-eve"><h3>Lembrar amanhã <span class="num-tabular">${left}/${list.length}</span></h3>
        <p class="biz-muted">Um toque abre o WhatsApp com o lembrete pronto. Menos gente esquecendo, menos horário vazio.</p>
        <div class="biz-list">${list.map(r => `<div class="biz-row">
          <div><strong>${esc(r.name)}</strong> <span class="biz-muted num-tabular">${esc(r.slot)} • ${esc(r.what)}</span></div>
          ${r.reminded ? `<span class="biz-pill" data-status="entregue" data-reminded="${esc(r.id)}" tabindex="-1">✓ Lembrado</span>`
            : `<button type="button" class="btn btn-primary btn-sm" data-action="remind" data-id="${esc(r.id)}" data-wa="${esc(r.link)}" aria-label="Lembrar ${esc(r.name)} no WhatsApp">Lembrar no WhatsApp</button>`}
        </div>`).join('')}</div></section>`;
    }

    function renderDeliveries(orders) {
      const board = A.deliveriesBoard(orders, today(), 3);
      return `${renderEveReminders(orders)}${board.map(g => { const nCards = A.dayCards(orders, g.day).length; return `<section class="biz-card"><h3>${esc(dayLabel(g.day))} <span class="num-tabular">${g.orders.length}</span></h3>
        ${nCards ? `<button type="button" class="btn btn-primary btn-sm" data-action="print-cards" data-day="${esc(g.day)}">Imprimir cartões de ${esc(dayLabel(g.day))} (${nCards})</button>` : ''}
        <div class="biz-list">${g.orders.length ? g.orders.map(o => orderCard(o)).join('') : '<p class="biz-empty">Sem entregas.</p>'}</div></section>`; }).join('')}
        <div class="biz-row-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-action="print">Imprimir rota</button>
        </div>`;
    }

    function renderDates() {
      const dates = A.upcomingFlowerDates(today(), 120);
      return `<p class="biz-muted">Datas que multiplicam o movimento. Planeje compras de flores e reforço de equipe com antecedência.</p>
        <div class="biz-list">${dates.length ? dates.map(d => `<div class="biz-row"><div><strong>${esc(d.name)}</strong><span class="biz-muted"> • ${esc(d.iso.split('-').reverse().join('/'))}</span></div><span class="biz-pill" data-status="${d.daysLeft <= 15 ? 'novo' : 'entregue'}">${d.daysLeft} dia(s)</span></div>`).join('') : '<p class="biz-empty">Nenhuma data forte nos próximos meses.</p>'}</div>`;
    }

    function renderCustomers(orders) {
      const list = A.customersSummary(orders, today());
      return `<p class="biz-muted">Quem mais compra e quem sumiu. Cliente parado há 21+ dias merece um convite.
          Se um cliente pedir, "Apagar dados" tira nome, telefone e endereço dele; o valor das vendas continua no caixa.</p>
        <div class="biz-list">${list.length ? list.map(c => {
          const first = String(c.name || '').split(' ')[0];
          const store = getState().identity?.name || getState().storeName || '';
          const link = c.phone && c.daysSinceLast >= 21 ? A.buildWhatsAppLink(c.phone, `Oi, ${first}! Sentimos sua falta aqui na ${store}. Tem novidade esperando por você 😉`) : '';
          return `<div class="biz-row">
            <div><strong>${esc(c.name)}</strong> ${c.recurring ? '<span class="biz-pill" data-status="entregue">Recorrente</span>' : ''}
              <span class="biz-muted"> • ${c.orders} compra(s) • ${brl(c.spent)} • última ${c.daysSinceLast === 0 ? 'hoje' : `há ${c.daysSinceLast} dia(s)`}</span></div>
            <div class="biz-row-actions">
              ${link ? `<a class="btn btn-secondary btn-sm" href="${esc(link)}" target="_blank" rel="noopener">Reativar</a>` : ''}
              <button type="button" class="btn btn-ghost btn-sm" data-action="forget-customer" data-key="${esc(c.key)}" aria-label="Apagar dados de ${esc(c.name)}">Apagar dados</button>
            </div>
          </div>`;
        }).join('') : '<p class="biz-empty">Ainda sem clientes registrados.</p>'}</div>`;
    }

    function renderCash(orders) {
      const c = A.cashClosing(orders, selectedDay);
      return `${dayPicker('Fechamento de')}
        <div class="biz-kpis">
          <div class="biz-kpi"><span>Total do dia</span><strong class="num-tabular">${brl(c.total)}</strong><small>${c.count} registro(s)</small></div>
          ${c.depositsPending ? `<div class="biz-kpi"><span>Saldos de sinal</span><strong class="num-tabular">${brl(c.depositsPending)}</strong><small>a receber</small></div>` : ''}
        </div>
        <section class="biz-card"><h3>Por forma de pagamento</h3>
          ${Object.keys(c.byMethod).length ? `<ol class="biz-rank">${Object.entries(c.byMethod).map(([m, v]) => `<li><span>${esc(m)}</span><strong class="num-tabular">${brl(v)}</strong></li>`).join('')}</ol>` : '<p class="biz-muted">Sem vendas nesta data.</p>'}
        </section>
        <div class="biz-order-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-action="export-csv">Baixar planilha (Excel)</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="print">Imprimir fechamento</button>
        </div>`;
    }


    // v20: aba de pacotes e fidelidade.
    function dots(on, total, label) {
      if (total > 12) return `<span class="biz-dots-num num-tabular" role="img" aria-label="${esc(label)}">${on}/${total}</span>`;
      return `<span class="biz-dots" role="img" aria-label="${esc(label)}">${Array.from({ length: total }, (_, i) => `<span class="biz-dot${i < on ? ' is-on' : ''}"></span>`).join('')}</span>`;
    }
    function customerOptions(orders) {
      return A.customersSummary(orders, today()).map(c => `<option value="${esc(c.key)}">${esc(c.name)}${c.phone ? ' • ' + esc(c.phone.slice(-4)) : ''}</option>`).join('');
    }
    function renderClub(orders) {
      if (!clubCtx) return '<p class="biz-empty">Este nicho não usa pacotes nem fidelidade.</p>';
      const { cs, club, cfg } = clubCtx;
      const v = vertical();
      const opts = customerOptions(orders);
      const parts = [];
      const intro = {
        petshop: 'Pacote de banhos pago antes: cada banho concluído desconta 1 sozinho, e o tutor recebe no WhatsApp quantos faltam.',
        barbearia: 'Pacote de cortes pago antes e cartão fidelidade. Cada atendimento concluído desconta do pacote ou ganha selo, e o cliente fica sabendo pelo WhatsApp.',
        lanchonete: 'Cartão fidelidade sem papel: cada pedido entregue vale 1 selo, e o cliente vê o progresso na mensagem de entrega.',
      }[v];
      parts.push(`<p class="biz-muted">${esc(intro)}</p>`);
      if (cs.packages) {
        const active = club.packages.filter(p => A.packageBalance(p).remaining > 0);
        const done = club.packages.filter(p => A.packageBalance(p).remaining <= 0);
        const per = cfg.pkgQty ? cfg.pkgPrice / cfg.pkgQty : 0;
        parts.push(`<section class="biz-card"><h3>Vender pacote</h3>
          <p class="biz-club-offer"><strong>${esc(cfg.pkgLabel)}</strong> • ${brl(cfg.pkgPrice)} <span class="biz-muted">(${brl(per)} por ${esc(cfg.noun[0])})</span></p>
          ${opts ? `<div class="biz-form-row">
            <label class="biz-field">Cliente <select id="club-customer" class="text-input">${opts}</select></label>
            ${v === 'petshop' ? '<label class="biz-field">Pet <input id="club-pet" class="text-input" type="text" maxlength="40" placeholder="Nome do pet" autocomplete="off"></label>' : ''}
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-action="club-sell">Vender e avisar no WhatsApp</button>` : '<p class="biz-muted">Os clientes aparecem aqui depois do primeiro pedido.</p>'}
        </section>
        <section class="biz-card"><h3>Pacotes ativos <span class="num-tabular">${active.length}</span></h3>
          <div class="biz-list">${active.length ? active.map(p => {
            const b = A.packageBalance(p);
            const last = (p.uses || []).slice(-1)[0];
            const renew = b.remaining === 1 && p.phone ? A.buildWhatsAppLink(p.phone, `Oi, ${String(p.name).split(' ')[0]}! Falta só 1 ${cfg.noun[0]} no seu pacote${p.petName ? ' do ' + p.petName : ''}. Quer já garantir o próximo? 😉`) : '';
            return `<div class="biz-row" data-pkg-row="${esc(p.id)}">
              <div><strong>${esc(p.name || 'Cliente')}</strong>${p.petName ? `<span class="biz-muted"> • ${esc(p.petName)}</span>` : ''}
                <span class="biz-club-line">${dots(b.used, b.total, `${b.used} de ${b.total} usados`)} <span class="num-tabular">${b.remaining === 1 ? '<strong class="biz-danger">resta 1</strong>' : `restam ${b.remaining}`}</span>${last ? `<span class="biz-muted"> • último uso ${esc(dayLabel(A.localIsoDate(last.at)))}</span>` : ''}</span></div>
              <div class="biz-row-actions">
                ${renew ? `<a class="btn btn-secondary btn-sm" href="${esc(renew)}" target="_blank" rel="noopener">Oferecer renovação</a>` : ''}
                ${b.used ? `<button type="button" class="btn btn-ghost btn-sm" data-action="club-undo" data-id="${esc(p.id)}">Desfazer último uso</button>` : ''}
              </div>
            </div>`;
          }).join('') : '<p class="biz-empty">Nenhum pacote ativo.</p>'}</div>
          ${done.length ? `<details class="biz-club-done"><summary>Encerrados (${done.length})</summary><div class="biz-list">${done.map(p => `<div class="biz-row"><div><strong>${esc(p.name || 'Cliente anônimo')}</strong>${p.petName ? `<span class="biz-muted"> • ${esc(p.petName)}</span>` : ''}<span class="biz-muted"> • ${esc(p.label)} usado</span></div>${p.key ? `<button type="button" class="btn btn-secondary btn-sm" data-action="club-renew" data-id="${esc(p.id)}">Renovar</button>` : ''}</div>`).join('')}</div></details>` : ''}
        </section>`);
      }
      if (cs.loyalty) {
        const board = A.loyaltyBoard(clubCtx.orders, club, cfg.loyaltyGoal, v);
        const noun = v === 'lanchonete' ? 'pedidos entregues' : 'atendimentos';
        parts.push(`<section class="biz-card"><h3>Cartão fidelidade</h3>
          <p class="biz-muted">A cada ${cfg.loyaltyGoal} ${noun}: <strong>${esc(cfg.loyaltyReward)}</strong>.${cs.packages ? ' Visita paga com pacote não conta selo.' : ''}</p>
          <div class="biz-list">${board.length ? board.map(c => `<div class="biz-row" data-loyal-row="${esc(c.key)}">
              <div><strong>${esc(c.name)}</strong>
                <span class="biz-club-line">${dots(c.stamps, c.goal, `${c.stamps} de ${c.goal} selos`)} ${c.ready ? `<span class="biz-pill biz-pill-club">🎁 ${esc(cfg.loyaltyReward)}</span>` : `<span class="biz-muted num-tabular">faltam ${c.toNext}</span>`}</span></div>
              <div class="biz-row-actions">
                ${c.ready ? `<button type="button" class="btn btn-primary btn-sm" data-action="club-redeem" data-key="${esc(c.key)}">Entregar prêmio</button>` : ''}
              </div>
            </div>`).join('') : '<p class="biz-empty">Os selos aparecem quando os pedidos forem concluídos.</p>'}</div>
          ${opts ? `<details class="biz-club-paper"><summary>Cliente trouxe cartão de papel?</summary>
            <div class="biz-form-row">
              <label class="biz-field">Cliente <select id="club-stamp-customer" class="text-input">${opts}</select></label>
              <label class="biz-field biz-field-sm">Selos <input id="club-stamp-qty" class="text-input" type="number" inputmode="numeric" min="1" max="${cfg.loyaltyGoal}" value="1"></label>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-action="club-stamp">Lançar selos</button>
          </details>` : ''}
        </section>`);
      }
      parts.push(`<details class="biz-card biz-club-rules"><summary>Ajustar regras</summary><div class="biz-form-row">
        ${cs.loyalty ? `<label class="biz-field biz-field-sm">Selos para o prêmio <input class="text-input" type="number" inputmode="numeric" min="2" max="50" data-action="club-cfg" data-field="loyaltyGoal" value="${cfg.loyaltyGoal}"></label>
        <label class="biz-field">Prêmio <input class="text-input" type="text" maxlength="60" data-action="club-cfg" data-field="loyaltyReward" value="${esc(cfg.loyaltyReward)}"></label>` : ''}
        ${cs.packages ? `<label class="biz-field biz-field-sm">${esc(cfg.noun[1][0].toUpperCase() + cfg.noun[1].slice(1))} no pacote <input class="text-input" type="number" inputmode="numeric" min="2" max="50" data-action="club-cfg" data-field="pkgQty" value="${cfg.pkgQty}"></label>
        <label class="biz-field biz-field-sm">Preço (R$) <input class="text-input" type="number" inputmode="decimal" min="1" step="0.01" data-action="club-cfg" data-field="pkgPrice" value="${cfg.pkgPrice}"></label>` : ''}
      </div></details>`);
      return parts.join('');
    }

    const RENDERERS = {
      dashboard: renderDashboard, orders: renderOrders, customers: renderCustomers, cash: renderCash,
      queue: renderQueue, menu: renderMenu, production: renderProduction, deposits: renderDeposits,
      agenda: renderAgenda, reorder: renderReorder, os: renderOs, quotes: renderQuotes,
      commission: renderCommission, stock: renderStock, deliveries: renderDeliveries, dates: renderDates,
      club: renderClub,
    };

    function render() {
      const s = spec();
      if (!s.tabs.some(t => t.id === activeTab)) activeTab = 'dashboard';
      const { orders, demo } = loadOrders();
      clubCtx = buildClubCtx(orders);
      el('biz-admin-title').textContent = s.title;
      el('biz-admin-store').textContent = getState().identity?.name || getState().storeName || '';
      el('biz-admin-tabs').innerHTML = s.tabs.map(t => `<button type="button" role="tab" class="biz-tab" id="biz-tab-${esc(t.id)}" data-action="go-tab" data-tab="${esc(t.id)}" aria-selected="${t.id === activeTab}" tabindex="${t.id === activeTab ? '0' : '-1'}">${esc(t.label)}</button>`).join('');
      const body = el('biz-admin-body');
      body.setAttribute('aria-labelledby', `biz-tab-${activeTab}`);
      body.innerHTML = `${demo ? '<p class="biz-demo-banner">Dados de demonstração — somem quando chegar o primeiro pedido real pelo WhatsApp.</p>' : ''}${(RENDERERS[activeTab] || renderDashboard)(orders)}`;
    }

    // Re-render preservando o foco do teclado: volta ao mesmo controle se ele ainda existir,
    // senao ao card do pedido, senao ao corpo do painel (o foco nunca escapa do dialogo).
    function renderKeepingFocus(selectors) {
      render();
      const body = el('biz-admin-body');
      const target = (selectors || []).map(sel => { try { return body.querySelector(sel); } catch { return null; } }).find(Boolean) || body;
      if (target === body || !target.matches('a[href], button, input, select, textarea, summary, [tabindex]')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }

    function goTab(tab, focusTab) {
      activeTab = tab;
      render();
      el('biz-admin-body').scrollTop = 0;
      if (focusTab) { const t = el(`biz-tab-${tab}`); if (t) t.focus(); }
    }

    function exportCsv(orders) {
      const { exportOrdersCsv } = root.VitrineStore;
      const a = document.createElement('a');
      const url = URL.createObjectURL(new Blob(['\uFEFF' + exportOrdersCsv(orders, { statusLabel: (s) => A.statusLabel(vertical(), s) })], { type: 'text/csv;charset=utf-8' }));
      a.href = url;
      a.download = `vitrine-zap-${vertical()}-${today()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function onClick(e) {
      const btn = e.target.closest('[data-action]');
      if (!btn || !el('business-admin').contains(btn)) return;
      const action = btn.dataset.action;
      if (action === 'go-tab') goTab(btn.dataset.tab, btn.classList.contains('biz-tab'));
      else if (action === 'filter') { orderFilter = btn.dataset.filter; renderKeepingFocus([`[data-action="filter"][data-filter="${CSS.escape(orderFilter)}"]`]); }
      else if (action === 'set-status') {
        const status = btn.dataset.status;
        const patch = { status };
        if (status === 'cancelado') patch.stockReturned = true;
        patch[`at_${status}`] = new Date().toISOString();
        let toast = `${A.statusLabel(vertical(), status)} ✔`;
        if (btn.dataset.pkg) {
          const club = loadClub();
          const r = A.consumePackage(club.packages, btn.dataset.pkg, btn.dataset.id, patch[`at_${status}`]);
          if (r.consumed) {
            saveClub({ ...club, packages: r.packages });
            patch.pkgId = btn.dataset.pkg;
            toast = `${A.statusLabel(vertical(), status)} ✔ ${A.packageUseNote(A.packageBalance(r.pkg).remaining, vertical())}`;
          }
        }
        patchOrder(btn.dataset.id, patch);
        if (btn.dataset.wa) window.open(btn.dataset.wa, '_blank', 'noopener');
        showToast(toast);
        const id = CSS.escape(btn.dataset.id);
        renderKeepingFocus([`[data-order="${id}"] [data-action="set-status"].btn-primary`, `[data-order="${id}"]`]);
      } else if (action === 'balance-paid') {
        patchOrder(btn.dataset.id, { balancePaid: true });
        showToast('Saldo registrado ✔');
        renderKeepingFocus([`[data-order="${CSS.escape(btn.dataset.id)}"]`]);
      } else if (action === 'toggle-paused') {
        const items = (getState().items || []).map(i => (i.id === btn.dataset.id ? { ...i, paused: !i.paused } : i));
        setItems(items);
        renderKeepingFocus([`[data-action="toggle-paused"][data-id="${CSS.escape(btn.dataset.id)}"]`]);
      } else if (action === 'remind') {
        if (btn.dataset.wa) window.open(btn.dataset.wa, '_blank', 'noopener');
        patchOrder(btn.dataset.id, { remindedAt: new Date().toISOString() });
        showToast('Lembrete aberto no WhatsApp ✔');
        renderKeepingFocus(['[data-action="remind"]', `[data-reminded="${CSS.escape(btn.dataset.id)}"]`]);
      } else if (action === 'forget-customer') {
        const key = btn.dataset.key;
        const target = loadOrders().orders.filter(o => A.customerKeyOf(o) === key);
        if (!target.length) return;
        if (!window.confirm(`Apagar nome, telefone e endereço deste cliente de ${target.length} pedido(s)? O valor das vendas continua no caixa. Não dá para desfazer.`)) return;
        const patch = A.anonymizePatch();
        target.forEach(o => patchOrder(o.id, patch));
        if (A.clubSpec(vertical())) saveClub(A.anonymizeClub(loadClub(), key));
        showToast('Dados do cliente apagados ✔');
        renderKeepingFocus(['[data-action="forget-customer"]', '[data-tab="customers"]']);
      } else if (action === 'club-sell' || action === 'club-renew') clubSell(btn);
      else if (action === 'club-undo') {
        const club = loadClub();
        saveClub({ ...club, packages: A.undoPackageUse(club.packages, btn.dataset.id) });
        showToast('Último uso desfeito ✔');
        renderKeepingFocus([`[data-pkg-row="${CSS.escape(btn.dataset.id)}"] [data-action="club-undo"]`, `[data-pkg-row="${CSS.escape(btn.dataset.id)}"]`]);
      } else if (action === 'club-redeem') {
        const key = btn.dataset.key;
        const club = loadClub();
        const cfg = clubCfg(club);
        const who = A.loyaltyBoard(loadOrders().orders, club, cfg.loyaltyGoal, vertical()).find(c => c.key === key);
        saveClub(A.redeemLoyalty(club, key, new Date().toISOString()));
        if (who && who.phone) window.open(A.buildWhatsAppLink(who.phone, `Oi, ${String(who.name).split(' ')[0]}! Seu cartão fidelidade fechou e o prêmio é seu: ${cfg.loyaltyReward} 🎁 Obrigado pela preferência! (${storeName()})`), '_blank', 'noopener');
        showToast('Prêmio entregue ✔ O cartão recomeça do zero.');
        renderKeepingFocus(['[data-action="club-redeem"]', `[data-loyal-row="${CSS.escape(key)}"]`]);
      } else if (action === 'club-stamp') {
        const key = el('club-stamp-customer')?.value;
        const qty = Math.round(Number(el('club-stamp-qty')?.value || 0));
        if (!key || !(qty > 0)) { showToast('Escolha o cliente e quantos selos ele tinha.'); return; }
        const club = loadClub();
        const adjust = { ...club.adjust, [key]: Math.min(500, (Number(club.adjust[key]) || 0) + qty) };
        saveClub({ ...club, adjust });
        showToast(`${qty} selo(s) lançados ✔`);
        renderKeepingFocus([`[data-loyal-row="${CSS.escape(key)}"]`, '[data-action="club-stamp"]']);
      } else if (action === 'export-csv') exportCsv(loadOrders().orders);
      else if (action === 'print') window.print();
      else if (action === 'print-cards') printDayCards(btn.dataset.day);
    }


    // Vende um pacote: registra a venda no caixa, cria o saldo e abre o WhatsApp com a confirmação.
    function clubSell(btn) {
      const cs = A.clubSpec(vertical());
      if (!cs || !cs.packages) return;
      const club = loadClub();
      const cfg = clubCfg(club);
      const { orders } = loadOrders();
      let key; let petName = '';
      if (btn.dataset.action === 'club-renew') {
        const prev = club.packages.find(p => p.id === btn.dataset.id);
        if (!prev || !prev.key) return;
        key = prev.key; petName = prev.petName || '';
      } else {
        key = el('club-customer')?.value;
        petName = String(el('club-pet')?.value || '').trim().slice(0, 40);
        if (vertical() === 'petshop' && !petName) {
          showToast('Escreva o nome do pet: o pacote vale para ele.');
          el('club-pet')?.focus();
          return;
        }
      }
      const cust = A.customersSummary(orders, today()).find(c => c.key === key);
      if (!cust) { showToast('Escolha um cliente.'); return; }
      const now = new Date().toISOString();
      const sale = addOrder({ kind: 'package', status: cs.doneStatus, createdAt: now, customerName: cust.name, customerPhone: cust.phone, channel: 'Balcão',
        paymentMethod: 'Pix', itemCount: 1, total: cfg.pkgPrice, petName, items: [{ name: cfg.pkgLabel, qty: 1, price: cfg.pkgPrice }] });
      const { packages, pkg } = A.sellPackage(club.packages, { key, name: cust.name, phone: cust.phone, petName, label: cfg.pkgLabel, qty: cfg.pkgQty, price: cfg.pkgPrice, atIso: now, orderId: sale.id });
      saveClub({ ...club, packages });
      if (cust.phone) window.open(A.buildWhatsAppLink(cust.phone, A.packageSoldMessage(pkg, cust.name, storeName(), vertical())), '_blank', 'noopener');
      showToast(`${cfg.pkgLabel} vendido ✔ Entrou no caixa de hoje.`);
      renderKeepingFocus([`[data-pkg-row="${CSS.escape(pkg.id)}"]`, '[data-action="club-sell"]']);
    }

    function onInput(e) {
      const t = e.target;
      if (!t.dataset || t.dataset.action !== 'plate-search') return;
      if (t.dataset.action === 'plate-search') {
        plateQuery = t.value;
        const box = el('biz-plate-result');
        if (box) box.innerHTML = plateResultHtml(loadOrders().orders);
      }
    }

    function onChange(e) {
      const t = e.target;
      if (!t.dataset || !el('business-admin').contains(t)) return;
      if (t.dataset.action === 'pick-day' && t.value) { selectedDay = t.value; render(); }
      if (t.dataset.action === 'club-cfg') {
        const club = loadClub();
        const field = t.dataset.field;
        const value = t.type === 'number' ? Number(t.value) : String(t.value || '').trim();
        saveClub({ ...club, cfg: { ...club.cfg, [field]: value } });
        render();
        const body = el('biz-admin-body');
        const rules = body.querySelector('.biz-club-rules');
        if (rules) rules.open = true;
        const back = body.querySelector(`[data-action="club-cfg"][data-field="${CSS.escape(field)}"]`);
        (back || body).focus({ preventScroll: true });
        showToast('Regra salva ✔');
      }
      if (t.dataset.action === 'commission-pct') {
        saveAdminData({ commissionPct: Math.min(100, Math.max(0, Number(t.value || 0))) });
        render();
      }
      if (t.dataset.action === 'stock-base') {
        const data = adminData();
        const base = data.stockBase || {};
        base[t.dataset.id] = { ...(base[t.dataset.id] || {}), [t.dataset.size]: Math.max(0, Math.round(Number(t.value || 0))) };
        saveAdminData({ stockBase: base });
        render();
      }
    }

    function onKeydown(e) {
      if (!e.target.classList || !e.target.classList.contains('biz-tab')) return;
      const tabs = Array.from(el('biz-admin-tabs').querySelectorAll('.biz-tab'));
      const idx = tabs.indexOf(e.target);
      let next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next >= 0) { e.preventDefault(); goTab(tabs[next].dataset.tab, true); }
    }

    function isOpen() { return !el('business-admin').classList.contains('hidden'); }

    // v19 r10: com a Gestão aberta o resto da página fica inerte (o Tab não escapa para a vitrine escondida).
    function setPageInert(on) {
      [...document.body.children].forEach((node) => {
        if (node.contains(el('business-admin')) || node.id === 'toast-container' || node.tagName === 'SCRIPT') return;
        if (on) {
          if (!node.inert) { node.inert = true; node.dataset.bizInert = '1'; }
        } else if (node.dataset.bizInert) {
          node.inert = false;
          delete node.dataset.bizInert;
        }
      });
    }

    function open(tab) {
      const active = document.activeElement;
      const insideAdmin = active && el('business-admin').contains(active);
      // Sem gatilho focado (deep-link ?admin=1 ou clique programatico): devolve o foco ao botao do rodape.
      lastTrigger = active && active !== document.body && !insideAdmin ? active : el('open-admin-btn');
      selectedDay = today();
      if (tab) activeTab = tab;
      render();
      el('business-admin').classList.remove('hidden');
      document.body.classList.add('admin-lock');
      setPageInert(true);
      requestAnimationFrame(() => { const t = el(`biz-tab-${activeTab}`); if (t) t.focus({ preventScroll: true }); });
      clearInterval(refreshTimer);
      // Atualiza tempos de espera da fila sem recarregar a pagina.
      refreshTimer = setInterval(() => {
        const interacting = el('biz-admin-body').contains(document.activeElement) && document.activeElement !== el('biz-admin-body');
        if (isOpen() && !interacting && ['queue', 'dashboard'].includes(activeTab)) render();
      }, 60000);
    }

    function close() {
      if (!isOpen()) return;
      el('business-admin').classList.add('hidden');
      document.body.classList.remove('admin-lock');
      setPageInert(false);
      clearInterval(refreshTimer);
      const t = lastTrigger && document.contains(lastTrigger) ? lastTrigger : el('open-admin-btn');
      lastTrigger = null;
      if (t) t.focus({ preventScroll: true });
    }

    function bind() {
      el('business-admin').addEventListener('click', onClick);
      el('business-admin').addEventListener('change', onChange);
      el('business-admin').addEventListener('input', onInput);
      el('business-admin').addEventListener('keydown', onKeydown);
      el('close-admin-btn').addEventListener('click', close);
    }

    return { bind, open, close, isOpen, render };
  }

  root.VitrineAdminUI = { create, STATUS_MESSAGES };
}(typeof self !== 'undefined' ? self : this));
