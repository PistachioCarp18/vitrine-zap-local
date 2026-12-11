## Feature da rodada: F5 — histórico de serviços pela placa (oficina)
Lacuna G-OFI-PLACA (E-OFI), pontuação 12 na R26. O mecânico quer saber, com o carro na porta, o que já foi feito nele.

## Teste (antes do lote)
- Os testes R30 foram escritos antes do código e falharam.
- A 1ª checagem em navegador "falhou" com 1 visita em vez de 2. O pedido de teste tinha 200 dias, e a Gestão apaga sozinha os pedidos com mais de 180 dias (retenção LGPD da v17).
- O app estava certo: a checagem passou a usar um pedido de 100 dias.
- Isso entra como **informação para o lojista**: o histórico cobre só os últimos 180 dias deste aparelho. Fica registrado em `features.md`.

## Aprimoramento
| Entrega | Implementação | Teste |
|---|---|---|
| `plateHistory` (função pura) | Normaliza a placa (maiúsculas, sem traço nem espaço) e aceita busca parcial a partir de 3 caracteres. Lista do mais recente ao mais antigo, sem cancelados e sem dados apagados a pedido (r17). Mostra o modelo do carro, o total gasto e, em cada visita, data, serviços, cliente, valor e situação. | R30 (2 testes) |
| Busca na aba "Ordens de Serviço" | **Campo:** "Histórico pela placa" com rótulo, `type=search`, maiúsculas automáticas e sem corretor. **Resultado:** atualiza ao digitar sem redesenhar a tela (o foco fica no campo) e é anunciado ao leitor de tela (`aria-live`). **Mensagens:** "Digite ao menos 3…" e "Nenhum serviço para a placa X neste aparelho." | R30 + gate `histórico-placa` (navegador real, 360px: busca parcial, ordem, não mistura carros, foco, anúncio, rótulo, sem estouro de largura) |

Cache offline: `vitrine-zap-v19-28`.

## Gate
`node --test`: 212/212 verdes. Gate completo + histórico pela placa. task-audit-gate-squad: **aprovada**.
