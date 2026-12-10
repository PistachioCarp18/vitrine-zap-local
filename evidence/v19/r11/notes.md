## Lente da rodada: dados extremos (o que o lojista real cadastra)
Nova checagem `worstCase` nos 7 nichos, em Android 360. Cenários testados:
- loja com nome de 66 caracteres;
- produto com palavra de 63 letras sem espaço e preço R$ 99.999,99;
- nome com emoji e descrição de 480 caracteres;
- produto de 1 letra a R$ 0,01 com categoria longa;
- loja **sem itens**;
- loja com **200 itens**.

A partir desta rodada, os testes rodam num Chrome headless (`evidence/v19/tools/run_round.mjs`). Com o painel do navegador oculto, os timers ficavam tão lentos que uma rodada levava mais de 30 minutos. No headless, a rodada completa leva cerca de 5 minutos.

## Teste (antes do lote)
- **P2 (E-*, 7 nichos):** um nome de produto sem espaço (código de peça, SKU colado, nome digitado sem espaço) saía da tela pela direita no card. Na floricultura, também no destaque.
- Passaram sem achado:
  - loja vazia: mensagem clara, sem `undefined`;
  - 200 itens: sem rolagem lateral, carga dentro do limite;
  - nome de loja enorme, emoji, preço de 5 dígitos e descrição longa.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Palavra longa vaza do card | P2 | `overflow-wrap: anywhere` em títulos, parágrafos, nome do item e linhas da sacola | R11 + gate `extremos:*` (7 nichos) |

Cache offline: `vitrine-zap-v19-10`.

## Gate
`node --test`: 144 verdes. Os 5 testes vermelhos são das rodadas 12 e 13, escritos antes da correção (Bug = Teste) e fora deste commit. Gate completo com extremos nos 7 nichos. task-audit-gate-squad: **aprovada**.
