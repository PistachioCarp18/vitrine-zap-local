## Lente da rodada: "Pedir de novo" com o catálogo de hoje
`reconcileCart` foi sondado com o que muda entre uma compra e outra:
- preço;
- item pausado;
- tamanho que saiu do produto;
- adicional removido;
- quantidade estranha;
- e, na barbearia, o horário da reserva.

## Teste (antes do lote)
- **P1 (C-BAR-2, barbearia):** o horário fica dentro do item da sacola ("Horário 14:00"). O "Pedir de novo" reaproveitava o horário da última reserva, e o cliente reservava, sem perceber, um horário que podia ter passado ou estar ocupado. Também era possível enviar uma reserva **sem horário**.
- **P2 (C-MOD-1):** um tamanho que saiu do produto (ex.: "Tam. P" quando a calça só tem M e G) voltava no pedido repetido.
- **P2:** uma quantidade salva absurda (5.000) voltava igual. Nenhum limite.
- **P2 (segurança):** os nomes de profissional no `<select>` do checkout da barbearia não eram escapados.
- Sem achado:
  - preço atualizado avisa "preços atualizados";
  - item pausado sai com aviso;
  - adicional removido some;
  - oficina não oferece repetir (orçamento depende de diagnóstico).

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Horário antigo repetido | P1 | `reconcileCart` limpa o horário e devolve `needsSlot`. O app usa o horário escolhido agora na agenda e avisa "horário 10:30 (confira na agenda)" ou "escolha o horário na agenda". | R22 + gate `repetir-horário:barbearia` (reserva salva às 06:00 não sai com 06:00) |
| Reserva sem horário | P1 | `validateOrder` bloqueia com "Escolha um horário na agenda antes de reservar." | R22 |
| Tamanho que saiu | P2 | Sai do pedido repetido com aviso "Calça (Tam. P)" | R22 |
| Quantidade absurda | P2 | Fica entre 1 e 99 | R22 |
| Profissional sem escape | P2 | `escapeHtml` | R22 |

Cache offline: `vitrine-zap-v19-21`.

## Gate
`node --test`: 182/182 verdes. Gate completo + repetir na barbearia. task-audit-gate-squad: **aprovada**.
