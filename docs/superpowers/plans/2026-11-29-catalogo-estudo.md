# Catálogo de estudo no Acervo (2.19.0): plano de implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: superpowers:subagent-driven-development ou superpowers:executing-plans (Nativo), tarefa por tarefa. Passos com caixas (`- [ ]`).

**Objetivo:** uma tela de estudo de todo o catálogo, aberta por um botão no Acervo, com busca e 12 filtros cruzados com contagem ao vivo e uma ficha didática por charuto. A força que falta é completada com uma escala de varejo, marcada como tal.

**Arquitetura:**
- **Dados:** a força de varejo entra num dado novo, `CAT_FV`, no bloco `@pure:curadoria`, alinhado a `CAT_ITEMS` sem mudar nenhum id. É gerada fora do repositório, a partir das páginas da loja.
- **Lógica:** fica toda em funções puras num bloco novo, `@pure:catalogo`: atributos de estudo por item, filtro, contagens cruzadas, ordem e raridade.
- **Interface:** uma `state.view` nova, `catalogo`. A lista e as contagens são trocadas sem redesenhar a tela inteira, como o Catálogo da Cesta. A folha de filtros fica num contêiner próprio fora do `#app`, como a folha "Iniciar sessão".

**Tecnologia:** HTML, CSS e JS ES5 num arquivo só (`index.html`); Node para os testes puros e os scripts de dados; navegador embutido para os testes de interface.

**Desenho:** `docs/superpowers/specs/2026-11-29-catalogo-estudo-design.md`.

## Restrições globais

- **Proibido:** preço, loja, link ou contato no app (Lei 9.294/1996, art. 3-A). A loja aparece só como "referência de varejo". Os endereços da loja ficam fora do Git.
- **Força:** a de fabricante ou crítica (`strength`) vale primeiro; a de varejo só completa e sempre mostra a fonte. A Cesta e o "Adicionar à cesta" não usam a de varejo.
- **Ids:** nenhum item do catálogo muda de id (`linha-índice`). A força de varejo entra sem reordenar nem inserir itens.
- **Dado ausente:** fica vazio e conta como "sem referência". Nada é inventado.
- **Faixas de ring:** fino até 44, médio de 45 a 51, grosso de 52 a 55, muito grosso de 56 em diante.
- **Faixas de comprimento:** curto até 115 mm, médio de 116 a 150, longo de 151 em diante.
- **Raridade:** lista fechada de termos, no rótulo da linha e no item (nunca na marca), na ordem de prioridade do desenho; Vintage só com ano de 1990 em diante.
- **Regras de sempre:** ES5; alvos de 44 px; de 360 a 390 px sem rolagem horizontal; temas claro e escuro; testes que não gravam.
- **Versão:** `APP_VERSION='2.19.0'`, com o `APP_BUILD` conferido (`date` e o horário do último commit). Push só com o OK do Felipe.

## Foco da revisão

1. **Digitar rápido na busca com os 1.287 itens a 360 px:** o campo não perde foco nem letra, e cada tecla redesenha só a lista e as contagens. Teste: Task 2 (tempo do filtro com as contagens) e Task 3 (foco e texto depois de várias teclas).
2. **Item sem bitola, país, capa ou força:** cai em "sem referência" em cada filtro e vai para o fim na ordem por força, ring ou comprimento. Teste na Task 2.
3. **Voltar da tela e entrar de novo:** a busca, os filtros, a ordem e a lista continuam como estavam, e o Acervo volta ao filtro em que estava. Teste na Task 3.
4. **Folha de filtros aberta numa lista longa:** a tela de trás fica `inert`; Esc fecha; o foco volta ao botão da dimensão; a contagem do "Ver N charutos" bate com a lista. Teste na Task 4.
5. **Charuto que entra no Acervo enquanto o estudo está aberto (sincronização):** a dimensão Acervo e o selo da linha mudam no próximo desenho, sem quebrar a ficha aberta. Teste na Task 5.

---

### Task 1: força de varejo (dados e `CAT_FV`)

