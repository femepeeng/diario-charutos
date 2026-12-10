# Mapas do paladar no Diário: desenho (2.27.0)

09/12/2026. Pedido do Felipe: levar ao Diário os Mapas que ele usa no Tour do Conhecimento, sem a Cesta de preços, numa tela só ("Tudo numa tela"), com as ilustrações da apresentação "Guia Definitivo do Charuto" que ele criou no Gemini Notebook ("desenhos recortados, com texto do app").

## Intenção

Olhar a variedade de charutos e ver duas coisas: **o que ainda falta explorar** e **do que ele mais gosta**. Hoje isso está espalhado (Paladar, Catálogo de estudo, Régua) e, no Tour, depende de outro app. Os Mapas juntam tudo numa tela do Diário, calculada no aparelho com o catálogo do app (1437 charutos) e as sessões do próprio usuário. Vale para qualquer usuário do app, com ou sem clube.

## Objetivos, não objetivos e antiobjetivos

- **Objetivos:** mapa de bitolas; barras por país, força e capa; o que falta explorar; preferências por valor; e, na mesma tela, o ranking, os sabores e a força esperada × sentida, os mesmos do Paladar.
- **Não objetivos:** preço, loja, link ou contato (Lei 9.294/1996, art. 3-A); a Cesta do Tour (é a tarefa seguinte, à parte); SQL, backup ou clube; casamento de nomes com erro de 1 letra (fica o casamento exato do Catálogo de estudo, ver Decisões).
- **Antiobjetivos** (seria fracasso mesmo funcionando):
  - afirmar preferência com 1 sessão: toda preferência mostra o n e só aparece com 2 ou mais sessões com nota;
  - Mapas e Paladar dizendo coisas diferentes sobre o mesmo dado;
  - texto técnico sem fonte (o texto dos slides fica de fora; ver Ilustrações);
  - inventar dado: país, força, capa ou bitola que não existe fica "sem dado" e é contado à parte.

## Abordagens consideradas

1. **Só o novo** (mapas, barras, falta e preferências; atalho para o Paladar no resto): menos código, nada em dobro.
2. **Tudo numa tela** (escolhida pelo Felipe): os Mapas trazem também ranking, sabores e força esperada × sentida. Para não haver duas versões da verdade, essas partes **reaproveitam as funções do Paladar** (`analyze()` e os mesmos desenhos), em vez de portar as contas do Tour.
- **Formatos:** a tabela do Tour (Robusto até 135 mm etc.) × a do app (`vitolaClass` e `REGUA_ZONAS_DEF`, 13 áreas). Escolha: a do app, para os Mapas, a Régua, o Catálogo e o Acervo darem o mesmo nome (minha escolha).
- **Ilustrações:** slides inteiros × só os desenhos recortados. Escolha do Felipe: só os desenhos, com o texto escrito pelo app.

## Dados

- **Catálogo:** `catalogItems()` (já resolve país, força de referência por `forcaRef`, capa por `catWrapper`, bitola `p` e formato `fmt`) passado por `estudoItens()` (já marca provado, nota média e Acervo/Estoque por nome normalizado). Não é preciso ler as posições cruas de `CAT_LINES`/`CAT_ITEMS`.
- **Provados:** sessões concluídas (`done()`), agrupadas por charuto pelo nome normalizado (ver Decisões, 2). Atributos de cada provado, nesta ordem: o item do catálogo com o mesmo nome normalizado; senão `cigarAttrs(charuto do Acervo)` (país pela origem ou pela marca, capa, formato pela bitola); senão só o nome (avulsa sem casamento: "sem dado" em tudo). A força das preferências é a **sentida** (`session.strength`); a nota é `rating` (sessão sem nota conta como provada, fora da média).
- **Estados de um charuto no mapa:**
  - *provado*: cor pela nota média (4 faixas: 8,5 ou mais; 7 a 8,4; 5 a 6,9; abaixo de 5) e uma cor neutra para "provado sem nota";
  - *no Estoque, sem sessão* (contorno): substitui o "comprado" do Tour;
  - *a explorar*: cinza.
  Legenda sempre visível. As cores seguem os tokens do app e funcionam no tema escuro e no claro (a escolha exata é do construtor, com a skill de visualização).

