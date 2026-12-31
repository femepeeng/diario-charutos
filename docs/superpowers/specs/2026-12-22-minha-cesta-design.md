# Minha cesta (2.42.0): desenho

Situação: entrega 2 de 3 do caminho B. Aprovado pelo Felipe em 31/12/2026, com as quatro escolhas do fim do texto e um acréscimo dele: "já corrija essa questão de alteração no banco de dados para as versões do PC e do celular se conversarem". O acréscimo está em "Em todos os aparelhos".

## Por quê

Pedido do Felipe (22/12/2026): facilitar "montar nossa cesta de compras". No áudio que deu origem à revisão, a pessoa não lembra onde adicionar à cesta.

O que existe hoje (2.40.0) são quatro cestas que não conversam:

| Onde | O que guarda | Problema |
|---|---|---|
| Marca "Cesta" no charuto do Acervo | O que veio de "Adicionar à cesta" no Catálogo | Não chega ao pedido. A aba Cesta só cita os nomes numa linha e pede para você digitá-los no texto |
| Sugestão da aba Cesta | A lista com preço, que dá para editar | Vive na memória: some ao recarregar |
| Texto do pedido | O que vai para a loja | Só sai da Sugestão |
| Pedidos enviados | O que está a caminho | Funciona; fica como está |

Medidas de hoje, em 390 x 844, com 5 charutos sugeridos: a aba tem 6,5 telas, cada charuto ocupa 289 px e o botão de enviar está a 3.795 px do topo.

O que os dados das lojas dizem, dos 1.437 charutos do catálogo:

| Vendido em | Charutos |
|---|---|
| Nenhuma das 5 lojas | 518 |
| Uma loja só | 757 |
| Duas ou três lojas | 162 (diferença mediana de preço: 15%) |

Uma cesta presa a uma loja, como a de hoje, recusaria boa parte do que se adiciona pelo Catálogo.

## Objetivos

1. Uma cesta só, a **Minha cesta**, que continua lá quando o app fecha.
2. Tudo que diz "Pôr na cesta" põe nela, de qualquer tela.
3. Dela sai o pedido, separado por loja.
4. A mesma cesta no celular e no computador.
5. Com 5 charutos de uma loja, o botão de enviar aparece sem rolar a tela (390 x 844, nomes de uma linha).

## Não objetivos

- **Quantidade por charuto:** continua na entrega 3, junto com a do Acervo, como combinado. Até lá, dá para ajustar o texto do pedido antes de enviar.
- Preço no Catálogo: entrega 3.
- Frete, estoque da loja e compra dentro do app.
- Mudar o cálculo da Sugestão ou do Sommelier.

## Abordagens

| | Como | A favor | Contra |
|---|---|---|---|
| 1 | Usar a marca "Cesta" do Acervo | Já existe e já passa de um aparelho para outro | Enche o Acervo de charutos que você ainda não comprou; ao tirar da cesta, eles sobram no Arquivo; não guarda a loja |
| **2** | **Lista própria, guardada no aparelho** | Aceita qualquer charuto, de qualquer loja, sem tocar no Acervo; segue o modelo da Lista de desejos | Não passa de um aparelho para outro |
| 3 | Só guardar a Sugestão editada | Menor mudança | O que vem do Catálogo continua de fora sempre que a loja da Sugestão não vende |

Recomendação: **2**. A 1 mistura "quero comprar" com "é meu", e a 3 não resolve a reclamação.

## A aba Cesta

Valores de exemplo:

```
Minha cesta                       4 charutos

C2Go
  Bolívar Belicosos Finos      R$ 215   [x]
  140 x 52 · Cuba
  Partagás Serie D Nº 4        R$ 190   [x]
  124 x 50 · Cuba
  Loja: [ C2Go · R$ 190            v ]
  Total no Pix R$ 405 · no cartão R$ 446
  [        Conferir e enviar         ]

Loja on-line · preços de 08/12
  Oliva Serie V Melanio        R$ 120   [x]
  Total R$ 120
  [         Conferir a lista         ]

Sem loja
  Java Express                          [x]
  Nenhuma das 5 lojas vende.
  [         Conferir a lista         ]

[ + Pôr charuto na cesta ]

Pedidos enviados
> Da sua lista de desejos (3)
> Sugerir cesta
> Sugestão do Sommelier
```

