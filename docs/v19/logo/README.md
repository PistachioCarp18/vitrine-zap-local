# VitrineZap — marca-mãe (ciclo v19)

Squads: **ux-ui-design-squad** (líder), **audiovisual-production-squad** (direção de arte) e **research-squad** (benchmark).
Painel de avaliação renderizado: `evidence/v19/logo-board.html` (abrir na prévia local) e `evidence/v19/logo-board-a-b.jpg` + `logo-board-b-c.jpg`.

## 1. Benchmark (research-squad)
Pesquisa de mesa, a partir de conhecimento prévio do squad (sem coleta nova na web neste ciclo).

| Grupo | Exemplos | Padrão visual | O que aprender |
|---|---|---|---|
| Lojas/vitrines no WhatsApp | WhatsApp Business (catálogo), Kyte, Goomer, Anota AI, Cardápio Web | Verde WhatsApp, balão de conversa, sacola, garfo e faca | **Evitar** verde + balão: confunde com a marca do WhatsApp (risco de marca) e prende o produto a comida |
| SaaS para PMEs | Nuvemshop, Tray, Loja Integrada, Shopify, Square | Monograma ou símbolo geométrico simples, uma cor forte, logotipo sem serifa | Símbolo que **funciona sozinho a 16px** e não carrega nicho |
| Gestão de serviços | Trinks, AgendaKids, Booksy | Ícone de calendário/tesoura | Ícone literal = marca de um nicho só |

**O que diferencia:** o VitrineZap não é uma loja, é a base onde cada lojista põe a própria marca. A marca-mãe precisa ficar em segundo plano (rodapé, favicon do painel, ícone do app) e não competir com a cor do lojista. Por isso: tinta neutra quase-preta `#101828`, um único acento âmbar `#FFB020` (só sobre a tinta, nunca como texto) e nenhuma cor de nicho.

## 2. Os 3 conceitos (SVG vetorial: símbolo, horizontal, monocromática, fundo escuro, maskable)
| Conceito | Pasta | Racional |
|---|---|---|
| **A — Balcão** | `a-balcao/` | Balão de conversa com toldo de loja e balcão âmbar: "a loja que conversa". Conta a história mais completa. |
| **B — Moldura V** ✅ | `b-moldura/` | Monograma V dentro de uma moldura de vitrine, com a prateleira âmbar no alto: "o que você coloca na vitrine". Geométrico e sem nicho. |
| **C — Etiqueta Zap** | `c-etiqueta/` | Etiqueta de preço com um Z âmbar: "venda rápida". Direta para varejo. |

## 3. Avaliação (1 a 5)
| Critério | A Balcão | B Moldura V | C Etiqueta |
|---|---|---|---|
| Legibilidade a 16px (favicon) | 2 — o toldo vira mancha, lê como "balão de chat" | **5** — V e prateleira nítidos | 3 — Z legível só a partir de 24px |
| Contraste WCAG AA | 5 — tinta/branco 17,75:1; âmbar/tinta 9,7:1 | 5 — idem | 5 — idem |
| Convivência com os 7 nichos | 3 — balão puxa para WhatsApp/delivery | **5** — neutro em comida, serviço e moda | 3 — etiqueta de preço soa estranha em barbearia e oficina |
| Memorabilidade | 4 | 4 — V + prateleira é simples de desenhar de cabeça | 4 |
| Risco de marca | 2 — balão perto demais do WhatsApp | 4 — monogramas em V são comuns; a prateleira diferencia | 4 |
| **Total** | 16 | **23** | 19 |

Contraste da cor do lojista: a versão de fundo escuro (símbolo branco) passa AA sobre as 7 cores de nicho (4,83:1 na lanchonete a 14,63:1 na barbearia). O âmbar sobre branco dá 1,83:1, por isso nunca aparece como texto nem sobre fundo claro.

**Escolha: B — Moldura V.** É o único conceito que continua reconhecível a 16px, não carrega a cara de nenhum nicho e não lembra o WhatsApp. A e C ficam guardados nesta pasta para troca: basta copiar os arquivos para `assets/brand/` e gerar os PNGs de novo (`docs/v19/logo/gerar-icones.md`).

## 4. Onde a marca aparece
- Favicon (`assets/brand/vitrinezap-symbol.svg`) e ícones do app (192, 512 e maskable 512) no `manifest.webmanifest`.
- Cabeçalho da Área do Negócio e tela de abertura do app instalado (cor de fundo `#101828`).
- Rodapé da vitrine: "feito com VitrineZap" em versão monocromática discreta, sem competir com a marca do lojista.
