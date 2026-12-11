## Lente da rodada: varredura final das rodadas de teste
Rodei todas as ferramentas juntas, nos 7 nichos:
1. **Gate completo**, 28 personas: larguras de 320 a 1920 e as checagens xss, estados, links, janela, gestão-modal, leitor, extremos, importar, link-loja, busca, planilha, data-encomenda, troco, lgpd-gestão, repetir-horário, trocar-nicho, contato, desfazer e offline.
2. **`media_check`**: movimento reduzido e alto contraste, com 30 toques de Tab por nicho.
3. **`print_check`**: PDF real do comprovante.
4. **`perf_check`**: CLS, LCP e tempo até o 1º card num celular lento, loja normal e com 200 itens.
5. **Busca automática de jargão** nos textos de cliente e lojista.

## Teste (antes do lote)
- **P2 (E-*, Estúdio):** jargão técnico nos textos que o lojista vê:
  - "Mecânicas Ativas na Categoria (Clean-Room v11)";
  - botões "ATIVA/OFF";
  - "Foto otimizada (WebP 320x320)";
  - "Estúdio da Marca & Demos";
  - nomes dos recursos como "Customização em Sheet", "Switch Acessível" e "Inspeção Semáforo + Aprovação por Item OS".
- Sem outro achado:
  - gate 0 P0/P1/P2;
  - movimento e alto contraste limpos nos 7 nichos;
  - 7 PDFs com 1 página, 0 pedido falso e 0 HTML injetado;
  - CLS ≤ 0,066 nos 7 nichos.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| Jargão no Estúdio | P2 | "Recursos da loja (ligue ou desligue o que o cliente vê)", "Ligado/Desligado", "Foto pronta para salvar (já reduzida para abrir rápido no celular)", "Estúdio da marca e lojas de exemplo" e 9 nomes de recursos em português simples | R25 |

## Desempenho — honestidade sobre a medição
- **Situação:** o tempo até o 1º card subiu de 1,4–4,8 s (r20) para 2,6–10 s nesta varredura.
- **Teste A/B:** para não confundir variação com regressão, servi a versão da r20 (commit b7d4611, cópia temporária na porta 4180). Medi alternando as duas versões, nas mesmas condições.
- **Resultado:**

  | Versão | Tempo até o 1º card |
  |---|---|
  | r20 | 11 / 11,7 / 34 s |
  | atual | 9,4 / 16,7 s |

- **Conclusão:** **sem regressão.** A máquina estava mais carregada nesta etapa.
- Tempos absolutos neste ambiente valem só como tendência. O CLS, que não depende do relógio, é a métrica confiável e está bom.
- A cópia temporária foi removida.

**Transparência:**
- Duas execuções do `print_check` falharam por motivo da ferramenta, não do app: na 1ª, cards ainda não renderizados aos 2,5 s (a ferramenta passou a esperar o elemento); na 2ª, a porta ainda ocupada pelo Chrome anterior. Rodei de novo e passou.

Cache offline: `vitrine-zap-v19-24`.

## Gate
`node --test`: 191/191 verdes. task-audit-gate-squad: **aprovada**.

## Fecho das rodadas de teste (r1–r25)
- Notas por nicho, cliente / lojista:

  | Nicho | Cliente | Lojista |
  |---|---|---|
  | barbearia | 9,7 | 9,8 |
  | floricultura | 9,7 | 9,8 |
  | lanchonete | 9,7 | 9,8 |
  | moda | 9,8 | 9,8 |
  | oficina | 9,8 | 9,8 |
  | padaria | 9,8 | 9,8 |
  | petshop | 9,8 | 9,8 |

- Os 7 nichos estão em ≥ 9 sem P0/P1 abertos e saem do foco das rodadas de teste.
- As 31 notas P3 restantes são lacunas de feature e alimentam a R26.
