# Régua de bitola: estudo de formatos, medidas e composição (2.23.0)

O Felipe pediu, em 01/12/2026, uma ferramenta de estudo para fixar construção e composição do charuto a partir da base de dados do app, começando pelas formas de bitola em mm e ring. Entre o quiz de reconhecimento e a régua interativa, escolheu a régua. Viu o protótipo (`C:\Users\femep\Documents\ClaudeDesing\prototipos\regua-bitola.html`, fora do Git) e respondeu "Gostei, pode seguir". O como ficou a cargo do Claude: as decisões marcadas *(escolha do Claude)* podem ser corrigidas pelo Felipe.

## Intenção

Hoje o app ensina a teoria (lição "Vitolas e bitola" na Escola, "Anatomia", "Capas e cores", "Tripa longa e tripa curta"), mas não dá onde mexer. A régua deixa o Felipe **ver** o que um número de bitola significa: mexer no comprimento e no ring e ver o charuto mudar em proporção real, com as conversões (mm, polegadas, ring), o formato que o app deduz, a forma da cabeça, as camadas em corte e onde aquela medida cai no mapa dos formatos. Tudo amarrado aos charutos reais do catálogo.

Sucesso é o Felipe olhar "140 x 52" numa ficha e saber, sem a régua, que é um Toro grosso de uns 20,6 mm.

## Objetivos

- Tela própria, **Régua de bitola**, com as seções do protótipo aprovado, nesta ordem: silhueta em escala, leitura, controles, vitolas clássicas, corte transversal, mapa dos formatos, no catálogo, as contas.
- As mesmas regras do resto do app: o formato vem de `vitolaClass`, as faixas de `faixaRing` e `faixaComp`, e a leitura de bitola de `parseVitola`. A régua não cria regra nova.
- Ligação com a base de dados: a ficha de um charuto no Catálogo de estudo abre a régua com a bitola e a forma dele, e a lista "No catálogo" leva de volta à ficha.

## Não objetivos e antiobjetivos

- Não é quiz, não vale pontos e não tem conquista nesta versão (o Felipe escolheu a régua, e não o quiz).
- Não muda as faixas de formato do app. Elas têm um problema conhecido: ring 38 (15 mm) com menos de 150 mm cai em "Cigarrilha / Panetela curta", mesmo quando o charuto se chama Corona ou Petit Corona. A régua mostra as regras como são, com o aviso de que são uma simplificação. Corrigir as faixas é outra conversa, porque mexe no filtro e na ficha do catálogo.
- Não guarda nada: o estado da régua fica só na memória, fora do banco local, do backup e do clube.
- **Antiobjetivo:** a régua não pode ensinar errado. Medida de referência só entra com fonte, e o que é regra do app é dito como regra do app.

## Comportamento

### Onde abre *(escolha do Claude)*

- **Escola do charuto** (Conta › Paladar): dentro da lição "Vitolas e bitola", um botão "Abrir a régua de bitola". Abre com o Robusto 124 x 50, parejo.
- **Catálogo de estudo:** na ficha de cada charuto com bitola legível, o botão "Ver na régua". Abre com a bitola dele e a forma deduzida (figurado pelo `isFig`, com a cabeça da Pirâmide; parejo nos outros).
- **Voltar** devolve à origem: a aba e a rolagem da Paladar, ou a ficha aberta no Catálogo de estudo. Da lista "No catálogo", tocar num charuto abre a ficha dele no Catálogo de estudo, e o Voltar do Catálogo volta para a régua.

### Seções (como no protótipo)

1. **Silhueta em escala.** O charuto em SVG, com comprimento e diâmetro na mesma escala (1 unidade = 1 mm). A régua de baixo vai de 0 a 240 mm, com marca a cada 10 e número a cada 50. A de cima é em polegadas inteiras. Uma linha tracejada marca a ponta. Há uma anilha perto da cabeça, e a cabeça segue a forma escolhida.
2. **Leitura.** Quatro cartões em grade 2 × 2:
   - comprimento em mm, e em polegadas com fração de 1/8 e com decimal;
   - ring e diâmetro em mm (uma casa decimal, vírgula);
   - formato pela bitola, com a duração do `vitolaClass`;
   - faixa de ring e faixa de comprimento.
