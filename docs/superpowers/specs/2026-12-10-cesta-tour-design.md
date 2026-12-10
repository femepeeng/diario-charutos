# Cesta do Tour no Diário (2.29.0): desenho curto

## Intenção

Na aba Conta › Cesta, o Felipe quer a cesta do Tour do Conhecimento no lugar da montagem por afinidade. É a cesta com a maior variedade de país, formato, força, capa e marca que cabe num valor, com preço, loja e pagamento. Ela deve conhecer o diário: o que ele já provou e o que tem em Estoque.

Isso foi decisão do Felipe em 10/12/2026 (caminho B): preço e loja entram no Diário, que é público. Se o app for comercializado, volta a Cesta anterior.

## Objetivos

- A tela da Cesta faz o que a do Tour faz: quantidade, valor máximo, loja (C2Go, as 4 lojas on-line ou "Todas"), pagamento (Pix ou Cartão), origem (Cubanos, Fora de Cuba, Nacionais) e filtros (ring, país, formato, força, capa, marca). Mostra até 10 cestas sugeridas, com Trocar, total, pontos e o resumo da variedade.
- **Ligação com o diário:**
  - Os charutos provados (sessões encerradas) e os que estão em Estoque saem da sugestão.
  - Os mesmos charutos contam como já conhecidos: um valor novo vale 1,5 ponto, e um já conhecido vale 1.
  - As compras da aba Cestas da planilha continuam valendo.
- **Pedido:**
  - Na C2Go, o texto do WhatsApp segue o formato do Tour, com "Pagamento:".
  - Nas outras lojas, a lista sai com "ver no site".
  - Enviar grava em "Pedidos enviados", e daí seguem "Chegou" e "Guardar no estoque", como hoje. A compra vira Estoque; provada, vira Histórico.
- **Volta fácil:** a constante `CESTA_MODO` (`'tour'` ou `'classica'`). Com `'classica'`, a Cesta da 2.27.0 volta inteira. O código antigo e os testes dele ficam.

## Não objetivos

- Os Mapas do Tour: o Diário já tem os dele, desde a 2.27.0.
- O botão "Atualizar com a planilha…" do Tour.
- O cartão "Cesta do Tour" que leria a chave `diario-caixa-tour`. Com o Tour dentro do Diário, ele perde a razão de existir.

## Antiobjetivos

- Mudar o cálculo do Tour. O motor é o mesmo arquivo, para os dois apps darem a mesma cesta.
- Gravar preço no IndexedDB, no backup ou no clube. O preço só aparece na tela e no texto do pedido.

## Restrições

- **Repositório público:** os preços e os endereços das lojas ficam públicos no GitHub, como já estão no repositório do Tour. A regra de conteúdo do CLAUDE.md ganha essa exceção, com a data e a condição de reverter.
- **Coleta das lojas:** segue o robots.txt, uma vez por mês, como no Tour.
- **Sem SQL.** Mobile-first: 360 px sem rolagem horizontal, alvos de 44 px, temas claro e escuro.

## Abordagens consideradas

| | Como | Escolha |
|---|---|---|
| 1 | `tour.js` e `tour-dados.js` como arquivos à parte no repositório do Diário, carregados só ao abrir a Cesta | menos peso, mas dois arquivos novos no cache |
| 2 | Motor e dados colados no `index.html` | **escolhida pelo Felipe** (10/12/2026): um arquivo só, como o resto do app; custa uns 480 KB a mais e a mudança mensal cai no `index.html` |
| 3 | O app do Tour embutido na aba | visual do Tour, sem ligação com Pedidos enviados e Estoque |

## O que foi decidido

- **Dentro do `index.html`, em dois `<script>` próprios:**
  - `<script id="tour-motor">` guarda uma cópia sem mudança do `tour.js` do Tour.
  - `<script id="tour-dados">` guarda o `dados.js`.
  - Na execução entrou um terceiro, `<script id="tour-mapas">`, com o `mapas.js` do Tour: o `provados`, o `pedidoTexto` e o `capaChave` são reaproveitados dele.
  - O motor usa JavaScript moderno (`??`, `...`). Por estar num `<script>` separado, um navegador antigo perde só a Cesta, e o resto do app segue. Sem `window.Tour`, a Cesta diz que o navegador não roda a sugestão.
- **Atualização mensal:**
  - O `gera-dados.js` do Tour troca o conteúdo dos dois `<script>` no `index.html` do Diário, sem mexer no resto.
  - Ele confere que os marcadores existem, uma vez cada; senão, para com erro.
  - A tarefa `tour-precos-mensal` passa a comitar também no Diário. O push continua só com o OK.
- **Service worker:** sem mudança. A página já vem da rede primeiro e funciona sem internet pelo cache.
- **Adaptador puro** (`@pure:cestatour`): `cestaTourProv(cigars, sessions)` devolve os conhecidos no formato `hist` do Tour (`{nome, chave, pais, formato, forca, capa, marca}`). A capa, a força e o país vêm do charuto do Acervo e, no que faltar, do catálogo pelo nome.
- **Estado:** campos e escolhas em `localStorage diario-cesta-tour` (quantidade, valor, loja, pagamento, origem, filtros). Fica só no aparelho, como a `diario-cesta`. As cestas sugeridas ficam só na memória.
- **Aviso de preço velho:** com mais de 45 dias, aparece "preços de DD/MM", como no Tour.

## Fica para quem constrói

O layout fino dos cartões da cesta, no visual do Diário; o texto exato das mensagens; a divisão dos testes (Node para o adaptador e o texto do pedido, e um `ui-cesta-tour.js` no navegador).

## Aprovação

Desenho aprovado pelo Felipe em 10/12/2026, com a forma 2.
