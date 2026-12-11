# Redesenho do Diário: 5 abas e identidade em madeira

Aprovado pelo Felipe em 11/12/2026 ("Aprovo, siga"), com o pedido de rever a identidade visual: "bem puxado pra madeira", com texturas nas artes de fundo. Protótipo: https://claude.ai/artifact/GQTv5MBo95JobVxLkLeVun (privado).

## Por quê

O Felipe abre o app para 4 coisas: **registrar sessões, montar a cesta, visitar o catálogo e estudar conceitos**. O layout atual não é organizado em torno delas:

| Onde | Problema |
|---|---|
| Conta | Histórico, Paladar e Cesta ficam atrás de "Conta", a 2 toques e com um nome que não diz o que tem |
| Cabeçalho e abas | Ocupam cerca de 1/3 da tela em todas as abas, e as abas ficam no topo, longe do polegar |
| Estudo | Guia (13 tópicos, na Início), Escola (8 lições, no Paladar), Régua, Mapas e roda de sabores em 4 lugares |
| Páginas longas | Paladar com cerca de 6 telas, Início e Acervo com cerca de 4; a lista do Acervo começa depois de quase uma tela |
| Início | Mistura acender um charuto com estudo e clube |

Ele quer o app "mais intuitivo, convidativo, orgânico e dinâmico".

## Metas, não metas e antimetas

- **Metas:** cada uma das 4 atividades a 1 toque; a primeira tela muda com o que o Felipe fez; o estudo num lugar só, com progresso; visual de madeira, com textura, nos dois temas.
- **Não metas:** mudar a lógica da Cesta, do Sommelier, do clube ou da sincronização; SQL novo; conteúdo novo do Guia ou da Escola (só reorganizar).
- **Antimetas:** perder acesso a qualquer função de hoje; textura que atrapalhe a leitura (contraste abaixo de 4,5:1) ou trave a rolagem no celular; quebrar backups, chaves de localStorage, pontos ou selos de lido.

## Abordagens consideradas

- **A. Barra embaixo em 3 fases** (só navegação e enxugar): menos risco, mas sem a identidade nova nem a Início dinâmica.
- **B. Mínimo** (renomear Conta, cabeçalho menor): rápido, mas deixa o estudo espalhado e as páginas longas.
- **C. Redesenho completo** (escolhido pelo Felipe): estrutura por atividade, Início dinâmica, estudo unido e identidade em madeira. Mais caro; por isso sai em 5 versões, cada uma testável e publicável sozinha.

## Estrutura

Barra fixa embaixo, 5 abas de 64 px: **Hoje · Diário · Cesta · Catálogo · Aprender**. Cabeçalho de uma linha: "Diário", o nível e os pontos, e dois ícones de 44 px, Clube (coroa) e Perfil. O ponto de mensagem não lida passa para o ícone do Perfil. As telas com Voltar (sessão, Régua, Mapas, guia, ficha, degustação do clube) continuam sem a barra.

| Aba | Conteúdo | Vem de |
|---|---|---|
| Hoje | Herói (iniciar ou retomar), até 2 cartões dinâmicos, Fumando agora, missão, resumo do clube | Início |
| Diário | Partes Sessões (com Lado a lado), Acervo e Paladar | Conta › Histórico, Acervo, Conta › Paladar sem a Escola |
| Cesta | A Cesta do Tour como está, com Pedidos enviados e Sommelier | Conta › Cesta |
| Catálogo | O Catálogo de estudo, agora como aba | Acervo › Catálogo |
| Aprender | Progresso, "Continue de onde parou", 3 trilhas, ferramentas | Guia, Escola, Régua, Mapas, roda, jornada |

**Cartões dinâmicos da Hoje**, nesta prioridade, no máximo 2: pedido enviado ainda sem chegar ("Chegou?"); lição ou tópico não lido ligado à família de sabor mais marcada nas 3 últimas sessões; quanto falta para o próximo nível, quando faltam 15 pontos ou menos. Com a sessão aberta, o herói vira o cartão dela, como hoje.

**Trilhas do Aprender** (os 21 conteúdos, com as chaves e os pontos de hoje):

