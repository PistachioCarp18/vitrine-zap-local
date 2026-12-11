## Feature da rodada: F2 — link direto de um produto (+ P0 achado ao preparar a feature)
Lacuna G-MOD-LINKPECA (E-MOD), pontuação 20 na R26. Para montar o link de um produto, primeiro verifiquei em navegador real o que o link da loja leva hoje.

## Teste (antes do lote)
**P0 (todas as personas C-* e E-*, todos os nichos, celular e PC):** "Copiar link da loja" levava **só nome, cor e WhatsApp**. Quem abria o link via **os produtos e preços de EXEMPLO do nicho**, não os do lojista. Na prática, a loja compartilhada não vendia o que o lojista cadastrou, e cada pedido chegava com itens e valores errados.
- **Reprodução:** a nova checagem `catalogLinkCheck` (lojista muda o nome e o preço de um produto → copia o link → abre em outro aparelho) falhou nos 7 nichos com "cliente não vê o produto do lojista" e link de 143 caracteres.
- **Por que as rodadas anteriores não pegaram:** o gate testava contato e Pix do link (r16), não o catálogo. A r16 corrigiu o Pix de exemplo; o catálogo de exemplo seguia ali.
- **Também no código já publicado no GitHub:** o P0 existe no `main` remoto.

A primeira versão da correção falhou no navegador, embora os testes unitários estivessem verdes. Eu tinha chamado as funções novas na instância `store` (createStore) em vez do módulo `VitrineStore`. Ficou registrado num teste.

## Aprimoramento
| Achado / entrega | Sev. | Correção | Teste |
|---|---|---|---|
| Link da loja sem o catálogo do lojista | P0 | **Correção:** o link passa a levar o catálogo (`#brand=...&cat=`): até 60 produtos com nome, preço, descrição, adicionais, horários, tamanhos e pacotes, mais taxa de entrega, frete grátis, horário de funcionamento, cupons e recursos ligados. **Fotos não vão** (pesariam demais); o cliente vê a arte do nicho. **WhatsApp e Pix de exemplo nunca entram no link.** **Como o cliente recebe:** a entrada é tratada como não-confiável. Os campos vêm de lista branca, sem markup e sem `__proto__`. O preço fica entre 0 e 100 mil, o cupom em no máximo 50% ou R$ 500, a lista em no máximo 60 itens e o token em no máximo 60 mil caracteres. | R28 (8 testes: ida e volta, contato de exemplo, AppSec, aplicação, link, app, módulo, limite) + gate `link-catálogo:*` (7 nichos, navegador real) |
| F2 Link direto do produto | P3 → feature | **Ficha do produto:** ganhou "Enviar este produto". Usa o compartilhamento do celular (`navigator.share`) e, no PC, copia o link. **O link:** `&item=<id>` abre a ficha daquele produto. Se o produto foi pausado ou removido, aparece "Esse produto não está mais disponível. Veja os outros da loja." | R28 + gate (o link do produto abre a ficha certa e leva item e catálogo) |
| Loja com mais de 60 produtos | P3 | **Aviso ao copiar:** "o link leva os 60 primeiros produtos (deixe os mais vendidos no topo)". **Por quê:** 200 itens dariam cerca de 70 mil caracteres, acima do limite de texto do WhatsApp (65.536). | R28 |
| Loja sem WhatsApp ao copiar o link | P2 | Aviso: "os pedidos não vão chegar. Coloque seu número no Estúdio." | — |
| `alt` da foto sem escape | P3 | `escapeHtml(item.name)` | — |

**Tamanhos do link (catálogo de exemplo):**

| Nicho | Caracteres |
|---|---|
| floricultura | 1.358 |
| moda | 1.471 |
| padaria | 1.484 |
| barbearia | 1.588 |
| oficina | 1.872 |
| petshop | 2.012 |
| lanchonete | 2.143 |
| loja de 60 produtos | ~21 mil |

**Decisão de produto:**
- **O que entra:** a chave Pix do **lojista** entra no link quando é diferente da de exemplo. Sem ela, o cliente não teria como pagar por Pix.
- **Risco:** alguém pode forjar um link com outra chave. Isso já valia para `?pix=` e para qualquer vitrine sem servidor.
- **Mitigação:** o pedido sempre vai para o WhatsApp da loja, que confere o pagamento.

Cache offline: `vitrine-zap-v19-26`.

## Gate
`node --test`: 204/204 verdes. Gate completo + link do catálogo e do produto em 7 nichos. task-audit-gate-squad: **aprovada**.

**Nota de processo:** enquanto o gate da r28 rodava, entraram no app as mudanças da r29 (escape da prévia do cartão e a folha de cartões do dia). O gate limpo da r28 cobre as duas. Por isso o commit da r28 já leva o código da r29 e o `tests/v19-r29.test.js`. A r29 tem o próprio gate e a própria verificação em navegador.
