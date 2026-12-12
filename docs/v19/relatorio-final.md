# VitrineZap Local — Relatório final do ciclo v19

**Data:** 11/12/2026 · **Agente:** Claude Code (Opus 5.5) · **Rodadas:** 32 (25 de teste, 5 de features, 1 de avaliação, 1 de validação)

## Resultado

| Métrica | Valor |
|---|---|
| Testes `node --test` | **213/213** |
| Gate final (r32) | 150/150 checagens; **0 P0, 0 P1, 0 P2** |
| Testes no início do ciclo | 111 (medido no commit anterior ao ciclo) |
| Commits | todos **locais**, sem push e sem deploy |

> **Transparência:** as 28 personas (7 lojistas + 21 clientes) são **simuladas**. Cada achado vem de uma checagem automatizada em navegador real (Chrome headless): cliques, teclado, larguras de 320 a 1920px, PDF real, CPU e rede lentas. Opinião de usuário real não entrou. Antes de divulgar, valide com 2 ou 3 lojistas de verdade.

## 1. Logo (marca-mãe)
- **Aplicado:** conceito **B — Moldura V**, um monograma V numa moldura de vitrine com a prateleira âmbar.
- **Por que ganhou:** é o único que continua legível a 16px, não carrega nenhum nicho e não lembra o WhatsApp.
- **Os outros dois:** A (Balcão) e C (Etiqueta) estão guardados em `docs/v19/logo/`, com benchmark e avaliação no `README.md`.
- **Cores:** tinta `#101828` e âmbar `#FFB020`, este só sobre a tinta.
- **Onde aparece:** favicon, ícones do app, cabeçalho da Gestão e rodapé discreto. A marca do lojista continua mandando na vitrine.
- **Documentação:** `DESIGN.md` §6.

## 2. Notas por nicho, r1 → r32 (cliente / lojista)
Fonte: `evidence/v19/rN/gate.json`. Nota de 0 a 10, com desconto por achado (P0 −4, P1 −2, P2 −0,75, P3 −0,25).

| Rodada | lanchonete | padaria | petshop | oficina | barbearia | moda | floricultura | P0/P1/P2 |
|---|---|---|---|---|---|---|---|---|
| r1 | 8,3 / 8,5 | 8,5 / 8,5 | 9,3 / 8,5 | 7,8 / 8,5 | 8,5 / 7,8 | 9,3 / 7,8 | 8,5 / 7,8 | 0/0/57 |
| r2 | 9,3 / 10,0 | 9,3 / 10,0 | 9,3 / 10,0 | 9,3 / 10,0 | 9,3 / 10,0 | 9,3 / 9,3 | 9,3 / 10,0 | 0/0/22 |
| r3 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,3 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r4 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,3 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r5 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,3 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r6 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,3 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r7 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,3 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,3 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r9 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,3 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r10 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r11 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r12 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r13 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r14 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r15 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r16 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r17 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r18 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r19 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r20 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r21 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r22 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r23 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r24 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r25 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r26 (cópia da r25: rodada sem código) | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r27 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r28 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r29 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r30 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r31 | 9,7 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 9,8 / 9,8 | 9,7 / 9,8 | 0/0/0 |
| r32 | 9,7 / 10,0 | 9,8 / 10,0 | 9,8 / 9,8 | 9,8 / 10,0 | 9,7 / 10,0 | 9,8 / 10,0 | 9,8 / 10,0 | 0/0/0 |

**Como ler esta tabela:**
- A nota estabiliza na r3 porque o gate pontua só o que ele mede.
- Os bugs mais graves do ciclo foram achados por **checagens novas criadas em cada rodada**, e não aparecem como queda de nota antes de existirem:
  - SW que não instalava (r5);
  - Pix de exemplo no link (r16);
  - catálogo de exemplo no link (r28).
- O que mostra o progresso real é a seção 4. A nota mostra só que nada regrediu.
- Na r32, a nota do lojista sobe para 10 nos nichos em que a lacuna de feature foi fechada. No petshop fica 9,8, porque o banho recorrente segue fora.