3. **Controles.**
   - Comprimento de 76 a 241 mm, passo 1. Ring de 26 a 70, passo 1.
   - Cada controle deslizante tem botões − e + de 44 px.
   - Forma da cabeça: Parejo, Pirâmide, Belicoso ou Perfecto, como chips de escolha única, com o texto curto de cada uma.
   - Uma nota explica a forma escolhida (textos do protótipo).
4. **Vitolas clássicas.** Chips em duas colunas que levam a medida e a forma à régua. Os valores são fixos (tabela abaixo), e o chip da medida atual fica marcado. Uma nota de fonte fica no fim da seção.
5. **Corte transversal.**
   - Um círculo na escala do ring, com três camadas (capa, capote e tripa) e as espessuras das folhas ampliadas.
   - O círculo tracejado de ring 64 (1 polegada) serve de referência.
   - Legenda com o texto da lição "Anatomia": capa, "folha externa: boa parte do aroma"; capote, "envolve a tripa e dá forma"; tripa, "blend que define força e sabor".
   - Abaixo, "Ring N = X mm, ou Y% de uma polegada".
6. **Mapa dos formatos.**
   - Comprimento (80 a 240 mm) no eixo x e ring (26 a 70) no y, com as áreas de cada formato.
   - As áreas são **derivadas das mesmas fronteiras do `vitolaClass`**, e um teste garante que o mapa e a regra nunca divergem.
   - Um ponto e duas linhas tracejadas mostram a medida atual. Tocar no mapa muda a medida.
   - Legenda: "As faixas são uma simplificação do app: cada fabricante dá o nome que quer."
7. **No catálogo.**
   - Mostra quantos charutos do `catalogItems()` com bitola legível estão a até 3 mm e 1 ring da medida, e os 5 mais próximos, com nome e bitola.
   - A distância é |Δmm|/3 + |Δring|.
   - Cada linha é um botão de 44 px que abre a ficha.
   - Sem nenhum perto: "Nenhum charuto do catálogo tem esta bitola. Os mais próximos:".
8. **As contas.** "ring = diâmetro em mm ÷ 0,397", "diâmetro em mm = ring × 0,397", "polegadas = mm ÷ 25,4", e "Um ring é 1/64 de polegada. Ring 64 = 1 polegada = 25,4 mm."

### Vitolas clássicas (valores e fontes)

| Chip | Vitola de galera | mm × ring | Forma | Fonte |
|---|---|---|---|---|
| Petit Corona | Mareva | 129 × 42 | parejo | Habanos S.A., formatos principais |
| Corona | Corona | 142 × 42 | parejo | Habanos S.A. |
| Coronas Gordas | Coronas Gordas | 143 × 46 | parejo | tabela de nomes de fábrica |
| Robusto | Robustos | 124 × 50 | parejo | Habanos S.A. |
| Toro | (medida comum de mercado) | 152 × 50 | parejo | — |
| Churchill | Julieta Nº 2 | 178 × 47 | parejo | Habanos S.A. |
| Cervantes | Cervantes | 165 × 42 | parejo | tabela de nomes de fábrica |
| Lancero | Laguito Nº 1 | 192 × 38 | parejo | Habanos S.A. |
| Laguito Nº 2 | Laguito Nº 2 | 152 × 38 | parejo | tabela de nomes de fábrica |
| Double Corona | Prominente | 194 × 49 | parejo | Habanos S.A. |
| Gordo | (medida comum de mercado) | 152 × 60 | parejo | — |
| Pirâmide | Pirámide (nome popular: Torpedo) | 156 × 52 | pirâmide | Habanos S.A. |
| Campana | Campana | 140 × 52 | belicoso | tabela de nomes de fábrica |

