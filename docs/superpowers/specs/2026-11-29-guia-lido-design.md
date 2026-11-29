# Guia de bolso: selo de lido e pontos por tópico (2.20.0)

Desenho curto, aprovado pelo Felipe em 29/11/2026.

## Intenção

O Felipe quer saber, no próprio cartão, quais tópicos do Guia de bolso já leu, e que ler um tópico valha pontos na jornada, como uma missão. É o mesmo incentivo que a Escola do charuto já dá às 8 lições. O Guia, com 13 tópicos na Início, hoje não guarda nada.

## Objetivos

- **Selo nos cartões da Início.** Cada cartão do Guia de bolso lido mostra o selo "Lido" com um ícone de visto (SVG, sem emoji), inclusive o da Dica do dia. Os que faltam mostram "5 pts".
- **Contagem no cabeçalho.** O subtítulo passa a dizer "13 tópicos · N lidos". Com 0 lidos, fica o texto de hoje.
- **Pontos.** Cada tópico lido vale 5 pontos em `journey()`, como a lição, o que dá até 65 pontos.
- **Conquista nova.** "Leitor de bolso": ler todos os tópicos do Guia de bolso. A meta é `GUIDE.length` (13), e a lista passa a ter 16 conquistas.
- **Avisos.** O aviso de nível novo ou de conquista e a atualização do nível no cabeçalho seguem o `markLesson`.
- **Ajuda.** "Como ganhar pontos" ganha "Tópico do Guia de bolso lido: 5."

## Quando conta como lido

Conta ao abrir o tópico, pelo cartão (`data-act="guia"`) ou por Anterior e Próximo no detalhe (`guia-nav`). É o mesmo critério das lições, que contam ao abrir. A alternativa, que só contaria ao chegar ao fim do texto, foi recusada: dá mais trabalho e ganha pouco num diário pessoal. A marcação acontece no tratamento da ação, e não no `render()`.

## Guarda

- O registro fica no aparelho, como as lições, numa chave nova do `localStorage`: `diario-guia-lidos`, uma lista de chaves de tópico.
- Não vai para o backup nem para o clube.
- A chave de cada tópico vem do título normalizado (minúsculas, sem acento), e não da posição. Assim, um tópico novo ou uma mudança de ordem no `GUIDE` não trocam os selos.
- Uma chave guardada que não corresponde a nenhum tópico atual é ignorada na contagem e nos pontos.
- Um valor inválido na chave conta como lista vazia.

## Fora do escopo

- Não muda nada no SQL, no backup nem no clube.
- O detalhe do tópico não ganha selo; se o builder quiser, a linha "Guia de bolso · i de 13" pode dizer "lido".
- Ler de novo não dá pontos de novo.

## Restrições

- ES5 no `index.html`, `esc()` em todo texto, alvo de toque de pelo menos 44 px, 360 a 390 px sem rolagem horizontal, temas claro e escuro.
- A versão sobe para 2.20.0. Conferir `date` antes de pôr o `APP_BUILD`.
- **Testes de interface.** O `ui-guia.js` abre tópicos (0, 2, 4 e 7), e isso passará a gravar em `diario-guia-lidos`. Ele precisa guardar e restaurar essa chave, como já faz com `diario-dirty`. O `ui-inicio.js` confere "de 15 conquistas" e precisa passar a 16, contando com os tópicos lidos ao calcular os pontos que faltam (hoje ele lê `diario-licoes`).

## Abordagens consideradas

1. **Seguir o padrão das lições.** Foi a escolhida: `localStorage`, conta ao abrir, 5 pontos e uma conquista. É consistente com o que já existe, e o trabalho é pequeno.
2. **Contar só ao ler até o fim**, com um IntersectionObserver no fim do texto. É mais "honesto", mas um tópico curto cabe na tela inteira, o que exige mais código e deixa os testes frágeis.
3. **Guardar no diário (IndexedDB, backup e clube)**, para valer em todos os aparelhos. Exigiria uma coluna no SQL e um campo no backup, e as lições não fazem isso. Fica para quando as duas coisas migrarem juntas.

## Escolhas deixadas ao builder

- Onde ficam as funções puras: `guiaChave(i)` e a contagem dos lidos válidos, no `@pure:guia`, testadas no `guia.test.js`.
- O estilo do selo: reaproveitar o `.gtag`, com uma variante para "Lido".
