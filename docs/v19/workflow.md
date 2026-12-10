# Workflow fixo das rodadas (ciclo v19)

Cada rodada segue os 6 passos abaixo. Rodada reprovada no gate não avança.

1. **Teste** — o harness `evidence/v19/harness.js` roda a jornada de cada persona escalada na prévia local (`http://localhost:4173`), na largura do aparelho dela.
   - Cliente: vitrine → busca → produto → sacola → checkout → WhatsApp → Pix.
   - Empreendedor: Área do Negócio (painel, pedidos, módulo do nicho, relatórios/caixa) → cadastro de produto e configuração da marca no Estúdio → pedido do cliente chegando pelo link `#pedido=`.
   - Medições automáticas: cliques e tempo por tarefa, overflow horizontal, alvos < 44px, inputs com fonte < 16px (zoom do iOS), contraste de texto, campos sem rótulo, erros de JS, jargão técnico na tela do cliente.
2. **Avaliação** — no papel da persona (simulada): cliente dá usabilidade, clareza, confiança, velocidade, nota 0–10 e pior fricção; empreendedor dá usabilidade, eficiência (cliques/tempo), funcionalidades que faltam, o que melhorar e nota 0–10. Cada achado leva nicho, persona, tela, dispositivo, severidade (**P0** bloqueia, **P1** atrapalha, **P2** incomoda, **P3** sugestão) e evidência em `evidence/v19/rN/`.
3. **Triagem** — product-engineering-squad junta e prioriza (P0 e P1 sempre primeiro) e escolhe o lote. Nicho com nota ≥ 9 e sem P0/P1 sai do foco; a rodada vai para os mais fracos.
4. **Aprimoramento** — frontend, backend, integration, ux-ui-design e mobile-qa-layout squads implementam. Cada correção ganha teste em `tests/v19-*.test.js` (teste que reproduz antes da correção).
5. **Gate** — optimization-qa-squad roda `node --test` e a varredura de regressão nos 7 nichos em 320, 360, 390, 430, 1366 e 1920; task-audit-gate-squad aprova com a saída executada ou devolve.
6. **Registro** — `docs/v19/rodadas/rN.md`: achados, o que foi feito, notas por persona e placar acumulado (nota média por nicho, cliente × empreendedor, P0/P1 abertos).

Regras: nada de jargão técnico na tela do cliente; respeitar o arquétipo de cada nicho; não quebrar o Zero-API (nenhum servidor, tudo no aparelho). Checkpoint a cada 5 rodadas (`memory_write_page` + `cerebro.py registrar-tarefa`).

**Como a nota é calculada:** começa em 10 e perde pontos por achado aberto na jornada daquela persona (P0 −4, P1 −2, P2 −0,75, P3 −0,25), com piso 0, mais o ajuste qualitativo da avaliação no papel (no máximo ±1, sempre justificado na rodada). Assim a nota é reproduzível a partir dos achados.
