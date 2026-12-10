## Lente da rodada: offline e desempenho
Novas checagens no gate:
- `swCheck`: o service worker precisa chegar a `activated` e servir offline cada arquivo do `index.html`.
- Medição de tempo até o primeiro card, peso transferido e fontes carregadas por nicho.

## Teste (antes do lote)
- **P0 (todas as personas, offline):** o service worker **nunca instalava**. A lista de pré-cache tinha 6 arquivos repetidos (store, presets, qrcode, design-systems, brand-engine, registry). O `Cache.addAll` rejeita pedidos duplicados ("duplicate requests"), o SW ia direto para `redundant` e o app não funcionava sem internet.
  - Rastreamento: entrou no commit c804c87 (v17+v18), que **já está no GitHub**. Sem deploy no Vercel, nenhum cliente real foi afetado.
  - O teste de pré-cache que existia só verificava presença na lista, não duplicidade.
- **P3 (C-*-iPhone):** o ícone de tela inicial do iPhone (`apple-touch-180.png`) não estava no pré-cache.
- Desempenho: conferido que a Área do Negócio (admin-core, admin-ui e admin.css, cerca de 60KB) **já carrega sob demanda** (`ensureAdminUI`). O cliente não baixa esse código. Sem achado.

Medições (Android 360, servidor local sem compressão; personas simuladas):

| Nicho | 1º card | Peso | Requisições | Fontes |
|---|---|---|---|---|
| Lanchonete | 137ms | 150KB (cache) | 22 | 2 |
| Padaria | 337ms | 423KB | 24 | 2 |
| Pet shop | 121ms | 421KB | 23 | 2 |
| Oficina | 99ms | 429KB | 23 | 2 |
| Barbearia | 103ms | 428KB | 22 | 2 |
| Moda | 101ms | 433KB | 23 | 3 |
| Floricultura | 97ms | 428KB | 24 | 2 |

Cada nicho carrega só as fontes do próprio arquétipo. Os arquivos de cada nicho entram no cache na primeira visita (cache em tempo de execução, rede primeiro).

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| SW nunca instalava (pré-cache duplicado) | P0 | Lista deduplicada; `addAll([...new Set(ASSETS)])` como proteção; cache `vitrine-zap-v19-4` | R5: sem duplicados e todo arquivo existe |
| Ícone do iPhone fora do offline | P3 | Adicionado ao pré-cache | R5: todo arquivo local do index.html no pré-cache |

Verificado no navegador: o SW passa por `installing → installed → activating → activated` e os 18 arquivos do `index.html` saem do cache.

## Gate
`node --test`: 134/134. Offline ok; escape e estados ok nos 7 nichos; 42/42 larguras. task-audit-gate-squad: **aprovada**.
