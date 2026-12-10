## Teste (antes do lote)
Primeira execução da rodada 3, já com as checagens novas no harness: teclado, leitor de tela, zoom de 200% no PC (683px) e fonte de 130% no Android.
- **P1 (5 personas: C-OFI-3, C-PET-3, C-BAR-3, C-FLO-3, C-MOD-2):** os detalhes do produto só abriam com mouse ou toque. O card é um `<article>` com clique, sem nenhum elemento focável. Quem navega por teclado ou leitor de tela não conseguia ver extras, tamanhos nem observações.
- **P0 (sonda de segurança, petshop):** um nome de pet digitado com HTML (`<img onerror>`) virava código na "Carteirinha do Pet". O perfil do cliente não passava pelo filtro da loja e as 7 homes interpolavam nome, descrição e categoria sem escape.
- **P2 (E-BAR/E-FLO, Android 360):** o seletor de cor do Estúdio encolhia para 39px de largura.
- **P2 (E-MOD):** a legenda das grades do estoque estava pequena.
- **Falsos positivos descartados** (a reexecução de cada persona isolada não reproduziu):
  - "card não abre", "foco não vai para a janela" e "contraste 1,6:1 no total da sacola da barbearia".
  - Causa: com o painel do navegador oculto, o Chromium congela as transições e a animação de entrada dentro dos iframes de teste. O harness media no meio da animação.
  - Correção no harness: ele conclui as transições antes de medir e espera até 1,5s pela janela do produto.

## Avaliação no papel das personas
- **Seu Osvaldo (C-OFI-3, só teclado):** passava pelos cards com Tab e nada acontecia. Agora o nome do serviço é um botão. Ele ouve "Ver detalhes de Troca de Óleo…" e o Enter abre a janela com o foco no "Fechar".
- **Bruna (C-PET-3, leitor de tela):** com o nome do item anunciado como botão, chega ao porte e ao clube sem precisar da sacola rápida.
- **Seu Antônio (E-BAR, Android):** o seletor de cor volta a ter tamanho de dedo.

## Triagem
- P0: escape. Correção imediata em duas camadas: filtro no armazenamento e escape na renderização.
- P1: teclado. Resolvido num ponto só, comum aos 7 nichos.
- O registro de lacunas de funcionalidade (`evidence/v19/gaps.json`) entra como P3 e alimenta a rodada 26.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| HTML digitado no nome/raça do pet executava | P0 | `esc()` nas 7 homes (31 interpolações) + `sanitizeUntrusted` ao ler/gravar o perfil do cliente | `tests/v19-escape.test.js` (3) |
| Card sem elemento focável | P1 | O nome do item vira `<button class="card-open-btn">` com `aria-label` "Ver detalhes de …", sem mudar o visual | R3 |
| Seletor de cor encolhendo | P2 | `flex: 0 0 auto; min-width: 56px` | R3 |
| Legenda do estoque pequena | P2 | `.biz-stock-cell small` em 12px | R3 |
| Sonda de escape só manual | — | A sonda roda no gate de toda rodada, nos 7 nichos | gate `xss:*` |

O cache offline subiu para `vitrine-zap-v19-3`, para quem já tem o app instalado receber as correções.

## Gate
`node --test`: 131/131. task-audit-gate-squad: **aprovada** (P0 corrigido com teste; reexecução abaixo).
