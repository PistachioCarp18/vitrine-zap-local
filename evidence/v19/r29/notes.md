## Feature da rodada: F7 — cartões dedicatória (floricultura)
Lacunas C-FLO-1 ("ver como fica o cartão antes de enviar") e G-FLO-CARTOES / E-FLO ("imprimir os cartões das entregas do dia"), pontuação 16 na R26.

## Teste (antes do lote)
- **A prévia do cartão já existia** no produto e no carrinho. A cliente C-FLO-1 não a encontrou: é questão de descoberta, avaliada na R31.
- **P2 (C-FLO-1, floricultura, celular):** a prévia montava o HTML com o texto digitado **sem escape**, no `value` do campo e no quadro de prévia. Uma aspa ou um `<` quebrava o campo ao reabrir o produto.
- **P3 → feature (E-FLO, Gestão, PC/celular):**
  - o botão "Imprimir cartões e rota" imprimia o **painel inteiro**;
  - a dedicatória aparecia só como uma linha "Cartão: …" no meio de cada pedido;
  - na surpresa, saía o marcador técnico "[Presente Surpresa - Sem remetente]".

## Aprimoramento
| Achado / entrega | Sev. | Correção | Teste |
|---|---|---|---|
| Prévia do cartão sem escape | P2 | `escapeHtml` no `value` e na prévia; texto "Prévia do cartão impresso aparece aqui" (antes "Preview") | R29 |
| F7 Folha de cartões do dia | P3 → feature | **Função `dayCards`:** reúne os pedidos de hoje com mensagem, sem cancelados ou entregues, em ordem de janela de entrega. **Assinatura:** cartão normal assinado "Com carinho, Bruno"; **surpresa sem remetente e sem marcador**. **Botão** "Imprimir cartões do dia (N)" em Entregas, desativado quando não há cartões. **Impressão:** só a folha de cartões (2 por A4, letra grande, linha de corte, rodapé com loja, janela e cliente), no padrão de host de impressão da r18; a tela volta ao normal depois. **Rota:** "Imprimir rota" separado. | R29 (5 testes) + gate `cartões-do-dia` (navegador real: 2 cartões, sem tag injetada, ordem certa, surpresa sem remetente, sem o painel) |

**Verificação da ferramenta:** na 1ª execução, a checagem esperava ver o `<b>` como texto. Mas o link de pedido já tira `<` e `>` na borda (v17). Ajustei a expectativa: o que importa é a mensagem sair como texto e sem nenhuma tag, e saiu.

**Lacuna:** não gerei o PDF real da folha de cartões, como fiz para o comprovante na r18. A verificação conferiu o conteúdo e a classe de impressão no momento de imprimir.

Cache offline: `vitrine-zap-v19-27`.

## Gate
`node --test`: verde (209 + R30 pendente fora do commit). Gate completo + cartões do dia. task-audit-gate-squad: **aprovada**.