| Trilha | Conteúdos |
|---|---|
| Conhecer o charuto | Anatomia, Do campo ao charuto, Tripa longa e curta, Capas e cores, Vitolas e bitola, Regiões produtoras, Como avaliar a construção |
| A degustação | Corte, Acendimento, Ritmo e cinza, Degustação passo a passo, Paladar, Treinando o paladar, Tiragem travada, Quando parar, Ritual e atenção plena |
| Guardar e cuidar | Conservação, Umidor e climatização, Envelhecimento, Descanso e envelhecimento, Viagem e praia |

Guia e Escola repetem dois assuntos (Envelhecimento / Descanso e envelhecimento; Paladar / Treinando o paladar). Nesta versão eles ficam lado a lado na trilha, sem fundir o texto, para não mexer em pontos e selos; fundir fica para decisão do Felipe.

**Ferramentas:** Régua de bitola, Mapas do paladar, Roda de sabores (a roda da sessão aberta só para explorar, sem gravar) e Conservação (a ferramenta do tópico, como atalho).

## Identidade em madeira

- **Tema escuro (padrão):** fundo de nogueira escura `#1C110A` com veio orgânico (SVG `feTurbulence` com frequência esticada, `0.0035 0.11`, num `background-image` fixo, gerado uma vez); painéis de folheado com veio fino (gradientes repetidos de 2 px a cada 9 px, quase transparentes) e um filete interno de latão; o cartão principal de cada aba em cedro (`#7A4222` a `#4E2814`, como o forro de um umidor); detalhes e botão principal em latão `#C9A45C` com texto `#1C110A`; texto creme `#F4E7D2`, secundário `#C2AE94`.
- **Tema claro:** mesmo desenho em bordo e carvalho claros (fundo perto de `#F3E4CC`, veio quase imperceptível), texto `#2B1A10`, latão mais escuro para passar de 4,5:1.
- **Tipografia:** títulos em Fraunces (serifa, no lugar da Bricolage Grotesque); corpo em IBM Plex Sans e números em IBM Plex Mono, como hoje.
- **Filetes de latão** sob o cabeçalho e sobre a barra, como uma anilha.
- Sem emoji, sem imagens novas: as texturas são CSS e SVG dentro do `index.html`. As 5 ilustrações dos Mapas continuam.

## Restrições

Single-file PWA, sem build; nenhuma mudança de dados, SQL, backup ou clube; chaves de localStorage, pontos, selos de lido e conquistas iguais; 44 px; 360 e 390 px sem rolagem horizontal; os dois temas; contraste medido sobre a textura; Lei 9.294 como está hoje (Cesta do Tour com preço por decisão do Felipe); nada que ensine a tragar. `state.tab` ganha valores novos e os atalhos antigos (nível do cabeçalho, "Fazer backup", aviso da Início, "Ver tudo" do clube) passam a apontar para o lugar novo.

## Entregas

| Versão | O que muda | Publicável sozinha |
|---|---|---|
| 2.32.0 | Identidade em madeira nos dois temas, em todas as telas atuais | Sim |
| 2.33.0 | Barra inferior de 5 abas, cabeçalho de uma linha, Diário com 3 partes, Catálogo como aba | Sim |
| 2.34.0 | Hoje com cartões dinâmicos; Guia e Régua saem da Início | Sim |
| 2.35.0 | Aprender com progresso, trilhas e ferramentas; Escola sai do Paladar | Sim |
| 2.36.0 | Enxugar: lista do Acervo primeiro, resumo recolhível, painéis do Paladar recolhíveis | Sim |

Cada versão atualiza os testes de interface que dependem dela (o `ui-guia.js` confere a navegação da Conta; o `ui-inicio.js`, a Início) e o CLAUDE.md, e só vai para o ar com o OK do Felipe.

## Fica para o construtor

Os valores finais do tema claro e da textura (o que passar no contraste e rolar liso num celular médio); o desenho dos ícones da barra; a ordem dentro de cada trilha; o texto dos cartões dinâmicos, dizendo só o que foi medido.
