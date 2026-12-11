# Lista de desejos (2.38.0): desenho curto

**Por quê.** O Felipe quer marcar no Catálogo os charutos que quer comprar e, na hora do pedido, puxar desses favoritos para a Cesta do Tour. Hoje o "Adicionar à cesta" cria o charuto no Acervo com Cesta, e a Cesta do Tour só cita esses charutos numa linha de aviso, sem levá-los ao pedido.

**Abordagens consideradas.**
- Reaproveitar o status `cesta` do Acervo: cada favorito vira item do Acervo, e a lista se mistura com o diário. Descartada.
- Lista própria guardada só no aparelho e no backup em arquivo, sem mudar o SQL. **Escolhida pelo Felipe (opção 1).**
- Lista própria sincronizada com o clube: exigiria SQL novo. Descartada por ora.

**Decidido pelo Felipe.**
- A lista fica guardada só no aparelho, em `localStorage diario-desejos`, e entra no backup em arquivo como chave opcional. Backups antigos sem essa chave continuam sendo lidos.
- Na ficha do Catálogo de estudo, o botão "Ver só esta linha (N)" sai. Em seu lugar entra o botão "Lista de desejos".

**Proposto por mim (corrigível).**
- **Botão.** O botão "Lista de desejos" liga e desliga o favorito (`aria-pressed`, ícone de coração vazado ou cheio, 44 px). O toque mostra o aviso "Na lista de desejos" ou "Fora da lista de desejos". A troca é feita sem `render()`, e o foco fica no botão.
- **Linha da lista.** A linha do resultado mostra o selo "Desejo".
- **Filtro.** Entra uma 13ª dimensão no Catálogo, "Lista de desejos", com a opção "Na lista" e a contagem cruzada. Ela abre na mesma folha de baixo das outras dimensões.
- **O que cada item guarda.** Nome, bitola, linha (marca e rótulo) e data. O id do catálogo não é guardado, porque muda quando o catálogo é atualizado. O casamento com o catálogo é feito pelo nome normalizado (`normName`).
- **Painel na Cesta do Tour.** "Da sua lista de desejos" fica dentro da Sugestão. Mostra cada favorito vendido pela loja da cesta, com o preço e o botão "Pôr na cesta", que usa a mesma edição da busca da 2.31.0 (`cestaTourEdita`). O favorito que a loja não vende aparece como "não vendido nesta loja".
- **Depois do pedido.** Quando o pedido é gravado em Pedidos enviados, o charuto sai da lista.
- **Botão "Adicionar à cesta".** Continua igual.
- **Perda da navegação por linha.** O filtro Marca da folha continua permitindo filtrar por linha.

**Fora do escopo.** Sincronizar a lista com o clube, a Cesta clássica e coração nas linhas da lista.

**Testes.** O `ui-catalogo.js` troca a verificação de "Ver só esta linha" pela do botão novo e do filtro. O `ui-cesta-tour.js` ganha a verificação do painel. Um teste puro cobre a leitura da chave (valor inválido) e o casamento pelo nome. A interface é conferida a 360 px, nos temas claro e escuro.
