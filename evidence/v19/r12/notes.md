## Lente da rodada: regras de negócio por nicho (contas e textos que o lojista confere)
Revisão das funções puras da Gestão (`src/admin/admin-core.js`) contra o que o cliente vê e paga. Também foi lida a mensagem que chega ao WhatsApp do lojista.

## Teste (antes do lote)
- **P1 (E-PAD, sinais de encomenda):** a Gestão mostrava um sinal diferente do Pix que o cliente pagou. Num bolo de R$ 10,01, o cliente paga R$ 5,00 de sinal, mas a Gestão dizia sinal R$ 5,01 e saldo R$ 5,01, somando R$ 10,02. O lojista cobraria 1 centavo a mais na retirada, ou acharia que o cliente pagou errado. Outro caso: R$ 37,15, cliente pagou R$ 18,57, Gestão marcava R$ 18,58 + R$ 18,58.
- **P1 (E-PAD, fechamento de caixa):** o "saldo de sinais a receber" usava metade sem arredondar e não batia com o livro de sinais.
- **P2 (C-BAR-*, barbearia):** o selo "Agenda demo" aparecia também numa loja real, o rótulo "Dia (Fuso Local)" era jargão, e o nome do barbeiro não era escapado no `<select>`.
- **P2 (E-*, todos os nichos):** a mensagem do pedido chegava sem acentos ("Endereco", "Nao informado", "Observacoes", "pre-orcamento", "GRATIS"). O cliente envia e o lojista lê esse texto: parecia erro de digitação da loja.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Sinal da Gestão ≠ Pix pago | P1 | `depositsLedger` usa a mesma conta do Pix do cliente: sinal = metade com 2 casas, saldo = total − sinal | R12 sinais (6 totais, inclusive R$ 0,03) |
| Fechamento de caixa | P1 | `depositsPending` soma total − sinal de cada encomenda | R12 fechamento |
| Selo demo / jargão / escape | P2 | selo só em `demoMode`, rótulo "2. Dia", `esc()` nos nomes | R12 barbearia |
| Mensagem sem acento | P2 | 11 rótulos acentuados (WhatsApp aceita UTF-8 no `wa.me`); 2 testes antigos atualizados | R12 acentos |

Cache offline: `vitrine-zap-v19-11`.

Pendência P3: na barbearia, os horários de hoje que já passaram aparecem fora do modo demo. Foi conferido que `computeFilteredSlots` já usa `nowMinutes`, então não é bug.

## Gate
`node --test`: 148 verdes. O único vermelho é o teste da R13, escrito antes da correção e fora deste commit. task-audit-gate-squad: **aprovada**.