**Arquivos:**
- Criar, fora do repositório, em `C:\Users\femep\Documents\ClaudeDesing\dados-catalogo\`:
  - `escala.json`, `faltam-escala.json`, `novos.json` e `cruza-ids.json` (cópias do scratchpad da 2.17.0, sem os endereços em nada que vá ao Git);
  - `vinculos-manuais.json`;
  - `le-escala.js` (lê as 189 páginas que faltam, uma por segundo);
  - `gera-fv.js` (monta o `CAT_FV` e o grava no `index.html`).
- Modificar `index.html`:
  - o `CAT_FV` logo depois de `CAT_ITEMS` (`@pure:curadoria`);
  - o `catalogItems` (`index.html:1207`);
  - um bloco novo `@pure:catalogo`, só com `escalaVarejo`, depois do segundo `@end:curadoria`.
- Testes: `tests/catalogo.test.js` (novo) e `tests/curadoria.test.js`.

**Interfaces:**
- Produz `escalaVarejo(texto: string) -> 1..5 | null`, com o mapeamento da tabela do desenho (sem acento e sem caixa):
  - Suave e Leve → 1;
  - Suave a Médio, Leve a Médio e Médio a Leve → 2;
  - Médio e Média → 3;
  - Médio a Forte, Médio-Forte, Média - Forte e "de média a forte" dentro de uma frase → 4;
  - Forte → 5;
  - qualquer texto com 3 graus ("Suave/Médio/Forte") → null.
- Produz `CAT_FV: {[lineId]: string}`, um caractere por item, na ordem de `CAT_ITEMS[lineId]`: `'0'` = sem, `'1'`..`'5'` = valor. Uma linha sem nenhum valor pode faltar.
- Produz, em cada item de `catalogItems()`, `forcaVarejo: 1..5 | null`. O `strength` não muda.

- [ ] **Passo 1: copiar os dados para `dados-catalogo\` e ler as 189 páginas que faltam.**
  - Copiar do scratchpad (`co-html/`): `escala.json`, `faltam-escala.json`, `novos.json`, `cruza.json` (reduzido a chave → id) e `paginas.json`, este só para conferir.
  - Rodar `le-escala.js` em segundo plano: 189 páginas, cerca de 4 min, com o mesmo agente de usuário e a mesma pausa da 2.17.0.
  - Esperado: `escala.json` com 947 entradas mais as que as 189 páginas trouxerem.
- [ ] **Passo 2: `vinculos-manuais.json`.** Para cada chave marcada `'existe'` no `co-regras.js` da 2.17.0, o id do item do catálogo que aquela decisão apontava.
  - A chave com mais de um candidato fica fora (ex.: `arturo fuente don carlos sangre de toro`, `vegafina 1998`, `arturo fuente hemingway short story`).
  - Esperado: um JSON chave → id, em que todo id existe em `catalogItems()`.
- [ ] **Passo 3: testes que falham.** Em `tests/catalogo.test.js`, que carrega os blocos `base`, `curadoria` e `catalogo` como o `curadoria.test.js`:
  ```js
  test('escalaVarejo: grafias da loja viram 1 a 5; ambíguo ou vazio vira null', () => {
    const f = X.escalaVarejo;
    [['Suave',1],['Leve',1],['Suave a médio',2],['Leve a Médio',2],['Médio a Leve',2],['Média',3],['Medio',3],
     ['Médio-Forte',4],['Média - Forte',4],['Médio á Forte',4],['é de média a forte e o final de boca é l',4],['Forte',5]]
      .forEach(([t, v]) => assert.strictEqual(f(t), v, t));
    [['Suave/Médio/Forte'],[''],[null],['Intenso']].forEach(([t]) => assert.strictEqual(f(t), null, String(t)));
  });
  ```
  Em `tests/curadoria.test.js`:
  - `'2.19.0: CAT_FV alinhado a CAT_ITEMS, só com 0 a 5'`: para toda chave, a linha existe, o comprimento é igual ao número de itens e o texto casa `/^[0-5]*$/`;
  - `'2.19.0: forcaVarejo nos itens, e strength igual ao de antes'`:
    - `strength` de `coh-1` = 4, `afox-20` = 5, `olm-0` = 4 e `bol-0` = 5 (os de antes);
    - pelo menos 700 itens com `forcaVarejo` de 1 a 5;
    - o resto com null.
  - `'2.19.0: a Cesta não usa a força de varejo'`: `scoreItem` de um item com `strength:null` e `forcaVarejo:2` não traz motivo nem aviso de força, e a ordem de `curate` sobre o catálogo real é a mesma com e sem o `forcaVarejo` nos itens.
- [ ] **Passo 4: rodar e ver falhar.** `node tests/catalogo.test.js` e `node tests/curadoria.test.js`. Esperado: FAIL ("escalaVarejo não encontrada", "CAT_FV ausente").
- [ ] **Passo 5: `escalaVarejo`** no bloco novo `@pure:catalogo`.
- [ ] **Passo 6: `gera-fv.js`.**
  - **Carrega:** `escalaVarejo` do `index.html` (vm) e os vínculos: itens novos pela 3ª coluna do `novos.json`, existentes pelo `cruza-ids.json` e pelo `vinculos-manuais.json`.
  - **Descarta a escala:**
    - do item novo com bitola vazia no `novos.json` cuja página trazia uma linha "Bitola:" (bitola recusada na 2.17.0);
    - do item existente cuja bitola da página difere da do catálogo em mais de 2 de ring ou 6 mm;
    - de toda descrição idêntica à de um produto de outra marca.
  - **Discordância:** duas páginas do mesmo item que discordam → '0'.
  - **Grava:** `var CAT_FV={…};` logo depois do `};` de `CAT_ITEMS`, em linhas de até 170 caracteres, e muda o `catalogItems` para pôr `forcaVarejo`.
  - **Rodar de novo:** substitui o `CAT_FV` anterior.
  - **Relatório:** itens com valor, descartados por motivo e discordâncias.
- [ ] **Passo 7: rodar e ver passar.** Os dois testes acima e as suítes `cesta`, `app` e `inicio`. Esperado: 0 falhas.
- [ ] **Passo 8: commit** `feat: força de varejo no catálogo (CAT_FV), separada da de fabricante`.

### Task 2: lógica do estudo (`@pure:catalogo`)

**Arquivos:** modificar o bloco `@pure:catalogo` do `index.html`; testes em `tests/catalogo.test.js`.

**Interfaces:**
- Consome `catalogItems()` (com `forcaVarejo`), `parseVitola`, `vitolaClass`, `normName` e `WRAPPERS`.
- Produz:
  - `ESTUDO_DIMS`: lista de `{id, rotulo, explica}`, na ordem dos botões. Os ids são `pais`, `forca`, `formato`, `capa`, `raridade`, `origem`, `marca`, `ring`, `comp`, `forma`, `acervo` e `degust`. Em `explica` vai o texto didático curto de cada filtro.
  - `raridadeDe(rotuloLinha, nomeItem) -> {v:'limitada'|'exclusivo'|'comemorativo'|'safra'|'regular', motivos:[string]}`, com os termos e a prioridade do desenho; `motivos` traz os termos achados, como escritos no nome.
  - `faixaRing(ring) -> 'fino'|'medio'|'grosso'|'muito'|''` e `faixaComp(mm) -> 'curto'|'medio'|'longo'|''`.
  - `forcaRef(it) -> {v:1..5|null, fonte:'fabricante'|'varejo'|''}`.
  - `estudoItens(itens, cigars, sessions) -> [{it, a}]`. Em `a` vão os valores por dimensão: string, ou `''` para "sem referência"; `acervo` é uma lista (`'estoque'`, `'acervo'` ou `'fora'`). Também vão `nota` (a média provada ou null) e `chave` (o nome normalizado, para a busca).
  - `estudoFiltra(lista, filtros, q) -> lista`. `filtros = {dim: [valores]}`. Dentro da dimensão as opções se somam (ou), entre dimensões se cruzam (e). `q` sem acento casa com `chave`.
  - `estudoFacetas(lista, filtros, q, dim) -> [{v, n}]`: as contagens da dimensão com os outros filtros aplicados. Traz todas as opções que existem no catálogo, inclusive com n = 0; `''` aparece como "sem referência".
  - `estudoOrdena(lista, ordem) -> lista`. `ordem` é `nome`, `forca`, `ring` ou `comp`; o "sem dado" vai para o fim.
  - `estudoSemFiltro(lista, filtros, q) -> [{dim, v, n}]`: quantos sobram tirando cada valor ativo.

- [ ] **Passo 1: testes que falham** em `tests/catalogo.test.js`:
  - `raridadeDe` com os casos:
    - `('Opus X','El Gran Opus Vintage 2020')` → safra;
    - `('Rare Pink Vintage 1960','Happy Ending')` → regular;
    - `('','Connossieur B (LCDH)')` → exclusivo;
    - `('','Siglo de Oro Year of The Rabbit')` → comemorativo;
    - `('','Cabildos Edição Limitada 2024')` → limitada;
    - `('Serie V Melanio','Gran Toro Edição Limitada 2024')` → limitada;
    - `('','Edición Limitada San José 13')` → limitada;
    - `('Serie 2','Reposado 10 Anos')` → safra;
    - `('','25 Anos')` → regular;
    - item com "Edição Limitada" e "Year of" → limitada, com os dois motivos.
  - **Faixas:**
    - `faixaRing`: 44 → fino, 45 → medio, 51 → medio, 52 → grosso, 55 → grosso, 56 → muito, null → '';
    - `faixaComp`: 115 → curto, 116 → medio, 150 → medio, 151 → longo.
  - **`forcaRef`:**
    - `{strength:4, forcaVarejo:2}` → `{v:4, fonte:'fabricante'}`;
    - `{strength:null, forcaVarejo:2}` → `{v:2, fonte:'varejo'}`;
    - os dois null → `{v:null, fonte:''}`.
  - **`estudoFiltra`, com um catálogo de teste de 6 itens:**
    - `{pais:['Cuba','Nicarágua']}` soma;
    - `{pais:['Cuba'], forca:['5']}` cruza;
    - `q='partagas'` acha "Partagás".
  - **`estudoFacetas`:** com `{pais:['Cuba']}` ativo, a contagem de `forca` conta só os cubanos, e a de `pais` ignora o próprio filtro.
  - **`estudoOrdena('forca')`:** sem força no fim.
  - **`estudoSemFiltro`:** com dois filtros que juntos dão 0, cada um diz quantos voltam sem ele.
  - **Desempenho:** `estudoItens` + `estudoFiltra` + `estudoFacetas` das 12 dimensões sobre os 1.287 itens reais em menos de 150 ms (`Date.now()`).
  - **Diário:** um charuto do Acervo em estoque e uma sessão concluída com nota dão `acervo` com estoque, `degust` igual a provado e `nota`.
- [ ] **Passo 2: rodar e ver falhar.** `node tests/catalogo.test.js`. Esperado: FAIL nos testes novos ("… não encontrada").
- [ ] **Passo 3: implementar as funções do Interfaces** no bloco `@pure:catalogo`. Os textos de `explica` são curtos, sem ensinar a tragar.
  - Ring: "a grossura, em 64 avos de polegada…".
  - Força: com o aviso de varejo do desenho.
  - Raridade: "vem do nome do charuto…".
- [ ] **Passo 4: rodar e ver passar.** `node tests/catalogo.test.js` e as outras suítes Node. Esperado: 0 falhas.
- [ ] **Passo 5: commit** `feat: lógica do Catálogo de estudo (filtros cruzados, raridade e força de referência)`.

### Task 3: tela, busca, lista e entrada no Acervo

**Arquivos:** modificar `index.html` (o `viewAcervo` em `index.html:2343`, o `render()`, os eventos e o CSS); teste novo `tests/ui-catalogo.js`, no estilo do `ui-curadoria.js`, que restaura o estado e não grava.

**Interfaces:**
- Consome a Task 2.
- Produz:
  - `state.estudo = {q, f:{}, ordem:'nome', n:40, ficha:null, dim:null, de:{acvFilter, scroll}}`, que vive enquanto o app está aberto;
  - `state.view='catalogo'`;
  - os `data-act` `estudo-abrir`, `estudo-voltar` e `estudo-mais`;
  - o campo `#estudo-q`, o `select#estudo-ordem` e a região `#estudo-lista`, que é trocada sozinha.

