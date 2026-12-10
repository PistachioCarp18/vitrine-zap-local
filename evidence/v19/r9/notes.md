## Lente da rodada: teclado e leitor de tela com teclas reais
Até a rodada 8, o harness simulava cliques. Nesta rodada, a navegação foi feita com **teclas de verdade** (Tab, Enter, Esc) no navegador, no papel de Seu Osvaldo (C-OFI-3, só teclado, PC 1366).

Também entrou a checagem estática de leitor de tela (`srCheck`): nome falado de todo controle, rótulo de campo, `alt`, h1 e `main`. Ela passou limpa em vitrine e Gestão: 1 h1 com o nome da loja, `main`, hierarquia h2/h3 e todos os botões só com ícone com `aria-label`.

## Teste (antes do lote)
- **Ordem do Tab na vitrine:** boa. Começa no "Pular para o catálogo" e todo foco tem anel visível (14 de 14).
- **P1 (C-OFI-3, C-MOD-2, PC):** o Enter abria a janela do produto, mas
  - o foco **não entrava nela**, porque no PC o "×" fica oculto e o código focava justamente ele;
  - o Tab percorria a página **por trás** da janela;
  - ao fechar com Esc, o foco voltava ao "Continuar para Dados", não ao serviço aberto (a vitrine é redesenhada ao abrir e o botão lembrado deixa de existir).
- **P2 (C-OFI-3, C-PET-3, leitor de tela):** os 4 botões "+ Incluir" da oficina eram lidos iguais, sem dizer qual serviço. O mesmo acontecia com "+", "Reservar", "Agendar" e "+ Selecionar" nos outros nichos, e com "Aprovado/Adiado" na sacola.
- **P2 (C-OFI-*):** o botão marcado dizia "✓ Na OS", jargão que ainda sobrava.
- **P2 (segurança):** nomes de item e de extra sem escape em `aria-label` e na sacola (defesa em profundidade).

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Janela sem foco, sem trava e sem retorno | P1 | Fundo `inert` ao abrir, exceto backdrop e avisos; foco no primeiro controle visível; pilha para janela dentro de janela; retorno ao card pelo `data-open-id` mesmo após o redesenho; reabrir não empilha; entradas fechadas são descartadas, para a página nunca ficar travada | R9 + gate `janela:*` (7 nichos) |
| Botões de adicionar sem o nome do item | P2 | `aria-label` com o texto visível mais o item (WCAG 2.5.3) nas 7 homes e na sacola | R9 |
| "✓ Na OS" | P2 | "✓ No orçamento" | R9 |
| Nomes sem escape em rótulos | P2 | `escapeHtml`/`esc` | R9 |

Verificado com teclas reais: Enter abre, o Tab dá a volta dentro da janela (Fechar → extras → quantidade → "Incluir no orçamento" → Fechar), o Esc fecha e o foco volta a "Pastilhas de Freio" (`oficina-foco-volta-ao-servico-1366.jpg`).

## Gate
`node --test`: 141/141. Gate com janela e leitor de tela nos 7 nichos, mais links, contato, desfazer, escape, estados e offline. task-audit-gate-squad: **aprovada**.

Observação: o gate da rodada 8 rodou sobre o código da r8 (0 P0/P1/P2). A r9 foi feita em seguida, e as duas entram juntas no mesmo commit.
