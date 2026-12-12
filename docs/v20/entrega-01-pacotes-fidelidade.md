# v20 · Entrega 1 — Pacotes e fidelidade (2026-12-12)

Origem: [estudo de mercado](estudo-mercado-concorrentes.md), prioridade 1. Concorrentes que já têm:
SimplesVet (pacotes de banho), AppBarber (pacotes e fidelidade), Trinks (assinatura), Anota AI e Goomer (fidelidade e cashback).

## O que o lojista ganhou

| Nicho | Aba nova | O que faz |
|---|---|---|
| Petshop | **Pacotes** | Vende "Pacote 4 banhos" para o tutor e o pet (preço sugerido: 4 banhos com 10% de desconto, editável). Cada banho entregue desconta 1 com o próprio botão do pedido ("Entregue + usar pacote + avisar"), e o WhatsApp diz quantos faltam. Pacote no último uso → aviso no Painel e botão "Oferecer renovação". |
| Barbearia | **Pacotes & Fidelidade** | Pacote "5 cortes, pague 4" e cartão fidelidade (10 atendimentos = 1 corte grátis). Visita paga com pacote não conta selo, para não haver desconto em dobro. |
| Lanchonete | **Fidelidade** | Cartão sem papel: cada pedido entregue vale 1 selo; a mensagem de entrega mostra "Cartão fidelidade: 8 de 10". Cliente com prêmio → aviso no Painel e "Entregar prêmio" (WhatsApp pronto; o cartão recomeça). |

Também:
- "Cliente trouxe cartão de papel?" lança selos antigos.
- "Ajustar regras" muda a meta, o prêmio, a quantidade e o preço.
- "Desfazer último uso" corrige um débito errado.
- A venda do pacote entra no Caixa do dia, mas não na agenda nem nas comissões. A comissão sai em cada corte atendido.
- LGPD: "Apagar dados" também limpa nome, telefone e pet dos pacotes e zera os selos daquele cliente.

## Limites (honestos)

- **Cobrança:** é manual, como todo o app. A venda registra Pix no caixa, mas não confirma o pagamento.
- **O cliente não vê o saldo na vitrine** (não há servidor). Ele fica sabendo pela mensagem do WhatsApp a cada visita.

## Prova

- **Testes:** `tests/v20-clube.test.js` (10, escritos antes do código). Suíte 231/231.
- **Navegador:** conferi venda, débito, desfazer, resgate, mensagens, agenda sem a venda e avisos no Painel nos 3 nichos, sem erro no console.
- **Prints** (390×844, perfil limpo): `evidence/v20/pacotes/antes/` e `evidence/v20/pacotes/depois/`.

## Correção visual feita junto

Os prints de antes mostraram linhas de cliente em formato de pílula gigante nos nichos com botão arredondado, com os nomes encostando na borda. Corrigido com o token `--radius-box` (commit `feb7cd5`). Prints em `evidence/v20/raio/depois/`.