## A tela

`state.view='mapas'`, com Voltar, como o Catálogo de estudo e a Régua. Entradas: um botão no topo do Paladar ("Mapas do seu paladar") e outro no Acervo, junto ao do Catálogo. O Voltar devolve aba, sub-aba e rolagem.

Seções, nesta ordem:

1. **Abertura:** ilustração da arquitetura do charuto; "Você provou N dos 1437 charutos do catálogo" e as sessões com nota; aviso de amostra pequena com menos de 5 sessões com nota. Sem sessão concluída: os mapas aparecem só com o catálogo e o texto convida a registrar a primeira sessão.
2. **Bitolas:** dispersão comprimento (80 a 240 mm) × ring (26 a 70) sobre as 13 áreas da Régua, com os nomes delas. Um ponto por charuto com bitola: catálogo em cinza (pequeno), Estoque sem sessão com contorno, provados maiores com a cor da nota; figurado em losango. Medidas iguais ganham um deslocamento fixo pequeno. Os pontos não recebem toque; a área recebe. Como várias áreas têm menos de 44 px a 360 px, abaixo do mapa vai a lista equivalente de áreas (botões de 44 px, como os chips da mandala), cada uma com "N provados" ou "nunca provado". Ilustrações: anel e régua (o que é ring e comprimento) e parejos × figurados (o que o losango quer dizer).
3. **Países, Força e Capas:** uma barra por valor, com o total do catálogo e a parte provada (cor da nota média), a parte no Estoque (contorno) e o resto (cinza); texto "N charutos · M provados · nota X". Força: os 5 níveis em ordem, o catálogo pela força de referência e os provados pela força sentida; logo abaixo, a tabela "Força esperada × sentida" do Paladar. Capas: ilustração da escala tonal, com a nota do Quadro dos tamanhos ("tons aproximados; capa escura não quer dizer mais força"). Valores sem dado: uma linha "N charutos sem dado de país/força/capa ficam fora deste mapa".
4. **Formatos:** a mesma barra por formato (`vitolaClass`), com a ilustração da linha do tempo (só os charutos, sem as durações do slide).
5. **Toque numa área ou barra:** abre embaixo dela a lista daquele valor: os provados (nota e número de sessões), os do Estoque sem sessão e "N a explorar" com o botão "Ver no Catálogo", que abre o Catálogo de estudo já filtrado por aquele valor e por "Nunca provei". Toque de novo fecha. Uma lista aberta por vez (`state.mapas.sel`).
6. **O que falta explorar:** por País, Formato, Força e Capa, os valores sem nenhum provado, com "N no catálogo"; cada um abre o Catálogo de estudo filtrado (o mesmo "Ver no Catálogo"). Sem preço.
7. **Suas preferências:** por País, Formato, Força (sentida), Capa e Marca, a nota média por valor, só com 2 ou mais sessões com nota, com o n à vista; sem nenhum: "pouca amostra".
8. **Sabores:** os painéis "Sabores e sua nota" e "Famílias de sabor mais marcadas" do Paladar, pelas mesmas funções.
9. **Ranking e recompra:** o "Ranking por nota média" do Paladar e "Você recompraria" (charutos cuja resposta mais recente de Recompraria é Sim).

Para o item 2 da abordagem valer, os painéis do Paladar usados aqui (ranking, sabores, famílias, força esperada × sentida) saem do corpo de `paladarAnalysis` para funções próprias, chamadas pelas duas telas com o mesmo `analyze()`.

## Ilustrações

