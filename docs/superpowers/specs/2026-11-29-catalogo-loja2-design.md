# Validar e enriquecer o catálogo com uma segunda loja on-line (2.22.0)

Aprovado pelo Felipe em 29/11/2026 ("Aprova"). O nome e o endereço da loja não entram no repositório: ficam em `dados-catalogo\loja2\`, fora do Git, como os dados da 2.17.0.

## Intenção

O catálogo da curadoria tem 1287 charutos, mas vários estão incompletos: 398 sem país e 84 sem bitola. Uma segunda loja publica, em cada página de produto:

- quase sempre: origem, bitola (comprimento × diâmetro em mm) e "Fortaleza";
- às vezes: comprimento, cepo e vitola de galera.

O objetivo é usar essa fonte para **conferir** o que já existe, **preencher o que falta** e **acrescentar** os charutos que o catálogo ainda não tem.

## Regras

1. **Coleta.** Usa o `robots.txt` da loja, que libera as páginas de produto (só carrinho e checkout são fechados), e o sitemap dela. É um pedido por vez, com 1 s de pausa, 3 tentativas e o mesmo agente de usuário da 2.17.0. A coleta retoma de onde parou. De cada página ficam só o título e os campos técnicos: origem, bitola, comprimento, cepo, vitola de galera e fortaleza. Nada de preço, estoque, código ou contato. O texto é decodificado em UTF-8 e, se aparecer o caractere de substituição, em ISO-8859-1.
2. **Coerência da página.** Uma bitola da loja só vale se for coerente com ela mesma. Quando a página traz comprimento ou cepo, eles têm de bater com a bitola: comprimento com diferença de até 3 mm, e cepo de até 1 ring, contando 1 ring = 1/64 de polegada = 0,397 mm.
   - O diâmetro em mm vira ring pela conta exata, com o cepo valendo mais quando existe.
   - Uma bitola incoerente com o formato do nome é recusada, como na 2.17.0 (um Robusto de ring 40, por exemplo).
   - Uma página que contradiz a si mesma não preenche nada e entra no relatório.
3. **Agrupamento.**
   - Unidade, caixa, maço, petaca, tubo e "cabinet" do mesmo charuto viram um item, como na 2.17.0.
   - Ficam de fora: kits, amostradores, coleções de charutos diferentes, acessórios, roupas, cigarrilhas em lata de outra marca e tudo o que não é charuto.
4. **Cruzamento com o catálogo.**
   - Um charuto que já existe é reconhecido pelo nome normalizado, pela marca do `BRAND_ALIAS` e pelos apelidos já mapeados na 2.17.0 (`cruza-*.json` e `vinculos-manuais.json`).
   - Um candidato com mais de um par possível fica sem vínculo.
5. **Preencher, nunca sobrescrever.**
   - **Bitola.** Preenche só a bitola vazia de um item existente.
   - **País.** O país vive na linha (`CAT_LINES`), então ele preenche só o país vazio de uma linha. Para isso, todas as páginas vinculadas a itens dessa linha devem dizer o mesmo país, com pelo menos uma página.
   - **Divergências.** Quando a loja discorda de um valor que já existe (país da linha, ou bitola com diferença acima das tolerâncias da regra 2), nada muda. O caso entra em `divergencias.md`, em `dados-catalogo\loja2\`, com o valor nosso, o da loja e o endereço, para o Felipe decidir depois.
6. **Charutos novos.**
   - Entram no fim da linha certa, ou numa linha nova no fim do `CAT_LINES`, com nome, bitola e país.
   - O nome segue as regras da 2.17.0: a marca do catálogo na frente, "Nº", "Edição Limitada", sem tubo nem embalagem no nome.
   - Os ids que já existem não mudam.
   - A força de fabricante continua `null`, salvo quando um item novo de linha existente herda a força e a capa dela, como na 2.17.0.
7. **Força de varejo (`CAT_FV`).**
   - A "Fortaleza" da segunda loja é mapeada pela mesma `escalaVarejo`: Suave = 1, Suave a Médio = 2, Médio = 3, Médio a Forte = 4, Forte = 5. O termo "Médio-Forte" é o mesmo que "Médio a Forte". O que for ambíguo fica sem força.
   - Ela preenche o `CAT_FV` só onde a primeira loja não deu nada ('0').
   - Quando as duas lojas classificam o mesmo item com valores diferentes, o item fica com o valor da primeira, e o conflito vai para o relatório.
   - Os itens novos também recebem a força de varejo da segunda loja.
8. **Fora do app.**
   - Preço, nome e endereço da loja (Lei 9.294/1996, art. 3-A).
   - Pontuações de revistas: a fonte é de segunda mão.
   - A descrição de sabor da loja.

## Entregas

- **Em `dados-catalogo\loja2\`, fora do Git:**
  - os scripts: coleta, cruzamento e aplicação;
  - os dados brutos;
  - `divergencias.md`;
  - um relatório com os números: páginas lidas, itens novos, bitolas e países preenchidos, `CAT_FV` preenchido, recusados por incoerência.
- **No `index.html`:** linhas e itens acrescentados no fim, os campos vazios preenchidos e o `CAT_FV` estendido e preenchido. A versão sobe para 2.22.0.
- **Testes:**
  - o `curadoria.test.js` continua barrando preço, loja, código e embalagem no nome, e confere que os ids de antes não mudaram e que o `CAT_FV` está alinhado;
  - os testes de contagem que dependem do tamanho do catálogo são atualizados;
  - um teste novo confere que nenhuma linha ou item antigo perdeu país, bitola ou força.
- **`CLAUDE.md`:** a seção do catálogo e a pendência 4, com os números novos.

## Abordagens consideradas

- **Escolhida:** coleta em Node, como na 2.17.0, cruzando com os mapeamentos daquela versão e preenchendo só o que está vazio. As divergências vão para o Felipe decidir.
- **Recusada:** sobrescrever pelo "voto" das duas lojas. A loja erra (por exemplo, no comprimento do Montecristo Nº 4), e sobrescrever espalharia o erro.
- **Recusada:** só validar, sem acrescentar charutos. O Felipe aprovou a proposta completa.
