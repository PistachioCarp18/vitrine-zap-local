/*
 * VitrineZap v18 — Area do Negocio (admin) por nicho.
 * Logica pura (sem DOM) para ser testada com `node --test`.
 * Zero-API: tudo roda sobre o historico local de pedidos + dados admin em localStorage.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VitrineAdmin = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DAY_MS = 24 * 60 * 60 * 1000;

  function localIsoDate(dateLike) {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function addDaysIso(iso, days) {
    const [y, m, d] = String(iso).split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    dt.setDate(dt.getDate() + days);
    return localIsoDate(dt);
  }

  function diffDaysIso(fromIso, toIso) {
    const [y1, m1, d1] = String(fromIso).split('-').map(Number);
    const [y2, m2, d2] = String(toIso).split('-').map(Number);
    return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / DAY_MS);
  }

  const round2 = (n) => Math.round(Number(n || 0) * 100) / 100;

  // ---------------------------------------------------------------------------
  // Especificacao por nicho: fluxo de status, modulos (abas) e linguagem do dono.
  // ---------------------------------------------------------------------------
  const ADMIN_SPECS = {
    lanchonete: {
      title: 'Gestão da Lanchonete',
      orderNoun: 'pedido',
      statuses: [
        { id: 'novo', label: 'Novo' },
        { id: 'preparo', label: 'Na chapa' },
        { id: 'saiu', label: 'Saiu / Pronto' },
        { id: 'entregue', label: 'Entregue' },
      ],
      modules: [{ id: 'queue', label: 'Fila da Cozinha' }, { id: 'menu', label: 'Cardápio Rápido' }, { id: 'club', label: 'Fidelidade' }],
      lateAfterMinutes: 40,
      ownerPain: 'Pedido atrasado vira avaliação ruim: a fila mostra quem está esperando há mais tempo.',
    },
    padaria: {
      title: 'Gestão da Padaria & Atelier',
      orderNoun: 'encomenda',
      statuses: [
        { id: 'novo', label: 'Encomenda' },
        { id: 'producao', label: 'Em produção' },
        { id: 'pronta', label: 'Pronta' },
        { id: 'entregue', label: 'Retirada' },
      ],
      modules: [{ id: 'production', label: 'Produção do Dia' }, { id: 'quotes', label: 'Orçamentos' }, { id: 'deposits', label: 'Sinais Pix' }],
      ownerPain: 'Bolo esquecido ou sinal não cobrado é prejuízo: a produção soma o que assar por data.',
    },
    petshop: {
      title: 'Gestão do Pet Shop',
      orderNoun: 'atendimento',
      statuses: [
        { id: 'novo', label: 'Agendado' },
        { id: 'atendimento', label: 'No banho' },
        { id: 'pronto', label: 'Pronto p/ buscar' },
        { id: 'entregue', label: 'Entregue' },
      ],
      modules: [{ id: 'agenda', label: 'Agenda Banho & Tosa' }, { id: 'club', label: 'Pacotes' }, { id: 'reorder', label: 'Recompra' }],
      ownerPain: 'Cliente que esquece de recomprar ração compra no concorrente: a recompra avisa antes de acabar.',
    },
    oficina: {
      title: 'Gestão da Oficina',
      orderNoun: 'OS',
      statuses: [
        { id: 'novo', label: 'Orçamento' },
        { id: 'aprovado', label: 'Aprovado' },
        { id: 'servico', label: 'No elevador' },
        { id: 'pronto', label: 'Pronto' },
        { id: 'entregue', label: 'Entregue' },
      ],
      modules: [{ id: 'os', label: 'Ordens de Serviço' }, { id: 'quotes', label: 'Orçamentos' }],
      quoteValidityDays: 7,
      ownerPain: 'Orçamento sem retorno é carro que vai para outra oficina: veja quem precisa de follow-up.',
    },
    barbearia: {
      title: 'Gestão da Barbearia',
      orderNoun: 'horário',
      statuses: [
        { id: 'novo', label: 'Agendado' },
        { id: 'atendido', label: 'Atendido' },
        { id: 'faltou', label: 'Faltou' },
      ],
      modules: [{ id: 'agenda', label: 'Agenda do Dia' }, { id: 'club', label: 'Pacotes & Fidelidade' }, { id: 'commission', label: 'Comissões' }],
      defaultCommissionPct: 40,
      ownerPain: 'Cadeira vazia por falta não volta: a agenda mostra buracos e a taxa de faltas.',
    },
    moda: {
      title: 'Gestão da Loja de Moda',
      orderNoun: 'venda',
      statuses: [
        { id: 'novo', label: 'Nova' },
        { id: 'separado', label: 'Separada' },
        { id: 'enviado', label: 'Enviada' },
        { id: 'entregue', label: 'Entregue' },
      ],
      modules: [{ id: 'stock', label: 'Estoque por Grade' }],
      lowStockThreshold: 2,
      ownerPain: 'Vender tamanho que não tem gera estorno: a grade baixa sozinha a cada venda.',
    },
    floricultura: {
      title: 'Gestão da Floricultura',
      orderNoun: 'entrega',
      statuses: [
        { id: 'novo', label: 'Novo' },
        { id: 'montagem', label: 'Em montagem' },
        { id: 'saiu', label: 'Saiu p/ entrega' },
        { id: 'entregue', label: 'Entregue' },
      ],
      modules: [{ id: 'deliveries', label: 'Entregas & Cartões' }, { id: 'quotes', label: 'Eventos' }, { id: 'dates', label: 'Datas Fortes' }],
      ownerPain: 'Flor atrasada no Dia das Mães é cliente perdido: entregas por janela e cartões prontos para imprimir.',
    },
  };

  const COMMON_MODULES_HEAD = [{ id: 'dashboard', label: 'Painel' }, { id: 'orders', label: 'Pedidos' }];
  const COMMON_MODULES_TAIL = [{ id: 'customers', label: 'Clientes' }, { id: 'cash', label: 'Caixa' }];
  const CANCEL_STATUS = { id: 'cancelado', label: 'Cancelado' };

  function getAdminSpec(vertical) {
    const base = ADMIN_SPECS[vertical] || ADMIN_SPECS.lanchonete;
    return {
      ...base,
      vertical: ADMIN_SPECS[vertical] ? vertical : 'lanchonete',
      statuses: [...base.statuses, CANCEL_STATUS],
      tabs: [...COMMON_MODULES_HEAD, ...base.modules, ...COMMON_MODULES_TAIL],
    };
  }

  function normalizeStatus(vertical, status) {
    const spec = getAdminSpec(vertical);
    return spec.statuses.some(s => s.id === status) ? status : 'novo';
  }

  // Proximo passo do fluxo (o botao principal do card). Terminais retornam null.
  function nextStatus(vertical, current) {
    const flow = (ADMIN_SPECS[vertical] || ADMIN_SPECS.lanchonete).statuses.map(s => s.id);
    const cur = normalizeStatus(vertical, current);
    if (cur === 'cancelado') return null;
    if (vertical === 'barbearia') return cur === 'novo' ? 'atendido' : null;
    const idx = flow.indexOf(cur);
    return idx >= 0 && idx < flow.length - 1 ? flow[idx + 1] : null;
  }

  function statusLabel(vertical, status) {
    const found = getAdminSpec(vertical).statuses.find(s => s.id === normalizeStatus(vertical, status));
    return found ? found.label : status;
  }

  // ---------------------------------------------------------------------------
  // Painel comum
  // ---------------------------------------------------------------------------
  function isActive(o) { return o && o.status !== 'cancelado'; }
  const isPackageSale = (o) => Boolean(o && o.kind === 'package');

  function summarizeOrders(orders, todayIso, opts = {}) {
    const list = (orders || []).filter(Boolean);
    const vertical = opts.vertical || 'lanchonete';
    const today = list.filter(o => localIsoDate(o.createdAt) === todayIso && isActive(o));
    const weekStart = addDaysIso(todayIso, -6);
    const week = list.filter(o => {
      const d = localIsoDate(o.createdAt);
      return d >= weekStart && d <= todayIso && isActive(o);
    });
    const revenue = today.reduce((a, o) => a + Number(o.total || 0), 0);
    const weekRevenue = week.reduce((a, o) => a + Number(o.total || 0), 0);

    const byStatus = {};
    getAdminSpec(vertical).statuses.forEach(s => { byStatus[s.id] = 0; });
    list.forEach(o => {
      const st = normalizeStatus(vertical, o.status);
      byStatus[st] = (byStatus[st] || 0) + 1;
    });

    const itemCount = {};
    week.forEach(o => (o.items || []).forEach(i => {
      const key = i.name || i.id;
      if (!key) return;
      itemCount[key] = (itemCount[key] || 0) + Number(i.qty || 1);
    }));
    const topItems = Object.entries(itemCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, qty]) => ({ name, qty }));

    const daily = [];
    for (let i = 6; i >= 0; i -= 1) {
      const day = addDaysIso(todayIso, -i);
      const dayOrders = week.filter(o => localIsoDate(o.createdAt) === day);
      daily.push({ day, count: dayOrders.length, revenue: round2(dayOrders.reduce((a, o) => a + Number(o.total || 0), 0)) });
    }

    const open = list.filter(o => {
      const st = normalizeStatus(vertical, o.status);
      return st !== 'entregue' && st !== 'cancelado' && st !== 'atendido' && st !== 'faltou';
    }).length;

    return {
      todayCount: today.length,
      todayRevenue: round2(revenue),
      avgTicket: today.length ? round2(revenue / today.length) : 0,
      weekCount: week.length,
      weekRevenue: round2(weekRevenue),
      openCount: open,
      byStatus,
      topItems,
      daily,
    };
  }

  // Fechamento de caixa do dia por forma de pagamento.
  function cashClosing(orders, dayIso) {
    const day = (orders || []).filter(o => localIsoDate(o.createdAt) === dayIso && isActive(o));
    const byMethod = {};
    day.forEach(o => {
      const m = o.paymentMethod || 'Pix';
      byMethod[m] = round2((byMethod[m] || 0) + Number(o.total || 0));
    });
    const total = round2(day.reduce((a, o) => a + Number(o.total || 0), 0));
    const depositsPending = round2(day
      .filter(o => o.payDeposit50 && !o.balancePaid)
      .reduce((a, o) => a + (Math.max(0, Number(o.total || 0)) - splitDeposit(Number(o.total || 0))), 0));
    return { day: dayIso, count: day.length, total, byMethod, depositsPending };
  }

  function splitDeposit(total) {
    return Number((Math.max(0, Number(total || 0)) * 0.5).toFixed(2));
  }

  function normalizePhone(p) { return String(p || '').replace(/\D/g, ''); }

  // Clientes: recorrencia, ultimo pedido, total gasto. Chave = telefone, senao nome.
  const customerKeyOf = (o) => normalizePhone(o.customerPhone) || String(o.customerName || '').trim().toLowerCase();

  // v19 r17 (LGPD art. 18): cliente pede para apagar os dados — some nome, telefone, endereço e dados de pet/veículo;
  // ficam valor, itens e data (números da loja / obrigação fiscal), sem identificar a pessoa.
  const PERSONAL_FIELDS = ['customerName', 'customerPhone', 'address', 'notes', 'cakeMessage', 'petName', 'petSize', 'petBreed',
    'petRemindDays', 'vehicleModel', 'vehiclePlate', 'vehicleSymptom', 'cep'];
  function anonymizePatch() {
    const patch = { anonymized: true };
    PERSONAL_FIELDS.forEach(k => { patch[k] = ''; });
    return patch;
  }
  function anonymizeCustomer(orders, key) {
    if (!key) return (orders || []).slice();
    return (orders || []).map(o => (customerKeyOf(o) === key ? { ...o, ...anonymizePatch() } : o));
  }

  function customersSummary(orders, todayIso) {
    const map = new Map();
    (orders || []).filter(isActive).forEach(o => {
      const key = customerKeyOf(o);
      if (!key) return;
      const cur = map.get(key) || { key, name: o.customerName || 'Cliente', phone: normalizePhone(o.customerPhone), orders: 0, spent: 0, lastIso: '' };
      cur.orders += 1;
      cur.spent = round2(cur.spent + Number(o.total || 0));
      const d = localIsoDate(o.createdAt);
      if (d > cur.lastIso) { cur.lastIso = d; cur.name = o.customerName || cur.name; }
      map.set(key, cur);
    });
    return Array.from(map.values())
      .map(c => ({ ...c, daysSinceLast: c.lastIso ? diffDaysIso(c.lastIso, todayIso) : null, recurring: c.orders >= 2 }))
      .sort((a, b) => b.spent - a.spent);
  }

  function buildWhatsAppLink(phone, text) {
    const digits = normalizePhone(phone);
    const withCountry = digits.length >= 10 && digits.length <= 11 ? `55${digits}` : digits;
    return `https://wa.me/${withCountry}?text=${encodeURIComponent(text || '')}`;
  }

  // ---------------------------------------------------------------------------
  // Modulos especificos por nicho
  // ---------------------------------------------------------------------------

  // Lanchonete: fila da cozinha ordenada por espera, com atraso destacado.
  function kitchenQueue(orders, nowMs, lateAfterMinutes = 40) {
    return (orders || [])
      .filter(o => ['novo', 'preparo', 'saiu'].includes(o.status || 'novo'))
      .map(o => {
        const waitMin = Math.max(0, Math.round((nowMs - new Date(o.createdAt).getTime()) / 60000));
        return { ...o, status: o.status || 'novo', waitMin, late: waitMin >= lateAfterMinutes };
      })
      .sort((a, b) => b.waitMin - a.waitMin);
  }

  // Padaria: o que produzir em cada data (soma de itens das encomendas daquele dia).
  function productionPlan(orders, dayIso) {
    const due = (orders || []).filter(o => isActive(o) && o.status !== 'entregue'
      && (o.scheduleDate || localIsoDate(o.createdAt)) === dayIso);
    const totals = {};
    due.forEach(o => (o.items || []).forEach(i => {
      const key = i.variant ? `${i.name} (${i.variant})` : i.name;
      totals[key] = (totals[key] || 0) + Number(i.qty || 1);
    }));
    return {
      day: dayIso,
      orders: due,
      items: Object.entries(totals).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty),
    };
  }

  function depositsLedger(orders) {
    return (orders || [])
      .filter(o => isActive(o) && o.payDeposit50)
      .map(o => {
        // v19 r12: mesma conta do Pix que o cliente pagou (integrations.calculateDepositAmount):
        // sinal = metade com toFixed(2); saldo = total - sinal (nunca 1 centavo a mais).
        const total = Math.max(0, Number(o.total || 0));
        const deposit = splitDeposit(total);
        return { ...o, deposit, balance: o.balancePaid ? 0 : round2(total - deposit) };
      })
      .sort((a, b) => String(a.scheduleDate || '').localeCompare(String(b.scheduleDate || '')));
  }

  // Pet shop: lembretes de recompra a partir do ciclo informado no pedido.
  function petReorderReminders(orders, todayIso, horizonDays = 3) {
    const latestByCustomer = new Map();
    (orders || []).filter(o => isActive(o) && Number(o.petRemindDays) > 0).forEach(o => {
      const key = normalizePhone(o.customerPhone) || o.customerName;
      const prev = latestByCustomer.get(key);
      if (!prev || String(o.createdAt) > String(prev.createdAt)) latestByCustomer.set(key, o);
    });
    return Array.from(latestByCustomer.values())
      .map(o => {
        const dueIso = addDaysIso(localIsoDate(o.createdAt), Number(o.petRemindDays));
        const daysLeft = diffDaysIso(todayIso, dueIso);
        return { ...o, dueIso, daysLeft, overdue: daysLeft < 0 };
      })
      .filter(r => r.daysLeft <= horizonDays)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }

  // Agenda (pet shop e barbearia): pedidos com horario no dia, ordenados.
  function slotOf(o) {
    const fromItem = (o.items || []).map(i => String(i.variant || '').match(/(\d{1,2}:\d{2})/)).find(Boolean);
    if (fromItem) return fromItem[1].padStart(5, '0');
    const fromWindow = String(o.scheduleWindow || '').match(/(\d{1,2}:\d{2})/);
    return fromWindow ? fromWindow[1].padStart(5, '0') : '';
  }

  // conflict=true quando dois atendimentos ativos caem no mesmo horario (overbooking via WhatsApp).
  function dayAgenda(orders, dayIso) {
    const rows = (orders || [])
      .filter(o => o.status !== 'cancelado' && !isPackageSale(o) && (o.scheduleDate || localIsoDate(o.createdAt)) === dayIso)
      .map(o => ({ ...o, slot: slotOf(o) }))
      .sort((a, b) => (a.slot || '99:99').localeCompare(b.slot || '99:99'));
    const bySlot = {};
    rows.forEach(r => { if (r.slot && r.status !== 'faltou') bySlot[r.slot] = (bySlot[r.slot] || 0) + 1; });
    return rows.map(r => ({ ...r, conflict: Boolean(r.slot && r.status !== 'faltou' && bySlot[r.slot] > 1) }));
  }

  // v19 r27 (F1): lembrete da véspera — quem tem horário/encomenda amanhã, com a mensagem pronta para o WhatsApp.
  const EVE_VERTICALS = ['barbearia', 'petshop', 'padaria', 'floricultura'];
  function shortBrDate(iso) {
    const [y, m, d] = String(iso).split('-').map(Number);
    const wd = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][new Date(y, m - 1, d).getDay()];
    return `${wd}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
  }
  function eveReminders(orders, todayIso, vertical, storeName = '') {
    if (!EVE_VERTICALS.includes(vertical)) return [];
    const tomorrow = addDaysIso(todayIso, 1);
    const when = shortBrDate(tomorrow);
    const store = String(storeName || 'loja').trim();
    return (orders || [])
      .filter(o => o.scheduleDate === tomorrow && !['cancelado', 'faltou', 'entregue', 'atendido'].includes(o.status) && normalizePhone(o.customerPhone))
      .map(o => {
        const first = String(o.customerName || '').trim().split(' ')[0] || 'tudo bem';
        const slot = slotOf(o);
        const service = vertical === 'barbearia' || vertical === 'petshop';
        const what = (o.items || []).map(i => (service ? i.name : `${Number(i.qty || 1)}× ${i.name}`)).filter(Boolean).join(service ? ' + ' : ', ');
        let text;
        if (vertical === 'barbearia' || vertical === 'petshop') {
          text = `Oi, ${first}! Lembrete da ${store}: amanhã (${when})${slot ? ` às ${slot}` : ''} — ${what || 'seu horário'}. Responda 1 para confirmar ou 2 para remarcar.`;
        } else {
          const verb = vertical === 'floricultura' ? 'sai para entrega' : 'fica pronta';
          text = `Oi, ${first}! Lembrete da ${store}: sua encomenda (${what || 'pedido'}) ${verb} amanhã (${when})${o.scheduleWindow ? `, ${o.scheduleWindow}` : ''}. Qualquer dúvida, é só responder.`;
        }
        return { id: o.id, name: o.customerName || 'Cliente', slot: slot || o.scheduleWindow || '', what, reminded: Boolean(o.remindedAt), link: buildWhatsAppLink(o.customerPhone, text) };
      })
      .sort((a, b) => String(a.slot || '99').localeCompare(String(b.slot || '99')));
  }

  // v19 r29 (F7): cartões dedicatória do dia, na ordem de entrega. Surpresa sai sem remetente.
  const SURPRISE_MARK = /^\[Presente Surpresa - Sem remetente\]\s*/;
  function dayCards(orders, dayIso) {
    return (orders || [])
      .filter(o => o.scheduleDate === dayIso && !['cancelado', 'entregue'].includes(o.status) && String(o.cakeMessage || '').trim())
      .sort((a, b) => String(a.scheduleWindow || '99').localeCompare(String(b.scheduleWindow || '99')))
      .map(o => {
        const raw = String(o.cakeMessage).trim();
        const surprise = SURPRISE_MARK.test(raw);
        return {
          id: o.id,
          message: raw.replace(SURPRISE_MARK, '').trim(),
          from: surprise ? '' : (String(o.customerName || '').trim().split(' ')[0] || ''),
          window: o.scheduleWindow || '',
          customer: o.customerName || '',
        };
      })
      .filter(c => c.message);
  }

  // v19 r30 (F5): histórico do carro pela placa (só pedidos deste aparelho; anonimizados não aparecem).
  function normalizePlate(p) { return String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function plateHistory(orders, query) {
    const q = normalizePlate(query);
    if (q.length < 3) return { plate: q, vehicle: '', visits: [], total: 0 };
    const visits = (orders || [])
      .filter(o => o.status !== 'cancelado' && normalizePlate(o.vehiclePlate).includes(q))
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
      .map(o => ({
        id: o.id,
        day: localIsoDate(o.createdAt),
        plate: normalizePlate(o.vehiclePlate),
        vehicle: o.vehicleModel || '',
        customer: o.customerName || '',
        status: o.status,
        services: (o.items || []).map(i => i.name).filter(Boolean).join(' + '),
        total: Number(o.total || 0),
      }));
    return {
      plate: q,
      vehicle: (visits.find(v => v.vehicle) || {}).vehicle || '',
      visits,
      total: Math.round(visits.reduce((s, v) => s + v.total, 0) * 100) / 100,
    };
  }

  // Barbearia: horarios livres = slots do catalogo menos os ocupados.
  function freeSlots(items, agenda) {
    const all = new Set();
    (items || []).forEach(i => (i.slots || []).forEach(s => all.add(s)));
    const taken = new Set((agenda || []).map(a => a.slot).filter(Boolean));
    return Array.from(all).filter(s => !taken.has(s)).sort();
  }

  function barberCommissions(orders, items, fromIso, toIso, pct = 40) {
    const barberOfItem = {};
    (items || []).forEach(i => { barberOfItem[i.id] = i.barber || 'Equipe'; });
    const rows = {};
    let noShows = 0;
    let total = 0;
    (orders || []).forEach(o => {
      if (isPackageSale(o)) return; // a comissão sai em cada corte atendido, não na venda do pacote
      const d = o.scheduleDate || localIsoDate(o.createdAt);
      if (d < fromIso || d > toIso) return;
      if (o.status === 'faltou') { noShows += 1; return; }
      total += 1;
      if (o.status !== 'atendido') return;
      (o.items || []).forEach(i => {
        const b = barberOfItem[i.id] || 'Equipe';
        const value = Number(i.price || 0) * Number(i.qty || 1);
        rows[b] = rows[b] || { barber: b, services: 0, revenue: 0, commission: 0 };
        rows[b].services += Number(i.qty || 1);
        rows[b].revenue = round2(rows[b].revenue + value);
        rows[b].commission = round2(rows[b].revenue * pct / 100);
      });
    });
    const appointments = total + noShows;
    return {
      rows: Object.values(rows).sort((a, b) => b.revenue - a.revenue),
      noShows,
      noShowRate: appointments ? Math.round((noShows / appointments) * 100) : 0,
    };
  }

  // Oficina: orcamentos vencendo (validade da OS) e esteira de OS abertas.
  function expiringQuotes(orders, todayIso, validityDays = 7, warnWithinDays = 2) {
    return (orders || [])
      .filter(o => (o.status || 'novo') === 'novo')
      .map(o => {
        const expiresIso = addDaysIso(localIsoDate(o.createdAt), validityDays);
        const daysLeft = diffDaysIso(todayIso, expiresIso);
        return { ...o, expiresIso, daysLeft, expired: daysLeft < 0 };
      })
      .filter(q => q.daysLeft <= warnWithinDays)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }

  // Moda: grade de estoque (item -> tamanho -> qtd) com baixa pelos pedidos.
  function sizeOf(variant) {
    const m = String(variant || '').match(/Tam\.?\s*([A-Z0-9]{1,4})\b/i);
    return m ? m[1].toUpperCase() : '';
  }

  function computeStock(items, baseStock, orders) {
    const stock = {};
    (items || []).forEach(i => {
      stock[i.id] = {};
      (i.sizes || ['U']).forEach(sz => {
        const base = baseStock && baseStock[i.id] && baseStock[i.id][sz];
        stock[i.id][sz] = Number.isFinite(Number(base)) ? Number(base) : 5;
      });
    });
    (orders || []).filter(o => isActive(o) && !o.stockReturned).forEach(o => (o.items || []).forEach(line => {
      if (!stock[line.id]) return;
      const sz = sizeOf(line.variant) || Object.keys(stock[line.id])[0];
      if (stock[line.id][sz] === undefined) return;
      stock[line.id][sz] -= Number(line.qty || 1);
    }));
    return stock;
  }

  function lowStockAlerts(items, stock, threshold = 2) {
    const alerts = [];
    (items || []).forEach(i => Object.entries(stock[i.id] || {}).forEach(([sz, qty]) => {
      if (qty <= threshold) alerts.push({ id: i.id, name: i.name, size: sz, qty, oversold: qty < 0 });
    }));
    return alerts.sort((a, b) => a.qty - b.qty);
  }

  // Floricultura: entregas por data/janela + datas comemorativas proximas.
  function deliveriesBoard(orders, fromIso, days = 3) {
    const toIso = addDaysIso(fromIso, days - 1);
    const rows = (orders || [])
      .filter(o => isActive(o) && o.status !== 'entregue')
      .map(o => ({ ...o, dueIso: o.scheduleDate || localIsoDate(o.createdAt) }))
      .filter(o => o.dueIso >= fromIso && o.dueIso <= toIso)
      .sort((a, b) => (a.dueIso + (a.scheduleWindow || '')).localeCompare(b.dueIso + (b.scheduleWindow || '')));
    const groups = [];
    for (let i = 0; i < days; i += 1) {
      const day = addDaysIso(fromIso, i);
      groups.push({ day, orders: rows.filter(r => r.dueIso === day) });
    }
    return groups;
  }

  function secondSundayOfMay(year) {
    const d = new Date(year, 4, 1);
    const firstSunday = 1 + ((7 - d.getDay()) % 7);
    return localIsoDate(new Date(year, 4, firstSunday + 7));
  }

  function upcomingFlowerDates(todayIso, withinDays = 60) {
    const year = Number(String(todayIso).slice(0, 4));
    const list = [];
    [year, year + 1].forEach(y => {
      list.push({ name: 'Dia da Mulher', iso: `${y}-03-08` });
      list.push({ name: 'Dia das Mães', iso: secondSundayOfMay(y) });
      list.push({ name: 'Dia dos Namorados', iso: `${y}-06-12` });
      list.push({ name: 'Finados', iso: `${y}-11-02` });
      list.push({ name: 'Natal', iso: `${y}-12-25` });
    });
    return list
      .map(e => ({ ...e, daysLeft: diffDaysIso(todayIso, e.iso) }))
      .filter(e => e.daysLeft >= 0 && e.daysLeft <= withinDays)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }

  // ---------------------------------------------------------------------------
  // Dados de demonstracao (so quando a loja esta em modo demo e sem pedidos).
  // Deterministico para os testes e para a apresentacao comercial.
  // ---------------------------------------------------------------------------
  const DEMO_CUSTOMERS = [
    { name: 'Ana Ribeiro', phone: '15991234567' },
    { name: 'Bruno Costa', phone: '15992345678' },
    { name: 'Carla Mendes', phone: '15993456789' },
    { name: 'Diego Alves', phone: '15994567890' },
    { name: 'Elisa Prado', phone: '15995678901' },
  ];


  // ---------------------------------------------------------------------------
  // v20 — Pacotes e fidelidade (estudo de mercado: SimplesVet, AppBarber, Trinks, Anota AI, Goomer).
  // Zero-API: tudo deriva do histórico local + adminData.club { cfg, packages, redemptions, adjust }.
  // ---------------------------------------------------------------------------
  const CLUB_SPECS = {
    lanchonete: { doneStatus: 'entregue', loyalty: { goal: 10, reward: '1 lanche grátis' }, packages: null },
    petshop: { doneStatus: 'entregue', loyalty: null, packages: { qty: 4, noun: ['banho', 'banhos'], match: /banho/i, discountPct: 10, label: (q) => `Pacote ${q} banhos` } },
    barbearia: { doneStatus: 'atendido', loyalty: { goal: 10, reward: '1 corte grátis' }, packages: { qty: 5, noun: ['corte', 'cortes'], match: /corte/i, payFor: 4, label: (q) => `Pacote ${q} cortes` } },
  };
  function clubSpec(vertical) { return CLUB_SPECS[vertical] || null; }

  const clampInt = (v, min, max, fallback) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) && n >= min ? Math.min(n, max) : fallback;
  };

  function basePrice(items, match) {
    const priced = (items || []).filter(i => Number(i.price) > 0);
    const hit = priced.filter(i => match.test(i.name || '')).sort((a, b) => a.price - b.price)[0];
    const fallback = priced.sort((a, b) => a.price - b.price)[0];
    return Number((hit || fallback || { price: 0 }).price);
  }

  function clubConfig(vertical, saved, items) {
    const spec = clubSpec(vertical);
    if (!spec) return null;
    const cfg = saved || {};
    const out = {};
    if (spec.loyalty) {
      out.loyaltyGoal = clampInt(cfg.loyaltyGoal, 2, 50, spec.loyalty.goal);
      out.loyaltyReward = String(cfg.loyaltyReward || spec.loyalty.reward).slice(0, 60);
    }
    if (spec.packages) {
      const pk = spec.packages;
      out.pkgQty = clampInt(cfg.pkgQty, 2, 50, pk.qty);
      const base = basePrice(items, pk.match);
      const suggested = pk.payFor ? base * (out.pkgQty - (pk.qty - pk.payFor)) : base * out.pkgQty * (1 - pk.discountPct / 100);
      out.pkgPrice = Number(cfg.pkgPrice) > 0 ? round2(Math.min(Number(cfg.pkgPrice), 100000)) : Math.round(suggested);
      out.pkgLabel = String(cfg.pkgLabel || pk.label(out.pkgQty)).slice(0, 60);
      out.noun = pk.noun;
    }
    return out;
  }

  const plural = (n, noun) => `${n} ${n === 1 ? noun[0] : noun[1]}`;

  function packageBalance(pkg) {
    const total = Number(pkg && pkg.qty) || 0;
    const used = Math.min(total, ((pkg && pkg.uses) || []).length);
    return { used, remaining: total - used, total };
  }

  function sellPackage(packages, p) {
    const pkg = {
      id: p.id || `PK-${Date.now().toString(36).toUpperCase()}`,
      key: p.key, name: p.name || '', phone: normalizePhone(p.phone), petName: p.petName || '',
      label: p.label, qty: clampInt(p.qty, 1, 50, 1), price: round2(p.price), soldAt: p.atIso, orderId: p.orderId || '', uses: [],
    };
    return { packages: [...(packages || []), pkg], pkg };
  }

  function consumePackage(packages, pkgId, orderId, atIso) {
    let pkg = null;
    let consumed = false;
    const list = (packages || []).map(p => {
      if (p.id !== pkgId) return p;
      const already = (p.uses || []).some(u => u.orderId === orderId);
      if (already || packageBalance(p).remaining <= 0) { pkg = p; return p; }
      consumed = true;
      pkg = { ...p, uses: [...(p.uses || []), { orderId, at: atIso }] };
      return pkg;
    });
    return { packages: list, pkg, consumed };
  }

  function undoPackageUse(packages, pkgId) {
    return (packages || []).map(p => (p.id === pkgId ? { ...p, uses: (p.uses || []).slice(0, -1) } : p));
  }

  function activePackageFor(packages, o) {
    if (!o || isPackageSale(o)) return null;
    const key = customerKeyOf(o);
    if (!key) return null;
    const pet = String(o.petName || '').trim().toLowerCase();
    return (packages || []).find(p => p.key === key && packageBalance(p).remaining > 0
      && (!p.petName || !pet || p.petName.trim().toLowerCase() === pet)) || null;
  }

  function loyaltyCard(orders, key, club, goal, vertical) {
    const spec = clubSpec(vertical);
    const done = spec ? spec.doneStatus : 'entregue';
    const c = club || {};
    const earned = (orders || []).filter(o => customerKeyOf(o) === key && o.status === done && !isPackageSale(o) && !o.pkgId).length
      + Math.max(0, Number((c.adjust || {})[key]) || 0);
    const redeemed = ((c.redemptions || {})[key] || []).length;
    const current = Math.max(0, earned - redeemed * goal);
    return { key, earned, redeemed, stamps: Math.min(current, goal), goal, ready: current >= goal, toNext: Math.max(0, goal - current) };
  }

  function loyaltyBoard(orders, club, goal, vertical) {
    const people = new Map();
    (orders || []).filter(isActive).forEach(o => {
      const key = customerKeyOf(o);
      if (key && !people.has(key)) people.set(key, { name: o.customerName || 'Cliente', phone: normalizePhone(o.customerPhone) });
    });
    Object.keys((club && club.adjust) || {}).forEach(k => { if (!people.has(k)) people.set(k, { name: 'Cliente', phone: k }); });
    return Array.from(people.entries())
      .map(([key, p]) => ({ ...p, ...loyaltyCard(orders, key, club, goal, vertical) }))
      .filter(c => c.earned > 0)
      .sort((a, b) => (b.ready - a.ready) || (b.stamps - a.stamps) || a.name.localeCompare(b.name));
  }

  function redeemLoyalty(club, key, atIso) {
    const c = club || {};
    const redemptions = { ...(c.redemptions || {}) };
    redemptions[key] = [...(redemptions[key] || []), { at: atIso }];
    return { ...c, redemptions };
  }

  const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || '';

  function packageSoldMessage(pkg, customerName, storeName, vertical) {
    const spec = clubSpec(vertical);
    const noun = spec && spec.packages ? spec.packages.noun : ['uso', 'usos'];
    const who = firstName(customerName);
    return `Oi${who ? ', ' + who : ''}! Seu ${pkg.label}${pkg.petName ? ' do ' + pkg.petName : ''} está ativo aqui na ${storeName || 'loja'}: ${plural(pkg.qty, noun)} para usar. A cada visita eu te aviso quantos faltam. 😉`;
  }

  function packageUseNote(remainingAfter, vertical) {
    const spec = clubSpec(vertical);
    const noun = spec && spec.packages ? spec.packages.noun : ['uso', 'usos'];
    if (remainingAfter <= 0) return `Esse foi o último ${noun[0]} do seu pacote. Quer renovar?`;
    return `${remainingAfter === 1 ? 'Resta' : 'Restam'} ${plural(remainingAfter, noun)} no seu pacote.`;
  }

  function loyaltyNote(card) {
    if (card.stamps >= card.goal) return `Você completou o cartão fidelidade e ganhou ${card.reward}! 🎁 É só pedir na próxima.`;
    return `Cartão fidelidade: ${card.stamps} de ${card.goal}. No ${card.goal}º você ganha ${card.reward}.`;
  }

  function anonymizeClub(club, key) {
    const c = club || {};
    const adjust = { ...(c.adjust || {}) };
    const redemptions = { ...(c.redemptions || {}) };
    delete adjust[key];
    delete redemptions[key];
    const packages = (c.packages || []).map(p => (p.key === key ? { ...p, key: '', name: '', phone: '', petName: '' } : p));
    return { ...c, packages, adjust, redemptions };
  }

  // Demo: mostra o recurso funcionando (um pacote quase no fim, um cliente com prêmio pronto).
  function buildDemoClub(vertical, demoOrders, items, nowIso) {
    const spec = clubSpec(vertical);
    const club = { cfg: {}, packages: [], redemptions: {}, adjust: {} };
    if (!spec) return club;
    const cfg = clubConfig(vertical, {}, items);
    const people = [];
    (demoOrders || []).forEach(o => { if (!people.some(p => p.key === customerKeyOf(o))) people.push({ key: customerKeyOf(o), name: o.customerName, phone: o.customerPhone, petName: o.petName || '' }); });
    if (spec.packages && people.length) {
      const mk = (p, used, id) => {
        let { packages } = sellPackage(club.packages, { id, key: p.key, name: p.name, phone: p.phone, petName: p.petName, label: cfg.pkgLabel, qty: cfg.pkgQty, price: cfg.pkgPrice, atIso: nowIso });
        for (let i = 0; i < used; i += 1) packages = consumePackage(packages, id, `DEMO-USO-${id}-${i}`, nowIso).packages;
        club.packages = packages;
      };
      mk(people[0], 1, 'PK-DEMO-1');
      if (people[2]) mk(people[2], cfg.pkgQty - 1, 'PK-DEMO-2');
    }
    if (spec.loyalty && people.length) {
      const goal = cfg.loyaltyGoal;
      const card = (p) => loyaltyCard(demoOrders, p.key, club, goal, vertical).earned;
      if (people[1]) club.adjust[people[1].key] = Math.max(0, goal - card(people[1]));
      if (people[3]) club.adjust[people[3].key] = Math.max(0, goal - 3 - card(people[3]));
    }
    return club;
  }

  function buildDemoOrders(vertical, items, nowMs) {
    const spec = getAdminSpec(vertical);
    const flow = (ADMIN_SPECS[spec.vertical]).statuses.map(s => s.id);
    const list = (items || []).filter(i => !i.paused);
    if (!list.length) return [];
    const today = localIsoDate(nowMs);
    const plan = [
      { minutesAgo: 8, status: flow[0], cust: 0, dayOffset: 0 },
      { minutesAgo: 22, status: flow[0], cust: 1, dayOffset: 0 },
      { minutesAgo: 47, status: flow[1], cust: 2, dayOffset: 0 },
      { minutesAgo: 95, status: flow[Math.min(2, flow.length - 1)], cust: 3, dayOffset: 0 },
      { minutesAgo: 180, status: flow[flow.length - 1], cust: 0, dayOffset: 0 },
      { minutesAgo: 60 * 26, status: flow[flow.length - 1], cust: 4, dayOffset: 1 },
      { minutesAgo: 60 * 24 * 3, status: flow[flow.length - 1], cust: 1, dayOffset: 2 },
      { minutesAgo: 60 * 24 * 6, status: vertical === 'oficina' ? 'novo' : flow[flow.length - 1], cust: 2, dayOffset: 0 },
    ];
    const payments = ['Pix', 'Cartão', 'Dinheiro', 'Pix'];
    // Barbearia nao tem esteira linear: passado = atendido (1 falta), futuro/agora = agendado.
    const BARBER_DEMO_STATUS = ['novo', 'novo', 'atendido', 'novo', 'atendido', 'atendido', 'faltou', 'atendido'];
    return plan.map((p, idx) => {
      if (spec.vertical === 'barbearia') p = { ...p, status: BARBER_DEMO_STATUS[idx] };
      const item = list[idx % list.length];
      const qty = vertical === 'lanchonete' || vertical === 'padaria' ? 1 + (idx % 2) : 1;
      const price = Number(item.price || 0);
      const createdAt = new Date(nowMs - p.minutesAgo * 60000).toISOString();
      const c = DEMO_CUSTOMERS[p.cust];
      let variant = '';
      if (vertical === 'moda') variant = `Tam. ${(item.sizes || ['M'])[idx % (item.sizes || ['M']).length]}`;
      if (vertical === 'barbearia' || vertical === 'petshop') {
        // Um horario distinto por pedido (sem overbooking na demo).
        const DEMO_SLOTS = ['09:00', '10:30', '11:30', '13:30', '14:30', '16:00', '17:00', '18:30'];
        variant = `Horário ${DEMO_SLOTS[idx % DEMO_SLOTS.length]}`;
      }
      const order = {
        id: `DEMO-${String(idx + 1).padStart(3, '0')}`,
        demo: true,
        storeId: spec.vertical,
        status: p.status,
        createdAt,
        customerName: c.name,
        customerPhone: c.phone,
        channel: 'WhatsApp',
        paymentMethod: payments[idx % payments.length],
        deliveryMode: idx % 2 ? 'Entrega' : 'Retirada',
        itemCount: qty,
        total: round2(price * qty),
        items: [{ id: item.id, name: item.name, category: item.category, qty, variant, price }],
      };
      if (['padaria', 'floricultura', 'barbearia', 'petshop'].includes(vertical)) {
        const done = ['entregue', 'atendido', 'faltou'].includes(p.status);
        order.scheduleDate = done ? localIsoDate(createdAt) : addDaysIso(today, p.dayOffset);
        if (!variant.startsWith('Horário')) order.scheduleWindow = ['09:00-12:00', '13:30-17:00', '17:00-20:00'][idx % 3];
      }
      if (vertical === 'padaria') { order.payDeposit50 = idx % 2 === 0; order.cakeMessage = idx === 1 ? 'Feliz aniversário, Lu!' : ''; }
      if (vertical === 'floricultura') order.cakeMessage = ['Com amor, B.', 'Parabéns pela conquista!', ''][idx % 3];
      if (vertical === 'petshop') { order.petName = ['Thor', 'Mel', 'Bidu', 'Luna', 'Pipoca'][p.cust]; order.petRemindDays = idx < 3 ? 2 + idx : 30; }
      if (vertical === 'oficina') {
        order.vehicleModel = ['Onix 1.0 2019', 'HB20 1.6 2020', 'Gol 1.6 2015', 'Corolla 2.0 2018', 'Strada 1.4 2021'][p.cust];
        order.vehiclePlate = ['FTR1A23', 'GHK2B34', 'DEF3C45', 'BRA4D56', 'QWE5E67'][p.cust];
        order.vehicleSymptom = ['Barulho ao frear', 'Luz da injeção acesa', 'Troca de óleo', 'Ar não gela', 'Revisão 40 mil'][p.cust];
      }
      return order;
    });
  }

  return {
    ADMIN_SPECS,
    localIsoDate,
    addDaysIso,
    diffDaysIso,
    getAdminSpec,
    normalizeStatus,
    nextStatus,
    statusLabel,
    summarizeOrders,
    cashClosing,
    customersSummary,
    customerKeyOf,
    anonymizePatch,
    anonymizeCustomer,
    buildWhatsAppLink,
    kitchenQueue,
    productionPlan,
    depositsLedger,
    petReorderReminders,
    eveReminders,
    dayCards,
    plateHistory,
    dayAgenda,
    freeSlots,
    barberCommissions,
    expiringQuotes,
    sizeOf,
    computeStock,
    lowStockAlerts,
    deliveriesBoard,
    upcomingFlowerDates,
    buildDemoOrders,
    isPackageSale,
    clubSpec,
    clubConfig,
    packageBalance,
    sellPackage,
    consumePackage,
    undoPackageUse,
    activePackageFor,
    loyaltyCard,
    loyaltyBoard,
    redeemLoyalty,
    packageSoldMessage,
    packageUseNote,
    loyaltyNote,
    anonymizeClub,
    buildDemoClub,
  };
}));
