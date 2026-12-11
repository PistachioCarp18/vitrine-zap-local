## Lente da rodada: busca do catálogo como o cliente digita no celular
A busca aparece em lojas com mais de 8 itens (desde a r2). A nova checagem `busca:*` roda no navegador real, nos 7 nichos, numa loja de 12+ itens:
1. digita o nome de um produto acentuado sem acento, em minúsculas e com as palavras invertidas;
2. busca um termo sem resultado que contém HTML;
3. toca em "Limpar busca".

## Teste (antes do lote)
- **P1 (C-PET-1, C-PAD-2, C-FLO-1):** busca sem acento não achava produto com acento. "racao" não achava "Ração", "pao" não achava "Pão", "orquidea" não achava "Orquídea". No teclado do celular quase ninguém acentua na busca.
- **P2:** palavras fora de ordem ("super racao") ou com hífen ("x burguer") não achavam nada.
- **P2:** sem resultado, a tela mostrava só "Nenhum item encontrado para este filtro.", sem saída.
- **P2 (C-BAR-*, barbearia grande):** uma regra antiga (`[data-ds="heritage-grooming"] .toolbar-top`) escondia a busca **sempre**, mesmo com 16 serviços. Foi achado pela checagem de foco do "Limpar busca".

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Acento/caixa | P1 | `normalizeSearchText` (NFD sem diacríticos, minúsculas) + `searchMatches` | R21 |
| Ordem, hífen, categoria | P2 | Cada palavra precisa aparecer em nome, descrição, SKU ou categoria; hífen e pontuação viram espaço | R21 |
| Busca sem saída | P2 | Mostra "Nada encontrado para “termo” (escapado). Tente outra palavra ou pergunte para a loja no WhatsApp." + botão **Limpar busca**, que devolve o catálogo e o foco ao campo | R21 + gate `busca:*` |
| Barbearia sem busca | P2 | Esconde a busca só em lista pequena, como os outros nichos | R21 barbearia |

A checagem foi conferida nos dois sentidos. Sem a correção, falha com "super racao" não achou "Ração Super Premium Cães Adultos". Com a correção, passa nos 7 nichos.

**Transparência:** para confirmar que a checagem pegava o bug antigo usei `git stash`, que regravou `app.js`, `src/integrations.js` e `src/store.js` com quebras de linha CRLF e quebrou o teste R3, que procura `\n`. Voltei os arquivos para LF. O repositório normaliza com `autocrlf`, então nenhum commit foi afetado. Deixei de usar `git stash` nas verificações.

Cache offline: `vitrine-zap-v19-20`.

## Gate
`node --test`: 177/177 verdes. Gate completo + busca nos 7 nichos. task-audit-gate-squad: **aprovada**.
