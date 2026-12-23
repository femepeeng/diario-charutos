# Adicionar e acender (2.40.0): desenho

Situação: caminho B escolhido pelo Felipe em 22/12/2026. Desenho aprovado por ele em 22/12/2026. Mudança na programação: "Lista de desejos" vira "Tirar dos desejos" quando o charuto já está nela (ver a tabela do "+").

## Por quê

Sugestão recebida em áudio (22/12/2026): a pessoa pega um charuto no umidor, quer acender na hora e não acha onde colocá-lo no app. Ela pede mais lugares para inserir e um botão de adicionar dentro de "Iniciar sessão".

O que a revisão de uso (2.39.0, 390 x 844) mostrou:

- No Catálogo, o único jeito de guardar um charuto no Acervo é "Adicionar à cesta". Quem quer fumar agora conclui que precisa passar pela cesta.
- "Iniciar sessão" tem as abas Estoque, Acervo e Avulso, e nenhuma busca no Catálogo.
- O Avulso não traz bitola, origem nem força, e o charuto não entra no Acervo.
- No Acervo, "Adicionar charuto" fica depois da lista inteira e pede tudo digitado (9 campos).
- O "Java" do áudio não está no Catálogo: o app precisa aceitar o que não conhece.

## Metas, não metas e antimetas

- **Metas:** acender um charuto que não está no app sem sair de "Iniciar sessão"; um "+" no mesmo lugar em Hoje, Diário, Cesta e Catálogo; uma busca só, com o mesmo comportamento nos dois.
- **Não metas (ficam para depois):**
  - Entrega 2: Cesta que fica salva e recebe de verdade o que se adiciona, com "Pôr na cesta" no "+".
  - Entrega 3: preço no Catálogo; busca, cartões compactos, quantidade e origem (comprei ou ganhei) no Acervo.
  - Reconhecimento pela câmera.
- **Antimetas:** deixar mais lento o caminho de quem já tem o charuto no Estoque; criar charuto repetido; gravar algo quando a pessoa só abriu e fechou a folha.

## Abordagens consideradas

- **A. Só um botão "Adicionar" em "Iniciar sessão".** Mais rápido, mas resolve só o caso do áudio.
- **B. Busca única, usada em "Iniciar sessão" e no "+".** Um jeito só de adicionar. **Escolhida pelo Felipe**, em três entregas publicadas separadamente.
- **C. Refazer Cesta, Catálogo e Acervo de uma vez.** Demora e arrisca mais.

## A busca única

| Texto digitado | O que aparece |
|---|---|
| Vazio | O Estoque, como hoje. Sem Estoque, o Acervo. Sem Acervo, a dica "Escreva o nome que está na anilha". |
| 1 letra | Só os charutos do Acervo que casam |
| 2 letras ou mais | Três grupos, nesta ordem: **No seu estoque**, **No seu acervo**, **No catálogo** |

- O Catálogo mostra até 6, com "Mostrando 6 de N. Escreva mais do nome." quando há mais.
- Um charuto que já está no Acervo não se repete no grupo do Catálogo (comparação pelo nome sem acento nem maiúsculas).
- A consulta usa as regras do Catálogo de estudo, inclusive os apelidos de marca ("romeu e julieta"), também para os charutos do Acervo.
- No fim fica sempre **+ Adicionar "texto digitado"**, menos quando já existe um charuto com exatamente esse nome na lista. Assim ninguém fica sem saída.

## Iniciar sessão

As três abas saem e a busca entra no lugar. Momento, Corte e a chave de Fumando agora não mudam.

```
Iniciar sessão                       x
[ Qual charuto?                      ]

NO SEU ESTOQUE
( ) Bolívar Belicosos Finos
    Cuba · força 5/5 · 140 x 52
...
Momento   (as opções de hoje)
Corte     (as opções de hoje)
[        Começar sessão              ]
```

