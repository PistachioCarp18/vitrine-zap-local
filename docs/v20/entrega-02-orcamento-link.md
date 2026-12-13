# v20 · Entrega 2 — Orçamento por link com aprovação (2026-12-12)

Origem: [estudo de mercado](estudo-mercado-concorrentes.md), prioridade 2 (OficinaTop e Onmotor na oficina; Floranext em eventos; encomendas de bolo).

## Fluxo
1. **Lojista** (Gestão → Orçamentos / Eventos):
   - preenche cliente, itens com qtd. e valor (ou puxa do catálogo), marca o que é **opcional**, define validade e observação;
   - toca "Enviar link pelo WhatsApp".
   - Na oficina, os pedidos de orçamento que chegam pela vitrine têm o botão "Montar orçamento", que já traz cliente, carro e placa.
2. **Cliente** abre o link:
   - vê os itens e desmarca os opcionais (o total muda na hora);
   - toca "Aprovar e avisar a loja";
   - na padaria e na floricultura recebe na hora o QR e o código Pix copia e cola do **sinal de 50%**.
3. **Lojista** recebe no WhatsApp "Aprovo o orçamento ORC-XXXX… Sem: [itens retirados]" e o link "Registrar na Gestão". Ao tocar:
   - **Oficina:** a OS vai para **Aprovado**, com os itens escolhidos.
   - **Padaria e floricultura:** vira encomenda nova, já no controle de Sinais Pix.
   - Também há "Aprovou por telefone" e "Recusou", para quando o cliente responde por fora.

## Segurança e dados
- **Código secreto:** cada orçamento leva um código aleatório. Aprovação com código diferente é recusada, e um orçamento aprovado duas vezes não duplica.
- **Total:** é recalculado com os preços guardados no aparelho do lojista. Preço alterado no link não muda nada.
- **Telefone:** o link do cliente não leva o telefone dele.
- **Texto do link:** é saneado e limitado; a tela escapa tudo.
- **Outro aparelho:** se o orçamento foi feito em outro aparelho, a aprovação é registrada com os valores do link e um aviso para conferir.
- **LGPD:** "Apagar dados do cliente" também limpa os orçamentos, inclusive de quem só tem orçamento, sem pedido (corrigido na [revisão dos squads](revisao-squads.md)).

## Limites
- **Cores da tela do cliente:** seguem a vitrine aberta no aparelho dele, não as do nicho da loja.
- **Sinal Pix:** o pagamento não é confirmado automaticamente (sem servidor). O lojista confere no banco, como já faz hoje nos Sinais Pix.
- **Retenção:** os orçamentos guardados (no máximo 200) não entram na limpeza automática de 180 dias do histórico. A limpeza manual por cliente funciona.

## Prova
- **Testes:** `tests/v20-orcamento.test.js` (13). Suíte 244/244.
- **Navegador:** testei no navegador montar → enviar → cliente desmarca e aprova → Gestão registra. Na oficina a OS de origem foi para Aprovado com R$ 250 sem o opcional; na padaria o Pix saiu com o CRC válido.
- **Bugs achados nos prints e corrigidos com teste antes:**
  - segundo link na mesma aba mostrava o orçamento antigo;
  - aviso de sucesso em verde-claro e depois em vermelho, por herdar a cor do tema;
  - "Novo proposta" com concordância errada.
- **Bugs da revisão de código e corrigidos com teste antes:**
  - aprovação vinda de outro aparelho duplicava o pedido a cada toque;
  - link de aprovação com a Gestão já aberta não era reconhecido;
  - o rascunho de um nicho aparecia em outro.
- **Prints:** `evidence/v20/orcamento/antes/` e `evidence/v20/orcamento/depois/`.
