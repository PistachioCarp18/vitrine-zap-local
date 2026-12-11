## Lente da rodada: LGPD (dados do cliente nos dois lados)
- **Cliente:** botão "Apagar meus dados" (v19 inicial).
- **Lojista:** a Gestão guarda nome, telefone, endereço, pet e placa de quem compra.
- Todo o armazenamento local foi mapeado: estado da loja, histórico, perfil do cliente, último carrinho por loja e tema. Nenhum dado pessoal sai do aparelho (Zero-API).

## Teste (antes do lote)
- **P1 (E-*, LGPD art. 18, direito de eliminação):** quando um cliente pedia "apaga meus dados", o lojista não tinha como atender. Os pedidos importados ficavam com nome, telefone e endereço para sempre, e o caminho seria apagar o histórico inteiro, perdendo o caixa.
- **P2 (C-PET-1, C-OFI-1, C-FLO-1):** depois de "Apagar meus dados", continuavam na tela:
  - nome do pet, raça, placa, modelo e sintoma do carro;
  - CEP, observação e dedicatória;
  - o banner "Pedir de novo".

  Os dados já tinham sido apagados do armazenamento, mas a tela dava a impressão de que nada tinha sido apagado.
- Sem achado:
  - retenção já anonimiza pedidos antigos (`RETENTION_DAYS`, v17);
  - pedidos importados pelo lojista não são apagados pelo botão do cliente (são dados da loja);
  - a chave Pix fica fora do link (R16).

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Lojista sem eliminação por cliente | P1 | Aba Clientes ganha "Apagar dados" (aria-label com o nome), com confirmação clara. `anonymizeCustomer` limpa 13 campos pessoais em todos os pedidos daquele cliente (mesmo telefone ou nome); valor, itens e data ficam no caixa. Texto explica na própria aba. | R17 núcleo + UI + gate `lgpd-gestão:*` (navegador real: 2 pedidos importados; Ana some da lista e do armazenamento, Bruno fica, R$ 77,50 fica, foco segue na Gestão) |
| Tela não limpava após apagar | P2 | Limpa os 12 campos do cliente e re-renderiza o "Pedir de novo" | R17 cliente |

Cache offline: `vitrine-zap-v19-16`.

## Gate
`node --test`: 165/165 verdes. Gate completo + LGPD na Gestão (petshop, oficina). task-audit-gate-squad: **aprovada**.