- O teclado não abre sozinho: quem tem Estoque continua escolhendo com um toque.
- A escolha pode ser um charuto do Acervo, um do Catálogo ou um nome digitado. Ela fica em destaque no topo da lista, mesmo que a busca mude.
- O corte sugerido vale também para um charuto do Catálogo. Para um nome digitado, nada vem marcado, como hoje no Avulso.
- **Nada é gravado antes de "Começar sessão".** Só então o charuto do Catálogo ou o nome digitado entra no Acervo, e a sessão nasce ligada a ele. Com outra sessão aberta, vale o aviso de hoje e nenhum charuto é criado.
- Do Catálogo vêm nome, origem, bitola, capa e força de fabricante. A força de varejo não entra, como no "Adicionar à cesta" de hoje.
- Do nome digitado vem só o nome. O resto fica vazio e se completa em Editar, no Acervo. Se já houver no Acervo um charuto com esse nome, a sessão usa o que existe.
- O charuto criado assim fica no **Arquivo**, não no Estoque, porque está sendo fumado. Se a sessão for apagada, ele continua no Acervo.
- Um charuto do Estoque continua no Estoque depois de aceso, como hoje. A baixa automática vem com a quantidade, na entrega 3.

## O "+"

Botão redondo de 56 px, fixo no canto de baixo à direita, acima da barra, com o nome "Adicionar charuto" para o leitor de tela. Aparece em Hoje, nas três partes do Diário, na Cesta e no Catálogo. Não aparece em Aprender, Perfil, Clube nem nas telas com Voltar.

Ele abre a folha "Adicionar charuto", com a mesma busca e o teclado já aberto. Escolhido o charuto, aparecem os destinos:

| Destino | O que faz |
|---|---|
| **Fumar agora** | Passa para "Iniciar sessão" com o charuto escolhido |
| **Já tenho** | Guarda no Acervo, marcado como Estoque. Se já está no Estoque, o botão diz isso e fica desativado |
| **Lista de desejos** | Põe na lista. Se já está nela, o botão vira "Tirar dos desejos": um nome fora do catálogo não tem ficha, e sem isso não haveria como tirá-lo |

- Com uma sessão aberta, "Fumar agora" fica desativado, com o motivo escrito.
- Depois de "Já tenho" ou "Lista de desejos", a folha fecha, um aviso diz onde o charuto ficou e a tela de trás continua onde estava.
- "Pôr na cesta" não aparece ainda. Ele entra na entrega 2, quando a Cesta receber de fato o charuto.

## No Catálogo

A ficha ganha **Adicionar** como botão principal, que abre a folha do "+" com o charuto já escolhido. "Ver no Acervo", "Adicionar à cesta", "Ver na régua" e "Lista de desejos" continuam, como botões secundários.

No diário vazio, "Adicionar primeiro charuto" passa a abrir a folha do "+". O formulário completo continua no fim do Acervo.

## Restrições

- Nenhuma mudança de dados, SQL, backup, clube ou chaves guardadas no aparelho.
- Funciona sem internet: o Catálogo já está dentro do app.
- Alvos de 44 px ou mais, 360 e 390 px sem rolagem horizontal, tema claro e escuro, Esc e foco de volta ao botão que abriu, tela de trás inerte com a folha aberta.
- O "+" não pode cobrir o último botão da página (o espaço no fim da página aumenta) nem o aviso rápido.
- Nada de preço nem loja nesta entrega.

## Decisões minhas (corrigíveis)

- "+" flutuante, e não no cabeçalho: a 360 px, um quarto botão lá em cima aperta o título, e embaixo fica perto do polegar.
- O nome digitado sempre entra no Acervo. Deixa de existir a sessão avulsa sem charuto ao começar; as antigas continuam como estão.
- "Já tenho" não mexe na marca Cesta do charuto, como o botão Estoque do cartão.

## Testes

- **Função pura da busca** (`tests/catalogo.test.js`): vazio com e sem Estoque, 1 letra, grupos e ordem, sem repetição entre Acervo e Catálogo, limite de 6 com o total, apelido de marca, sem acento, nome exato que esconde o "+ Adicionar" e nome fora do Catálogo.
- **Funções que gravam** (`tests/app.test.js`): começar com charuto do Catálogo, com nome novo e com nome que já existe; com outra sessão aberta nada é criado; "Já tenho" num charuto novo e num do Arquivo.
- **Interface:** o `ui-inicio.js` troca as verificações das abas e do Avulso pelas da busca; o `ui-catalogo.js` confere o botão Adicionar na ficha; as duas suítes conferem o "+" onde aparece e onde não aparece. Os testes de interface continuam sem gravar no diário, com o gravador de charutos trocado por um falso, como já é feito com o da sessão.
- Todas as outras suítes seguem passando.

## Fica para quem constrói

O desenho do "+" e o espaço exato no fim da página, os textos curtos dos avisos, a divisão das funções e a remoção do que ficar sem uso (as abas da folha e a escolha da aba inicial). O CLAUDE.md e a versão são atualizados na entrega.
