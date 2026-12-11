## Lente da rodada: trocar de nicho e abrir link no aparelho do lojista
Revisei todos os caminhos que trocam a loja salva no aparelho:
- o seletor de nicho do Estúdio;
- o link da loja (`#brand=`);
- os links `?vertical=`, `?name=&phone=` e `?loja=`.

Também procurei estado que vaza de um nicho para outro.

## Teste (antes do lote)
- **P1 (E-*, perda de dados):** o seletor de nicho do Estúdio trocava a loja pelo exemplo e **gravava por cima**. Se o lojista espiasse "como fica numa padaria", perdia nome, produtos, preços, Pix e WhatsApp, sem volta. Abrir o link da própria loja (ou de outra) no mesmo aparelho fazia o mesmo. Essa era a pendência P3 da r16, reclassificada como P1 porque apaga o trabalho do lojista.
- **P2 (estado que vaza):** na troca de nicho não eram zerados:
  - o horário escolhido e o dia da agenda;
  - o tamanho escolhido por produto;
  - os itens aprovados do orçamento da oficina;
  - o texto da busca.
- **P2:** o aviso dizia "Vertical carregada: …" (jargão).

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Loja do lojista apagada | P1 | Tudo que o lojista edita marca `ownerEdited`: Estúdio, mecânicas, produtos, preço, pausa, remover, desfazer, restaurar cópia e Gestão. Antes de qualquer troca, `protectOwnerState` guarda a loja dele num backup. O aviso "Voltar para minha loja" aparece na troca e ao abrir o app. `restoreOwnerBackup` devolve tudo. | R24 (store em memória + 4 caminhos + 8 pontos de edição) + gate `trocar-nicho:*` (navegador real: salva "Loja Real da Ana", troca de nicho, volta, nome recuperado) |
| Estado vazando | P2 | `clearMap` nos 3 mapas, horário e dia zerados, busca limpa | R24 + gate |
| "Vertical carregada" | P2 | "Mostrando o exemplo "X". Sua loja ficou guardada." | R24 |

O aparelho do cliente nunca tem `ownerEdited`, então lá não aparece aviso nenhum.

Cache offline: `vitrine-zap-v19-23`.

## Gate
`node --test`: 190/190 verdes. Gate completo + troca de nicho (padaria, moda). task-audit-gate-squad: **aprovada**.
