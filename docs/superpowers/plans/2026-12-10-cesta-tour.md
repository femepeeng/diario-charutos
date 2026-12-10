# Cesta do Tour no Diário: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A aba Conta › Cesta passa a sugerir a cesta do Tour do Conhecimento: a de maior variedade que cabe num valor, com preço, loja e pagamento. Ela tira da sugestão o que o Felipe já provou e o que tem em Estoque, e o pedido entra em "Pedidos enviados".

**Architecture:** o motor do Tour (`tour.js` e `mapas.js`) e os dados (`dados.js`) entram no `index.html` do Diário em três `<script id>` próprios. Quem grava esses três blocos é o `gera-dados.js` do Tour, nunca a mão. Um bloco puro novo, `@pure:cestatour`, liga o diário ao motor. A tela nova, `viewCestaTour`, entra no lugar da `viewCesta` quando `CESTA_MODO==='tour'`. A Cesta antiga fica inteira e volta com `CESTA_MODO='classica'`.

**Tech Stack:** HTML, CSS e JS num arquivo só, sem build. O código do Diário segue ES5; o motor do Tour é ES2020, isolado no próprio `<script>`. Os testes rodam em Node (`vm`) e no navegador do preview `diario`.

**Spec:** `docs/superpowers/specs/2026-12-10-cesta-tour-design.md`

## Global Constraints

- **Volta:** `CESTA_MODO` com `'tour'` (padrão) ou `'classica'`. Com `'classica'`, a Cesta da 2.28.0 aparece inteira e os testes dela passam.
- **Preço só na tela e no texto do pedido.** Nunca no IndexedDB, no backup nem no clube. O item do pedido enviado guarda só `{key, name, bitola, origin, strength, wrapper, cigarId, veio}`, como hoje.
- **Estado no aparelho:** `localStorage diario-cesta-tour` guarda só as escolhas (quantidade, valor, loja, pagamento, origem, filtros), fora do backup e do clube. `wipeLocalForAccount` também a apaga.
- **Motor do Tour inalterado:** o conteúdo dos três `<script>` é o dos arquivos do Tour, só com `</script` trocado por `<\/script` (a mesma regra do `gera-dados.js`).
- **Navegador sem o motor:** sem `window.Tour`, `window.Mapas` ou `window.TOUR_DADOS`, a Cesta mostra "Este navegador não roda a sugestão da cesta." e os Pedidos enviados. O resto do app continua.
- **Interface:** 360 px sem rolagem horizontal, alvos de 44 px, temas claro e escuro pelos tokens. "Novo" é escrito, não só indicado pela cor. Nada de emoji como ícone: o ✕ do Tour vira o botão "Trocar".
- **Versão:** `APP_VERSION='2.29.0'`, `APP_BUILD` com a data do `date` do dia do commit. Sem SQL.
- **Commits:** adicionar arquivo por arquivo, nunca `git add -A`. Nunca comitar `tests/_antigo-*.js`. Trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push só com o OK do Felipe.

## Review Focus

1. **Diário vazio** (nenhum charuto, nenhuma sessão): a sugestão funciona, sem pontos de "já conhecido" e sem erro. Teste na Task 2.
2. **Charuto em Estoque sem sessão e com o mesmo nome de um item do cardápio:** sai da sugestão. Teste na Task 2.
3. **`diario-cesta-tour` corrompida ou com valores fora da faixa** (texto, quantidade 0 ou 999, loja que não existe mais, filtro de dimensão desconhecida): volta ao padrão campo a campo, sem quebrar a aba. Teste na Task 2; a loja inexistente cai na C2Go, na Task 3.
4. **Nenhuma cesta possível** (valor baixo demais ou filtros que esvaziam): aparece a mensagem do motor, com o "devolver todos" quando houver trocados. Teste na Task 3.
5. **Um `render()` em segundo plano** (sincronização) com a cesta na tela: a opção vista, os trocados e o texto editado no campo do pedido não somem. Teste na Task 3.

---

### Task 1: O Tour embute o motor e os dados no `index.html` do Diário

**Files:**
- Create: `…\Charutos\Tour do Conhecimento\embute-diario.js` (fora dos dois repositórios, como o `gera-dados.js`)
- Create: `…\Charutos\Tour do Conhecimento\teste-embute.js`
- Modify: `…\Charutos\Tour do Conhecimento\gera-dados.js` (no fim, chamar o embute)
- Modify: `repo-diario/index.html` (três `<script>` vazios logo depois de `<script src="supabase.js"></script>`; depois, preenchidos pelo `gera-dados.js`)
- Create: `repo-diario/tests/cestatour.test.js`

