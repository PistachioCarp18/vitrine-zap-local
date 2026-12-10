---
product: VitrineZap Local
version: 7.0.0
cycles_completed: 40+
squad_owner: ux-ui-design-squad + innovation-squad + research-squad + frontend-squad + backend-squad + integration-squad + optimization-qa-squad
engine: Chameleon Brand Engine (4 Polymorphic Domain Modes + 4 Visual Archetypes + WCAG AA Auto-Contrast)
---

# DESIGN.md — VitrineZap Local v7.0 (Chameleon Brand Engine & Mobile-First)

## 1. Arquitetura Camaleão: 4 Arquétipos Visuais Completos (`brandArchetype`)
Cada nicho aplica seu arquétipo completo (raios, bordas, fundos, fontes, sombras e acentos):
- **`high-energy-food`:** Cantos `14px`, sombras quentes suaves, acento `#EA1D2C`, pílulas vibrantes, barra de frete grátis gamificada e seletor de ponto/adicionais.
- **`artisanal-warm`:** Fundo creme editorial `#FAF7F2`, superfície `#FFFFFF`, acento `#B45309`, títulos serifados (`Fraunces`), bordas delicadas `10px`, agendador de encomenda + sinal 50% Pix.
- **`playful-soft`:** Superfícies suaves `#F0FDF4` / `#F8FAFC`, cards `20px`, acento esmeralda/ciano `#0D9488`, perfil do pet + ciclo de duração + recompra em 1 toque.
- **`industrial-precision`:** Estética técnica inspirada em Linear/Vercel, cantos `6px`, bordas `1px solid`, números/placas/preços em `JetBrains Mono` (`tabular-nums`), acento `#2563EB`, pré-orçamento & triagem de OS válida por 7 dias.

## 2. Motor Matemático de Auto-Contraste WCAG AA
`computeAccessibleBrandTokens(hexColor)` calcula luminância relativa ($L = 0.2126R + 0.7152G + 0.0722B$) para qualquer cor HEX escolhida, garantindo `--brand-on-primary` (`#FFFFFF` ou `#0F172A`) com razão de contraste `>= 4.5:1`, mais `--brand-surface-tint` (`8%`) e `--brand-border-tint` (`26%`).

## 3. Guardrails Mobile-First Reais
- `min-height: 100dvh` e Bottom Sheets com `max-height: 88dvh`, `overscroll-behavior: contain` e trava `overflow: hidden` no `body`.
- `font-size: 16px` em inputs/selects/textareas mobile para prevenir auto-zoom do iOS Safari.
- `touch-action: manipulation` e alvos `>= 44x44px` em steppers, filtros e botões de fechar.
- Listener `window.visualViewport` para acomodar o teclado virtual sem quebrar a barra inferior.
- Auto-centralização de categoria ativa com `scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })`.

## 4. Polimento de Design Engineering & Craft Floor (v15.1 / v16)
- **Física & Movimento (`emil-design-eng`):** curvas `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` e `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`, feedback tátil `:active { transform: scale(0.97) }`, entrada `sheetRise` em todos os sheets/modais e respeito integral a `prefers-reduced-motion`.
- **Dock Contextual (`#mobile-cart-bar`):** superfície neutra discreta quando vazia (`data-empty="true"`) para não competir com os CTAs do catálogo, transicionando para cor primária viva + micro-pulso `badge-bump` quando há itens (`data-empty="false"`), com respiro inferior de `102px` (zero sobreposição do rodapé).
- **Craft Floor & Tipografia (`impeccable`):** preços com `font-variant-numeric: tabular-nums` na fonte da própria categoria (`.num-tabular`), reservando `--font-mono` apenas para códigos/placas/Pix; eliminação de bordas unilaterais (`border-left`) em caixas arredondadas na Oficina em favor de bordas semânticas integrais + pílulas de severidade; ícones 100% vetoriais SVG.
- **Acessibilidade & Superfícies do Navegador (`modern-web-guidance`):** Skip Link (`#catalog-section`), `autocomplete` WCAG 1.3.5 no Checkout, fechamento via `Escape` com restauração de foco ao gatilho, `:focus-visible` de alto contraste, `::selection` e `caret-color` tematizados pela marca.

## 5. Área do Negócio (v18)
- Painel em tela cheia (`.biz-admin`), herdando `--canvas`, `--surface-card`, `--brand-*` de cada arquétipo; desktop centraliza em 1180px.
- Superfícies de status (alerta/perigo/ok) são sempre claras com texto `#101828` fixo, para manter contraste AA também nos temas escuros (barbearia).
- Abas com `role="tab"` e navegação por setas/Home/End; Escape fecha e devolve o foco ao gatilho; re-render preserva o foco no controle seguinte.
- Gráfico de 7 dias em barras CSS com alternativa textual (`sr-only`); dia sem venda não desenha barra.
- Detalhes por nicho em `docs/v18/relatorio-v17-v18.md`.
