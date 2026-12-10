## Lente da rodada: formulários no celular e safe-area
Auditoria dos campos que o cliente e o lojista digitam, com teclado virtual real. A vírgula decimal foi testada com digitação de verdade: "12,50" vira 12,5 no preço, porque o `lang="pt-BR"` faz o campo numérico aceitar a vírgula. Nesse ponto não há achado.

## Teste (antes do lote)
- **P2 (C-LAN-1, C-PAD-2, Android):** o campo de troco ("Ex: R$ 100,00") abria o teclado de letras.
- **P2 (C-MOD-1, C-PET-1):** o cupom não saía em maiúsculas e o corretor trocava "BAIRRO10" por "Bairro10". O preenchimento automático sugeria textos antigos.
- **P3 (C-*):** nome, telefone, CEP e endereço não tinham `enterkeyhint`, então a tecla Enter não mostrava "próximo".
- **P2 (E-*, Estúdio):** o campo de WhatsApp não puxava o número salvo do aparelho. O campo da chave Pix (e-mail ou CPF) passava pelo corretor ortográfico.
- **P2 (C-BAR-2, C-LAN-2 e C-OFI-2, iPhone deitado):** com `viewport-fit=cover` só havia recuo embaixo. Deitado, a lateral do notch cobria a primeira coluna de texto e a barra da sacola.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Troco com teclado de letras | P2 | `inputmode="decimal"` | R8 |
| Cupom corrigido pelo corretor | P2 | `autocapitalize="characters" autocomplete="off" spellcheck="false"` | R8 |
| Enter sem "próximo" | P3 | `enterkeyhint="next"` em 4 campos | R8 |
| WhatsApp e Pix do Estúdio | P2 | `autocomplete="tel" inputmode="tel"`; chave Pix sem corretor e sem maiúscula automática | R8 |
| Notch com o celular deitado | P2 | Recuos laterais `env(safe-area-inset-left/right)` no body e na barra da sacola | R8 + gate com 844px |

Cache offline: `vitrine-zap-v19-7`.

## Gate
`node --test`: 139/139. A varredura de larguras ganhou o iPhone deitado (844px): 49 combinações. task-audit-gate-squad: **aprovada**.