**Interfaces:**
- Produces: `embute(html: string, partes: {motor, mapas, dados}: strings) -> string`. Troca o conteúdo de `<script id="tour-motor">…</script>`, `<script id="tour-mapas">…</script>` e `<script id="tour-dados">…</script>`. Cada marcador deve aparecer exatamente uma vez; senão, lança `Error('marcador tour-… ausente ou repetido no index.html do Diário')`.
- Produces: no navegador, `window.Tour`, `window.Mapas` e `window.TOUR_DADOS`.
- Produces: em `tests/cestatour.test.js`, o auxiliar `carregaTour()`. Ele extrai os três `<script>` do `index.html` e os roda num `vm`, cujo contexto tem `window` igual ao próprio contexto. Devolve `{Tour, Mapas, TOUR_DADOS}`.

- [ ] **Step 1: Escrever os testes que falham**
  - `teste-embute.js`:
    - `embute` troca os três blocos num HTML de exemplo e mantém o resto byte a byte.
    - Lança erro com marcador ausente e com marcador repetido.
    - Troca `</script` por `<\/script` no conteúdo.
    - Rodar duas vezes dá o mesmo resultado.
  - `tests/cestatour.test.js`, caso `motor embutido`:
    - `carregaTour()` devolve `Tour.sugere`, `Mapas.provados` e `TOUR_DADOS.abas.Todos` não vazio.
    - `Tour.montaBase(TOUR_DADOS.abas, [], TOUR_DADOS.lojas).cands.length > 0`.
- [ ] **Step 2: Rodar e ver falhar.**
  - `node teste-embute.js`. Esperado: FAIL, módulo ausente.
  - `node tests/cestatour.test.js`. Esperado: FAIL, `tour-motor` não encontrado.
- [ ] **Step 3: Implementar `embute`, os três `<script>` vazios no Diário e a chamada no fim do `gera-dados.js`.**
  - O `gera-dados.js` passa os textos de `tour.js`, `mapas.js` e do `js` de dados que ele acabou de montar.
  - Ele grava o `index.html` do Diário só se o conteúdo mudou.
  - Mensagem: `Diário: motor e dados embutidos (N KB)`.
  - Sem o `index.html` do Diário: um aviso, sem erro.
- [ ] **Step 4: Rodar `atualizar-dados.cmd` (ou `node gera-dados.js`) e os testes.**
  - Esperado: `teste-embute.js` passa, e `tests/cestatour.test.js` dá `motor embutido` ok.
  - `git diff --stat` no Diário mostra só o `index.html`, uns 510 KB a mais.
- [ ] **Step 5: Os testes antigos continuam passando.**
  - Rodar `node tests/<x>.test.js` para os 10 arquivos de Node.
  - Esperado: os mesmos números de antes. Eles leem `@pure:` e funções pelo nome, e o motor não tem esses marcadores.
- [ ] **Step 6: Commit no Diário:** `git add index.html tests/cestatour.test.js`, com a mensagem `feat(cesta): motor e dados do Tour embutidos no index.html`. Os arquivos do Tour ficam fora de Git.

### Task 2: Bloco puro `@pure:cestatour`

**Files:**
- Modify: `repo-diario/index.html` (bloco `/* @pure:cestatour */ … /* @end:cestatour */`, em ES5, depois do `@pure:cesta`)
- Test: `repo-diario/tests/cestatour.test.js` (carrega `@pure:base`, `@pure:curadoria` e `@pure:cestatour`, mais `carregaTour()`)

