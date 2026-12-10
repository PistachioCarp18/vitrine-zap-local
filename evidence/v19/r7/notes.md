## Lente da rodada: eficiência e segurança do lojista no Estúdio
Medição por tarefa, a partir da lista de produtos do Estúdio:
- pausar um item esgotado: 1 toque;
- mudar preço: 1 campo, salva sozinho ao sair;
- remover: 1 toque.

O problema está no último: remover era 1 toque **sem volta**.

## Teste (antes do lote)
- **P1 (E-LAN, E-PAD, E-PET, usando o celular com uma mão):** "Remover" fica a 8px de "Pausar". Um toque errado apagava o produto na hora, sem confirmação nem desfazer. Foto, extras e descrição eram perdidos.
- **P2 (segurança, defesa em profundidade):** a lista do Estúdio colocava nome e categoria no HTML sem escape, inclusive no `aria-label`. O armazenamento já filtra a marcação, então não havia execução, mas a camada de exibição estava desprotegida.
- **P2 (E-PAD, E-BAR):** o rótulo "Foto do Produto (WebP 320x320 offline)" é jargão.

## Avaliação no papel das personas
- **Dona Cida (E-PAD):** no balcão, com a mão suja de farinha, tocou em "Remover" querendo "Pausar". Agora aparece "Cento de Salgados Fritos" removido, com **Desfazer** por 6 segundos, e o produto volta para o mesmo lugar.
- **Rafael (E-LAN):** a tarefa continua com 1 toque. A rede de segurança não custa clique a mais, porque não há janela de "tem certeza?".

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Remover sem volta | P1 | `showToast(msg, { actionLabel, onAction })`. "Desfazer" com alvo de 44px e contraste 9,7:1, válido por 6s; devolve na mesma posição e grava | R7 + gate `desfazer` |
| Lista do Estúdio sem escape | P2 | `escapeHtml` em nome, categoria e `aria-label` | R7 |
| "WebP 320x320 offline" | P2 | "Foto do produto (opcional, fica guardada no aparelho)" | R7 |

Evidência: `padaria-remover-com-desfazer-360.jpg`. Cache offline: `vitrine-zap-v19-6`.

## Gate
`node --test`: 138/138. Links, contato, desfazer, escape, estados e offline no gate. task-audit-gate-squad: **aprovada**.
