# Sugestão do Sommelier (Cesta do Tour): desenho curto

## Intenção

No fim da aba Conta › Cesta (modo Tour, 2.29.0) entra um bloco **Sugestão do Sommelier**. Ele traz de 3 a 5 charutos, com o total entre R$ 300 e R$ 500, escolhidos pelo histórico do Felipe. A ideia é sugerir opções um pouco mais finas e complexas do que ele costuma fumar, sem sair do gosto dele.

Pedido do Felipe em 10/12/2026. O critério escolhido foi o "C": raridade e preço, mais um degrau acima em força e formato, tudo dentro do perfil de gosto.

## Objetivos

- **Candidatos:** os charutos da loja escolhida na Cesta. Com "Todas as lojas", vale a melhor sugestão de cada loja, como no resto da Cesta: uma loja por pedido.
  - Saem os provados, os do Estoque e os dos Pedidos enviados (a mesma base da Cesta).
  - Precisam estar ligados ao catálogo do Diário, que é de onde vêm o gosto e a raridade.
- **Pontuação de cada charuto,** em quatro partes:
  - **Afinidade:** o `scoreItem` do perfil de paladar (`tasteProfile`), o mesmo cálculo da Cesta clássica.
  - **Raridade:** edição limitada, safra, exclusivo ou comemorativo, pelo `raridadeDe`.
  - **Preço:** preço por charuto no terço mais caro da loja.
  - **Um degrau acima:** força de referência entre a média que ele sente e um nível acima, e formato longo (151 mm ou mais) ou grosso (ring 52 ou mais).
- **Escolha:** de 3 a 5 charutos, no máximo um por marca, com o total entre R$ 300 e R$ 500 no pagamento escolhido. Fica o conjunto de maior pontuação; no empate, o de mais charutos.
- **Por que o sommelier escolheu:** uma linha em cada charuto, com o motivo mais forte e os traços medidos. Exemplos: "Marca Padrón: sua média 8,7 em 3 sessões", "Edição limitada", "um degrau acima: Médio a forte", "formato longo".
- **Ligação com o pedido:** o botão "Usar esta sugestão" leva o conjunto ao painel da Sugestão, e daí ao pedido. A partir dali tudo segue como já existe: WhatsApp ou Já comprei, Pedidos enviados, Chegou e Estoque.

## Não objetivos

- Uma nota de "complexidade". Ela não existe no catálogo, e o app não inventa: o texto diz o que foi medido, sem afirmar sabor.
- Gravar a sugestão. Ela fica só na memória, como as cestas.

## Antiobjetivos

- Sugerir um charuto que ele já provou ou tem em Estoque.
- Apresentar "fino" como certeza técnica.

## Restrições

- **Pouco histórico:** com menos de 3 sessões com nota, a afinidade não conta, e aparece o aviso "Com menos de 3 sessões com nota, o sommelier usa só raridade, preço, força e formato."
- **Nenhum conjunto possível:** quando nada cabe na faixa, a mensagem diz quanto custa o conjunto possível mais próximo ou que faltam charutos.
- **Faixa fixa:** 3 a 5 charutos e R$ 300 a 500, sem campo novo na tela.
- Sem SQL. Mesmas regras de interface da Cesta: 44 px, 360 px e os dois temas. É a versão 2.30.0.

## Abordagens

Há um caminho sensato: uma função pura nova (`sommelierSugere`) sobre a base que a Cesta do Tour já monta, com o perfil e as funções de catálogo que o app já tem.

O motor do Tour (`Tour.sugere`) não serve aqui, porque ele maximiza a variedade, não a afinidade. Alterar o motor também iria contra a regra de manter o `tour.js` igual nos dois apps.

## O que fica para quem constrói

Os pesos exatos de cada parte da pontuação, desde que a afinidade pese mais que a raridade e que a raridade pese mais que o preço. Também ficam o algoritmo de escolha (a busca pode ser exaustiva, porque o grupo de candidatos é pequeno depois do corte por preço) e o visual do bloco.
