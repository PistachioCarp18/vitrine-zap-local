## Lente da rodada: validação final
Itens validados:
- a11y: WCAG AA, teclado, foco, leitor de tela;
- mobile de 320 a 430px: teclado virtual, safe-area e estouro de largura;
- PC: 1366 e 1920;
- desempenho;
- PWA offline;
- links de WhatsApp e Pix;
- escape de HTML.

Tudo nos 7 nichos, em Chrome headless real.

## Teste (antes do lote)
| Área | Ferramenta | Resultado |
|---|---|---|
| Gate completo (28 personas, larguras 320/360/390/430/1366/1920) | `run_round.mjs 32` | **150/150 checagens "ok"**; **0 P0, 0 P1, 0 P2** |
| Escape de HTML | xss, extremos, comprovante, cartões, link do catálogo | ok nos 7 nichos (nenhuma tag injetada) |
| WhatsApp/Pix | links, contato, link-loja, link-catálogo | ok: número e chave do lojista; contato de exemplo nunca sai |
| PWA offline | offline | ok (cache `vitrine-zap-v19-29`) |
| Teclado / foco / leitor | janela, gestão-modal, leitor + `media_check` (30 Tabs por nicho) | 0 foco sem anel, 0 estado só por cor |
| Movimento reduzido / alto contraste | `media_check` | 0 animação com `reduce`; seleção com borda `Highlight` |
| Comprovante impresso | `print_check` (PDF real) | 7/7: 1 página, 0 pedido falso, 0 HTML injetado |
| Desempenho (CPU 4×, 1,6 Mbps, 360×780) | `perf_check` | CLS ≤ 0,037 em todos; 1º card entre 0,9 e 4,2 s; 200 itens entre 1,3 e 3,4 s |

**P3 restantes (24):**
- **21 × "vitrine sem campo de busca (4 itens)":** é decisão de projeto (r21). A busca aparece com mais de 8 itens; com 4, um campo vazio só atrapalha.
- **3 lacunas fora de escopo,** registradas em `features.md`:
  - banho recorrente;
  - remarcar com o mesmo barbeiro;
  - tempo de entrega.

**Honestidade sobre a medição:**
- A 1ª execução do gate da r32 mostrou 21 P3, porque não conseguiu ler o `gaps.json`. Sem a lista de lacunas, as 10 lacunas sumiram do resultado.
- Não tratei isso como melhoria. Atualizei o `gaps.json` com o estado real (7 fechadas, com a rodada que fechou; 3 abertas, com o motivo) e rodei tudo de novo.
- O número válido é **24**.
- A 1ª tentativa do `media_check`, em paralelo ao gate, falhou por disputa de máquina. Ele rodou de novo sozinho e passou.

## Aprimoramento
Sem correção de código nesta rodada: nenhuma falha P0/P1/P2 apareceu. A marca-mãe foi registrada no `DESIGN.md` (§6–7), e `docs/v19/logo/gerar-icones.md` foi criado (o README já o citava, mas o arquivo não existia).

## Gate
`node --test`: 213/213 verdes. task-audit-gate-squad: **aprovada**. PR Review Gate (7 lentes, diff r25→r32): ver `docs/v19/relatorio-final.md`.
