# Régua de bitola: plano de implementação (2.23.0)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** criar a tela Régua de bitola. Ela abre por quatro caminhos: a Escola, a ficha do Catálogo de estudo, a Início (depois do Guia de bolso) e o ícone do tipo de charuto em cada cartão do Acervo.

**Arquitetura:**
- As funções puras (conversões, vitolas, zonas do mapa e SVGs) ficam num bloco novo `@pure:regua`. Ele é carregado no Node junto com `@pure:base` e os blocos `@pure:curadoria`, onde estão `vitolaClass`, `parseVitola`, `isFig`, `fmtFromName` e `normName`.
- A tela é `state.view='regua'`, com `state.regua`. Os controles redesenham só as partes da régua, sem `render()`.
- O protótipo aprovado (`C:\Users\femep\Documents\ClaudeDesing\prototipos\regua-bitola.html`, fora do Git) é a referência visual e de geometria.

**Tecnologia:** PWA de um arquivo só, em ES5, com SVG em texto.

**Desenho:** `docs/superpowers/specs/2026-12-01-regua-bitola-design.md`

## Restrições globais

- Use sempre as regras do app: o formato vem de `vitolaClass`, as faixas de `faixaRing` e `faixaComp`, e a leitura de bitola de `parseVitola`. Nenhuma regra nova de formato.
- Limites dos controles: comprimento de 76 a 241 mm e ring de 26 a 70, ambos com passo 1. Medida fora dos limites é limitada, e a nota mostra a medida real.
- Ao abrir pela Escola ou pela Início, a régua começa em 124 mm, ring 50, parejo.
- Mapa: comprimento de 80 a 240 mm no eixo x e ring de 26 a 70 no y. As áreas são derivadas das fronteiras do `vitolaClass`, e um teste confere toda a grade de valores inteiros.
- "No catálogo": conta os itens a até 3 mm **e** até 1 ring, e mostra os 5 mais próximos pela distância |Δmm|/3 + |Δring|.
- Ícone do Acervo:
  - escala comum de 200 mm = 84 px;
  - a medida vem, nesta ordem, da bitola do próprio charuto, do item do catálogo com o mesmo `normName` (só se houver um), da medida típica do formato do nome, ou de nada (sem ícone);
  - figurado (`isFig`) desenha a Pirâmide.
- Textos exatos:
  - na Início, o título "Régua de bitola", o subtítulo "Formatos, medidas e composição", a frase "Mexa no comprimento e no ring e veja o formato mudar." e o botão "Abrir a régua";
  - na Escola, o botão "Abrir a régua de bitola";
  - no Catálogo de estudo, o botão "Ver na régua";
  - no ícone, o rótulo acessível "Ver na régua: <formato>, <len> x <ring>" e, quando vier da medida típica, o texto "medida típica";
  - a nota de fonte "Medidas das vitolas de galera: Habanos S.A. e tabela de nomes de fábrica. Toro e Gordo são medidas comuns de mercado.";
  - a legenda do mapa "As faixas são uma simplificação do app: cada fabricante dá o nome que quer.";
  - as contas "ring = diâmetro em mm ÷ 0,397", "diâmetro em mm = ring × 0,397" e "polegadas = mm ÷ 25,4".
- ES5 no `index.html`, `esc()` em todo texto (inclusive dentro dos SVGs), alvos de toque de pelo menos 44 px (o mapa tem os controles deslizantes como equivalente), 360 a 390 px sem rolagem horizontal, temas claro e escuro pelos tokens, rótulos do SVG com pelo menos 10 px reais a 360 px. Sem emoji, sem preço, loja ou link.
- O estado fica só na memória: nada vai para o banco local, o backup ou o clube. Os testes de interface não gravam nada.
- Commits na `main` local, sem push e sem `git add -A`. As mensagens terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Não apagar `tests/_antigo-*.js`.

## Pontos de atenção na revisão

1. Um `render()` da sincronização enquanto o controle está com o foco não pode perder a medida nem o foco. Teste no `ui-regua.js` (Task 2).
2. Bitolas estranhas no Acervo ('5 x 50', '150 x 23 mm', 'x', '', null, '70 x 7 mm') dão a medida certa ou caem no próximo passo da ordem, sem quebrar. Teste no `regua.test.js` (Task 1).
3. Um item do catálogo fora dos limites (Puritos de 70 x 18, um comprimento de 260) abre limitado e com a nota da medida real. Testes no `regua.test.js` e no `ui-regua.js` (Tasks 1 e 2).
4. Um toque no mapa fora da área (nos eixos ou nas margens) é ignorado. Teste de `reguaMapaPonto` no `regua.test.js` (Task 1).
5. A 360 px, o cartão do Acervo com um charuto longo (ícone de 241 mm) não cria rolagem horizontal. Teste no `ui-regua.js` (Task 3).

