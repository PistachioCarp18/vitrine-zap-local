## Lente da rodada: link da loja e privacidade
O lojista copia o link da loja no Estúdio e manda para os clientes. Simulei o caminho inteiro em navegador real (`brandLinkCheck`, 7 nichos):
1. o lojista cadastra WhatsApp e chave Pix próprios;
2. copia o link;
3. um aparelho **limpo** abre o link;
4. o cliente monta o pedido, envia e abre o Pix.

## Teste (antes do lote)
- **P0 (C-*, todos os nichos):** o cliente que abria o link da loja via "Pague com Pix" e o código Pix saía com a **chave da demonstração**. O dinheiro iria para quem não é o lojista.
  - Causa: o link `#brand=` não leva a chave Pix de propósito (decisão da auditoria P2: chave fora da URL), mas a loja era montada a partir do preset do nicho, que tem a chave demo.
  - O link antigo `?name=&phone=` tinha o mesmo problema, e também usava o WhatsApp da demo quando vinha sem telefone.
  - Afeta o `main` já publicado no GitHub.
- **P2 (E-*):** jargão no Estúdio: botão "Copiar Magic Link" e aviso "Magic Link seguro (#brand=...) copiado!".

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Pix/WhatsApp da demo em loja vinda de link | P0 | `applyLinkContactSafety`: loja vinda de link só usa o contato que o link trouxe. Sem chave, o Pix fica escondido e aparece "Esta loja combina o pagamento pelo WhatsApp" (texto da R6). Vale nos dois formatos de link. | R16 (5 testes, inclusive ida e volta real encode→decode) + gate `link-loja:*` |
| "Magic Link" | P2 | "Copiar link da loja" e "Link da loja copiado! Mande para seus clientes pelo WhatsApp ou Instagram." | R16 |

**Transparência:**
- Minha 1ª correção lia `decodedHash.contact.whatsapp`, mas o decodificador devolve `decodedHash.whatsapp`. O teste de código passou porque usava a forma errada. O gate em navegador real pegou: "pedido do link foi para undefined". Escrevi um teste de ida e volta com o decodificador real, que falhou; aí corrigi.
- Na 2ª execução, o gate marcou falha só porque a checagem respondia "ok (Pix escondido…)" em vez de "ok". Ajustei e rodei de novo.

Pendência P3: se o próprio lojista abrir o link da loja no aparelho dele, o estado salvo é trocado pelo da loja do link. Isso já acontecia antes desta rodada; vai para a R24 (troca de estado).

Cache offline: `vitrine-zap-v19-15`.

## Gate
`node --test`: 162/162 verdes. Gate completo + link da loja nos 7 nichos. task-audit-gate-squad: **aprovada**.
