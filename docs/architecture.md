# Arquitetura — vitrine-zap-local

> Gerado por `apply_regression_guard.py` em 2026-12-10. Mantenha este arquivo vivo: toda decisão estrutural nova vira uma seção aqui (ou um `docs/decision-*.md`).

## 1. Instalação em 1 comando
```bash
# sem dependências (vanilla JS)
```

## 2. Rodar testes / build / deploy
| Ação | Comando |
|---|---|
| Testes | `node --test` |
| Deploy (validação local) | `powershell -File scripts/deploy.ps1 --dry-run` |
| Deploy preview | `powershell -File scripts/deploy.ps1 --target <vercel\|cloudflare>` |

## 3. Stack
- Stack detectada: **node-tests-only**
- Pontos de entrada: _preencher (ex.: `src/app`, `main.py`)_

## 4. Decisões arquiteturais (ADR curtas)
| Data | Decisão | Motivo | Alternativas descartadas |
|---|---|---|---|
| 2026-12-10 | Adotado Regression Guard (CI + pre-push + deploy padronizado) | Zero-regressão com agentes de IA | Confiar só em revisão manual |

## 5. Fronteiras de confiança e segurança
- Segredos apenas em variáveis de ambiente (`.env` nunca rastreado — bloqueado pelo `pre-push`).
- Entradas externas validadas na borda; autorização checada no servidor.
- Se houver Postgres/Supabase: RLS **forçada** + policies por comando (ver `backend-squad/docs/production-hardening.md`).
- Se houver deploy Vercel com script inline: CSP por hash.

## 6. Experimentos
Hipóteses técnicas são testadas em `experiments/` (ignorado pelo Git). Só o veredito é versionado em `docs/decision-<tema>.md` (template: `decision-experiment-template.md`).