- Nos chips sem nome popular confirmado nas fontes (Coronas Gordas, Cervantes, Laguito Nº 2 e Campana), aparece o nome de fábrica, sem nome de mercado *(escolha do Claude, para não afirmar o que não foi conferido)*.
- A nota de fonte na tela diz: "Medidas das vitolas de galera: Habanos S.A. e tabela de nomes de fábrica. Toro e Gordo são medidas comuns de mercado." Não leva link.

### Estado *(escolha do Claude)*

- `state.regua = {len, ring, forma, de}`, só na memória.
- `de` diz para onde volta: `{view:'home', tab, scroll}` ou `{view:'catalogo', ficha}`.
- Mexer nos controles **não chama `render()`**. Só as partes da régua são redesenhadas (silhueta, leitura, corte, mapa e lista), como faz a busca do Catálogo de estudo. Assim o controle não perde o foco nem o arraste.
- Um `render()` vindo da sincronização redesenha a tela inteira a partir de `state.regua`, sem perder a medida.

## Restrições

- ES5 no `index.html`, `esc()` em todo texto, alvos de toque de pelo menos 44 px (a exceção é o mapa, que tem os controles deslizantes como equivalente), 360 a 390 px sem rolagem horizontal, temas claro e escuro pelos tokens.
- A silhueta usa tons fixos de tabaco nos dois temas. Sem emoji.
- Nada de preço, loja ou link.
- As funções puras ficam num bloco novo, `@pure:regua`, testado em `tests/regua.test.js`:
  - as conversões;
  - a fração em polegadas;
  - as zonas do mapa conferidas contra o `vitolaClass`, para todo comprimento inteiro de 80 a 240 e todo ring de 26 a 70;
  - os valores exatos das vitolas clássicas;
  - o SVG, com `viewBox` e nomes escapados;
  - a busca dos próximos.
- Teste de interface em `tests/ui-regua.js`:
  - os pontos de entrada e o Voltar;
  - os controles deslizantes e os botões, com o foco mantido;
  - os chips de forma e de vitola;
  - o toque no mapa;
  - a lista que abre a ficha e volta;
  - 44 px e nenhuma rolagem horizontal a 360 px.
  Não grava nada.
- Versão 2.23.0, com `date` conferido antes do `APP_BUILD`. Commits na `main` local; push só com o OK do Felipe.

## Abordagens consideradas

- **Escolhida:** régua interativa numa tela própria, aberta pela Escola e pela ficha do Catálogo de estudo. É o que o Felipe escolheu, e liga a teoria (Escola) aos dados (catálogo).
- **Recusada:** quiz de reconhecimento com pontos. Fixa mais pela cobrança, mas o Felipe preferiu explorar. Pode vir depois e reaproveitar as funções da régua.
- **Recusada:** tópico novo no Guia de bolso. O Guia é para antes e durante a sessão, e somaria um 14º tópico com selo e pontos, o que mexe nas conquistas.
- **Recusada:** régua só dentro da ficha do catálogo. Ficaria sem as vitolas clássicas e sem o mapa, que são o que ensina.

## Decisões da revisão do desenho *(escolhas do Claude)*

- **Voltar do Catálogo para a régua.** O `estudo-voltar` de hoje sempre leva ao Acervo, pelo `estudo.de`. Quando a ficha é aberta pela lista "No catálogo", um marcador de retorno próprio leva o Voltar de volta à régua, e o `estudo.de` anterior fica intacto.
- **Voltar para a Escola.** A lição é um `<details>`, que fecha a cada `render()`. Ao voltar, o app restaura a aba e a rolagem e reabre a lição "Vitolas e bitola".
- **Bitola fora dos limites.** Um charuto do catálogo com medida fora dos controles (76 a 241 mm, ring 26 a 70) abre a régua com o valor limitado ao intervalo, e uma nota diz qual é a medida real.

## O que fica para o builder

- O tamanho exato das fontes e os tons dentro do SVG, respeitando os tokens e a legibilidade a 360 px. No protótipo, os rótulos da régua ficaram pequenos. O mínimo é 10 px reais.
- Como desenhar a cabeça de cada forma, partindo das curvas do protótipo.
- Os textos curtos de cada forma, partindo dos do protótipo.