---

### Task 1: Funções puras da régua

**Arquivos:**
- `index.html`: o bloco novo `/* @pure:regua */ … /* @end:regua */`, logo depois do `@end:catalogo`.
- Teste novo: `tests/regua.test.js`. Ele carrega `@pure:base`, todos os `@pure:curadoria` e `@pure:regua`, como faz o `catalogo.test.js`.

**Interfaces produzidas:**
- `REGUA_LIM = {lenMin:76, lenMax:241, ringMin:26, ringMax:70}`.
- `REGUA_VITOLAS`: uma lista de `[chip, galera, len, ring, forma, fonte]`, na ordem da tabela do desenho. `fonte` é `'habanos'`, `'fabrica'` ou `'mercado'`, e `forma` é `'parejo'`, `'piramide'` ou `'belicoso'`.
- `REGUA_TIPICAS = {'Petit Corona':[129,42], 'Corona':[142,42], 'Corona Gorda':[143,46], 'Robusto':[124,50], 'Toro':[152,50], 'Churchill':[178,47], 'Lancero / Panetela':[192,38], 'Double Corona':[194,49]}`.
- `mmDoRing(ring) -> number`: ring × 25,4 ÷ 64.
- `polegadasTexto(mm) -> string`: arredonda para o 1/8 mais próximo e simplifica a fração.
- `reguaLimita(len, ring) -> {len, ring, limitado}`.
- `reguaZonas() -> [{nome, curto, len0, len1, ring0, ring1}]`: o `nome` é exatamente o primeiro elemento do `vitolaClass`, e as bordas ficam no meio inteiro (129.5, 38.5…).
- `reguaSilhuetaSvg(len, ring, forma, opt) -> string`:
  - `opt.icone`: sem réguas, `aria-hidden="true"` e largura em px = len × 84 ÷ 200;
  - sem `opt.icone`: com as réguas em mm e em polegadas, `role="img"` e `aria-label`.
- `reguaCorteSvg(ring) -> string`.
- `REGUA_MAPA = {x0:30, w:290, y0:8, h:200}`, `reguaMapaSvg(len, ring) -> string` e `reguaMapaPonto(x, y) -> {len, ring} | null`. O ponto `(x, y)` vem em coordenadas do `viewBox`, e a função devolve `null` fora da área do gráfico.
- `reguaPerto(itens, len, ring) -> {n, top}`. Considera só itens com `p`. O `top` tem até 5 itens, desempatados pelo nome.
- `reguaMedidaIcone(c, itens) -> {len, ring, forma, fonte, fmt} | null`. `fonte` é `'propria'`, `'catalogo'` ou `'tipica'`.

- [ ] **Passo 1: testes que falham** (`tests/regua.test.js`).
  - `mmDoRing(50)` arredondado a uma casa dá 19,8, e `mmDoRing(64)` dá 25,4.
  - `polegadasTexto`: 124 → '4 7/8"', 152 → '6"', 129 → '5 1/8"', 192 → '7 1/2"', 194 → '7 5/8"', 178 → '7"' e 76 → '3"'.
  - `REGUA_VITOLAS` tem 13 entradas e os valores exatos da tabela do desenho. Por exemplo, Petit Corona/Mareva 129 × 42 habanos, Campana 140 × 52 belicoso fabrica, Toro 152 × 50 mercado.
  - **Zonas e regra batem.** Para todo L inteiro de 80 a 240 e todo G inteiro de 26 a 70, exatamente uma zona contém (L, G), e o nome dela é igual a `vitolaClass({len:L, ring:G})[0]`.
  - `reguaLimita(70, 18)` dá `{len:76, ring:26, limitado:true}`, `reguaLimita(124, 50)` dá `limitado:false`, e `reguaLimita(260, 50)` dá `len:241`.
  - `reguaMapaPonto` no centro de uma zona devolve valores dentro da faixa; em (5, 5) e em (100, 230), devolve `null`.
  - `reguaSilhuetaSvg(124, 50, 'parejo', {icone:true})` contém `aria-hidden="true"` e `width="52"` (124 × 84 ÷ 200 = 52,08, arredondado). A forma desconhecida 'xyz' desenha como parejo, sem exceção.
  - `reguaMapaSvg(124, 50)` contém `viewBox` e as 12 áreas. Nenhum texto sai sem escape: monte um caso com `<` no nome curto de teste por injeção, ou confira que os rótulos passam por `esc`.
  - `reguaPerto`, com 3 itens montados (124 × 50, 126 × 51 e 130 × 50), dá `n` = 2, e o `top[0]` é o de 124 × 50.
  - `reguaMedidaIcone`:
    - `{vitola:'124 x 50'}` dá `fonte:'propria'`;
    - `{vitola:'5 x 50'}` dá `len:127`;
    - `{vitola:'150 x 23 mm'}` dá ring 58;
    - `{vitola:'x', name:'Partagás Serie D Nº 4'}`, com um item de catálogo de mesmo nome, dá `fonte:'catalogo'`;
    - `{name:'Algum Robusto'}`, sem catálogo, dá `fonte:'tipica'`, 124 × 50;
    - `{name:'Sem pista'}` dá `null`;
    - nome com dois itens de catálogo iguais não usa o catálogo;
    - nome de figurado dá `forma:'piramide'`.
