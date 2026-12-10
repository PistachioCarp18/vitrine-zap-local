## Teste (antes do lote)
28 personas rodaram as jornadas completas (`evidence/v19/r1/results.json`). Todas as 21 compras chegaram ao WhatsApp com valor e número válidos, e o Pix copia e cola foi gerado em todas. Nenhum P0.

## Avaliação no papel das personas
- **C-OFI-1/2/3 (oficina):** no detalhe do serviço o botão diz "Incluir na OS". Seu Valdir (72) não sabe o que é OS e o harness, como ele, não achou o botão de pôr no orçamento. Pior fricção do nicho.
- **C-BAR-1/2 (barbearia, celular):** ao tocar em "barbeiro" e "dia" o iPhone dá zoom e desalinha a tela (fonte de 14,4px). Roberto, com uma mão só, precisa desfazer o zoom com pinça.
- **C-PET-* (pet shop):** o checkout pede "Raça (API Pet)". Termo técnico que não diz nada ao cliente.
- **E-OFI, E-BAR, E-MOD, E-FLO:** trocam a cor da marca no Estúdio e **nada muda na vitrine**. Seu Antônio acha que o sistema travou. Nesses 4 nichos o design system forçava a cor própria.
- **E-* no celular:** o seletor de cor dá zoom no iPhone; o Estúdio explica o link com "hash privado (#brand=...)".
- Todos: textos de 10,9px (selos e legendas) e vitrine sem busca. Com 4 ou 5 itens da demonstração isso incomoda pouco (P2), mas vira problema numa loja real com dezenas de itens.

## Triagem (product-engineering-squad)
Lote da rodada: os 2 P1 (cor da marca ignorada; zoom do iPhone) e os 3 P2 de linguagem que afetam confiança (OS, API, hash). Textos pequenos, busca e alvos de toque ficam para a rodada 2.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Cor do lojista ignorada em 4 nichos | P1 | `resolveBrandColors`: a cor escolhida no Estúdio vence a do design system; em tema escuro mantém tinta/superfície calibradas | `tests/v19-rodadas.test.js` R1 P1 |
| Zoom do iPhone em seletores da barbearia e na cor da marca | P1 | `font-size: 16px` em `.barb-select` e `.color-input` | R1 P1 |
| "Raça (API Pet)" | P2 | "Raça" | R1 P2 |
| "hash privado (#brand=...)" no Estúdio | P2 | Texto em linguagem de lojista | R1 P2 |
| "Incluir na OS" | P2 | "Incluir no orçamento" | R1 P2 |

## Gate
`node --test`: 121/121. Personas reexecutadas depois do lote e varredura nos 7 nichos em 320, 360, 390, 430, 1366 e 1920 (abaixo). task-audit-gate-squad: **aprovada** (0 P0, 0 P1, 0 regressão).

Novo achado na reexecução: o Estúdio mostra "JSON" no botão de backup (P2), que entra na rodada 2.