- [ ] **Passo 1: testes que falham** em `tests/ui-catalogo.js`:
  - `'o Acervo tem o botão Catálogo abaixo das abas, inclusive vazio'` (texto "Catálogo · estude 1.287 charutos", ≥ 44 px);
  - `'abrir mostra a busca, a ordem e 40 linhas'`;
  - `'digitar "behike" mostra só os Behike, sem perder o foco nem o cursor'` (com 3 teclas seguidas);
  - `'Mostrar mais acrescenta 40'`;
  - `'ordem por força deixa os sem força no fim'`;
  - `'Voltar leva ao Acervo no mesmo filtro, e entrar de novo devolve a busca e a lista'`;
  - `'linha mostra país · formato · bitola, a força em pontos com a fonte e os selos de raridade e do diário'`;
  - `'sem rolagem horizontal a 360 px'`.
- [ ] **Passo 2: rodar e ver falhar** no navegador:
  ```js
  eval(await (await fetch('/tests/ui-catalogo.js?' + Date.now())).text())
  ```
  Esperado: FAIL.
- [ ] **Passo 3: implementar.**
  - O botão vai logo abaixo das abas do Acervo; com o Acervo vazio, no lugar delas.
  - A busca segue o padrão `data-catq`: um evento de input que troca só `#estudo-lista`, com uma espera de 120 ms.
  - A linha da força de varejo tem os pontos vazados e o texto "varejo".