- [ ] **Passo 2:** rodar `node tests/regua.test.js`. Esperado: FAIL, porque as funções não existem.
- [ ] **Passo 3: implementar o bloco `@pure:regua`.** A geometria da silhueta, do corte e do mapa sai do protótipo, sem as funções de DOM: só texto SVG.
- [ ] **Passo 4:** rodar `node tests/regua.test.js`. Esperado: 0 falha. Rodar também as outras 8 suítes Node: 0 falha.
- [ ] **Passo 5: commit.** `git add index.html tests/regua.test.js` e `git commit -m "feat: funções puras da Régua de bitola"`.

### Task 2: Tela da régua, Escola e Catálogo de estudo

**Arquivos:**
- `index.html`: `render()`, `viewRegua()`, `reguaAtualiza()`, os `data-act`, o `lessonsHtml`/LESSONS da lição 'vitolas', a ficha do Catálogo de estudo (a linha `.efa`, perto de "Ver no Acervo") e o `estudo-voltar`.
- Teste novo: `tests/ui-regua.js`, no molde do `ui-catalogo.js`.

**Interfaces:**
- Consome: tudo o que a Task 1 produz.
- Produz:
  - `state.regua = {len, ring, forma, de, real}`, em que `real` é a medida antes de limitar, ou `null`;
  - `reguaAbrir(len, ring, forma, de)`;
  - os `data-act`:
    - `regua-abrir` (data-id `'escola'` ou `'inicio'`);
    - `regua-item` (data-id = id do item do catálogo);
    - `regua-voltar`;
    - `regua-passo` (data-id `'len:-1'`, `'len:1'`, `'ring:-1'` ou `'ring:1'`);
    - `regua-forma` (data-v);
    - `regua-vitola` (data-i);
    - `regua-cat` (data-id = id do item do catálogo, que abre a ficha);
  - os ids: `#regua-len`, `#regua-ring`, `#regua-sil`, `#regua-leit`, `#regua-corte`, `#regua-mapa` e `#regua-perto`.
- O `de` guarda:
  - `{view:'home', tab:'conta'/'paladar', scroll, licao:'vitolas'}` para a Escola;
  - `{view:'home', tab:'inicio', scroll}` para a Início;
  - `{view:'home', tab:'acervo', acvFilter, scroll}` para o Acervo;
  - `{view:'catalogo', ficha}` para o Catálogo de estudo.
  Confira no código o valor real de `state.tab` da Paladar.

- [ ] **Passo 1: verificações que falham** (`tests/ui-regua.js`, com restauração no `finally`).
  - A lição "Vitolas e bitola" tem o botão "Abrir a régua de bitola" (44 px). Ele abre a régua em 124 mm, ring 50, parejo, com a leitura "124 mm", "4 7/8"", "ring 50", "19,8 mm" e "Robusto".
  - O controle `#regua-len` em 152 (evento `input`) dá o formato "Toro" e mantém o foco no controle. Os botões + e − mudam 1 de cada vez.
  - Os chips de forma marcam `aria-pressed`, e "Pirâmide" muda a silhueta sem mudar o formato.
  - O chip de vitola "Churchill" leva a 178 × 47, e o chip fica marcado.
  - Um clique sintético no centro da área "Lonsdale" do `#regua-mapa` dá o formato "Lonsdale".
  - "No catálogo" mostra a contagem e 5 linhas de 44 px. Tocar numa abre o Catálogo de estudo com a ficha daquele item, e o Voltar do Catálogo volta para a régua com a mesma medida.
  - Na ficha de um item do Catálogo de estudo, "Ver na régua" abre a régua com a bitola do item. Num item de 70 × 18, o valor fica limitado e a nota diz a medida real.
  - O Voltar da régua aberta pela Escola volta à Paladar com a lição "Vitolas e bitola" aberta.
  - **`render()` no meio do uso:** com `#regua-ring` focado em 56, `__t.rerender()` mantém o valor 56 e o foco.
  - 360 px sem rolagem horizontal; todos os botões e chips com pelo menos 44 px.
