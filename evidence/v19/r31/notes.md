## Lente da rodada: avaliação das features novas pelas personas (manter / ajustar / remover)
**Transparência:** as 28 personas são **simuladas** (docs/v19/personas.md). Cada veredito se apoia no comportamento **medido** nos gates em navegador real das r27–r30, e não em opinião de usuário real. Vale validar com 2 ou 3 lojistas de verdade antes de divulgar.

## Teste (antes do lote)
| Feature | Persona(s) | O que foi observado (gate/navegador) | Veredito |
|---|---|---|---|
| **F1** Lembrete da véspera | E-BAR (Diego), E-PET (Fernanda), E-PAD (Dona Cida), E-FLO (Rosângela) | A seção aparece no topo da aba que cada um já usa, e o painel avisa "N cliente(s) para lembrar de amanhã". O toque abre o WhatsApp com a mensagem pronta e o item vira "✓ Lembrado", com o foco preservado. Diego lembra 8 clientes em menos de 1 min, sem digitar. | **Manter** |
| **F1** (lado do cliente) | C-BAR-2 (Roberto), C-PAD-3 (Dona Zilda) | A mensagem traz o dia por extenso ("sex, 11/12"), a hora e o serviço. O "Responda 1 ou 2" é simples para quem tem baixa familiaridade com tecnologia. | **Manter** |
| **F2** Link da loja com catálogo + link do produto | E-MOD (Juliana) + todos os E-* | **P0 corrigido:** antes o cliente via o catálogo de exemplo. Agora vê os produtos e preços do lojista nos 7 nichos. Juliana manda no direct o link de uma peça, e o cliente cai na ficha dela. | **Manter** |
| **F2** (lado do cliente) | C-MOD-3 (Teresa, A360), C-MOD-1 (Larissa) | Abrir direto na peça poupa a busca para Teresa. Larissa usa "Enviar este produto" para mandar a peça a uma amiga pelo compartilhamento do celular. O link é longo (~2 mil caracteres), mas o WhatsApp o mostra como link. | **Manter** (o link longo fica como limite conhecido; encurtar exige servidor) |
| **F7** Folha de cartões | E-FLO (Rosângela, baixa familiaridade) | Imprime só os cartões, com letra grande e linha de corte; a surpresa sai sem remetente. **Dor restante:** ela monta os arranjos cedo e queria imprimir **na véspera**, mas o botão só imprimia o dia de hoje. | **Ajustar** → feito nesta rodada |
| **F7** Prévia do cartão | C-FLO-1 (Bianca), C-FLO-3 (Dona Lurdes) | A prévia já existia e agora está protegida contra HTML. Bianca não a tinha visto porque fica abaixo do campo de mensagem. | **Manter** (descoberta: ver pendências) |
| **F5** Histórico pela placa | E-OFI (Seu Antônio, 58) | Com 3 letras da placa, o histórico aparece com o total gasto, sem precisar de traço nem maiúscula. Funciona com uma mão no celular (360px), sem estourar a largura. | **Manter** |
| F3 / F4 (já existiam) | E-LAN, E-PAD | O "Mais vendidos (7 dias)" e o "Imprimir lista" de produção estão lá, mas não foram achados. | **Manter**; registrar como problema de descoberta |

**Remover:** nenhuma feature. Nenhuma trouxe P0/P1 nem atrapalhou outro fluxo; os 7 nichos seguiram com o gate limpo.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| E-FLO não conseguia imprimir os cartões da véspera | P2 | Cada dia do quadro de Entregas (hoje, amanhã e depois) tem o próprio "Imprimir cartões de <dia> (N)", que só aparece quando há cartões. "Imprimir rota" ficou separado. | R31 + gate `cartões-do-dia` |

## Pendências P3 (para depois do v19)
- Tocar na placa de uma OS e já abrir o histórico (E-OFI).
- Deixar mais visíveis "Mais vendidos" (E-LAN) e a prévia do cartão (C-FLO-1). Precisa de teste com usuário real, não de mais simulação.
- Encurtar o link da loja: exige servidor ou encurtador, o que quebraria o Zero-API.

Cache offline: `vitrine-zap-v19-29`.

## Gate
`node --test`: 213/213 verdes. Gate completo. task-audit-gate-squad: **aprovada**.
