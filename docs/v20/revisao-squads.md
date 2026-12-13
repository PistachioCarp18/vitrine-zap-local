# v20 — Revisão dos squads (entregas 1–3)

Três squads revisaram `436fe74..53c3129` em modo somente leitura: integração (wa.me, Pix, Web Share), QA mobile (320–430px) e auditoria independente (testes, regressão, LGPD). Nenhum achado bloqueava. A auditoria deu REJECTED por um ponto de LGPD. Todos os achados abaixo foram corrigidos: primeiro o teste que reproduz a falha, em `tests/v20-revisao.test.js`, depois a correção. A suíte passou de 253 para 265 testes, todos verdes.

## Corrigido

| Origem | Achado | Correção |
|---|---|---|
| Auditoria (LGPD) | O cliente que só tinha orçamento, sem pedido, não podia ter os dados apagados. | A aba Clientes mostra também "só orçamento". "Apagar dados" passa a funcionar sem pedido (`VitrineQuote.quoteCustomers`). |
| Auditoria | O teste "o link não leva o telefone" olhava o objeto já decodificado. | O teste passa a olhar o token cru (base64url). |
| Integração | A tela dizia "Aprovação enviada ✔" sem saber se o WhatsApp abriu, e o botão sumia. | O texto virou "toque em Enviar para avisar a loja", com o link "Não abriu? Enviar aprovação de novo". |
| Integração | O número da loja com DDD 55 (RS) perdia o código do país. Uma loja sem WhatsApp gerava `wa.me/` vazio. | `VitrineQuote.waNumber` usa a mesma regra da Gestão. Sem o WhatsApp da loja, o orçamento não é enviado. |
| Integração | A chave Pix vem do link e pode ser trocada por um golpista. | A tela mostra "Pix para: <chave>" e pede para conferir o recebedor no app do banco. A Gestão avisa quando o total do link difere do guardado. |
| Integração | O compartilhar era chamado depois de ler o IndexedDB, e o iPhone pode perder o gesto. O WhatsApp no iPhone descarta a legenda. | As fotos são lidas antes, junto com as miniaturas, e o "Enviar" chama o share direto. A legenda vai também para a área de transferência. |
| Integração | Um link acima de 4000 caracteres chegava quebrado ao cliente. | `VitrineQuote.fitsLink` confere o tamanho antes de enviar e pede para encurtar. |
| QA mobile | Os avisos rápidos ficavam atrás da tela do orçamento: "Código Pix copiado" não aparecia. | `.quote-view` foi para z-index 110, abaixo dos avisos (120). |
| QA mobile | A tela do orçamento não isolava o fundo, não fechava com Esc e travava a rolagem com a classe do admin. | `closeQuoteView` cuida de `inert`, Esc, foco de volta e da trava própria `body.qv-lock`. Ganhou também `overscroll-behavior: contain`. |
| QA mobile | A área de toque do "×" da foto invadia a foto vizinha e apagava na hora. | O "×" fica dentro da miniatura e apagar pede confirmação. |
| QA mobile | O aviso "vencido" tinha contraste de cerca de 2,8:1 no tema escuro. | No tema escuro, a cor passou a `#FDA29B`. |

O cache do service worker subiu para `vitrine-zap-v20-05`.

## Verificado no navegador

- Tela do cliente:
  - o WhatsApp abre para `5555991234567`;
  - "Reenviar" usa o mesmo link;
  - "Pix para" aparece;
  - os avisos rápidos ficam acima da tela, que está em z-index 110;
  - Esc fecha e libera o fundo.
- Clientes da oficina: aparecem os de "só orçamento", e apagar anonimiza o orçamento.
- Fotos do petshop:
  - o "×" fica dentro da miniatura;
  - cancelar a confirmação mantém a foto;
  - o share recebe 2 fotos e a legenda é copiada.

## Lacunas (não verificado)

- Celular real: Web Share com arquivos no iOS e no Android, e o navegador interno do WhatsApp.
- Leitura do QR Pix por um app de banco.
- A placa do veículo segue no link do orçamento, por decisão de produto: o cliente precisa reconhecer o carro. Ela é dado pessoal indireto.