## 3. Principais melhorias (rodadas de teste)
- **Segurança e confiança:**
  - Escape de HTML em todas as telas, no comprovante, no cartão e nos nomes de profissionais.
  - Links compartilhados tratados como não-confiáveis.
  - O cliente **nunca** paga a chave Pix nem escreve para o WhatsApp de exemplo.
- **Dinheiro certo:**
  - O sinal de 50% bate com o Pix pago.
  - O frete grátis não falha por centavo.
  - A divisão da conta não perde centavo.
  - O sistema não aceita troco menor que o total.
  - Fechamento de caixa correto.
- **Pedido que chega:**
  - Link de pedido grande cabe na Gestão.
  - Data passada ou vazia é bloqueada.
  - Reserva não sai sem horário.
  - "Repetir pedido" não reaproveita o horário antigo.
- **Lojista:**
  - A loja dele fica guardada ao trocar de nicho ou abrir um link.
  - Desfazer ao remover.
  - Planilha Excel em pt-BR.
  - Apagar os dados de um cliente (LGPD).
  - Comprovante limpo em 1 página.
  - Estúdio sem jargão.
- **Acessibilidade e celular:**
  - Foco preso nas janelas e devolvido ao fechar.
  - Tab não escapa da Gestão.
  - Movimento reduzido e alto contraste respeitados.
  - Sem zoom do iPhone nos campos.
  - Teclado numérico no troco.
  - Notch e safe-area tratados.
  - Palavras longas não vazam.
  - Busca sem acento.
  - Loja não "pula" ao carregar (CLS de 0,64–0,90 para ≤ 0,07).
- **Offline:** o service worker instala de verdade, e o cache é renovado a cada versão.

## 4. Bugs corrigidos (cada um com teste escrito antes)
| Sev. | Qtde | Destaques |
|---|---|---|
| **P0** | 5 | HTML digitado executava (r3); SW nunca instalava, sem offline (r5); contato salvo ignorado (r6); Pix/WhatsApp de exemplo em loja vinda de link (r16); **link da loja mostrava o catálogo de exemplo (r28)** |
| **P1** | 18 | Cor do lojista ignorada; card sem foco; remover sem volta; janela sem trava de foco; sinal ≠ Pix; caixa; link de pedido recusado; data passada; frete grátis; LGPD por cliente; comprovante sem escape; CLS; busca com acento; horário repetido ou ausente; loja do lojista apagada |
| **P2** | 52 | Jargão, acentos, escape em rótulos, teclado virtual, safe-area, planilha, impressão, movimento e contraste, prévia do cartão |
| **P3** | 10 | Sugestões e lacunas de feature (ver §5) |

O detalhe por rodada está em `docs/v19/rodadas/rN.md`; as evidências e PDFs, em `evidence/v19/rN/`.

## 5. Features (r26–r31) — detalhe em `docs/v19/features.md`
| Feature | Rodada | Veredito das personas (r31) |
|---|---|---|
| F1 Lembrete da véspera em 1 toque (barbearia, petshop, padaria, floricultura) | r27 | Manter |
| F2 Link da loja **com o catálogo do lojista** + "Enviar este produto" | r28 | Manter |
| F7 Folha de cartões dedicatória (de qualquer dia do quadro) | r29 + r31 | Ajustar → feito |
| F5 Histórico de serviços pela placa (oficina) | r30 | Manter |
| F3 Mais vendidos / F4 Imprimir produção | já existiam | Manter; problema de descoberta |
| **Ficaram fora** | — | Banho recorrente (precisa de cadastro de pet), remarcar com o mesmo barbeiro (nota baixa), tempo de entrega (prazo errado vira reclamação). Pagamento com cartão, rastreio e push ficam fora por princípio: exigem servidor e quebrariam o Zero-API. |

