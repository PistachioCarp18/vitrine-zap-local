## Lente da rodada: datas e horários
Itens revisados:
- loja que vira a madrugada;
- data da encomenda (padaria) e da entrega (floricultura);
- como a data chega ao lojista;
- agenda da barbearia (horários passados de hoje).

## Teste (antes do lote)
- **P1 (C-PAD-1, C-FLO-2):** o calendário da encomenda e da entrega aceitava **data passada**, e também campo vazio. Com o campo vazio, o pedido saía como "Data: Hoje", justamente para bolo e arranjo que precisam de preparo. O lojista recebia uma encomenda para ontem.
- **P2 (E-PAD, E-FLO):** a data chegava no WhatsApp como `2026-12-11`. O lojista lê "dia 11 de dezembro, sexta".
- Sem achado:
  - lanchonete 18h–2h aparece aberta à 1h e fechada às 3h;
  - agenda da barbearia já esconde horários que passaram hoje (`nowMinutes`);
  - pedido "para agora" com a loja fechada já sai marcado "atender a partir das HH:MM" (v19 r1).

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Data passada/vazia aceita | P1 | `min` = hoje (data local) e `required` no calendário; `validateOrder` bloqueia com aviso no próprio campo ("Escolha uma data a partir de hoje.") | R14 + gate `data-encomenda:*` (navegador real: data 2020-01-01 não envia, aviso com aria-invalid) |
| Data ISO no WhatsApp | P2 | `formatBrDate`: "sex, 11/12/2026" | R14 formato |
| Madrugada | — | regressão travada em teste | R14 madrugada |

Cache offline: `vitrine-zap-v19-13`.

## Gate
`node --test`: 153/153 verdes. Gate completo + data-encomenda (padaria, floricultura). task-audit-gate-squad: **aprovada**.
