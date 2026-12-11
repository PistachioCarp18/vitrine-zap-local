## Lente da rodada: conteúdo que pula na carga (CLS) e listas longas
Nova ferramenta `evidence/v19/tools/perf_check.mjs`: Chrome headless num celular médio (CPU 4× mais lenta, 4G lenta 1,6 Mbps / 150 ms, cache desligado, 360×780). Mede, em cada um dos 7 nichos, na loja normal e na de **200 itens**:
- CLS na carga, na rolagem e ao abrir a sacola, com o elemento que pulou;
- LCP e tempo até o 1º card;
- nós do DOM.

## Teste (antes do lote)
- **P1 (C-*, 7 nichos):** **CLS de 0,64 a 0,90** na carga. O Google considera "bom" abaixo de 0,1 e "ruim" acima de 0,25. A loja inteira descia cerca de 150 px uns 4 s depois de aparecer: grade y=86→237, mais rodapé e barra da sacola. Quem já ia tocar num produto tocava em outro.
  - Causa: a faixa do nicho (`vertical-context-slot`) começa escondida no HTML e só é preenchida quando o JavaScript termina de chegar.
- Sem achado P0/P1 em listas longas:
  - 200 itens dão 3,7 mil a 5,8 mil nós e rolam sem pulo;
  - o 1º card aparece entre 1,4 s e 7 s no celular lento com rede lenta, a maior parte esperando o JavaScript.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Loja pulava na carga | P1 | `body.booting`: a área da loja (faixa do nicho, pedir de novo, grade, rodapé, barra da sacola) fica `visibility: hidden` até o 1º `renderAll()` e aparece já no lugar. Topo e informações da loja seguem visíveis desde o início. Trava de 6 s libera a tela mesmo se o JS falhar. | R20 + medição real: CLS ≤ 0,06 nos 7 nichos, 0 em 4 deles |

Medição depois (normal / 200 itens): lanchonete 0 / 0 • padaria 0,06 / 0,015 • petshop 0 / 0 • oficina 0,02 / 0 • barbearia 0,05 / 0,04 • moda 0 / 0 • floricultura 0,017 / 0,017.

Pendências P3:
- pequeno ajuste da lousa da padaria (0,045);
- barra da sacola da barbearia ao adicionar (0,037);
- `content-visibility` nos cards para lojas com 200+ itens.

Cache offline: `vitrine-zap-v19-19`.

## Gate
`node --test`: 172/172 verdes. Gate completo + `perf_check` nos 7 nichos. task-audit-gate-squad: **aprovada**.

## Checkpoint (rodadas 16 a 20)
memory_write_page + cerebro registrar-tarefa + resilience checkpoint.