- [ ] **Passo 4: rodar e ver passar** a 360 e 390 px; `ui-guia`, `ui-inicio`, `ui-cesta` e `ui-curadoria` continuam sem FAIL.
- [ ] **Passo 5: commit** `feat: tela do Catálogo de estudo, com busca e lista`.

### Task 4: folha de filtros, chips e resultado vazio

**Arquivos:** modificar `index.html`: um contêiner `<div id="estudo-folha"></div>` ao lado de `#inicio-folha` (`index.html:482`), a folha, os chips e o vazio, e o CSS. Testes em `tests/ui-catalogo.js`.

**Interfaces:**
- Consome `estudoFacetas`, `estudoSemFiltro` e `ESTUDO_DIMS`.
- Produz:
  - `estudo-dim` (abre a folha da dimensão `data-id`);
  - `estudo-opcao` (`data-dim`, `data-v`; `role="checkbox"` e `aria-checked`);
  - `estudo-dim-limpar`, `estudo-folha-fechar`, `estudo-tira` (`data-dim`, `data-v`) e `estudo-limpar`.

- [ ] **Passo 1: testes que falham:**
  - `'a folha de País mostra a explicação e as opções com a contagem, e "sem referência"'`;
  - `'marcar Cuba atualiza as contagens de Força e o "Ver N charutos"'`;
  - `'opção com 0 fica desativada e visível'`;
  - `'Cuba ou Nicarágua soma; com Força 5, cruza'`;
  - `'chips com × tiram o filtro; Limpar tira todos'`;
  - `'com a folha aberta, a tela de trás fica inert; Esc fecha e o foco volta ao botão'`;
  - `'combinação sem resultado mostra "Nenhum charuto com essa combinação" e quantos voltam sem cada filtro, com um toque para tirá-lo'`;
  - `'a folha de Força tem o aviso de varejo, sem nome de loja'`;
  - `'a folha de Marca tem uma busca'`;
  - `'opções e botões com 44 px'`.
