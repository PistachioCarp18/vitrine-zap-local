## Lente da rodada: estados de erro e vazio
Os 7 nichos estão acima de 9 sem P0/P1 e saíram do foco de correção. A partir daqui, cada rodada aprofunda uma lente nova, que passa a rodar no gate de todas as rodadas seguintes.

Nova checagem no harness (`errorStates`): busca sem resultado, sacola vazia, tentar enviar sem nome e CEP incompleto.

## Teste (antes do lote)
- **P2 nos 7 nichos (C-MOD-2 e C-PET-3, leitor de tela; demais clientes):** ao enviar sem nome, o único aviso era um toast de 3 segundos. O campo não ficava marcado, nada era anunciado junto do campo e, no tema escuro, o toast cobria o topo da sacola.
- O aviso de sacola vazia dizia "Selecione/aprove pelo menos 1 item." A barra soa como sistema.
- Busca sem resultado, sacola vazia e CEP incompleto já tinham mensagem clara, sem jargão, nos 7 nichos.

## Avaliação no papel das personas
- **Bruna (C-PET-3, leitor de tela):** antes ouvia só o toast e o foco ia para um campo sem descrição. Agora ouve "Escreva seu nome para a loja saber de quem é o pedido." (`role="alert"`) e o campo é anunciado como inválido.
- **Dona Lourdes (C-PAD-3, baixa visão):** vê a borda vermelha e o ⚠ logo abaixo do campo; o aviso não some antes de ela ler.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Erro de checkout só no toast | P2 | `markFieldError()`: mensagem inline com `role="alert"`, `aria-invalid` e `aria-describedby`; limpa ao digitar | R4 |
| "Selecione/aprove" | P3 | "Escolha pelo menos 1 item antes de enviar." | R4 |

Também no harness: a checagem de estados escolhia o extra "+ Incluir check 30 pontos" da oficina em vez do botão principal. Agora prefere `#modal-add-btn`, e os estados foram reexecutados nos 7 nichos (todos ok).

Evidência: `floricultura-erro-no-campo-nome-390.jpg`.

## Gate
`node --test`: 132/132. Escape e estados ok nos 7 nichos; 42/42 combinações de largura. task-audit-gate-squad: **aprovada**.
