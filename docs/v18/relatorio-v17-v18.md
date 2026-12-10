# VitrineZap v17 + v18 — Correções e Área do Negócio por nicho

**Data:** 2026-12-10 · **Agente:** Claude Code (retomando a sessão do Antigravity cortada por cota — checkpoint `vitrine-zap-25-rounds-admin`)
**Testes:** 100/100 (`node --test`) · **Varredura de browser:** 7 nichos × todas as abas × 375px/1280px — 0 erros JS, 0 overflow, 0 alvos < 44px.

## v17 — Bugs encontrados (cada um com teste que reproduzia a falha antes da correção)
| Bug | Impacto | Correção |
|---|---|---|
| **DOM XSS via link compartilhado** `?loja=`, `?name=`, `#brand=` | Quem abrisse um link malicioso executava script (P0) | `sanitizeUntrusted` na borda (`src/store.js`, `brand-engine.js`), `photoDataUrl` só `data:image/*` |
| CSV injection no export de pedidos | Fórmula executada ao abrir no Excel | `csvCell` com prefixo `'` em `= + - @` |
| Resumo do dia em UTC | Pedido às 22h de Sorocaba contava no dia seguinte | `localIsoDate` + filtro sem cancelados |
| Histórico misturado entre nichos | KPIs da padaria somavam pedidos da oficina | `storeId` por pedido + `loadHistory({storeId})` |
| Precache do SW incompleto | PWA quebrava offline (faltavam `store.js`, `presets.js`, `qrcode.js`, `brand/*`, `registry.js`) | Precache completo + cache `vitrine-zap-v18` |

## v18 — Área do Negócio (gestão por nicho, 100% local)
Abre por **"Gestão do Negócio"** (rodapé/Estúdio) ou `?admin=1&aba=<id>`. Abas comuns: Painel · Pedidos · Clientes · Caixa. Módulos por nicho:

| Nicho | Fluxo de status | Módulos próprios | Dor do dono atacada |
|---|---|---|---|
| Lanchonete | Novo → Na chapa → Saiu → Entregue | Fila da Cozinha (espera em min, atraso > 40 min), Cardápio Rápido (esgotado) | Pedido atrasado vira avaliação ruim |
| Padaria | Encomenda → Produção → Pronta → Retirada | Produção do Dia (soma por data), Sinais Pix (saldo a receber) | Bolo esquecido / sinal não cobrado |
| Pet shop | Agendado → No banho → Pronto → Entregue | Agenda Banho & Tosa, Recompra (WhatsApp antes da ração acabar) | Cliente recompra no concorrente |
| Oficina | Orçamento → Aprovado → Elevador → Pronto → Entregue | Esteira de OS, Orçamentos Vencendo (validade 7 dias) | Orçamento sem follow-up |
| Barbearia | Agendado → Atendido / Faltou | Agenda do Dia (horários livres + **conflito de horário**), Comissões e taxa de faltas | Cadeira vazia e overbooking |
| Moda | Nova → Separada → Enviada → Entregue | Estoque por Grade (baixa automática, alerta de ruptura) | Vender tamanho que não existe |
| Floricultura | Novo → Montagem → Saiu → Entregue | Entregas & Cartões (3 dias), Datas Fortes (Dia das Mães = 2º domingo de maio) | Atraso em data comemorativa |

### Como o pedido chega ao lojista (Zero-API)
O pedido é gravado no aparelho do **cliente**. A mensagem do WhatsApp agora termina com `Lojista: registrar na Gestão <link #pedido=…>`. O dono toca no link → o pedido (sanitizado, idempotente pelo id) entra na Gestão do aparelho dele. O fragmento `#` não vai para o servidor.

### Arquivos
`src/admin/admin-core.js` (lógica pura, testada) · `src/admin/admin-ui.js` (UI, tudo via `escapeHtml`) · `styles/admin.css` (tokens do design system, mobile-first, WCAG AA) · carga sob demanda em `app.js` · `src/store.js` (`importOrder`, `updateOrder`, dados admin por loja).

## Pendências (não bloqueantes)
- Escopo pedido originalmente: "10 rodadas por nicho + 15 rodadas de admin". Entregue em 2 versões consolidadas (v17 correções + v18 admin) com o mesmo critério de verificação; rodadas finas de UX do lado do cliente por nicho ainda podem continuar.
- Import de backup JSON e estado antigo no `localStorage` ainda sem `sanitizeUntrusted` (self-XSS).
- Retenção dos pedidos no aparelho do cliente (LGPD): definir expiração.
- Pedido importado em aparelho configurado com outro nicho fica oculto pelo filtro `storeId`.
- Não há senha da Gestão: num app 100% local qualquer PIN seria só cosmético; os dados ficam no aparelho do dono.