- [ ] **Passo 2: rodar e ver falhar.**
- [ ] **Passo 3: implementar.**
  - Os botões de dimensão rolam na horizontal e mostram quantas opções estão marcadas.
  - Força e ring aceitam vários valores (o "faixa" do desenho é marcar valores seguidos).
  - A folha usa o padrão da folha "Iniciar sessão": `#app` inert e o foco preservado com `preventScroll`.
- [ ] **Passo 4: rodar e ver passar**, com as outras `ui-*.js` sem FAIL.
- [ ] **Passo 5: commit** `feat: filtros cruzados com contagem, chips e sugestões no resultado vazio`.

### Task 5: ficha didática e atalho na Cesta

**Arquivos:** modificar `index.html` (a ficha expandida no lugar, dentro de `#estudo-lista`, e o atalho no `catListHtml`, em `index.html:2542`); testes em `tests/ui-catalogo.js` e `tests/ui-curadoria.js`.

**Interfaces:**
- Consome `forcaRef`, `raridadeDe`, `vitolaClass`, `ringEffect`, `WRAPPERS`, `TERROIR` (`terroirOf`), `cutTipOf` e `addFromCatalog`.
- Produz `estudo-ficha` (`data-id`, `aria-expanded`), `estudo-linha` (filtra pela linha do item) e `estudo-abrir`, também na Cesta.