- Fonte: os slides 2 (arquitetura), 3 (escala tonal), 4 (parejos × figurados), 5 (anel e régua) e 14 (linha do tempo) da apresentação do Felipe no Gemini Notebook, imagens de 1376 × 768. Baixadas pela sessão do Chrome dele, com o OK dele.
- **Só o desenho:** recorte sem título, sem legenda, sem o texto do slide e sem a marca "Gemini Notebook". Ficam de fora textos que contrariam o app: "Oscuro, o ápice da força", "ataque de nicotina", a regra da anilha que cita os pulmões, e o slide do mapa da língua (fora do Guia de bolso de propósito). O slide 13 (terroir) é tabela de texto e não entra.
- Arquivos `img/mapas-*.webp` (pasta nova), largura até 720 px, alvo de até 60 KB cada; `loading="lazy"`, `alt` em português e tamanho reservado (sem pulo de layout). O fundo creme dos desenhos vai num cartão de canto arredondado, que funciona nos dois temas.
- O service worker já guarda em cache, ao primeiro uso, todo arquivo do próprio site: as imagens entram por aí, sem pré-cache e sem subir a versão do cache (são endereços novos). Sem internet e sem ter aberto os Mapas antes, aparece o `alt` no espaço reservado.

## Estado e regras

- `state.mapas={sel, de}` só na memória; nada no banco local, no backup ou no clube. Sem SQL.
- Funções puras no bloco novo `/* @pure:mapas */` (agregados por dimensão, falta, preferências, o SVG das bitolas), testadas em Node pelo `tests/mapas.test.js`, carregando base, curadoria e régua.
- Mobile-first (360 e 390 px, sem rolagem horizontal), alvos de 44 px, rótulos do SVG com pelo menos 10 px reais, temas claro e escuro, sem emoji como ícone.
- Desempenho: o mapa de bitolas tem uns 1300 pontos; o desenho é calculado uma vez por abertura da tela e por mudança de dados, não a cada toque (abrir e fechar uma lista troca só a lista).

## Testes

- **Node (`tests/mapas.test.js`):** agrupamento de sessões por charuto; atributos pela ordem catálogo → Acervo → só nome; regra de 2 sessões; força sentida nas preferências; "falta" contra o catálogo; contagem de "sem dado"; SVG sem NaN nem `undefined` e com rótulos de 10 px ou mais; nenhuma das saídas com "R$", "Pix", "loja" ou link.
- **Interface (`tests/ui-mapas.js`):** entrada pelo Paladar e pelo Acervo e o Voltar; seções na ordem; lista de áreas de 44 px; abrir e fechar a lista de um valor; "Ver no Catálogo" abrindo o Catálogo filtrado; ilustrações com `alt` e tamanho; os painéis do Paladar iguais nas duas telas; 360 px sem rolagem horizontal; sem gravar nada.

## Decisões do construtor (minhas, depois da leitura de um revisor)

