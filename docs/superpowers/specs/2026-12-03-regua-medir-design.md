# Régua de bitola: medir o seu charuto (2.25.0)

## Intenção

O Felipe perguntou se dava para usar a câmera do celular para reconhecer a bitola. A resposta foi que dá, mas a foto precisa de um cartão como referência, e a paralaxe aumenta a medida em uns 4% a 25 cm. Isso basta para a lista "No catálogo" (folga de 3 mm e 1 ring) apontar os vizinhos errados.

Ele pediu os dois caminhos mais baratos ("volte ao app, implemente"):

- **Charuto com anilha:** a bitola provavelmente já está no catálogo (1437 charutos). O problema é achar qual charuto é, não medir.
- **Charuto sem anilha:** um medidor de ring na tela. A tela é calibrada uma vez com um cartão, a Régua desenha o círculo do ring em tamanho real e o Felipe encosta o pé do charuto. Não tem câmera nem paralaxe. O comprimento não cabe na tela, que tem uns 14 cm.

## Objetivos

- Na Régua, levar a medida de um charuto real para os controles. Daí saem, sem nada novo, o formato, o mapa, o corte e a lista "No catálogo".
- Achar pelo nome um charuto do catálogo e trazer a bitola dele para a Régua.
- Medir o ring na tela, calibrada com um cartão de tamanho padrão.

## Não objetivos e antiobjetivos

- Sem câmera, sem reconhecimento automático da anilha (precisaria de um serviço de IA pago, num servidor) e sem biblioteca nova.
- Sem medir o comprimento na tela.
- **Antiobjetivo:** o medidor não pode passar por preciso sem calibração. Sem calibração não há círculo.
- **Antiobjetivo:** nenhum número sem fonte. O cartão é o ISO/IEC 7810 ID-1: 85,60 × 53,98 mm, com cantos de raio 3,18 mm.

## Abordagens

1. **Foto com cartão de referência:** descartada por ora. É a mais cara, tem paralaxe e a precisão é incerta sem um protótipo.
2. **Medidor de ring na tela + busca pelo nome:** escolhida pelo Felipe.
3. **Reconhecimento da anilha por IA:** fora. Exige servidor, chave paga e custo por foto.

## Desenho *(escolhas do Claude)*

### Onde

Um painel novo, "Medir o seu charuto", logo depois dos Controles. Tem duas partes.

### Tem a anilha? Busque pelo nome

- Campo de busca (`#regua-busca`). A busca é a mesma do Catálogo de estudo (`estudoFiltra` sobre a base inteira, sem o filtro de linha), com apelidos de marca e sem acento.
- **Respostas:**
  - menos de 2 letras: só a dica;
  - nenhum resultado: "Nenhum charuto do catálogo com esse nome." e um aviso para medir o ring na tela;
  - só itens sem bitola: "N charuto(s) com esse nome, mas sem bitola no catálogo.";
  - senão, até 6 itens com bitola, em ordem de nome, cada um um botão de 44 px com "nome" e "N mm · ring N". Quando há mais, a nota diz quantos há e pede para refinar a busca.
- **O toque num item:**
  - leva a medida à Régua pelo `reguaLimita`, com a nota de medida real quando a medida é limitada;
  - a forma vem de `fig`: pirâmide ou parejo, como no "Ver na régua" do catálogo;
  - mostra a nota "Bitola do catálogo: nome". A nota só aparece enquanto a medida da Régua for a do item, então some quando o comprimento ou o ring mudam (a forma e o corte não apagam a nota).
- O texto da busca fica em `state.regua.busca` e volta depois de um `render()`. A lista é trocada sem `render()`, para o campo não perder o foco.

### Sem anilha? Meça o ring na tela

- Botão "Medir o ring na tela". Sem calibração salva, abre a calibração; com ela, abre o medidor.
- **Calibração:**
  - só a faixa de cima de um cartão em pé: o lado curto (53,98 mm) na largura, 25 mm de altura na escala e os dois cantos de cima com raio de 3,18 mm. O cartão inteiro em pé teria ~520 px num celular e empurraria os controles para fora da tela;
  - a faixa fica a 6 px da borda esquerda da tela, fora da margem do painel, para caber até em tela de 360 px;
  - −/+ de 1 px e um controle deslizante de 135 px até a largura da tela menos 12 px, no máximo 485 px (2,5 a 9 px/mm);
  - o texto pede um cartão de banco (crédito ou débito; o padrão ID-1 é o deles), com o canto de cima à esquerda no canto do desenho e a borda de cima na linha de cima. Depois, ajustar até as bordas da direita coincidirem. A identidade ficou de fora por falta de fonte conferida sobre o tamanho dela;
  - "Salvar" grava px/mm = largura ÷ 53,98 em `localStorage` (`diario-regua-pxmm`, por aparelho, fora do backup e da nuvem); "Cancelar" volta sem gravar.
  - O valor salvo vale só entre 2,5 e 9 px/mm; fora disso conta como sem calibração.
- **Medidor:**
  - um círculo de diâmetro `mmDoRing(ring) × px/mm`, com uma cruz no centro e o texto "Ring N = X mm";
  - −/+ de ring de 44 px, que mudam o ring da Régua (a régua toda acompanha);
  - o texto pede para encostar o pé de leve, sem apertar, e ajustar até a borda do círculo coincidir com a do pé; no Perfecto o pé é fino e o ring é o do meio, então não dá para medir assim;
  - "Recalibrar" e "Pronto" (fecha e leva a silhueta à vista).
- O estado fica em `state.regua.tela` (`null`, `'calib'` ou `'medir'`), com `state.regua.cal` = largura em px durante a calibração.

### Funções puras (no `@pure:regua`)

- `RG_CARTAO = {w:85.6, h:53.98, raio:3.18}`.
- `reguaPxMmValido(v)` → `true` se v for número entre 2,5 e 9.
- `reguaPxMmDaLargura(px)` → px ÷ 53,98.
- `reguaCirculoPx(ring, pxmm)` → diâmetro em px, arredondado a 0,1.
- `reguaBuscaRes(lista, q, max)`. A lista é a saída do `estudoFiltra`, com `{it}`. Devolve `{estado, itens, sem, total}`, e o estado é `'curta'`, `'nada'`, `'sem'` ou `'ok'`.

## Testes

- **No `regua.test.js`:** as quatro funções e a constante, inclusive as bordas 2,5 e 9, NaN, string e a ordem por nome.
- **No `tests/ui-regua-medir.js`:**
  - a busca (dica, nada, sem bitola, resultados, toque que muda a Régua, nota que some ao mexer, foco mantido, texto mantido depois de `rerender`);
  - a calibração (abre sem chave salva, −/+ e deslizante, Cancelar não grava, Salvar grava);
  - o medidor (diâmetro do círculo = cálculo, −/+ mudam a Régua, Recalibrar, Pronto, `rerender` no meio);
  - a chave do `localStorage` é guardada no começo e devolvida no fim.