**Interfaces:**
- Consumes: `Mapas.provados(diario, abas)`, `Mapas.pedidoTexto(itens, pag)`, `Mapas.capaChave(capa)`, `Mapas.FORCAS` e `normName` (curadoria).
- Produces:
  - `cestaTourConhecidos(cigars, sessions, abas, M) -> hist[]`.
    - Devolve `M.provados({cigars, sessions: sessões concluídas + uma sessão sintética {status:'concluida', cigarId, cigarName, thirds:[]} para cada charuto com 'estoque' no status e sem sessão concluída}, abas)`.
    - Cada item sai com `forca = forca || forcaRef`.
    - Um charuto em Estoque que também foi provado aparece uma vez só.
  - `cestaTourPedidoItem(x, M) -> {key, name, bitola, origin, strength, wrapper, cigarId:null, veio:false}`.
    - Os campos vêm de `x.nome`, `x.bitola`, `x.pais`, `M.FORCAS.indexOf(x.forca)+1||null` e `M.capaChave(x.capa)`; `key = normName(x.nome)`.
    - Sem preço, sem loja e sem url.
  - `cestaTourTexto(itens, pag, loja, M) -> string`.
    - Na C2Go é `M.pedidoTexto(itens, pag)`.
    - Nas outras lojas, a 1ª linha vira `Lista de compra (<loja>):`, como no Tour.
  - `cestaTourLoad(raw) -> {v:1, n, orc, loja, pag, cats[], filtros{}, ringMin, ringMax}`.
    - Padrão: `{v:1, n:5, orc:600, loja:'C2Go', pag:'pix', cats:['Cubanos','Fora de Cuba','Nacionais'], filtros:{}, ringMin:0, ringMax:0}`.
    - `n` é inteiro de 1 a 30. `orc` vai de 1 a 100000.
    - `pag` é `'pix'` ou `'cartao'`. `loja` é texto não vazio de até 60 letras (ou `'*'`).
    - `cats` é um subconjunto das 3 categorias; vazio vira o padrão.
    - `filtros` aceita só as chaves `pais`, `formato`, `forca`, `capa` e `marca`, com listas de textos (até 50 por chave).
    - `ringMin` e `ringMax` vão de 20 a 80 ou valem 0.
    - Cada campo inválido volta ao padrão sozinho.
  - `cestaTourSave(st) -> string` (JSON dos mesmos campos).

- [ ] **Step 1: Escrever os testes que falham** em `tests/cestatour.test.js`:
  - **`conhecidos: diário vazio`:** `[]`; e `Tour.montaBase(abas, [], lojas).cands.length` é igual ao valor com os conhecidos vazios.
  - **`conhecidos: provado e estoque`:**
    - Diário com 1 sessão concluída de "Cohiba Robusto", 1 sessão aberta de outro charuto e 1 charuto `status:'estoque'` sem sessão, de nome "Bolívar Belicosos Finos".
    - Devolve 2 itens (a sessão aberta não conta).
    - Em `Tour.montaBase(abas, hist, lojas).cands`, nenhum candidato tem `chave` igual à desses dois itens.
  - **`conhecidos: estoque já provado aparece uma vez`.**
  - **`conhecidos: força de referência`:** o charuto em Estoque com `strength:3` sai com `forca:'Médio'`.
  - **`pedido item sem preço`:** `Object.keys` é igual à lista acima, e `JSON.stringify` não contém `preco`, `R$` nem `http`.
  - **`texto C2Go e loja`:**
    - Na C2Go, termina com `\nPagamento: Pix`.
    - Em outra loja, começa com `Lista de compra (Loja X):`.
  - **`load: lixo e faixas`:**
    - `cestaTourLoad('x')` e `cestaTourLoad(null)` devolvem o padrão.
    - `{n:0, orc:-5, pag:'boleto', cats:['Marte'], filtros:{sabor:['a'], pais:[1,'Cuba']}, ringMin:5}` volta ao padrão em cada campo; o filtro fica `{pais:['Cuba']}`.
    - `{n:30.7}` vira `n:30`.
  - **`save ida e volta`:** `cestaTourLoad(cestaTourSave(x))` devolve `x`.
- [ ] **Step 2: Rodar `node tests/cestatour.test.js`.** Esperado: FAIL nos casos novos, função ausente; `motor embutido` ok.
- [ ] **Step 3: Implementar o bloco em ES5,** com as assinaturas acima. `M` é passado como argumento, e o bloco não lê `window`.
- [ ] **Step 4: Rodar `node tests/cestatour.test.js`.** Esperado: todos os casos ok.
- [ ] **Step 5: Commit:** `git add index.html tests/cestatour.test.js`, com a mensagem `feat(cesta): ligação do diário com o motor do Tour`.

### Task 3: Tela da Cesta do Tour e a chave `CESTA_MODO`

**Files:**
- Modify: `repo-diario/index.html`:
  - `var CESTA_MODO='tour';` perto do `APP_VERSION`.
  - `state.tour`.
  - `viewCestaTour` e os auxiliares de desenho.
  - Ramo no `render()`, linha `else if(state.tab==='cesta')`.
  - Casos de `data-act` e `data-change`.
  - CSS.
  - Gancho `__t.cestaModo`.
  - `wipeLocalForAccount` apaga `diario-cesta-tour`.
- Create: `repo-diario/tests/ui-cesta-tour.js`
- Modify: `tests/ui-cesta.js`, `tests/ui-curadoria.js` e `tests/ui-catalogo.js`. Cada um põe `__t.cestaModo('classica')` no começo e devolve o modo anterior no `finally`.
- Modify: `tests/app.test.js` (`wipeLocalForAccount` também apaga `diario-cesta-tour`)

