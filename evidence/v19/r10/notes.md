## Lente da rodada: a Gestão como janela, para quem usa teclado
Continuação da r9, agora na Área do Negócio, no papel de Seu Valdir (E-OFI, PC 1366, teclado).

## Teste (antes do lote)
- **P1 (E-OFI, PC):** com a Gestão aberta em tela cheia, 6 Shift+Tab levavam o foco para fora dela, para "Continuar para Dados", "Aplicar", cupom, "Área do Lojista" e "Gestão do Negócio". Esses botões estão **escondidos atrás** da Gestão, então o foco ficava invisível e um Enter acionava algo que o lojista não vê.
- Já estava bom: ao abrir, o foco vai para a aba ativa; as setas, Home e End navegam pelas abas; o Esc fecha; o foco volta ao botão que abriu.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Tab escapa da Gestão | P1 | `setPageInert(true)` ao abrir e `false` ao fechar, sem tocar no ancestral da Gestão nem nos avisos | `tests/v19-r10.test.js` + gate `gestão-modal:*` (7 nichos) |

Verificado com teclas reais: 6 Shift+Tab continuam dentro da Gestão, o Esc fecha, o foco volta a "Gestão do Negócio" e nenhum `inert` sobra.

Cache offline: `vitrine-zap-v19-9`.

## Gate
`node --test`: 142/142. Gate com Gestão modal, janela do produto e leitor de tela nos 7 nichos, mais links, contato, desfazer, escape, estados e offline. task-audit-gate-squad: **aprovada**.

## Checkpoint (rodada 10)
Feito no ai-memory (`notes/ciclo-v19-checkpoint.md`), no Segundo Cérebro e no resilience.
