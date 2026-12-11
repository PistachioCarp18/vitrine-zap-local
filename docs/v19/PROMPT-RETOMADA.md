Retome o Ciclo v19 do VitrineZap Local, que foi interrompido porque a cota do Claude Code acabou. Execute tudo sem me perguntar. Pare só antes de ações irreversíveis (deploy, push, apagar dados).

Pasta do projeto: C:\Users\JUNIOR_2025\Projetos\vitrine-zap-local

1. Descubra onde parou:
   - Siga o AGENTS.md e o DESIGN.md do projeto.
   - ai-memory: memory_handoff_list, memory_recent e memory_read_session_observations (order "desc") da sessão do Claude Code 216c0415-004b-4eeb-aec8-99bb99242ab3. Ela não tem handoff porque foi cortada.
   - Leia o último checkpoint (memory_query "VitrineZap v19 checkpoint") e rode: python "G:\Meu Drive\Segundo Cérebro\_sistema\cerebro.py" buscar --projeto "VitrineZap Local" --json
   - Leia docs/v19/workflow.md, docs/v19/personas.md, docs/v19/features.md, docs/v19/relatorio-v19.md e a última rodada em docs/v19/rodadas/ (a última concluída foi a r20).
   - Rode git status e git log -5: pode haver mudanças não commitadas da rodada que estava em andamento.
2. Estado conhecido quando a cota acabou: as rodadas r1 a r20 estão feitas. A r21 (busca sem acento: o cliente digita sem acento no celular e precisa achar o produto) estava em andamento. Antes dela, entrou o botão "Limpar busca" para a busca vazia; na barbearia, o foco não voltava para o campo de busca depois de limpar, e isso estava sendo investigado. A suíte estava com 177 testes passando.
3. Rode `node --test` e registre a linha de base. Se algo estiver vermelho, corrija antes de seguir.
4. Termine a r21 seguindo a regra Bug = Teste: primeiro um teste que reproduza a falha, depois a correção. Verifique no navegador real nos 7 nichos, a 375px e a 1280px, e grave docs/v19/rodadas/r21.md e as evidências em evidence/v19/.
5. Siga para as rodadas que faltam até a 32, no formato do workflow.md (25 de teste com usuários, 5 de features, 1 de avaliação e 1 de validação final). Nenhuma rodada termina com teste vermelho.
6. A cada 5 rodadas, grave um checkpoint (memory_write_page + cerebro.py registrar-tarefa) com a rodada atual e os próximos passos.
7. No fim: atualize docs/v19/relatorio-v19.md, rode o gate de revisão (7 lentes), registre no Segundo Cérebro com cerebro.py registrar-tarefa e crie um handoff com memory_handoff_begin. Me mostre um resumo curto e em português simples.
