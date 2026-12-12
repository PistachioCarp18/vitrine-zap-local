# Estudo de mercado — concorrentes por nicho (VitrineZap Local)

**Data:** 2026-12-11. **Objetivo:** por nicho, listar 10 funcionalidades que concorrentes relevantes têm, que o VitrineZap **não tem hoje** e que gerariam eficiência para o lojista. Para cada uma: quem tem, que ganho traz, como faríamos no modelo Zero-API (sem servidor) e quais APIs grátis ajudam.

## Como ler

- **Fonte dos concorrentes:** páginas oficiais, lojas de apps, Capterra/G2 e comparativos de 2026. Boa parte é material de venda do próprio fornecedor: confirma que o recurso existe, não que funciona bem. Links ao fim de cada nicho.
- **"Não existe no sistema":** conferido no código em 2026-12-11 (`app.js`, `src/admin/*`, `src/mechanics/*`). Coisas que já temos foram excluídas, como esgotado no cardápio, frete por km, cupons, adicionais, provador cm, comissões, lembrete da véspera, histórico por placa, cartões do dia e recompra de ração.
- **Viabilidade:**
  - ✅ dá para fazer 100% no navegador do lojista e no WhatsApp;
  - ⚠️ dá parcialmente, com uma ressalva explicada;
  - ❌ precisa de servidor ou de API paga.
- **Esforço:** P = até 1 dia; M = 2 a 4 dias; G = 1 semana ou mais.
- **APIs:** "Catálogo 500" é `catalogo_500_apis_gratuitas_sem_chave.pdf`, do seu cofre em `40-Fontes/`. Todas as citadas são grátis e sem chave.

### Limite estrutural (vale para todos os nichos)

O VitrineZap não tem servidor. A vitrine do cliente e a Gestão do lojista não conversam em tempo real; o elo entre os dois é a mensagem de WhatsApp. Por isso, recursos que dependem de o cliente ver algo atualizado na hora são ⚠️ ou ❌ aqui. Entram nessa conta rastreio do motoboy, portal do cliente, fila de espera visível ao cliente e confirmação automática de Pix. Todos os concorrentes que têm esses recursos usam servidor. Nos casos possíveis, proponho a versão "lojista dispara, cliente recebe no WhatsApp".

---

## 1. Lanchonete

Concorrentes analisados: Anota AI, Goomer, Cardápio Web, Saipos, SisFood.

| # | Funcionalidade | Quem tem | Ganho de eficiência | Como fazer no VitrineZap | APIs | Viab. | Esf. |
|---|---|---|---|---|---|---|---|
| 1 | **Cartão fidelidade / cashback** (ex.: 10 pedidos = 1 lanche) | Anota AI, Goomer | Recompra sem gastar com anúncio; a Goomer diz que a recompra triplica (dado do fornecedor) | Contar pedidos por telefone na Gestão (já existe `customersSummary`). Ao fechar o ciclo, o botão gera o cupom e abre o WhatsApp com ele | — | ✅ | M |
| 2 | **Taxa de entrega por bairro** (tabela bairro → taxa) | Anota AI ("por bairros, regiões ou raio") | Fim do "quanto é a entrega?" no chat; a taxa fica igual à que o lojista cobra de fato | Tabela no Estúdio; o checkout lê o bairro pelo CEP e aplica a taxa. O frete por km continua como alternativa | ViaCEP, BrasilAPI CEP v2 (Catálogo 500, nº 1–2) | ✅ | P |
| 3 | **Tempo estimado na resposta ao cliente** | Anota AI e iFood mostram o tempo de entrega | Menos "já saiu?"; fecha a lacuna G-LAN-ETA | A Gestão calcula o tempo pela fila (pedidos em preparo × tempo médio) e coloca "sai em ~35 min" na mensagem de status já existente. O cliente não vê ao vivo (limite estrutural) | — | ⚠️ | P |
| 4 | **Comanda de cozinha em impressora térmica 58/80 mm** em 1 toque | Anota AI e SisFood (impressão automática) | A cozinha para de ler o pedido no celular | CSS de impressão com largura de bobina; botão "Imprimir comanda" no card da fila. Não é automática: sem servidor, alguém precisa tocar no botão | — | ⚠️ | P |
| 5 | **Pedido de avaliação no Google** depois da entrega | Goomer (Reviews integrado ao cardápio) | Mais avaliações, melhor posição no Maps, sem trabalho manual | Ao marcar "Entregue", aparece o botão "Pedir avaliação": WhatsApp com o link de avaliação da loja, configurado uma vez no Estúdio | — | ✅ | P |
| 6 | **Pedido agendado** ("quero para as 20h") | iFood e Anota AI | Distribui o pico; recebe pedidos fora do horário | Ligar o `slot-picker`, que já existe, para a lanchonete, com janelas de 30 min; fora do horário, o pedido vira agendado | BrasilAPI Feriados (já integrada) | ✅ | P |
| 7 | **Pedido na mesa por QR Code** | Goomer (QR na mesa, tablet, totem) | O garçom não anota; menos erro de pedido | QR por mesa com `?mesa=7`; a mensagem do WhatsApp sai com "Mesa 7" e sem frete. Gerar a folha de QRs com o `qrcode.js`, que já existe | — | ✅ | P |
| 8 | **Respostas prontas** (cardápio, taxa, horário, Pix, endereço) | Anota AI e Goomer (robô de IA no WhatsApp) | O dono responde em 1 toque em vez de digitar | Na Gestão, uma "Biblioteca de respostas" gerada do catálogo e da configuração (copiar ou abrir no WhatsApp). Não é robô: o robô exige a API oficial do WhatsApp, que é paga | — | ⚠️ | P |
| 9 | **Mapa de horário de pico** (pedidos por hora × dia da semana) | Saipos (relatórios por período) | Escala de equipe e compra de insumos pelo movimento real | Mapa de calor no Painel a partir dos pedidos locais | — | ✅ | P |
| 10 | **Acerto de entregadores** (pedido → motoboy, total do dia por entregador) | Saipos e Delivery Direto | Fecha o caixa do motoboy sem caderno | Campo "entregador" no pedido e resumo por entregador no Caixa, no mesmo padrão das comissões da barbearia | — | ✅ | M |

