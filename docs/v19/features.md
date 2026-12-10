# Ciclo v19 — Features (rodadas 26 a 31)

> Rascunho iniciado durante as rodadas de teste. Fonte: `evidence/v19/gaps.json` (lacunas citadas pelas personas simuladas, P3 em todas as rodadas).
> Squads: innovation, research, product-engineering, ux-ui, market-study. Restrição: **Zero-API**: nada de servidor, conta ou chave paga. Tudo roda no aparelho, em links ou no WhatsApp.

## R26 — Oportunidades (impacto × esforço)
Impacto vai de 1 a 5: quantas personas, quanto dinheiro ou tempo, frequência. Esforço vai de 1 a 5: código novo, risco e testes. Nota = impacto × (6 − esforço).

| # | Oportunidade | Personas | Impacto | Esforço | Nota | Zero-API |
|---|---|---|---|---|---|---|
| F1 | Lembrete da véspera em 1 toque (agenda → WhatsApp com texto pronto) | E-BAR, E-PET, C-BAR-2 | 5 | 2 | 20 | sim (link wa.me) |
| F2 | Link direto de um produto (`#item=`) para mandar no direct ou no WhatsApp | E-MOD, E-FLO, E-LAN | 5 | 2 | 20 | sim |
| F3 | Mais vendidos da semana na Gestão (ranking com quantidade e receita) | E-LAN, E-PAD | 4 | 1 | 20 | sim (dados locais) |
| F4 | Imprimir a lista de produção ou entregas do dia (folha A4 limpa) | E-PAD, E-FLO | 4 | 2 | 16 | sim (print CSS) |
| F5 | Histórico por placa na oficina | E-OFI | 3 | 2 | 12 | sim |
| F6 | Lembrete de banho recorrente (15/30 dias) | E-PET | 3 | 3 | 9 | sim |
| F7 | Prévia do cartão da floricultura antes de enviar | C-FLO-1 | 3 | 2 | 12 | sim |
| F8 | Tempo estimado de entrega antes de pedir (lanchonete) | C-LAN-1 | 3 | 2 | 12 | sim (config do lojista) |
| F9 | Remarcar com o mesmo barbeiro do último corte | C-BAR-2 | 2 | 3 | 6 | sim |
| — | Pagamento por cartão, rastreio de entregador, notificação push | vários | — | — | — | **não**: exigem servidor ou API paga |

Corte: entram as notas ≥ 12, até o limite de 4 rodadas (R27–R30). A decisão final sai na R26, depois das rodadas 11 a 25.