**Interfaces:**
- Consumes: Task 2 (`cestaTourConhecidos`, `cestaTourPedidoItem`, `cestaTourTexto`, `cestaTourLoad`, `cestaTourSave`), `Tour.montaBase`, `Tour.sugere`, `Tour.opcoes`, `Tour.resumo`, `Tour.DIMS`, `enviadosHtml`, `copyPedido`, `cesta.enviados`, `cestaPersist` e `uid`.
- Produces:
  - `state.tour = {op (o que vem de cestaTourLoad), base, baseKey, res:{cestas, msg, p}|null, idx, fora:{chave:1}, texto, msg}`. Fica só na memória, exceto `op`.
  - `__t.cestaModo(v?) -> modo atual`. Com `v`, troca o modo e chama `render()`.

**Comportamento:**

| Peça | Regra |
|---|---|
| Base | `Tour.montaBase(TOUR_DADOS.abas, cestaTourConhecidos(...), TOUR_DADOS.lojas)`. É refeita só quando muda `baseKey` = quantidade de charutos + quantidade de sessões + maior `updatedAt` dos dois. |
| Cabeçalho | "N charutos possíveis · X provados e Y em estoque ficam de fora". Embaixo, uma linha por loja: "Loja: N charutos · preços de DD/MM". Com mais de 45 dias aparece "(preços com mais de 45 dias)", também em texto. |
| Campos | Quantidade, Valor máximo (R$), Loja (as lojas da base mais "Todas as lojas" `*`), Pagamento (Pix, Cartão (até 6x)) e as 3 origens. Cada mudança grava `diario-cesta-tour`. Uma loja salva que não existe mais vira C2Go. |
| Filtros | Um `<details>` "Filtros · N ativos", com ring de/até e uma folha de checkboxes por dimensão, com as contagens de `Tour.opcoes(base, k, loja)` e "Limpar filtros". |
| Sugerir | O botão "Sugerir cesta" mostra "Montando a cesta…" e roda o motor num `setTimeout(…, 20)`. Com "Todas as lojas", junta as melhores de cada loja, como o Tour (`sugerir` do Tour). Esvazia `fora`. |
| Resultado | "Opção i de N" com ‹ e › de 44 px (`aria-label` "Opção anterior" e "Próxima opção"). Total, sobra, o valor no outro pagamento (só na C2Go) e os pontos. Depois, o resumo das 5 dimensões, com a etiqueta "novo" escrita em cada valor ainda não conhecido. |
| Charuto | Um cartão por charuto, sem tabela: nome, produto, bitola · país · formato · força · capa (o dado ausente aparece como "—") e o preço. Fora da C2Go, o link "ver no site" (`target="_blank" rel="noopener"`). O botão "Trocar" (44 px, `data-act="tour-trocar"`) põe a chave em `fora` e sugere de novo. |
| Trocados | "Tirados desta busca: …" com "Devolver todos". |
| Sem cesta | A `msg` do motor num cartão, mais "Tirados…", quando houver. |
| Pedido | Um campo de texto (`#tour-pedido`, editável) com `cestaTourTexto`. A edição fica em `state.tour.texto` e sobrevive ao `render()`. |
| Botões na C2Go | "Enviar pelo WhatsApp": usa `navigator.share` se existir; senão, abre `https://wa.me/?text=`. "Copiar". Os dois gravam em Pedidos enviados quando dão certo. Se a cópia falhar, o texto fica selecionado e aparece "Já enviei". |
| Botões nas outras lojas | "Copiar lista" (não grava) e "Já comprei", que grava em Pedidos enviados. |
| Gravar o pedido | `cesta.enviados.push({id: uid(), em, seg:'todos', loja, itens: itens.map(cestaTourPedidoItem), texto})`, depois `cestaPersist()` e `render()`, e o aviso "Pedido guardado em Pedidos enviados." O texto guardado é o do campo, sem os preços: o `cestaTourTexto` não tem preço. A partir daí, "Chegou" e "Guardar no estoque" funcionam como hoje. |
| Ordem da aba | `enviadosHtml()`, depois o painel "Montar a cesta" e o resultado. Sem o Catálogo da Cesta antiga; o Catálogo de estudo continua no Acervo. |
| Foco | O `render()` devolve o foco ao mesmo campo ou botão (o mesmo `data-act`, `data-chave` ou `id`), como o resto do app. |

