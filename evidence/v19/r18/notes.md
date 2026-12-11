## Lente da rodada: impressão e PDF
Gerei o **PDF real** do botão "Imprimir/PDF" do cliente em Chrome headless (`Page.printToPDF`, A4) com a nova ferramenta `evidence/v19/tools/print_check.mjs`. Também revisei a impressão da Gestão e o cartão de balcão com QR.

## Teste (antes do lote)
- **P1 (segurança):** nome, telefone, placa, modelo, forma de pagamento e nome da loja entravam no HTML do comprovante **sem escape**. Com o nome `Ana <b>Teste</b>`, o PDF saiu com "Teste" em negrito (`boldInjected: true`).
- **P2 (C-*, todos os nichos):** o comprovante não tinha **itens, data nem contato da loja**, só "Cliente / Pagamento / Total". Também saía o topo da sacola ("Sacola Etapa 2/2 Limpar 1"). PDF de antes: `moda-comprovante.pdf` (substituído).
- **P2 (E-*):** cada toque em imprimir **gravava um pedido novo** no histórico, sem itens (canal "PDF"). Dois toques geraram dois pedidos. No aparelho do lojista, isso virava venda falsa no caixa e no resumo do dia.
- Sem achado:
  - impressão da Gestão só imprime a Gestão (`admin-lock`);
  - o catálogo não vai para o papel (1 página).

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Texto sem escape no comprovante | P1 | `escapeHtml` em todo campo | R18 + PDF real (`boldInjected: false`) |
| Comprovante pobre | P2 | Loja, tipo do documento, data/hora, WhatsApp da loja, itens (qtd, opção, adicionais, valor), entrega, desconto, total, sinal/saldo, pagamento e Pix | R18 + PDFs `lanchonete/padaria/oficina-comprovante.pdf` |
| Só o comprovante no papel | P2 | Host próprio `#print-receipt` + `body.printing-receipt` (some após `afterprint`) | R18 |
| Pedido falso ao imprimir | P2 | Imprimir não chama `recordOrder` (o pedido real é o do WhatsApp) | R18 + PDF real (`recorded: 0`) |

Cache offline: `vitrine-zap-v19-17`.

## Gate
`node --test`: 169/169 verdes. Gate completo, mais PDF real de 3 nichos. task-audit-gate-squad: **aprovada**.
