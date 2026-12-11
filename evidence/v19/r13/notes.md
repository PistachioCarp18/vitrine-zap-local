## Lente da rodada: link "registrar na Gestão" (#pedido=)
O cliente envia o pedido pelo WhatsApp com um link. O lojista toca nele e o pedido entra na Gestão do celular dele, sem servidor (Zero-API).

## Teste (antes do lote)
- **P1 (E-PAD, E-LAN, pedidos grandes):** a Gestão recusava o link de pedidos grandes com "Link de pedido inválido." Exemplos: encomenda de festa com 15 itens de nome longo, observação comprida, endereço completo. O codificador gerava até ~4.600 caracteres, mas a Gestão só aceita até 4.000 (limite de segurança contra link adulterado). O pedido chegava no WhatsApp mas não entrava no controle do lojista.
- **P2 (teste antigo, fuso):** o teste 24 buscava o resumo do dia pela data UTC. Entre 21h e 0h de Brasília ele falhava sem haver bug no app, que usa a data local desde a v17. Achado quando a suíte ficou vermelha às 21h06.
- Continuam recusados, como deveriam: link gigante, caracteres fora do alfabeto, pedido sem itens.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Link de pedido grande recusado | P1 | `encodeOrderImport` encolhe em etapas até caber em 3.800 caracteres: textos longos → nomes → opções → nº de itens listados. Preço, quantidade e total nunca são cortados, e `itemCount` guarda as unidades reais. | R13 maior pedido + pedido comum intacto + gate `importar:*` (abre o link de verdade nos 7 nichos) |
| Teste dependente de fuso | P2 | Teste usa o dia local do próprio resumo | integrations #24 |

A verificação `importar:*` foi conferida nos dois sentidos: sem a correção, recusa o link de 4.358 caracteres; com a correção, o pedido aparece na Gestão.

Cache offline: `vitrine-zap-v19-12`.

## Gate
`node --test`: 150/150 verdes. Gate completo + importação nos 7 nichos. task-audit-gate-squad: **aprovada**.