- [ ] **Passo 1: testes que falham:**
  - `'tocar numa linha abre a ficha no lugar, com formato e duração, ring, capa, terroir, força com a fonte, raridade com o motivo e corte'`;
  - `'item com força de fabricante e de varejo mostra as duas'`;
  - `'item só com força de varejo mostra o aviso "Força de varejo: classificação de uma loja, aproximada; a de fabricante ou crítica vale primeiro."'`;
  - `'item sem bitola diz o que falta, sem inventar'`;
  - `'"Ver só esta linha" filtra pela linha'`;
  - `'"Adicionar à cesta" aparece, e "Ver no Acervo" no lugar quando o charuto já está lá; sem clicar em Adicionar, porque grava'`;
  - `'um charuto que entra no Acervo com a ficha aberta (S.cigars trocado e __t.rerender()) muda a dimensão Acervo e o selo, e a ficha continua aberta'`;
  - em `ui-curadoria.js`: `'o Catálogo da Cesta tem "Estudar o catálogo completo", que abre a tela'`.
- [ ] **Passo 2: rodar e ver falhar.**
- [ ] **Passo 3: implementar.**
  - A ficha reaproveita as partes do `fichaHtml` do Acervo, com um item do catálogo.
  - "Adicionar à cesta" usa a mesma `addFromCatalog`, sem a força de varejo.
- [ ] **Passo 4: rodar e ver passar.**
- [ ] **Passo 5: commit** `feat: ficha didática no Catálogo de estudo e atalho na Cesta`.

### Task 6: versão 2.19.0, documentação e verificação

- [ ] **Passo 1:**
  - `APP_VERSION='2.19.0'`, com o `APP_BUILD` conferido;
  - no `CLAUDE.md`:
    - a versão;
    - o Catálogo de estudo, com a entrada, as dimensões, a força de varejo e a raridade;
    - o `CAT_FV` e como gerá-lo de novo (`dados-catalogo\gera-fv.js`);
    - os testes novos (`catalogo.test.js` e `ui-catalogo.js`) nas listas de testes.
- [ ] **Passo 2: verificação final.**
  - **Node:** todas as suítes, inclusive `fase2` e `fase3` do SQL, com 0 falhas.
  - **Navegador:** os sete `ui-*.js` a 360 e 390 px, nos temas escuro e claro, sem FAIL e com o console limpo. Com o painel escondido, disparar a rodada na página e ler o resultado depois.
- [ ] **Passo 3: commit** `feat: 2.19.0 com o Catálogo de estudo`.
- [ ] **Passo 4 (com OK do Felipe):** publicar e conferir no ar.
