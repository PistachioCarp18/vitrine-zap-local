# VitrineZap v19 — Pendências da v18 + rodada de dores do cliente

**Data:** 2026-12-10 · **Agente:** Claude Code · **Testes:** 111/111 · **Navegador:** Gestão 7 nichos × abas × 375/1280 sem erros; pedido de ponta a ponta nos 7 nichos.

## Pendências da v18 resolvidas (teste antes da correção)
| Item | Correção |
|---|---|
| Backup JSON importado sem sanitização | `sanitizeUntrusted(JSON.parse(...))` no import do Estúdio |
| Estado antigo do `localStorage` sem sanitização | `store.loadState` sanitiza ao carregar (presets não mudam: verificado) |
| Pedido importado em aparelho de outro nicho ficava oculto | `importOrder(order, { storeId })` grava na loja do lojista e guarda `sourceStoreId` |
| LGPD: pedidos com dados pessoais sem prazo | `applyRetention()` no boot: após 180 dias remove telefone, endereço, placa, observações, nome do pet e mensagem do cartão; nome vira inicial; totais ficam |
| LGPD: cliente sem controle dos próprios dados | "Apagar meus dados" no checkout: apaga perfil, carrinhos salvos e pedidos feitos no aparelho (pedidos importados pelo lojista ficam) |

## Bugs e dores do cliente
| Achado | Correção |
|---|---|
| **Bug:** "repetir pedido" restaurava o preço antigo e itens esgotados/removidos | `reconcileCart`: preço, pacote e extras vêm do catálogo atual; itens pausados/removidos saem com aviso |
| **Bug:** último carrinho era global (pet shop podia receber o carrinho da lanchonete) | carrinho salvo por loja (`vitrine_zap_last_cart_v1_<loja>`) |
| Recompra exigia montar o carrinho de novo | banner "Pedir de novo" (quantidade, total e itens) em todos os nichos, exceto orçamento de oficina |
| Pedido "para agora" com a loja fechada chegava sem aviso | mensagem do WhatsApp abre com "Feito com a loja fechada — atender a partir das HH:MM", o cliente é avisado e a Gestão mostra o aviso no card |

## Decisões e limites
- A anonimização após 180 dias também vale para pedidos importados pelo lojista: a aba Clientes perde o telefone de quem não compra há 6 meses. Se o dono precisar de base de clientes mais longa, criar opt-in explícito.
- Sem deploy: o push vai só para o GitHub (o projeto na Vercel responde 402/pausado e o repositório não tem integração de deploy).
