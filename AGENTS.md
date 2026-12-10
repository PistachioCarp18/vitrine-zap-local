# Projeto: VitrineZap Local (`AGENTS.md`)

- **Escopo:** PWA Zero-API Multi-Nicho com WhatsApp, FIPE e Pix Estático
- **Pasta Exclusiva:** `C:\Users\JUNIOR_2025\Projetos\vitrine-zap-local` — **PROIBIDO** misturar código de outros domínios ou criar novos MVPs aqui (novos projetos vão em `C:\Users\JUNIOR_2025\Projetos\<slug>\`; squads multi-projeto em `C:\Users\JUNIOR_2025\Projetos\AIOX-Workspace\squads\`).
- **Nota Canônica no Segundo Cérebro:** `G:\Meu Drive\Segundo Cérebro\30-Conhecimento/Arquitetura-MVP-VitrineZap-Zero-API.md`

## Protocolo Obrigatório (Codex / Antigravity / Claude Code)
1. **Antes de agir:** recupere contexto via MCP `ai-memory` (`memory_query`, `memory_recent`, `memory_handoff_accept`) ou `python "G:\Meu Drive\Segundo Cérebro\_sistema\cerebro.py" buscar --projeto "VitrineZap Local" --json`.
2. **Isolamento & Zero-Quebra:** atue apenas neste projeto sem mover `venv`/`.git`/`.vercel`/sidecars ativos.
3. **Ao concluir:** registre entregas via `python "G:\Meu Drive\Segundo Cérebro\_sistema\cerebro.py" registrar-tarefa --projeto "VitrineZap Local" ...` e/ou `memory_write_page`, e feche o handoff com `ai-memory finalize-session --agent codex` (no Codex) ou `antigravity-cli` (no Antigravity).
