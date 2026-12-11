## Feature da rodada: F1 — lembrete da véspera em 1 toque (Zero-API)
Lacuna G-BAR-LEMBRETE (E-BAR), pontuação 20 na R26. Cliente que esquece o horário deixa a cadeira vazia e o barbeiro sem receber. A mesma dor vale para quem não busca a encomenda.

## Teste (antes do lote)
Os testes R27 foram escritos antes do código e falharam como esperado. A primeira verificação em navegador real achou um problema de acessibilidade na própria feature: depois de lembrar o último cliente, o botão virava "✓ Lembrado" e **o foco do teclado saía da Gestão**.

## Aprimoramento
| Entrega | Correção/implementação | Teste |
|---|---|---|
| `eveReminders` (admin-core, função pura) | Lista quem tem horário ou encomenda **amanhã**, com telefone, sem cancelados, faltas ou concluídos, em ordem de horário. Mensagem pronta por nicho. **Barbearia e petshop:** "Oi, Ana! Lembrete da Barbearia do Zé: amanhã (sex, 11/12) às 14:00 — Corte. Responda 1 para confirmar ou 2 para remarcar." **Padaria:** "sua encomenda (1× Bolo) fica pronta amanhã…". **Floricultura:** "sai para entrega amanhã…". | R27 (5 testes) |
| Seção "Lembrar amanhã X/Y" | Fica na Agenda (barbearia, petshop), na Produção (padaria) e nas Entregas (floricultura). Cada cliente tem "Lembrar no WhatsApp" (link `wa.me`, sem envio automático). Depois do toque, marca `remindedAt` e mostra "✓ Lembrado". | R27 + gate `lembrete-véspera:*` (navegador real, 4 nichos) |
| Aviso no painel | "N cliente(s) para lembrar de amanhã" leva direto à aba certa | gate |
| Foco | Vai para o próximo lembrete ou para o "✓ Lembrado" daquele cliente | R27 teclado + gate |

**Correção honesta:** na R26 escrevi que o petshop não tinha agenda. Ele tem "Agenda Banho & Tosa", que agora também ganhou o lembrete. O `features.md` foi corrigido.

**Ferramenta:** o executor agora espera a página carregar antes de começar. Com a máquina lenta, ele começava ainda em `about:blank` ("caches is not defined"). Execuções seguidas passaram a ser espaçadas para não disputar a porta do Chrome.

Cache offline: `vitrine-zap-v19-25`.

## Gate
`node --test`: 196/196 verdes. Gate completo + lembrete da véspera em 4 nichos. task-audit-gate-squad: **aprovada**.