- [ ] **Step 1: Escrever `tests/ui-cesta-tour.js`** (o padrão do `ui-mapas.js`: guarda e devolve `state`, a chave `diario-cesta-tour` e `cesta.enviados` no `finally`; conta as escritas no IndexedDB e espera 0). Verificações:
  - A aba Cesta mostra "Montar a cesta" e os campos.
  - `__t.cestaModo('classica')` mostra a Cesta antiga (o texto "Catálogo" da Cesta), e a volta ao `'tour'` restaura a nova.
  - O cabeçalho conta os provados e o Estoque de um diário falso, só na memória.
  - Sugerir com o padrão dá ≥1 opção, com N cartões e preço em cada um.
  - ‹ e › trocam a opção.
  - "Trocar" tira o charuto, e ele aparece em "Tirados…"; "Devolver todos" esvazia a lista.
  - Valor 1: aparece a mensagem do motor, sem cartão (Review Focus 4).
  - Mudar a quantidade grava `diario-cesta-tour`. A chave corrompida abre com o padrão, e uma loja salva inexistente vira C2Go (Review Focus 3).
  - Loja on-line: "ver no site" e "Já comprei", sem "Enviar pelo WhatsApp".
  - "Já comprei" (com `cesta.enviados` guardado para restaurar) cria um pedido sem `preco` nem `R$` nos itens.
  - Um `render()` em segundo plano mantém a opção, os trocados e o texto editado (Review Focus 5).
  - Sem `window.Tour` (trocado só na memória), aparece a mensagem do navegador.
  - Alvos de 44 px; nada passa de 360 px na horizontal; a etiqueta "novo" é texto.
- [ ] **Step 2: Rodar no preview `diario` (aba seed):** `eval(await (await fetch('/tests/ui-cesta-tour.js?'+Date.now())).text())`. Esperado: FAIL, "Montar a cesta" ausente.
- [ ] **Step 3: Implementar.** A chave, o estado, a tela, os eventos, o CSS, o gancho e o `wipeLocalForAccount`. Acrescentar a chave `diario-cesta-tour` ao teste do `wipeLocalForAccount` em `tests/app.test.js` primeiro e vê-lo falhar.
- [ ] **Step 4: Rodar o `ui-cesta-tour.js`.** Esperado: todas ok. Depois, a suíte inteira:
  - Os 11 arquivos de Node (com `cestatour`).
  - Os 14 de interface (com `ui-cesta-tour`); o `ui-cesta`, o `ui-curadoria` e o `ui-catalogo` já em modo clássico.
  - Esperado: 0 falhas. Conferir a 360 px nos dois temas e tirar uma captura de tela.
- [ ] **Step 5: Commit:** `git add index.html tests/ui-cesta-tour.js tests/ui-cesta.js tests/ui-curadoria.js tests/ui-catalogo.js tests/app.test.js`, com a mensagem `feat(cesta): Cesta do Tour com preço, lojas e o diário (CESTA_MODO)`.

### Task 4: Versão, regras e documentação

**Files:**
- Modify: `repo-diario/index.html` (`APP_VERSION='2.29.0'`, `APP_BUILD` pelo `date`)
- Modify: `repo-diario/CLAUDE.md`:
  - Linha da versão.
  - **Conteúdo** (regra): "Exceção desde 2.29.0 (decisão do Felipe, 10/12/2026): a Cesta mostra preço, loja e link das lojas do Tour; se o app for comercializado, voltar a `CESTA_MODO='classica'` e tirar os três `<script>` do Tour."
  - Seção **Cesta** reescrita para o modo Tour, mantendo a descrição da clássica como "modo clássico".
  - `diario-cesta-tour` no Modelo de dados.
  - Testes (`cestatour.test.js`, `ui-cesta-tour.js`, o modo clássico nos três testes de interface).
  - Como atualizar os preços: `atualizar-precos.cmd` e `atualizar-dados.cmd` no Tour, e depois commit no Diário.
- Modify: `docs/superpowers/specs/2026-12-10-cesta-tour-design.md`. Uma linha: o `mapas.js` também é embutido, pelo `provados` e pelo `pedidoTexto`.
- Fora do repositório: a tarefa agendada `tour-precos-mensal` passa a comitar também o `index.html` do Diário, sem push. Pedir o OK do Felipe antes de mudar a tarefa.

- [ ] **Step 1: Rodar `date`, trocar a versão e rodar `node tests/inicio.test.js`.** Esperado: ok.
- [ ] **Step 2: Escrever a documentação acima.**
- [ ] **Step 3: Commit:** `git add index.html CLAUDE.md docs/superpowers/specs/2026-12-10-cesta-tour-design.md docs/superpowers/plans/2026-12-10-cesta-tour.md`, com a mensagem `chore: versão 2.29.0 (Cesta do Tour)`.
