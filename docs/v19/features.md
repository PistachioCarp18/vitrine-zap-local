# Ciclo v19 — Features (rodadas 26 a 31)

Fonte: `evidence/v19/gaps.json`, com as 10 lacunas citadas pelas personas simuladas, registradas como P3 em todas as rodadas de teste.

Restrição **Zero-API**: nada de servidor, conta, chave paga ou envio automático. Tudo roda no aparelho, em links `wa.me` ou na impressão do navegador.

Squads consultados (simulados): innovation, research, product-engineering, ux-ui, market-study.

## R26 — Pontuação (impacto × esforço)
**Impacto (1–5):** soma de quatro fatores:
- quantas personas pedem;
- quanto dinheiro ou tempo poupa;
- com que frequência é usado;
- se evita um erro.

**Esforço (1–5):** código novo, risco de regressão e testes.

**Nota** = impacto × (6 − esforço).

Antes de pontuar, conferi o código: duas lacunas **já estavam atendidas** e foram fechadas sem código novo.

| # | Lacuna (persona) | Impacto | Esforço | Nota | Zero-API | Decisão |
|---|---|---|---|---|---|---|
| F1 | Lembrete da véspera em 1 toque na agenda (E-BAR) | 5 | 2 | **20** | sim (wa.me) | **Entra — R27** |
| F2 | Link direto de um produto para o direct/WhatsApp (E-MOD; serve a todos) | 5 | 2 | **20** | sim (`#item=`) | **Entra — R28** |
| F7 + G-FLO-CARTOES | Prévia do cartão antes de enviar (C-FLO-1) + imprimir os cartões das entregas do dia (E-FLO) | 4 | 2 | **16** | sim (impressão) | **Entra — R29** |
| F5 | Histórico de serviços pela placa (E-OFI) | 3 | 2 | **12** | sim (dados locais) | **Entra — R30** |
| F3 | Mais vendidos da semana (E-LAN) | — | — | — | — | **Já existia:** "Mais vendidos (7 dias)" no painel da Gestão (`renderDashboard`). Fechada. |
| F4 | Imprimir a lista de produção (E-PAD) | — | — | — | — | **Já existia:** aba Produção da padaria tem "Imprimir lista" e a impressão da Gestão sai limpa (r18). Fechada. |
| F8 | Tempo estimado de entrega antes de pedir (C-LAN-1) | 3 | 3 | 9 | sim | **Fica fora:** exige que o lojista mantenha um tempo médio atualizado. Um prazo errado na vitrine vira reclamação. Volta quando houver um campo de "tempo médio" validado com lojistas. |
| F6 | Lembrete de banho **recorrente** (E-PET) | 3 | 3 | 9 | sim | **Fica fora a recorrência:** guardar "a cada 15/30 dias" por pet pede um cadastro de pet na Gestão (escopo maior). Parte da dor foi atendida na R27: a "Agenda Banho & Tosa" do petshop ganhou o lembrete da véspera. *Correção da R26:* o rascunho dizia que o petshop não tinha agenda; tem. |
| F9 | Remarcar com o mesmo barbeiro (C-BAR-2) | 2 | 3 | 6 | sim | **Fica fora:** a r22 passou a pedir horário novo ao repetir. Guardar a preferência de barbeiro mexe de novo nesse fluxo. Nota baixa. |
| — | Cartão de crédito no app, rastreio do entregador, notificação push | — | — | — | **não** | **Fora por princípio:** exigem servidor, gateway pago ou conta. Quebrariam o Zero-API. |

## R27–R30 — Implementação
Cada feature segue o mesmo método das rodadas de teste:
1. o teste é escrito antes e falha;
2. a feature é implementada;
3. a suíte inteira fica verde;
4. o gate roda em navegador real;
5. sai uma nota em `evidence/v19/rNN/` e um relatório em `docs/v19/rodadas/rNN.md`.

| Rodada | Feature | Situação |
|---|---|---|
| R27 | F1 Lembrete da véspera | ver r27 |
| R28 | F2 Link do produto | ver r28 |
| R29 | F7 Cartão: prévia + impressão do dia | ver r29 |
| R30 | F5 Histórico pela placa | ver r30 |

## R31 — Avaliação pelas personas
Ver seção ao final, preenchida na R31.
