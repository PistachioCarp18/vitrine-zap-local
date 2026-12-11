## Lente da rodada: contas de dinheiro
Sondagem das funções puras de total, cupom, frete grátis, sinal, divisão de conta e troco. Valores reais de cardápio foram usados porque os centavos em ponto flutuante enganam.

## Teste (antes do lote)
- **P1 (C-LAN-1, frete grátis):** 3 × R$ 33,30 com frete grátis a partir de R$ 99,90. Em ponto flutuante a soma dá 99,8999…, então a sacola mostrava "falta R$ 0,00", a barra cheia, e **cobrava o frete** de R$ 8.
- **P2 (C-LAN-2, dividir a conta):** R$ 100 ÷ 3 = "R$ 33,33 por pessoa". Os três pagam R$ 99,99 e falta 1 centavo para o lojista.
- **P2 (C-LAN-3, dinheiro):** o campo "Troco para" aceitava R$ 1 num pedido de R$ 35. O motoboy só descobre na porta.
- **P2 (E-*):** a forma de pagamento chegava como "Cartao na Entrega" (resto sem acento da R12).
- Sem achado:
  - cupom maior que o subtotal fica limitado ao subtotal;
  - cupom percentual acima de 100% também fica limitado;
  - cupom digitado em minúsculas funciona;
  - sinal 50% já corrigido na R12.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Frete grátis não liberava por centavo fantasma | P1 | Comparação em centavos; barra só chega a 100% quando libera | R15 frete |
| Divisão perde centavo | P2 | Por pessoa arredonda para cima (R$ 33,34) | R15 divisão |
| Troco menor que o total | P2 | `parseBrlInput` ("R$ 1.000,50", "50", "12.5") + aviso no campo: "O troco precisa ser para um valor acima do total (R$ X)." | R15 troco + gate `troco:lanchonete` (navegador real: R$ 1 barrado, R$ 5.000,00 chega na mensagem) |
| "Cartao na Entrega" | P2 | "Cartão na entrega" | R15 |

Cache offline: `vitrine-zap-v19-14`.

**Transparência:** a 1ª execução do gate marcou "sem aviso no campo de data" na padaria. A verificação passou isolada, em sequência e com diagnóstico. Era espera fixa de 300 ms sob carga. Troquei por `until()` e a 2ª execução do gate saiu limpa. Não era bug do app.

## Gate
`node --test`: 157/157 verdes. Gate completo + troco. task-audit-gate-squad: **aprovada**.

## Checkpoint (rodadas 11 a 15)
memory_write_page + cerebro registrar-tarefa + resilience checkpoint.