Fontes: [Anota AI](https://anota.ai/) · [Anota AI: lucro](https://anota.ai/home/aumentar-lucro/) · [Anota AI: análise 2026](https://botaihub.com.br/ferramentas/anota-ai/) · [Goomer: soluções](https://goomer.com.br/blog/goomer-conheca-solucoes) · [Goomer: reviews](https://gironews.com/food-service/goomer-lanca-funcionalidade-de-reviews-integrada-ao-cardapio-digital/) · [Goomer: pagamento](https://gironews.com/food-service/goomer-aposta-em-pagamento-no-cardapio-digital-para-agilizar-operacoes/) · [SisFood: recursos](https://www.sisfood.com.br/recursos) · [Comparativo 2026](https://hackceleration.com/pt/labs/melhor/cardapio-digital-restaurante)

---

## 2. Padaria / confeitaria

Concorrentes analisados: Saipos, SisFood, Food Sistemas, Xpertus, Confe.it e SPVarejo.

| # | Funcionalidade | Quem tem | Ganho de eficiência | Como fazer no VitrineZap | APIs | Viab. | Esf. |
|---|---|---|---|---|---|---|---|
| 1 | **Ficha técnica com custo e margem** (ingredientes × rendimento; recalcula quando muda o preço do insumo) | Confe.it, Xpertus, Saipos (CMV) | Mostra quais produtos dão prejuízo e ajuda no preço de venda | Cadastro de insumos e receitas no Estúdio; margem exibida no item e no Painel | — | ✅ | M |
| 2 | **Lista de compras a partir das encomendas** (soma dos insumos do dia ou da semana) | Xpertus e Amy (ordem de produção) | Compra certa; sem faltar fermento na sexta | Junta a ficha técnica (item 1) com a Produção do Dia, que já existe → "Comprar: 12 kg de farinha…" | — | ✅ | M |
| 3 | **Pré-venda com lote limitado** (ex.: 30 panetones, encerra sozinha) | SPVarejo (pré-venda) | Produz só o que vendeu; sem sobra | Item com `limite` e `encerraEm`; a vitrine mostra "restam N" com base no que o lojista atualiza. Sem servidor, o contador não é ao vivo entre clientes | — | ⚠️ | M |
| 4 | **Produto por dia da semana** ("sonho só sábado", "pão de milho às terças") | Lacuna: nenhum fornecedor deixa isso explícito | Cardápio certo todo dia sem editar à mão | Campo `dias` no item; a vitrine esconde o item ou mostra "volta sábado" | — | ✅ | P |
| 5 | **Horário das fornadas** ("pão francês às 7h, 11h e 17h") | Xpertus (produção em fornadas) | O cliente vem na hora do pão quente; menos sobra fria | Agenda de fornadas no Estúdio; selo "próxima fornada 17h" na vitrine | — | ✅ | P |
| 6 | **Encomenda de bolo estruturada** (tema, massa, recheio, escrita, foto de referência) | SG Systems (encomendas com notas e prazos); TCCs de confeitaria | Fim do vai e vem no chat; a produção sai correta | Formulário guiado no item "Bolo personalizado". A foto vai pelo WhatsApp com Web Share (o `wa.me` não aceita anexo) | — | ✅ | M |
| 7 | **Etiqueta de validade, ingredientes e alergênicos** | Food Sistemas e ERPs de padaria; RDC 727/2022 (ANVISA) | Etiqueta pronta para a vitrine e para entrega; cumpre a norma | Folha de etiquetas com impressão em grade (padrão da folha de cartões) | Open Food Facts (já integrada) para taxonomia de alérgenos | ✅ | M |
| 8 | **Venda por peso** (300 g de rosca, 1,2 kg de torta) | Food Sistemas (balança) | Preço certo sem calculadora | Item `porKg` com seletor de gramas; a mensagem sai com peso e valor. Sem integração com balança, que exige hardware | — | ⚠️ | P |
| 9 | **Sobras e perdas do dia** → sugestão de produção para amanhã | Sebrae (PCP na panificação); Xpertus | Corta o desperdício, que costuma ser a maior perda da padaria | Ao fechar o dia: "sobrou quanto?"; a média de 4 semanas ajusta a sugestão da Produção do Dia | — | ✅ | M |
| 10 | **Clube ou assinatura** (cesta de café da manhã semanal) | Recorrência paga é comum em delivery artesanal (Mercado Pago descreve o modelo); não confirmei em fornecedor de padaria | Receita previsível; produção planejada | Pedido recorrente na Gestão: gera automaticamente o pedido da semana e o lembrete de Pix. A cobrança não é automática (Pix estático) | — | ⚠️ | M |

Fontes: [Saipos padaria](https://saipos.com/sistema/padaria) · [SisFood padaria](https://www.sisfood.com.br/segmentos/sistema-para-padaria) · [Food Sistemas](https://foodsistemas.com.br/segmentos/sistema-para-padaria/) · [Xpertus](https://xpertus.com.br/erp-para-padaria-confeitaria) · [Amy Automação](https://amyautomacao.com.br/sistema-para-padarias/) · [SPVarejo](https://spautomacao.com.br/funcionalidades/padarias/) · [Confe.it](https://confeit.vercel.app/) · [SG Systems](https://sgsystemsglobal.com/pt/guides/small-bakery-management-software/) · [Sebrae PCP](https://sebrae.com.br/Sebrae/Portal%20Sebrae/UFs/PE/Anexos/Planejamento%20e%20Controle%20da%20Produ%C3%A7%C3%A3o%20(PCP)%20na%20panifica%C3%A7%C3%A3o%204%20estrat%C3%A9gias%20inteligentes.pdf)

---

## 3. Petshop (banho e tosa)

Concorrentes analisados: SimplesVet, Doggi Suite, Groomsoft, 4Pets, Groomify, Koalendar.

| # | Funcionalidade | Quem tem | Ganho de eficiência | Como fazer no VitrineZap | APIs | Viab. | Esf. |
|---|---|---|---|---|---|---|---|
| 1 | **Pacote de banhos com saldo** (compra 4, debita a cada uso) | SimplesVet (Pacotes e Kits, em todos os planos) | Caixa antecipado; sem caderno de "quantos banhos faltam" | Venda de pacote na Gestão; o atendimento "Entregue" debita 1; o saldo aparece na agenda e na mensagem ao tutor | — | ✅ | M |
| 2 | **Banho recorrente** (a cada 7, 15 ou 30 dias, reagenda sozinho) | SimplesVet e Mercado Pago (assinatura de pacotes) | Agenda cheia previsível; fecha a lacuna G-PET-BANHO | Ao concluir, propõe o próximo horário com a mesma frequência e abre o WhatsApp para confirmar | — | ✅ | M |
| 3 | **Ficha do pet** (porte, pelagem, alergias, temperamento: "morde na pata", "medo de secador") | SimplesVet (ficha e CRM) | Atendimento seguro; o tosador novo já sabe como lidar | Ficha por pet ligada ao telefone do tutor, exibida no card da agenda | Dog CEO (já integrada) para raça e porte | ✅ | M |
| 4 | **Checklist de chegada** (pulgas, nós, feridas, unhas) com aceite do tutor | SimplesVet (checklist de banho e tosa) | Evita discussão sobre "meu cachorro saiu com ferida" | Adaptar o `inspection-checklist`, que já existe na oficina, para o pet; a foto vai via Web Share | — | ✅ | P |
| 5 | **Tempo por serviço e porte** bloqueando a agenda certa (tosa de golden ≠ banho de pinscher) | Doggi Suite (tempo por procedimento); Groomsoft (bloqueio) | Sem encaixe impossível; menos atraso | Duração por serviço × porte no `freeSlots`, que hoje usa duração fixa | — | ✅ | P |
| 6 | **Foto do pet pronto** para o tutor | Prática comum; Groomify | Encantamento e divulgação, porque o tutor repassa a foto | Botão "Enviar foto" com Web Share e arquivo, que abre o WhatsApp com a foto anexada | — | ✅ | P |
| 7 | **Táxi dog** (busca e entrega com rota e taxa) | Groomify (rotas); táxi dog é comum no mercado | Organiza as buscas da manhã; cobra o certo | Campo "buscar em casa" na agenda e rota do dia, reaproveitando OSRM e Waze, já integrados | OSRM `trip` (Catálogo 500, nº 3) | ✅ | M |
| 8 | **Carteira de vacinação + lembrete de reforço** | SimplesVet (só no plano clínica) | Venda recorrente de vacina e vermífugo; só faz sentido se o petshop vende vacina | Registro de dose e data na ficha; lista "reforço nos próximos 15 dias" no padrão da Recompra | — | ✅ | M |
| 9 | **Hotel / creche** (diárias, check-in e check-out, ocupação) | Koalendar (hotel de cães); Easy Pet Facility | Nova receita com a mesma estrutura | Módulo de reservas por intervalo de datas com limite de vagas | BrasilAPI Feriados (picos de demanda) | ✅ | G |
| 10 | **Aniversário do pet com cupom** | SimplesVet (CRM de fidelização) | Reativa o cliente com carinho, não com spam | Data de nascimento na ficha; alerta no Painel e mensagem pronta com cupom | — | ✅ | P |

Fontes: [SimplesVet: pacotes](https://simples.vet/funcionalidades/pacotes/) · [SimplesVet: vacinas](https://simples.vet/funcionalidades/vacinas/) · [SimplesVet: banho e tosa](https://simples.vet/blog/gestao/pet-shop-banho-e-tosa-ed-simplesvet-resolve/) · [SimplesVet: CRM](https://simples.vet/blog/fidelizacao/crm-para-pet-shop/) · [Doggi Suite](https://www.b2bstack.com.br/product/doggi-suite) · [Groomsoft](https://www.capterra.com.br/software/129785/groomsoft) · [Groomify](https://similarlabs.com/pt/p/groomify) · [Koalendar hotel](https://koalendar.com/pt-br/software-de-agendamento-para/hotel-de-caes) · [Mercado Pago pet](https://www.mercadopago.com.br/blog/sistema-gestao-pet-shop-agenda-banho-tosa)

---

## 4. Oficina mecânica

Concorrentes analisados: Onmotor, Ultracar, Oficina Integrada, OficinaTop, Una.

| # | Funcionalidade | Quem tem | Ganho de eficiência | Como fazer no VitrineZap | APIs | Viab. | Esf. |
|---|---|---|---|---|---|---|---|
| 1 | **Aprovação de orçamento por link** (cliente abre, vê os itens e toca "Aprovo") | OficinaTop (link no WhatsApp com assinatura digital); Onmotor | O carro não fica parado esperando "vou ver e te falo" | Link com o orçamento no hash (padrão do link de catálogo, já feito). "Aprovo" volta ao WhatsApp com um código que a Gestão reconhece e passa a OS para Aprovado | — | ✅ | M |
| 2 | **Orçamento com opções** (peça original × paralela; item obrigatório × recomendado) | Prática recomendada (UAI, "orçamento pelo WhatsApp do jeito certo") | O cliente aprova parcialmente em vez de recusar tudo | Itens marcados como opcionais; o cliente desmarca no link do item 1 | — | ✅ | M |
| 3 | **Fotos e vídeo da entrada do veículo** (avarias, painel, km) | Onmotor (checklist com fotos); OficinaTop | Protege contra "esse risco não estava aqui" | Câmera no `inspection-checklist`; fotos salvas no aparelho (IndexedDB) e enviadas por Web Share | — | ✅ | M |
| 4 | **Lembrete de revisão por km e tempo** (troca de óleo a cada 10 mil km ou 12 meses) | Ultracar (lembretes de revisão) | Traz o cliente de volta sem anúncio | Registrar o km na OS; a lista "revisão vencendo" estima o km atual por média de uso e abre o WhatsApp | — | ✅ | M |
| 5 | **Peças por OS com custo × venda** (margem por serviço) | Una (estoque por prateleira); Mercado Pago (OS e peças) | Mostra se o serviço deu lucro de verdade | Itens de peça com custo e venda na OS; margem no Caixa | — | ✅ | M |
| 6 | **Contas a receber e lembrete de pagamento** (fiado, parcelado) | OficinaTop (lembrete de pagamento por WhatsApp) | Menos calote esquecido | Status "a receber" com vencimento; lista no Painel com mensagem educada pronta | — | ✅ | P |
| 7 | **Termo de garantia impresso** com vencimento e controle de retorno | Prática comum; não confirmei em fornecedor nesta pesquisa | Diferencia retorno em garantia de serviço novo | PDF do termo por OS com data de fim; retorno dentro do prazo marcado na OS | — | ✅ | P |
| 8 | **Pós-venda 7 dias** ("como ficou o carro?") + avaliação no Google | Ultracar (app de pós-vendas no plano Master) | Fideliza e gera reputação | Lista automática 7 dias após a entrega, com mensagem e link de avaliação | — | ✅ | P |
| 9 | **Produtividade por mecânico** (OS, horas e comissão) | Ultracar e Onmotor (multiusuário) | Comissão justa sem planilha | Campo "mecânico" na OS; reaproveita `barberCommissions` | — | ✅ | P |
| 10 | **Status por etapa para o cliente** ("diagnóstico → peças → serviço → teste → pronto") | Oficina Integrada (área do cliente); Onmotor | Menos ligação de "como está meu carro?" | Já há mensagem por status; falta a linha do tempo com etapas e previsão na mensagem. Um portal ao vivo seria ❌ (servidor) | — | ⚠️ | P |

Fora da lista de propósito: consulta automática de dados pela placa (OficinaTop). Não há API grátis de placa no Brasil, e as que existem são pagas ou de legalidade duvidosa. Por isso, mantive o FIPE manual, que já existe.

Fontes: [Onmotor 3.0](https://www.canaldiesel.com.br/2026/08/onmotor-lanca-versao-30-de-seu-sistema.html) · [Ultracar](https://ultracar.com.br/) · [Ultracar: melhor sistema](https://ultracar.com.br/qual-o-melhor-sistema-para-oficina-mecanica/) · [OficinaTop (Capterra)](https://www.capterra.ca/software/1100048/OficinaTop) · [OficinaTop (GetApp)](https://www.getapp.com.au/software/2097685/oficinatop) · [Una](https://www.unasistemas.com.br/una-erp/sistema-oficinas-mecanicas/) · [Comparativo 2026](https://hackceleration.com/pt/labs/melhor/programa-para-oficina-mecanica) · [UAI: orçamento por WhatsApp](https://www.uai.com.br/?p=187657) · [Mercado Pago oficina](https://www.mercadopago.com.br/blog/sistema-gestao-oficinas-mecanicas-ordens-pecas)

---

## 5. Barbearia

Concorrentes analisados: Trinks, AppBarber, Booksy, Avec, BestBarbers.

| # | Funcionalidade | Quem tem | Ganho de eficiência | Como fazer no VitrineZap | APIs | Viab. | Esf. |
|---|---|---|---|---|---|---|---|
| 1 | **Clube de assinatura** (cortes ilimitados ou N por mês, por valor fixo) | Trinks (Clube de Assinaturas) | Receita recorrente; preenche dias fracos | Plano por cliente com uso do mês; a agenda mostra "assinante: 2 de 4"; lembrete de renovação via Pix | — | ⚠️ (cobrança manual) | M |
| 2 | **Fila de quem chegou sem hora** | Trinks (fila de espera) | Encaixa o avulso sem bagunça no balcão | Fila na Agenda do Dia: nome e serviço, sugere o primeiro barbeiro livre (`freeSlots`). Só o balcão vê, não o cliente | — | ⚠️ | P |
| 3 | **Confirmação de presença** (cliente confirma ou cancela; a agenda marca) | Trinks (link de confirmação no WhatsApp) | Libera o horário de quem não vem | O lembrete da véspera já existe; falta o status "Confirmado" e o botão "Respondeu SIM/NÃO" que libera o horário | — | ✅ | P |
| 4 | **Pacote de cortes** (5 cortes, paga 4) com saldo | AppBarber (gestão de pacotes) | Caixa antecipado e fidelidade | O mesmo motor do pacote de banho do petshop | — | ✅ | M |
| 5 | **Fidelidade** (10º corte grátis) | AppBarber (programa de fidelidade) | Volta garantida | Contagem por telefone (o mesmo motor da lanchonete) | — | ✅ | P |
| 6 | **Pesquisa de satisfação** pós-atendimento (nota por barbeiro) | AppBarber (pesquisa de satisfação) | Mostra qual barbeiro segura o cliente | Mensagem pós-atendimento com nota 1–5; a resposta é registrada na Gestão com 1 toque | — | ⚠️ (registro manual) | P |
| 7 | **Remarcar com o mesmo barbeiro** em 1 toque | Trinks (app do cliente com histórico) | Fecha a lacuna G-BAR-REPETIR; menos atrito | Link `?barbeiro=X&servico=Y` na mensagem pós-corte, com sugestão "daqui a 3 semanas" | — | ✅ | P |
| 8 | **Link de agenda para a bio do Instagram** com barbeiro pré-selecionado | Booksy ("Agendar Agora" no Instagram) | Agenda chega de onde o cliente já está | Gerador de link por barbeiro e serviço no Estúdio, com QR para o balcão | — | ✅ | P |
| 9 | **Venda de produtos no atendimento** (pomada, óleo) com estoque | AppBarber e Booksy (estoque) | Ticket médio maior | Itens "produto" adicionados ao atendimento; baixa no estoque (motor de estoque da moda) | — | ✅ | M |
| 10 | **Sinal Pix nos horários de pico** e alerta de cliente faltoso | Booksy (diz que reduz faltas em 25%; dado do fornecedor) | Menos falta no sábado | Reaproveitar o `deposit-pix`, que já existe, só para os horários marcados como pico; alerta "faltou 2×" na agenda | — | ✅ | P |

Fontes: [Trinks barbearias](https://negocios.trinks.com/negocios/barbearias/) · [Trinks: rotinas de mensagem](https://negocios.trinks.com/solucoes/comunicacao-para-ir-alem/) · [Trinks: planos](https://negocios.trinks.com/planos/) · [AppBarber PRO (App Store)](https://apps.apple.com/app/id1602535418) · [Booksy: recursos](https://biz.booksy.com/pt-br/recursos) · [Comparativo Trinks × AppBarber](https://blog.zapcorte.com.br/trinks-ou-appbarber) · [Comparativo 2026](https://hackceleration.com/pt/labs/melhor/sistema-para-barbearia)

---

## 6. Moda

Concorrentes analisados: Nuvemshop, Kyte, Fosfo Pedidos e catálogos de WhatsApp.

| # | Funcionalidade | Quem tem | Ganho de eficiência | Como fazer no VitrineZap | APIs | Viab. | Esf. |
|---|---|---|---|---|---|---|---|
| 1 | **"Avise-me quando voltar"** por tamanho e cor | Catálogos de moda ("entre na lista de espera") | Venda garantida na reposição | O cliente toca "Avise-me" e manda o pedido de aviso pelo WhatsApp; a Gestão guarda a lista por SKU. Na reposição, mostra "3 clientes esperando o M" com as mensagens prontas | — | ✅ | M |
| 2 | **Sacola com reserva por tempo** (peça segura por 1 h) | Fosfo e catálogos de WhatsApp | Menos "vendi para outra pessoa enquanto você pensava" | O pedido entra como "Reservado até 15h30"; a Gestão desconta do estoque e devolve se vencer | — | ✅ | P |
| 3 | **Condicional / malinha** (peças para provar em casa com prazo) | Prática muito comum no varejo de moda brasileiro (Tray descreve o modelo consignado); não confirmei em app | Vende para quem não vai à loja; controla o que saiu | Status "Na malinha" com prazo; no retorno, marca o que ficou (vira venda) e o que voltou (volta ao estoque) | — | ✅ | M |
| 4 | **PDV de balcão offline** (venda presencial com baixa de estoque) | Kyte (funciona sem internet) | Um estoque só para a loja física e o WhatsApp | Tela "Venda no balcão" na Gestão: escolhe a peça e o tamanho, registra no Caixa. Já funciona offline (PWA) | — | ✅ | M |
| 5 | **Troca e devolução com prazo** (7 dias online, CDC art. 49) | Shopify (janela de devolução); Cielo e Omie (política) | Sem discussão de prazo; estoque correto | Botão "Troca" no pedido entregue: mostra o prazo e devolve a peça ao estoque | — | ✅ | P |
| 6 | **Etiqueta com QR por peça** (abre o produto, ou registra a venda no balcão) | Kyte (PDV e estoque); padrão de varejo | Cadastro e venda rápidos no balcão | Folha de etiquetas com o `qrcode.js`, que já existe, e o link de produto feito na r28 | — | ✅ | P |
| 7 | **Listas segmentadas por tamanho ou estilo** ("chegou plus size") | Blogs de WhatsApp para moda (listas de transmissão) | Mensagem certa para quem compra aquele tamanho; menos bloqueio | Na Gestão: filtrar clientes pelo tamanho comprado e gerar a lista com a mensagem | — | ✅ | P |
| 8 | **Feed de catálogo para Instagram e Facebook** (CSV do Commerce Manager) | Nuvemshop (Instagram Shopping, TikTok Shop) | Produto marcado nas fotos sem recadastrar | Exportar o CSV no formato da Meta a partir do catálogo. A sincronização automática é ❌; o envio manual do arquivo é ✅ | — | ⚠️ | P |
| 9 | **Compre o look** (conjunto com desconto) | Plataformas de e-commerce de moda | Ticket médio maior | Item "look" que agrupa SKUs, com preço de conjunto e grade por peça | — | ✅ | M |
| 10 | **Selo "últimas peças"** na vitrine | Padrão de e-commerce de moda | Urgência real; gira o estoque parado | O alerta de estoque baixo já existe na Gestão; levar o selo para a vitrine (vai no link de catálogo) | — | ✅ | P |

Fontes: [Nuvemshop moda](https://www.nuvemshop.com.br/vender/roupas) · [Nuvemshop WhatsApp](https://www.nuvemshop.com.br/canais/whatsapp) · [Kyte (App Store)](https://apps.apple.com/BR/app/id1345983058) · [Fosfo Pedidos](https://loja.fosfo.com.br/) · [Catálogo com lista de espera](https://tudoetalstore.github.io/) · [Tray: consignado](https://tray.com.br/escola/venda-consignada/) · [Shopify: devolução](https://www.shopify.com/br/blog/politica-de-devolucao) · [Fisga: WhatsApp para moda](https://fisga.net/aprenda/whatsapp-ia-loja-de-roupa-guia-completo)

---

## 7. Floricultura

Concorrentes analisados: Floranext, BloomNation, Florwise, Pedido Certinho, FloraPDV, Flower Commerce.

| # | Funcionalidade | Quem tem | Ganho de eficiência | Como fazer no VitrineZap | APIs | Viab. | Esf. |
|---|---|---|---|---|---|---|---|
| 1 | **Foto do buquê pronto** antes de sair (obrigatória) e envio ao cliente | Florwise; Pedido Certinho (exige a foto antes de "pronto") | Controle de qualidade e encantamento; evita "não era isso" | O status "Saiu p/ entrega" pede a foto; Web Share envia ao cliente no WhatsApp | — | ✅ | P |
| 2 | **Comprovante de entrega** (foto no local, GPS, nome de quem recebeu) em PDF | Pedido Certinho | Encerra disputa de "não chegou" | Na tela de entrega: foto, Geolocation e nome → PDF com a marca da loja (o motor de impressão já existe) | — | ✅ | M |
| 3 | **Lembrete de datas do cliente** (aniversário da esposa, 5 dias antes, com sugestão de buquê) | FloraPDV; Secretária Digital | Venda recorrente garantida, a maior alavanca da floricultura | Guardar a data e a ocasião do pedido (o cartão já tem a ocasião); lista "datas nos próximos 7 dias" com mensagem e link do produto sugerido | — | ✅ | M |
| 4 | **Assinatura de flores** (semanal ou quinzenal para casa ou escritório) | Flower Commerce; Mente Digital | Receita fixa; compra de flor previsível | Pedido recorrente que gera a entrega da semana no quadro de Entregas | — | ⚠️ (cobrança manual) | M |
| 5 | **Rota otimizada das entregas** (ordem das paradas, não só a lista) | Floranext (cria a rota no mapa) e BloomNation (routing) | Menos km e menos atraso no Dia das Mães | OSRM `trip` ordena as paradas; abre no Google Maps com waypoints (a impressão da rota já existe) | OSRM (Catálogo 500, nº 3), Nominatim (nº 4) | ✅ | M |
| 6 | **Taxa por zona e horário especial** (urgente em 2 h, hora marcada, madrugada) | Floranext (taxas de entrega configuráveis) | Cobra o custo real das entregas difíceis | Tabela zona × janela com acréscimo; aparece no checkout | ViaCEP | ✅ | P |
| 7 | **Limite de pedidos por janela** em datas fortes | Inferência a partir das datas fortes; não vi explícito nos fornecedores | Não vende o que não consegue entregar | Capacidade por janela; a vitrine mostra "lotado" com base na configuração. O contador ao vivo é ❌ | — | ⚠️ | P |
| 8 | **Orçamento de eventos e casamento** (proposta com itens, fotos e sinal) | Floranext (propostas de casamento) | Ticket alto organizado; sem planilha | Reaproveitar o orçamento por link da oficina (item 1), com itens de decoração e sinal Pix | — | ✅ | M |
| 9 | **Escolha do estilo do cartão** (fonte e modelo) | Floranext (os usuários pedem fontes) | Cartão mais bonito; percepção de valor | 3 a 4 modelos tipográficos na folha de cartões, que já existe | Fontes locais (já no SW) | ✅ | P |
| 10 | **Rede de parceiras** (pedido para outra cidade repassado a uma floricultura parceira) | Flower Shop Network e BloomNet (wire orders) | Não perde a venda de "entregar em Curitiba" | Cadastro de parceiras por cidade; "Repassar" abre o WhatsApp da parceira com o pedido formatado e o valor de repasse | IBGE Localidades (Catálogo 500, nº 23) | ✅ | M |

Fontes: [Florwise](https://florwise.com.br/) · [Pedido Certinho](https://pedidocertinho.com.br/floricultura) · [FloraPDV](https://florapdv.com.br/) · [Secretária Digital](https://guardachuva.digital/para/floriculturas) · [Flower Commerce](https://solutions.flowermarket.com.br/flower-market-commerce) · [Floranext × BloomNation (Capterra)](https://www.capterra.com/compare/122876-133811/Floranext-vs-BloomNation) · [Floranext: avaliações](https://www.capterra.com/p/122876/Floranext/reviews/) · [Crozdesk Floranext](https://crozdesk.com/sales/point-of-sale-pos-software/floranext) · [Guia de software para floricultura](https://www.guideflow.com/blog/florist-software)

---

## Engenharia reversa: como estudar um concorrente sem violar nada

Quando a página do fornecedor não diz como o recurso funciona:

1. **Use como cliente.** Muitos têm demonstração ou cardápio público (Goomer, Anota AI, Trinks). Faça um pedido de teste e grave a tela de cada passo: o que o cliente vê, quantos toques leva, que mensagem chega no WhatsApp.
2. **Leia a vitrine pública com o DevTools.** Na aba Rede, veja o formato dos dados que a página pública carrega. Isso mostra o modelo de dados (por exemplo, como guardam adicionais e janelas), não o código.
3. **Leia as avaliações negativas** (Capterra, G2, App Store, Reclame Aqui). Mostram onde o recurso falha; é por ali que nosso jeito pode ser melhor. Exemplo: usuários do Floranext pedem para ver a rota depois de criada.
4. **Limites:** não usar login de terceiros, não chamar APIs privadas fora da página pública, não copiar código, textos ou marca. Estudamos o comportamento e reimplementamos do nosso jeito.

## APIs grátis do seu catálogo que entram neste plano

| API (Catálogo 500) | Uso proposto | Já integrada? |
|---|---|---|
| ViaCEP / BrasilAPI CEP v2 (nº 1–2) | Taxa por bairro e zona | sim (CEP) |
| OSRM (nº 3), endpoint `trip` | Rota otimizada (floricultura, táxi dog) | sim (`route`); `trip` é novo |
| OpenStreetMap / Nominatim (nº 4) | Endereço → coordenada para a rota | não |
| Open-Meteo (nº 5) | Aviso de chuva para entregas e o banho do dia | sim |
| IBGE Localidades (nº 23) | Cidades da rede de parceiras | não |
| BrasilAPI Feriados | Pedido agendado e picos de demanda | sim |
| Open Food Facts | Alérgenos na etiqueta da padaria | sim |
| Dog CEO | Porte da raça na ficha do pet | sim |

Nenhum item exige API paga. Os que exigiriam ficaram de fora ou foram marcados ❌: robô oficial do WhatsApp, confirmação automática de Pix e consulta por placa.

## Prioridade sugerida (impacto × esforço)

Recursos que servem a vários nichos com o mesmo motor rendem mais:

1. **Motor de pacotes e fidelidade:** pacote de banho, pacote de cortes, cartão fidelidade da lanchonete e da barbearia. Um motor, 4 recursos.
2. **Orçamento por link com aprovação:** oficina, eventos da floricultura, bolos da padaria.
3. **Foto via Web Share:** buquê pronto, pet pronto, entrada do veículo, comprovante de entrega.
4. **Lembretes de recorrência:** datas do cliente (floricultura), revisão por km (oficina), banho recorrente (pet), vacina.
5. **Taxa por bairro e zona:** lanchonete e floricultura.
6. **Pós-venda e avaliação no Google:** todos os nichos, esforço P.

Recomendação: começar por 3 itens (motor de pacotes e fidelidade, orçamento por link e foto via Web Share) e validar cada um com você olhando a tela, antes de seguir.
