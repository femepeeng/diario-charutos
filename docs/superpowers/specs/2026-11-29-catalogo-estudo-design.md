# Catálogo de estudo no Acervo (v2.19.0)

## Intenção

O Felipe pediu, em 29/11/2026, um botão "Catálogo" no Acervo, logo abaixo dos filtros Todos / Estoque / Arquivo. O botão abre uma tela própria do app, com Voltar, para o **estudo livre** de todo o portfólio: os 1.287 charutos de 105 marcas do catálogo da curadoria (2.17.0).

O que ele pediu:
- separar por país, força ("fortaleza"), raridade, bitola e outros filtros;
- localizar no cruzamento dos dados;
- tela "didática, mas rápida e dinâmica na localização na lista".

Na conversa, ele escolheu completar a força que falta com a escala de força de uma loja on-line, **com aviso** de que é uma referência de varejo ("Sim com aviso").

Hoje o catálogo só aparece em Conta › Cesta › Catálogo, como lista de sugestões de compra ordenada pelo paladar (`curate`). Lá não dá para filtrar por país, força, bitola ou capa, nem cruzar filtros.

## Objetivos

- **Achar rápido:** busca pelo nome, sem acento, e filtros que se combinam, com o número de charutos ao lado de cada opção, atualizado a cada toque.
- **Ensinar:** cada filtro tem uma explicação curta, e cada charuto abre uma ficha que diz o que ele é: formato pela bitola, duração típica, ring, capa, terroir do país, força com a fonte, raridade com o motivo e corte.
- **Honestidade sobre a fonte:** a força de fabricante ou crítica e a de varejo aparecem diferentes, na lista e na ficha. O que falta aparece como "sem referência", com contagem, nunca escondido nem inventado.

## Fora do escopo

- Preço, loja, link ou contato (Lei 9.294/1996, art. 3-A). O nome da loja não aparece no app; ela é chamada de "referência de varejo".
- **A Cesta continua igual.** A curadoria, a ordem do Catálogo da Cesta e a cesta montada seguem usando só a força de fabricante ou crítica. A de varejo serve só para o estudo.
- Comparar charutos do catálogo lado a lado.
- Fontes novas de dados além da escala da loja já lida (e das ~190 páginas que faltam ler, abaixo).
- Clube, Início, sessão e SQL.

## O que não pode acontecer

- Filtrar ficar lento: cada toque redesenha só a lista e as contagens, sem travar a 360 px num celular médio.
- A força de varejo parecer força de fabricante.
- Valor inventado: país, capa, força e bitola que faltam ficam vazios e contam como "sem referência".
- Mudar os ids dos itens do catálogo (`linha-índice`): a força de varejo entra sem reordenar nem inserir itens.
- Rolagem horizontal da página, alvos menores que 44 px, emoji como ícone.
- Texto que ensine a tragar.

## Restrições

As do `CLAUDE.md`:
- `index.html` único, ES5, `innerHTML`, `data-act`, `esc()`;
- funções puras num bloco `@pure:…` com teste em Node;
- testes de interface que não gravam nada;
- de 360 a 390 px, temas claro e escuro, alvos de 44 px;
- versão nova (2.19.0) com `APP_BUILD` conferido;
- push só com o OK do Felipe.

## Abordagens

| | Abordagem | Troca |
|---|---|---|
| **1** | **Tela própria com busca no topo e filtros numa folha de baixo, com contagens cruzadas (escolhida)** | Cabe a 360 px com 8 dimensões; a lista fica sempre à vista; a folha já existe no app ("Iniciar sessão") |
| 2 | Filtros sempre abertos, em linhas de chips roláveis | Um toque a menos para 1 ou 2 filtros, mas 8 dimensões viram uma parede de chips e empurram a lista para baixo |
| 3 | Ampliar o Catálogo da Cesta com filtros | Mistura sugestão de compra (ordem pelo paladar) com estudo, e fica na Conta, não no Acervo |

O Felipe falou do resultado e deixou o como comigo; a escolha da abordagem 1 é minha.

## Dados

### Força de varejo

- **Fonte:** a "Escala de Força" das páginas de produto da loja usada na 2.17.0, lidas em 28/11/2026. Das 973 páginas lidas, 947 trazem a escala.
  - Para os charutos que já estavam no catálogo antes da 2.17.0, faltam 189 páginas, que se leem com o mesmo leitor educado (1 página por segundo).
