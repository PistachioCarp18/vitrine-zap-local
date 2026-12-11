## Lente da rodada: preferências do sistema (movimento reduzido e alto contraste)
Nova ferramenta `evidence/v19/tools/media_check.mjs`: Chrome headless com `Emulation.setEmulatedMedia`, celular 390×844, 7 nichos.
- **Movimento reduzido:** carrega a loja, abre o produto, adiciona e abre a sacola. Registra toda animação com mais de 10 ms.
- **Alto contraste (`forced-colors: active`):** 30 toques reais de Tab por nicho, cada parada precisa ter contorno visível. A opção selecionada não pode se diferenciar só pela cor de fundo.

## Teste (antes do lote)
- **P2 (C-LAN-3 baixa visão, C-*-vestibular, 7 nichos):** com "reduzir movimento" ligado, a sacola continuava **entrando deslizando** (transform 280 ms). Só a padaria tinha regra própria.
- **P2 (alto contraste):** a opção escolhida só se diferenciava pela cor de fundo, que o sistema troca. Lugares:
  - moda: tamanho "Todos";
  - floricultura: ocasião "Todas";
  - padaria: "Agora (Balcão)";
  - petshop: porte "M".

  Quem usa alto contraste não sabia o que estava selecionado.
- Sem achado: 210 paradas de Tab (30 × 7) com contorno visível em alto contraste. As regras de foco da v17 já usavam `outline` e `CanvasText`.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Sacola desliza com movimento reduzido | P2 | Regra global `prefers-reduced-motion: reduce`: animações e transições a 0,01 ms, rolagem sem suavizar | R19 + medição real: 0 deslocamentos nos 7 nichos |
| Seleção só por cor | P2 | Em `forced-colors`, `.active` / `aria-pressed` / `aria-checked` / `aria-selected` ganham borda `Highlight` 2px e negrito | R19 + medição real: 0 casos |

Cache offline: `vitrine-zap-v19-18`.

## Gate
`node --test`: 171/171 verdes. Gate completo + `media_check` nos 7 nichos. task-audit-gate-squad: **aprovada**.