- **Ordem:** Minha cesta, Pedidos enviados (se houver) e três partes que abrem com um toque. Com a cesta vazia, "Sugerir cesta" já vem aberta e a Minha cesta diz: "Sua cesta está vazia. Ponha um charuto pelo + ou veja uma sugestão."
- **Loja de cada charuto:** a mais barata no pagamento escolhido. Vendido em mais de uma, o charuto ganha um campo com as lojas e os preços, e a sua escolha fica guardada. O app não conhece o frete, então juntar tudo numa loja é decisão sua.
- **Preço:** calculado na hora, dos dados que já estão no app. Não é guardado. Preços com mais de 45 dias mostram o aviso de hoje.
- **Loja que deixa de vender:** o charuto passa para a mais barata que vende ou para "Sem loja". Ele nunca some da cesta.
- **Tirar:** um toque no x.
- **Já no estoque ou já pedido:** o charuto continua aceito, com um selo que diz isso.

## Pôr na cesta

| De onde | Como fica |
|---|---|
| "+" | Ganha **Pôr na cesta**. Aberto na aba Cesta, esse é o botão principal; nas outras telas, o principal segue "Fumar agora" |
| Ficha do Catálogo | "Adicionar à cesta" vira **Pôr na cesta**, inclusive para charuto que já está no Acervo. Já na cesta, vira **Tirar da cesta** |
| Cartão do Acervo | O botão "Cesta" põe e tira da Minha cesta |
| Lista de desejos, na aba Cesta | "Pôr na cesta" em cada um, sem depender da loja da Sugestão |
| Sugestão | "Pôr na cesta" em cada charuto e **Pôr todos na cesta**, na loja da sugestão |
| Sommelier | **Pôr todos na cesta** |

- O mesmo charuto entra uma vez só, comparado pelo nome.
- Pôr na cesta **não cria** charuto no Acervo. Ele só entra lá em "Guardar no estoque", quando chega.
- O ícone da Cesta, na barra, mostra quantos charutos há nela.
- A Sugestão e o Sommelier deixam de fora o que já está na cesta. Ela continua contando como interesse para o Sommelier, como a marca de hoje.

## O pedido

"Conferir e enviar" abre uma folha com o texto da loja, que você pode editar:

- **C2Go:** Pix ou Cartão, "Enviar pelo WhatsApp" e "Copiar".
- **Lojas on-line:** "Copiar lista", "Já comprei" e, em cada charuto da cesta, o link "Ver no site".
- **Sem loja:** "Copiar lista" e "Já comprei".

Enviado, copiado na C2Go ou marcado como comprado, o pedido vai para Pedidos enviados e **só os charutos daquela loja** saem da cesta. "Descartar" um pedido devolve os charutos para a Minha cesta, na mesma loja. Cancelar o compartilhamento não muda nada.

## O que sai

A edição dentro da Sugestão (Substituir, Tirar, a busca e o texto do pedido) deixa de existir, porque passa a ser feita na Minha cesta. Ficam "Trocar", as opções ‹ ›, o resumo da variedade e os filtros. A linha "Marcados com Cesta no Acervo" também sai.

## Em todos os aparelhos

Três listas viviam só no aparelho: a cesta, os Pedidos enviados e a Lista de desejos. As três passam a acompanhar a conta do clube. Levar só a cesta deixaria um buraco: o pedido enviado pelo celular tiraria os charutos da cesta do computador, e o pedido não apareceria lá.

