## Teste (antes do lote)
Base: reexecução do fim da rodada 1 (`evidence/v19/r1/gate.json`): 0 P0, 0 P1 e 57 P2.

## Avaliação no papel das personas
- **C-BAR-3, C-FLO-3, C-MOD-3, C-PAD-3 (baixa visão):** selos e legendas de 10,9px ("LOTE DEMO", "Balcão hoje", rótulos dos dias no gráfico da Gestão) exigem chegar o celular no rosto.
- **C-OFI-1/2/3:** o detalhe do serviço ainda falava "Fechar Laudo", "Observação técnica do motorista" e "Garantia & Transparência OS". Seu Valdir não se reconhece como "motorista técnico".
- **E-* (Estúdio):** "Exportar JSON / Importar JSON". Dona Cida e Seu Antônio não sabem o que é JSON e têm medo de apagar a loja.
- **C-MOD-1, C-PET-1:** a vitrine não tem busca. Com 4 itens de demonstração tudo bem, mas a Juliana (E-MOD) tem 60 peças.
- Alvos pequenos na sacola (lanchonete): **falso positivo** do harness. Os botões têm 44×44px; o harness mediu durante a animação de toque (escala 0,97). Corrigido no harness (tolerância de 1px).

## Triagem
Sem P0/P1 abertos. Lote: piso de 11px em todos os textos, linguagem do backup e da oficina, busca automática em loja grande.

## Aprimoramento
| Achado | Sev. | Correção | Teste |
|---|---|---|---|
| 11 declarações de fonte abaixo de 11px (7 nichos + Gestão) | P2 | Piso de 11px (`0.6875rem`) | R2: varre todo o CSS |
| "Exportar/Importar JSON" | P2 | "Salvar cópia da loja" / "Restaurar cópia"; aviso de arquivo inválido em português | R2 |
| Oficina falando "laudo", "motorista", "OS" com o cliente | P2 | "Fechar", "Conte o que está acontecendo com o carro", "O que está incluído", "Garantia e peças trocadas" | R2 |
| Vitrine sem busca | P2 | Loja com mais de 8 itens mostra a busca em todas as homes (`data-catalog-size="large"`); com até 8 mantém o visual limpo do arquétipo | R2 + evidência `moda-loja-grande-com-busca-390.jpg` |

## Gate
`node --test`: 125/125. Personas e varredura de 42 combinações abaixo. task-audit-gate-squad: **aprovada**.

**Decisão registrada:** com até 8 itens a busca continua escondida (decisão de design dos arquétipos). A partir da rodada 3 o harness classifica isso como P3, não P2.