- **Guardar primeiro (escolha minha).** Os arquivos da 2.17.0 estão no scratchpad desta sessão e podem sumir. O primeiro passo da implementação é copiar o necessário para `C:\Users\femep\Documents\ClaudeDesing\dados-catalogo\`, fora do repositório público (os endereços da loja nunca vão para o GitHub):
  - a escala por grupo de produto (`escala.json`);
  - as 189 páginas que faltam (`faltam-escala.json`);
  - o vínculo de cada página com o id do catálogo.
- **Vínculo página → item (escolha minha):**
  - os 812 itens novos se ligam pela 3ª coluna do `novos.json` (o nome no site);
  - os já existentes que o cruzamento automático ligou, pelo id do `cruza.json`;
  - os já existentes que eu decidi à mão na 2.17.0 ("existe"), pelo id que essa decisão já apontava (o mesmo julgamento de "é o mesmo charuto"), escrito numa tabela explícita;
  - os que tinham mais de um candidato (como Sangre de Toro → afst-0 ou afst-1) ficam sem força de varejo.
- **Página que descreve outro charuto (escolha minha).** A escala dessas páginas não vale:
  - quando a bitola da mesma página foi recusada por incoerente na 2.17.0 (48 páginas): é o sinal de descrição copiada;
  - quando a descrição é idêntica à de um produto de outra marca.
  
  Descrição idêntica dentro da mesma marca vale, porque costuma ser o texto da marca ou da linha (Quai d'Orsay Nº 50 e Nº 52). A frase "A escala de força é de média a forte…" das páginas da Inca conta como "Médio a Forte".
- **Mapeamento para a escala do app (1 a 5):**

  | Escala da loja (com variações de grafia e acento) | Valor |
  |---|---|
  | Suave, Leve | 1 |
  | Suave a Médio, Leve a Médio, Médio a Leve | 2 |
  | Médio, Média | 3 |
  | Médio a Forte, Médio-Forte, Média - Forte | 4 |
  | Forte | 5 |
  | Texto ambíguo ("Suave/Médio/Forte") ou ausente | sem |

- **Onde fica:** separada da força de hoje (`CAT_ITEMS[x][2]` e `CAT_LINES[x][4]`), num dado próprio alinhado aos itens. O formato fica com quem implementar. Requisitos:
  - não mudar os ids;
  - continuar válido quando itens novos entram no fim de cada linha;
  - um teste confere o alinhamento com `CAT_ITEMS` e os valores de 1 a 5;
  - o item do mesmo charuto em dois anúncios (unidade e caixa) usa a escala da página lida; se duas páginas discordarem, fica vazio.
- **No `catalogItems`:** o item ganha `forcaVarejo` (1 a 5, ou null). O `strength` continua só de fabricante ou crítica.
  - O estudo usa a **força de referência**: `strength`, com fonte "fabricante ou crítica"; sem ele, `forcaVarejo`, com fonte "varejo"; sem os dois, "sem referência".
  - Com os dois valores, a ficha mostra os dois.

### Raridade (tirada do nome)

O catálogo não tem raridade. Ela sai do nome por uma lista fechada de termos (função pura, escolha minha).
- **Onde procurar:** só no rótulo da linha e no item, sem acento. A marca fica de fora, para que a marca "Reposado 96" não vire "safra".
- **Os 5 valores, na ordem de prioridade** (o primeiro que casa dá o valor; a ficha mostra todos os motivos que casaram):
  1. **Edição limitada ou especial:** "edição limitada", "edición limitada", "limited", "limitada", "ltda", "edição especial", "special edition";
  2. **Exclusivo:** "lcdh", "exclusivo", "exclusiva";
  3. **Comemorativo:** "aniversário", "aniversario", "anniversary", "year of", "ano do", "ano da", "comemorativa", "comemorativo";
  4. **Safra e envelhecimento:** "cosecha", "añejado(s)", "reposado", "vintage" seguido de um ano de 1990 em diante. O "Vintage 1960" da Rare Pink é nome de série, não safra;
  5. **Linha regular:** o resto.
- **O que fica de fora de propósito:** número de anos solto ("25 Anos", "18 Year"), que mistura aniversário e envelhecimento.
- **Na ficha:** mostra o motivo ("o nome diz Edição Limitada 2024") e avisa que a raridade vem do nome, não de tiragem conhecida.
- **No teste:** não há meta de contagem, só exemplos fixos de cada valor e dos casos de fora.

### Outras dimensões (todas já existem no catálogo)

| Dimensão | De onde vem | Observação |
|---|---|---|
| País | `country` | 398 sem referência |
| Origem | segmento: Cuba, fora de Cuba, Brasil | todos |
| Marca | `brand` (105) | lista com busca dentro da folha |
| Formato | `vitolaClass` pela bitola (Robusto, Toro, Churchill…) | 52 sem bitola |
| Ring (grossura) | faixas: fino (até 44), médio (45 a 51), grosso (52 a 55), muito grosso (56 ou mais) | as mesmas fronteiras do `ringEffect` da ficha (fina até 44, grossa a partir de 52) e do Gordo do `vitolaClass` (56) |
| Comprimento | faixas: curto (até 115 mm), médio (116 a 150), longo (151 ou mais) | |
| Forma | figurado ou parejo | todos |
| Capa | `wrapper` (maduro, cubana, connecticut…) | 861 sem referência |
| Força | força de referência, com a fonte | |
| Raridade | regra do nome | |
| Acervo | em estoque, no Acervo (com qualquer status) ou fora do Acervo | do diário |
| Degustação | já provei ou nunca provei | do diário. São duas dimensões, e não uma: "o que tenho e nunca provei" é Acervo "em estoque" e Degustação "nunca provei" |

## Interface

### Entrada no Acervo

Logo abaixo das abas Todos / Estoque / Arquivo fica um botão largo: "Catálogo · estude 1.287 charutos" (44 px ou mais), com ícone e uma linha de apoio ("filtre por país, força, bitola e mais").
- Aparece também com o Acervo vazio, no topo, onde as abas estariam.
- No Catálogo da Cesta, um atalho "Estudar o catálogo completo" leva à mesma tela.

### Tela do Catálogo (`state.view` próprio, com Voltar)

```
┌─────────────────────────────────┐
│ ← Voltar      Catálogo          │
│ [ Buscar por nome…           ]  │  ← fica preso no topo ao rolar
│ [País ▾][Força ▾][Formato ▾]    │  ← botões de filtro (rolam na horizontal)
│ [Capa ▾][Raridade ▾][Mais ▾]    │
│ Cuba ×  Força 4–5 ×  Limpar     │  ← chips do que está ativo
│ 34 charutos · ordem: Nome ▾     │
│ ┌─────────────────────────────┐ │
│ │ Cohiba Behike 54            │ │
│ │ Cuba · Toro · 144 x 54      │ │
│ │ ●●●●○ fabricante            │ │
│ └─────────────────────────────┘ │
│ … (40 por vez, "Mostrar mais")  │
└─────────────────────────────────┘
```

- **Busca:** filtra pelo nome inteiro (marca, linha e item), sem acento, a cada tecla, com uma espera curta. O foco e o cursor sobrevivem ao redesenho, como no Catálogo da Cesta.
- **Botões de filtro:** cada um abre a folha de baixo daquela dimensão.
  - A folha tem uma linha didática no topo (ex.: "Ring é a grossura em 64 avos de polegada: quanto maior, mais fumaça e mais fresca").
  - As opções vêm com o número de charutos que sobram se aquela opção for marcada, considerando os outros filtros ativos (contagem cruzada).
  - Opções com 0 ficam desativadas, mas visíveis.
  - Dentro de uma dimensão as opções se somam (Cuba ou Nicarágua); entre dimensões, se cruzam (Cuba e força 5).
  - A folha tem "Limpar" e "Ver N charutos".
  - Força e ring podem ser marcados como faixa (vários valores seguidos).
- **Chips ativos:** cada filtro marcado vira um chip com ×, e "Limpar" tira tudo. O botão da dimensão mostra quantas opções estão marcadas.
- **Ordem:** Nome (padrão), Força, Ring e Comprimento. Sem dado vai para o fim.
- **Linha do resultado:**
  - nome;
  - país · formato · bitola;
  - força em 5 pontos, com a fonte em texto curto ("fabricante" ou "varejo"; o varejo tem os pontos vazados e um aviso no primeiro uso);
  - selos de raridade e do diário ("No acervo", "Provado 8,5").
- **Ficha** (toque na linha; abre expandida no lugar, ou numa tela de detalhe, à escolha de quem implementar):
  - formato e duração típica (`vitolaClass`) e o efeito do ring (`ringEffect`);
  - capa com o texto de `WRAPPERS` (estimada quando não há dado, como na ficha do Acervo);
  - terroir do país (`TERROIR`);
  - força com a fonte; com as duas, as duas;
  - raridade com o motivo;
  - corte (`cutTipOf`);
  - linha e marca, com um toque para filtrar pela linha;
  - ações: "Adicionar à cesta" (a mesma `addFromCatalog`, que grava a força de fabricante, nunca a de varejo) e, se já estiver no Acervo, "Ver no Acervo".
- **Resultado vazio:** "Nenhum charuto com essa combinação", e para cada filtro ativo quantos voltariam sem ele ("Sem 'Força 5': 23 charutos"), com um toque para tirá-lo.
- **Aviso da força de varejo:** uma linha fixa no topo da folha de Força e na ficha: "Força de varejo: classificação de uma loja, aproximada; a de fabricante ou crítica vale primeiro." Sem nome de loja.
- **Estado:** busca, filtros, ordem e a página da lista ficam na memória (`state`) e sobrevivem a sair e voltar ao Catálogo na mesma abertura do app. Nada vai para o banco local nem para o clube.

### Acessibilidade e desempenho

- **Folha:** `role="dialog"`; opções com `role="checkbox"` e `aria-checked`, e o número no rótulo ("Cuba, 128 charutos"). Esc fecha, e o foco volta ao botão da dimensão. A tela de trás fica `inert`, como na folha "Iniciar sessão".
- **Lista:** 40 por vez; "Mostrar mais" acrescenta 40 sem perder a posição.
- **Contagens:** saem de funções puras sobre os 1.287 itens a cada mudança, sem índice prévio, porque a conta é pequena (dimensões × itens). Se medir lento num celular médio, quem implementar pode guardar os atributos de cada item, calculados uma vez por abertura.

## Testes

- **Node** (`tests/catalogo.test.js`, novo, sobre um bloco `@pure:catalogo`):
  - mapeamento da escala de varejo com variações de grafia;
  - força de referência e fonte;
  - raridade pelo nome nos 5 valores;
  - faixas de ring e comprimento;
  - filtro com soma dentro da dimensão e cruzamento entre dimensões;
  - contagens cruzadas por opção, busca sem acento, ordem com "sem dado" no fim;
  - o "quantos voltariam sem este filtro".
- **`tests/curadoria.test.js`:**
  - a força de varejo está alinhada aos itens, só com valores de 1 a 5 ou vazio;
  - `strength` não mudou em nenhum item antigo;
  - a curadoria da Cesta não usa a força de varejo.
- **Interface** (`tests/ui-catalogo.js`, novo; não grava nada; restaura o estado):
  - o botão no Acervo, inclusive vazio;
  - abrir e voltar;
  - busca com o foco mantido;
  - folha com contagens cruzadas e opções desativadas;
  - chips e Limpar;
  - vazio com as sugestões;
  - ficha com fonte da força e motivo da raridade;
  - "Adicionar à cesta" com o gravador trocado por um falso;
  - 44 px, 360 px sem rolagem horizontal, Esc e foco.

## O que fica com quem implementar

- os nomes das funções e classes;
- o formato exato do dado da força de varejo;
- a ordem dos botões de filtro e o que entra em "Mais";
- os textos curtos de cada filtro, a partir do que o app já tem (`WRAPPERS`, `TERROIR`, `vitolaClass`, `ringEffect`, `cutTipOf`);
- a ficha expandida no lugar ou numa tela de detalhe;
- o intervalo da espera da busca.

## Chamadas minhas, para o Felipe conferir

1. A raridade sai do nome, por uma lista fechada de termos, em 5 valores, com o motivo visível.
2. A força de varejo não entra na Cesta nem no "Adicionar à cesta".
3. O Catálogo da Cesta ganha o atalho "Estudar o catálogo completo" e continua com o mesmo nome.
4. Os filtros ficam só na memória, sem lembrar entre aberturas do app.
5. As faixas de ring seguem as da ficha (fino até 44, médio até 51, grosso até 55, muito grosso de 56 em diante); as de comprimento estão acima.
6. A escala de página com descrição copiada não vale: bitola recusada na 2.17.0, ou texto idêntico ao de outra marca.
7. Os charutos antigos ganham força de varejo pelo vínculo que já decidi na 2.17.0. Os ambíguos ficam sem.
8. Acervo e Degustação são duas dimensões separadas.
9. Os dados da loja ficam guardados em `dados-catalogo\`, fora do GitHub.
