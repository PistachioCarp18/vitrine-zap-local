## Lente da rodada: links de WhatsApp e Pix
Nova checagem no gate (`linkCheck`, 7 nichos). Ela decodifica o link `wa.me` e confere:
- número com DDI 55;
- item e total da sacola presentes na mensagem;
- nenhum `undefined` ou `NaN`.

Também valida o BR Code do Pix: CRC16, valor igual ao mostrado, nome com no máximo 25 caracteres, cidade com no máximo 15, só ASCII.

Outra checagem nova (`contactCheck`): o lojista troca o WhatsApp e apaga a chave Pix no Estúdio, e o pedido seguinte precisa respeitar isso.

## Teste (antes do lote)
- **P0 (E-* e todos os clientes):** o WhatsApp e o Pix salvos no Estúdio **não valiam**.
  - O Estúdio grava `state.whatsapp`/`state.pixKey`, mas o envio lia primeiro `state.contact.whatsapp`, o valor do modelo de demonstração.
  - Efeito: um lojista que troca o número continuava mandando os pedidos para o número da demo (`5515998066213`), mesmo depois de recarregar. Com a chave Pix apagada, o Pix seguia para a chave da demo. O Estúdio ainda mostrava o número antigo ao reabrir.
  - O bug existe desde antes da v17 (b8d4c1a) e **está no GitHub**. Sem deploy no Vercel, ninguém real foi afetado.
- **P2 (C-*):** a caixa do Pix se chamava "Pix Offline". Numa loja sem chave, o cliente lia "Configure a Chave Pix no Estúdio.", uma instrução de bastidor.
- Nos 7 nichos, o link do WhatsApp e o BR Code do Pix saíram **corretos** (CRC, valor, limites).

## Avaliação no papel das personas
- **Seu Valdir (E-OFI):** trocou o número da oficina para o celular novo. Antes, os orçamentos iriam para um número que não é dele, sem nenhum aviso. Agora chegam no número novo.
- **Dona Cida (E-PAD):** recebe o sinal por dinheiro e apagou a chave Pix. Agora o botão de Pix some e a cliente combina o pagamento pelo WhatsApp.
- **Clientes:** a caixa agora diz "Pague com Pix".

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Contato salvo no Estúdio ignorado | P0 | Fonte única `storeWhatsapp()`/`storePixKey()` (5 pontos); o salvamento sincroniza `state.contact`; chave apagada (`''`) não volta à da demo | R6 P0 + gate `contato` |
| Botão de Pix sem chave | P2 | Botão escondido sem chave; regra global `[hidden]` | R6 |
| "Pix Offline" / "Configure… Estúdio" | P2 | "Pague com Pix" / "Esta loja combina o pagamento pelo WhatsApp." | R6 |

Cache offline: `vitrine-zap-v19-5`.

## Gate
`node --test`: 136/136. Links, contato, escape, estados e offline no gate. task-audit-gate-squad: **aprovada**.
