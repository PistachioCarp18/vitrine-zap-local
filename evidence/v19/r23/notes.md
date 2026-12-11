## Lente da rodada: relatórios e planilha da Gestão
O lojista baixa a planilha na aba Caixa para levar ao contador ou fechar o mês. Testei a função pura com dados reais: vírgula e aspas no nome, acentos, fórmula maliciosa e horário noturno. Também capturei o **arquivo real baixado** no navegador (`planilha:*`, 7 nichos).

## Teste (antes do lote)
- **P2 (E-*):** o arquivo saía **sem BOM UTF-8**. No Excel em português, "Zé" vira "ZÃ©" e "Pão" vira "PÃ£o".
- **P2 (E-*):** separador vírgula e decimal com ponto. O Excel brasileiro abre tudo numa coluna só, e o total "1234.50" não vira número.
- **P2 (E-*):** a data saía em UTC ISO (`2026-12-10T23:30:00Z`). Um pedido das 20h30 aparecia como 23h30, e o das 22h ia para o dia seguinte.
- **P2 (E-*):** o botão dizia "Exportar CSV", jargão.
- **P3:** a planilha não dizia o que foi vendido nem o status do pedido.
- **P3 (técnico):** o link temporário do arquivo nunca era liberado da memória.
- Sem achado: fórmula maliciosa continua neutralizada com o prefixo `'` (v17).

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Acentos quebrados no Excel | P2 | BOM `﻿` no download | R23 + arquivo real (bytes EF BB BF) |
| Uma coluna só / total errado | P2 | Separador `;` e decimal com vírgula (padrão do Excel pt-BR; o Google Planilhas detecta sozinho) | R23 + arquivo real |
| Data UTC | P2 | "10/12/2026 20:30" no horário local | R23 + arquivo real |
| "Exportar CSV" | P2 | "Baixar planilha (Excel)" | R23 |
| Sem produtos/status | P3 | Colunas Status (rótulo do nicho, ex.: "Pronto para retirar") e Produtos ("2× Pão \| 1× Café") | R23 |
| Memória | P3 | `URL.revokeObjectURL` | R23 |

O teste antigo nº 24 (cabeçalho com vírgula) foi atualizado para o novo padrão. Também houve um falso positivo da checagem: `Blob.text()` remove o BOM ao ler o arquivo. A checagem passou a conferir os bytes.

Cache offline: `vitrine-zap-v19-22`.

## Gate
`node --test`: 186/186 verdes. Gate completo + planilha nos 7 nichos. task-audit-gate-squad: **aprovada**.