- **Como:** uma tabela nova no banco (`list_items`, fase 5), com uma linha por charuto da cesta, por desejo e por pedido. Vai junto da sincronização que já existe: ao mudar algo, ao voltar para o app, ao recuperar a internet e, agora, ao abrir a aba Cesta. Não é instantâneo entre duas telas abertas lado a lado.
- **Conflito:** em cada item vence a mudança mais recente, como já é com charutos e sessões. O que foi tirado fica registrado como tirado, para não voltar pelo outro aparelho.
- **Primeira vez:** as listas dos aparelhos se somam, sem repetir.
- **Quem vê:** só o dono. Nem os membros nem o administrador do clube leem essas linhas pelo app. Conta excluída apaga tudo; membro suspenso lê e apaga o que é dele, mas não grava.
- **Sem login no clube**, tudo continua funcionando só no aparelho.
- **Preço nunca vai para o banco.** Vão nome, bitola, loja, datas e o texto do pedido, que não traz preço.
- **Ordem de publicação:** banco antes do app. Se o app chegar antes, ele percebe que a tabela não existe e segue só no aparelho.

Alternativas descartadas: usar a marca "Cesta" dos charutos do Acervo, que já sincroniza (mistura "quero comprar" com "é meu" e não leva pedidos nem desejos); e uma linha só por pessoa com a lista inteira (dois aparelhos se sobrescreveriam).

## Os seus dados

- **Lista nova no aparelho** (`diario-minha-cesta`): nome, bitola, loja escolhida (vazia = a mais barata) e data de cada charuto, até 100. Sem preço nem endereço.
- **Backup:** entra como item opcional, igual à Lista de desejos. Importar soma, sem repetir; backup antigo continua valendo.
- **O que já está marcado com Cesta no Acervo** entra na Minha cesta uma vez. Se você tirar de lá, não volta. O charuto não é alterado nem apagado.
- **Depois disso, a marca antiga deixa de ser usada:** charuto só com ela passa a aparecer no Arquivo (hoje só aparece em "Todos"), e a caixa "Na cesta" sai do formulário, sem apagar a marca.
- **Clube:** nada muda para os outros membros. Trocar de conta no aparelho apaga as listas dele, como hoje.
- **Cesta clássica** (`CESTA_MODO='classica'`): continua com a marca do Acervo e não muda.

## Limites

- Os dois aparelhos precisam estar na 2.42.0 e com a mesma conta do clube.
- Pedidos enviados não entram no backup hoje, e esta entrega não muda isso. Continuam valendo os 20 mais recentes, agora somando os aparelhos.
- 9 charutos da C2Go não têm ficha no catálogo. Eles entram pela Sugestão ou escrevendo o nome igual ao da loja.

## Restrições

360 e 390 px sem rolagem horizontal; alvos de 44 px; temas claro e escuro; funciona sem internet; foco volta ao botão de origem; sem o motor da Sugestão (navegador antigo), a Minha cesta funciona sem preço.

## Testes

- **Funções:** ler lista vazia, inválida e com mais de 100; pôr, repetir com outra grafia e tirar; loja mais barata, escolhida e que deixou de vender; charuto com nome diferente na loja (49 casos); divisão por loja e totais; texto de cada loja; entrada única dos marcados; backup com e sem a lista.
- **Banco:** só o dono lê e grava; visitante, outro membro e administrador não; suspenso não grava; conta excluída leva as linhas; aplicar de novo não dá erro.
- **Entre aparelhos:** pôr num, aparecer no outro; tirar num, sumir no outro; os dois mudam sem internet e vence o mais recente; aparelho novo recebe tudo; banco sem a tabela não atrapalha o resto.
- **Gravação:** pôr na cesta não cria charuto; enviar tira só os da loja; descartar devolve; falha ao guardar não apaga a cesta.
- **Tela:** a cesta continua depois de recarregar; cada "Pôr na cesta" da tabela; número na barra; botão de enviar visível sem rolar com 5 charutos.
- As verificações da edição da Sugestão (29 a 39 do `ui-cesta-tour.js`) saem ou mudam para a Minha cesta. Todas as outras seguem passando.

## Decisões minhas, para você conferir

1. A loja padrão é a mais barata, e não sempre a C2Go.
2. Copiar o pedido da C2Go já o coloca em Pedidos enviados, como hoje.
3. O número de charutos no ícone da barra é acréscimo meu.
4. A edição dentro da Sugestão sai, em vez de existir em dois lugares.