## 6. Validação final (r32)
| Área | Resultado |
|---|---|
| a11y (WCAG AA, teclado, foco, leitor) | 0 foco sem anel; 0 estado só por cor; janelas com trava e retorno de foco; resultados com `aria-live` |
| Celular, 320 a 430px | sem estouro de largura; teclado virtual e safe-area ok |
| PC, 1366 e 1920px | ok |
| Desempenho (CPU 4×, 1,6 Mbps) | CLS ≤ 0,037; 1º card entre 0,9 e 4,2 s. Neste PC o tempo absoluto varia até 3× entre execuções; a comparação A/B da r25 descartou regressão. |
| PWA offline | ok |
| Links WhatsApp/Pix | ok; contato de exemplo nunca sai |
| Escape de HTML | ok em vitrine, Gestão, comprovante (PDF real 7/7), cartões e link |
| PR Review Gate (7 lentes, diff r25→r32) | **PASS**: 7 lentes verificadas, 0 bloqueios. Os textos não escapados do diff vão para `setAttribute`, `navigator.share` ou texto do WhatsApp, nunca para HTML. |

## 7. Pendências
- **Ação sua — o GitHub está desatualizado.**
  - O `main` remoto ainda tem os **P0 da r5** (SW), **r6** (contato), **r16** (Pix de exemplo no link) e **r28** (catálogo de exemplo no link).
  - Todos estão corrigidos só nos commits locais.
  - Um `git push` (com sua aprovação) leva as correções.
  - Deploy na Vercel continua suspenso, como você pediu (o site responde 402).
- **P3 para depois:**
  - tocar na placa de uma OS e abrir o histórico;
  - deixar mais visíveis "Mais vendidos" e a prévia do cartão;
  - `content-visibility` para lojas com mais de 200 itens (DOM de ~5,8 mil nós);
  - CLS residual de 0,03–0,04 na barra do carrinho da barbearia e no petshop.
- **Limites conhecidos (Zero-API):**
  - O link da loja leva até 60 produtos e não leva fotos.
  - Histórico e lembretes dependem dos pedidos registrados no aparelho.
  - Não há sincronização entre aparelhos.
  - Um link pode ser forjado com outra chave Pix. A mitigação é o pedido sempre ir ao WhatsApp da loja.

## 8. Recomendações
1. **Push para o GitHub, com sua aprovação.** É o passo de maior impacto: há 4 P0 corrigidos que ainda não estão no remoto.
2. **Teste com 2 ou 3 lojistas reais,** sobretudo padaria e floricultura, que têm o público de menor familiaridade com tecnologia. O foco é a descoberta dos recursos que já existem.
3. **Decidir sobre hospedagem de fotos.** É o que separa o link da loja de um catálogo "de verdade", mas exige sair do Zero-API (por exemplo, Cloudinary ou um bucket).
4. **Para uma v20:** cadastro de pet (que desbloqueia o banho recorrente) e um campo "tempo médio" validado com lojistas (que desbloqueia o tempo de entrega).

## Como ver
Prévia local: **http://localhost:4173**. Exemplos:
- Gestão da floricultura: `?vertical=floricultura&admin=1&aba=deliveries`
- Oficina: `?vertical=oficina&admin=1&aba=os`

## Hotfix pós-entrega (2026-12-11) — bug achado pelo usuário

- **P1 — filtros da aba Pedidos invisíveis** (todos os nichos com lista longa): `.biz-chips` tem `overflow-x:auto` dentro de `.biz-admin-body` (coluna flex com rolagem), então o navegador a encolhia para 2px. Correção: `flex-shrink: 0` em `.biz-admin-body > *` e em `.biz-chips`.
- **P1 — atualização não chegava ao usuário**: o service worker pré-cacheava e servia a cópia velha do cache HTTP (servidor sem `Cache-Control`), então trocar `CACHE_NAME` não bastava. Correção: pré-cache com `cache: 'reload'` e rede-primeiro com `cache: 'no-cache'` na mesma origem.
- **Por que o gate não pegou**: media só vazamento lateral e tamanho do próprio botão (44px), não a parte visível dele. Nova checagem `clipped` no harness (P1): 0 com a correção, 7 com o bug reintroduzido.
- Testes: `tests/v19-hotfix-chips.test.js` (4, falharam antes da correção). Suíte 217/217. Conferido nos 7 nichos em 320 e 1032px.