1. **Ranking, sabores, famílias e força esperada × sentida** vêm de `analyze()` sem filtro próprio: só sessões com nota, como no Paladar, e com o mesmo limiar (abaixo de 3 sessões com nota, a mesma mensagem do Paladar no lugar dessas seções). O aviso "amostra pequena" (menos de 5 sessões com nota) vale para a abertura e as preferências.
2. **Provados:** agrupados pelo nome normalizado (o do charuto do Acervo quando a sessão tem `cigarId`, senão o `cigarName`), a mesma chave do `estudoItens`, para o "provado" dos Mapas bater com o "Já provei" do Catálogo de estudo.
3. **"Você provou N dos 1437"** conta os itens do catálogo marcados como provados pelo `estudoItens`; os provados que não casam com o catálogo aparecem à parte ("e mais K fora do catálogo").
4. **Atributos de um provado:** o item do catálogo com o mesmo nome normalizado, desde que o nome seja único no catálogo (nome repetido não vale, como no ícone do Acervo); senão `cigarAttrs` (marca pelo `matchLine`) e a bitola por `parseVitola(c.vitola)`; senão só o nome. Provado fora do catálogo com bitola vira ponto no mapa e entra nas barras pelos atributos dele.
5. **Barras:** a unidade é o charuto (itens do catálogo mais provados fora dele); cada um conta uma vez, com prioridade provado > Estoque sem sessão > a explorar. A nota da barra é a média das sessões com nota daquele valor.
6. **Força:** os provados entram pela força sentida (média das sessões, arredondada); os demais pela `forcaRef` (fabricante ou crítica, senão varejo), como no Catálogo de estudo. A legenda diz isso: "Provados pela força que você sentiu; os demais pela força de referência".
7. **Mapa de bitolas:** reaproveita o desenho do mapa da Régua (`reguaMapaSvg` e `REGUA_MAPA`: as 13 áreas e os rótulos, já testados com 10 px ou mais), com uma camada de pontos por cima; o marcador da medida da Régua não aparece. Ponto fora de 80 a 240 mm ou 26 a 70 não é desenhado e entra na nota "N fora da escala do mapa". A contagem da lista de áreas é pela área que contém (comprimento, ring); figurado conta na área da medida dele (o losango é só visual). Deslocamento dos pontos repetidos: fixo pelo índice, `dx = (k·37 mod 7) − 3` e `dy = ((k·53 mod 7) − 3)·0,6` (em px do SVG).
8. **Formatos:** a barra usa o `fmt` do item (pela bitola, senão pelo nome); charuto sem formato conta em "sem dado". Um charuto com formato só pelo nome entra na barra, mas não no mapa (não tem bitola).
9. **Preferências:** marca do item do catálogo ou do `cigarAttrs`; "sem dado" fica de fora; ordem pela nota média e, no empate, pelo n; até 5 por dimensão, com "e mais N".
10. **Você recompraria:** por charuto agrupado, a sessão mais recente com Recompraria respondido (`endedAt`, senão `createdAt`) diz Sim. Os que estão no Estoque entram, com a marca "no Estoque". Função pura no `@pure:mapas`.
11. **Ver no Catálogo:** substitui os filtros e a busca do Catálogo de estudo por `{<dimensão>: [valor], degust: ['nunca']}` (país → `pais`, força → `forca` como texto de '1' a '5', capa → `capa`, formato e área do mapa → `formato`, com o nome da área, que é o nome do `vitolaClass`); a ordem fica. O Voltar do Catálogo traz de volta aos Mapas, na mesma rolagem (`estudo.mapasVolta`, como o `reguaVolta`). "Sem dado" não tem botão.
12. **Entradas:** no Paladar, o botão fica no topo; no Acervo, logo abaixo do botão do Catálogo, também com o Acervo vazio. O Voltar usa `state.mapas.de` (`tab`, `contaSec`, `acvFilter`, rolagem).
13. **Vazio:** sem sessão, os mapas mostram só catálogo e Estoque, "O que falta" vale inteiro, as preferências dizem "pouca amostra" e ranking e sabores trazem a mensagem do Paladar. Sem Acervo, não há contorno; a legenda continua.
14. **Ilustrações:** quem constrói baixa e recorta, na sessão do Chrome do Felipe, com o OK que ele já deu. O aceite do recorte é visual (sem texto, sem marca), e o Felipe confere nas capturas antes do push.
15. **Testes Node:** o `tests/mapas.test.js` carrega os blocos base, curadoria (onde está o `catalogItems`), catálogo (`estudoItens`, `forcaRef`), régua e mapas. As funções do `@pure:mapas` recebem `(itens, cigars, sessions)`, sem `state`. Os painéis extraídos do Paladar dependem de `analyze()`, que lê o `state`, e são conferidos no `ui-mapas.js` (o mesmo HTML nas duas telas).
16. **Versão:** 2.27.0, com `APP_VERSION`/`APP_BUILD` e o `CLAUDE.md` atualizados.

## O que fica a cargo de quem constrói

Cores exatas, tamanhos e recortes finos das ilustrações, o texto das leituras (conservador, sem afirmação técnica sem fonte) e o layout das listas, dentro das regras acima.