- [ ] **Passo 2:** rodar no navegador (preview "diario"). Esperado: as verificações novas em FAIL.
- [ ] **Passo 3: implementar** a tela, as entradas, o Voltar e a restauração do foco no `render()`, pelo id do controle, como faz a busca do Catálogo de estudo.
- [ ] **Passo 4:** rodar o `ui-regua.js` e o `ui-catalogo.js` a 360 px no escuro e a 390 px no claro. Esperado: 0 FAIL, com o console limpo.
- [ ] **Passo 5: commit.** `git add index.html tests/ui-regua.js` e `git commit -m "feat: tela da Régua de bitola, na Escola e no Catálogo de estudo"`.

### Task 3: Seção na Início e ícone no Acervo

**Arquivos:**
- `index.html`: `reguaInicioHtml()` em `viewInicio`, entre `guiaInicioHtml()` e `diarioInicioHtml()`, e `acvIconeHtml(c)` no cartão do `viewAcervo`, na linha do formato, abaixo do nome.
- Testes: `tests/ui-inicio.js` e `tests/ui-regua.js`.

**Interfaces:**
- Consome, da Task 1: `reguaSilhuetaSvg` e `reguaMedidaIcone`. Da Task 2: `reguaAbrir` e `regua-abrir`.
- Produz: o `data-act` `regua-acv` (data-id = id do charuto do Acervo) e a seção `.ireg` na Início.

- [ ] **Passo 1: verificações que falham.**
  - **`ui-inicio.js`:** a ordem das seções é herói, (Fumando agora), (Clube), Guia de bolso, Régua de bitola e Seu diário. A seção tem os textos exatos e o botão "Abrir a régua" (44 px), que abre a régua em 124 × 50. O Voltar volta à Início.
  - **`ui-regua.js`** (Acervo, com charutos falsos só na memória):
    - '124 x 50' dá o ícone com a largura de 52 px e o rótulo "Ver na régua: Robusto, 124 x 50";
    - sem vitola e com nome igual ao de um item do catálogo, o ícone usa a bitola do item;
    - "Meu Churchill" sem vitola nem item no catálogo mostra "medida típica" e 178 × 47;
    - "Sem pista" fica sem ícone;
    - '241 x 50' não cria rolagem horizontal a 360 px;
    - tocar no ícone abre a régua com a medida, e o Voltar devolve ao Acervo no mesmo filtro.
- [ ] **Passo 2:** rodar. Esperado: as verificações novas em FAIL.
- [ ] **Passo 3: implementar** a seção e o ícone (o botão do ícone com `min-height` de 44 px; o SVG no modo ícone).
- [ ] **Passo 4:** rodar o `ui-inicio.js`, o `ui-regua.js`, o `ui-curadoria.js` e o `ui-catalogo.js` a 360 px no escuro e a 390 px no claro. Esperado: 0 FAIL.
- [ ] **Passo 5: commit.** `git add index.html tests/ui-inicio.js tests/ui-regua.js` e `git commit -m "feat: régua na Início e ícone do tipo de charuto no Acervo"`.

### Task 4: Versão, documentação e verificação

- [ ] **Passo 1:** `APP_VERSION='2.23.0'` e o `APP_BUILD` pelo `date`.
- [ ] **Passo 2: `CLAUDE.md`.**
  - A versão atual.
  - Um item "Régua de bitola" em Funcionalidades: as entradas, as seções, as regras usadas, as vitolas e as fontes, e o estado.
  - A Início com a seção nova na ordem.
  - O Acervo com o ícone e a ordem da medida.
  - Os testes `regua.test.js` e `ui-regua.js`.
  - A limitação conhecida: ring 38 com menos de 150 mm cai em "Cigarrilha".
- [ ] **Passo 3: verificação completa.**
  - As 9 suítes Node (as 8 de antes mais a `regua`) e as SQL `fase2`, `fase3` e `fase4`: 0 falha.
  - Os 9 `ui-*.js` a 360 px no escuro, e o `ui-regua`, o `ui-inicio`, o `ui-catalogo` e o `ui-curadoria` também a 390 px no claro: 0 FAIL, com o console limpo.
- [ ] **Passo 4: commit.** `git add index.html CLAUDE.md` e `git commit -m "feat: 2.23.0 com a Régua de bitola"`.
