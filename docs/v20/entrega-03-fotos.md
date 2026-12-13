# v20 · Entrega 3 — Foto via Web Share (2026-12-13)

Origem: [estudo de mercado](estudo-mercado-concorrentes.md), prioridade 3 (Groomify, Florwise, Pedido Certinho, Onmotor).

## O que o lojista ganhou
O próprio card do pedido mostra o botão de foto certo para o momento:

| Nicho | Momento | Para quê |
|---|---|---|
| Petshop | **Foto do pet pronto** (no banho / pronto), até 3 | Encantamento; o tutor repassa a foto |
| Floricultura | **Foto do arranjo**, até 3. A saída para entrega fica travada até tirar a foto, com a opção "sem foto" | Controle de qualidade; evita "não era isso" |
| Floricultura | **Foto da entrega**, até 2. A legenda diz "Entregue às 14:32" | Comprovante contra "não chegou" |
| Oficina | **Fotos da entrada**, até 6, com data e hora na legenda | Protege contra "esse risco não estava aqui" |
| Oficina | **Foto do serviço** pronto | Mostra o trabalho feito |
| Padaria | **Foto da encomenda** | O cliente confere antes de buscar |
| Barbearia | **Foto do corte** | Divulgação |

**Envio ao cliente:**
- "Enviar fotos ao cliente" abre o menu de compartilhar do celular com as fotos **anexadas** e a mensagem pronta; o lojista escolhe o WhatsApp.
- Isso é necessário porque o `wa.me` só leva texto.
- No computador, ou em aparelho sem esse recurso, a foto é baixada e o WhatsApp abre com a mensagem para anexar.

## Como funciona
- A foto é reduzida para no máximo 1280 px em JPEG (uma foto de 3000×2000 ficou com 16 KB).
- Fica **só neste aparelho** (IndexedDB), não sai para nenhum servidor.
- A recompressão apaga a localização GPS que o celular grava dentro da foto.
- **LGPD:** "Apagar dados do cliente" apaga as fotos dos pedidos dele, e fotos com mais de 90 dias são apagadas ao abrir a Gestão.

## Limites
- O comprovante de entrega é a foto mais o horário na mensagem. Ainda não há PDF nem GPS do local (ficam para depois, se você quiser).
- As fotos não passam de um aparelho para outro, nem pelo backup.
- Vídeo da entrada do veículo ficou de fora: o arquivo é pesado demais para guardar no aparelho.

## Prova
- **Testes:** `tests/v20-fotos.test.js` (9). Suíte 253/253.
- **Navegador:** foto gerada por código no lugar da câmera. A saída da floricultura ficou travada até a foto e liberou depois. A imagem de 3000×2000 virou 1280×853 JPEG. O compartilhamento recebeu 1 arquivo e a mensagem com o nome do cliente.
- **Bug achado no print e corrigido com teste antes:** o botão de foto aparecia duas vezes no card da floricultura.
- **Prints:** `evidence/v20/fotos/antes/` e `evidence/v20/fotos/depois/`.
