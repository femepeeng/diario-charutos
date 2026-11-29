# Tipo de corte e mandala do perfil: plano de implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development ou superpowers:executing-plans. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** a sessão passa a registrar o tipo de corte, sincronizado pela fase 4 do SQL, e o Paladar ganha a mandala das notas mais marcadas, com leituras do perfil.

**Arquitetura:**
- O corte é o campo `cut` da sessão. A lista `CORTES` e `corteSugerido(c)` ficam no `@pure:guia`, ao lado do `cutTipOf`. A interface fica na folha "Iniciar sessão" e na tela da sessão, e o mapeamento em `sessionRow`/`rowToSession`/`subirSessoes`. A fase 4 vive em `supabase/` (fora do Git).
- A mandala usa duas funções puras, `perfilGustativo` e `mandalaSvg`, no `@pure:sabores`. O painel novo, `mandalaHtml()`, entra em `viewPaladar`.

**Tecnologia:** PWA de um arquivo só, em ES5, e PGlite para o SQL.

**Desenho:** `docs/superpowers/specs/2026-11-29-corte-e-mandala-design.md`

## Restrições globais

- ES5 no `index.html` e `esc()` em todo texto. Alvo de toque de pelo menos 44 px. De 360 a 390 px, sem rolagem horizontal. Temas claro e escuro. Sem emoji. Nada que ensine a tragar.
- Valores do corte, exatos: `CORTES=['Reto','Diagonal','Em V','Furador','Outro']`, e o rótulo mostrado para 'Reto' é "Reto (guilhotina)" e para 'Furador' é "Furador (punch)". Vazio quer dizer não informado.
- SQL: `alter table public.sessions add column if not exists cut text check (cut is null or char_length(cut) <= 20);` e depois `notify pgrst, 'reload schema';`.
- Mandala:
  - N ∈ {8, 12, 16}, com padrão 12.
  - Aparece a partir de 3 sessões concluídas com nota marcada.
  - No máximo 5 leituras, cada uma com as regras e os limites do desenho (terço: diferença de pelo menos 10 pontos, com 3 sessões ou mais; nota destaque: pelo menos 0,5 acima da média e em pelo menos 2 sessões).
- Versão 2.21.0, com `date` conferido antes do `APP_BUILD`.
- Commits na `main` local, sem push. Nada de `git add -A`. Mensagens terminadas em `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Não apagar `tests/_antigo-*.js`.

## Pontos de atenção na revisão

1. Banco com a fase 3 e sem a fase 4: o upsert falha pela falta de `cut`. O app tem de marcar `cutMissing` (e não `liveMissing`), enviar de novo e continuar mandando `live`. Teste no `app.test.js` (Task 1).
2. Banco sem a fase 3 e sem a fase 4: as duas colunas faltam, e o app precisa de duas tentativas para enviar. Teste no `app.test.js` (Task 1).
3. Sessão vinda de backup antigo ou da nuvem sem `cut`: abre normal, e o seletor aparece sem marcação. Teste no `app.test.js` (`rowToSession` sem `cut` dá `''`).
4. Mandala com poucas notas (menos de N distintas) ou com notas antigas fora do `NOTA_INFO` (backup editado à mão): desenha só o que há e nunca quebra. Teste no `sabores.test.js` (Task 2).
5. A 360 px, os rótulos das pétalas não podem sair do SVG nem criar rolagem horizontal. Teste no `ui-paladar.js` (Task 2).

---

### Task 1: Tipo de corte

**Arquivos:**
- `index.html`:
  - `@pure:guia`, perto do `cutTipOf`, por volta da linha 805;
  - `sessionRow`, `rowToSession` e `subirSessoes`, por volta de 2053-2068;
  - a folha "Iniciar sessão" (`folhaHtml`, por volta de 3110-3124) e o `case 'inicio-momento'`, por volta de 3232;
  - `iniciarSessao`, por volta de 3095;
  - a tela da sessão, ao lado de `optBtns('moment',…)`, por volta de 3007;
  - o detalhe da sessão no Histórico e a degustação do clube;
  - `paladarAnalysis`, por volta de 2744.
- Criar: `supabase/supabase-clube-fase4.sql` e `supabase/tests/fase4.test.mjs` (os dois fora do Git).
- Testes: `tests/guia.test.js`, `tests/app.test.js`, `tests/ui-sabores.js` (sessão) e `tests/ui-inicio.js` (folha).

**Interfaces produzidas:**
- `CORTES: string[]`;
- `corteLabel(v: string) -> string`, que devolve o rótulo mostrado;
- `corteSugerido(c: {name?, vitola?}) -> 'Diagonal'|'Reto'|''`: '' quando o nome e a bitola estão vazios; senão, a mesma regex de figurado do `cutTipOf`;
- `cloud.cutMissing: boolean`;
- `state.inicioCorte: string` e `state.inicioCorteSug: boolean`;
- `iniciarSessao(c, {moment, live, cut})`, que grava `s.cut` quando `cut` é string.

- [ ] **Passo 1: testes Node que falham.**
  - `guia.test.js`:
    - `CORTES` exato;
    - `corteSugerido({name:'Partagás Serie P Nº 2', vitola:'156 x 52'})==='Diagonal'`;
    - `corteSugerido({name:'Robusto', vitola:'124 x 50'})==='Reto'`;
    - `corteSugerido({})===''`;
    - `corteLabel('Furador')==='Furador (punch)'` e `corteLabel('')===''`.
  - `app.test.js`:
    - `sessionRow({…, cut:'Em V'}).cut==='Em V'` com `cutMissing` falso, e sem a chave `cut` com `cutMissing` verdadeiro;
    - `rowToSession({…sem cut}).cut===''` e `rowToSession({…, cut:'Reto'}).cut==='Reto'`;
    - `subirSessoes` com um dublê que falha com `{code:'PGRST204', message:"Could not find the 'cut' column of 'sessions' in the schema cache"}` na 1ª chamada: marca `cutMissing`, não marca `liveMissing`, e a 2ª chamada vai sem `cut` e com `live`;
    - um dublê que falha por `live` e depois por `cut`: 3 chamadas, e as duas marcas ficam ligadas.

- [ ] **Passo 2: rodar e ver falhar.** `node tests/guia.test.js` e `node tests/app.test.js`. Esperado: só os testes novos em FAIL.

- [ ] **Passo 3: implementar.**
  - As funções puras.
  - `sessionRow`: `if(!cloud.cutMissing)r.cut=nz(s.cut)`.
  - `rowToSession`: `s.cut=r.cut||''`.
  - `subirSessoes`: decide a marca pela mensagem (`/\bcut\b/`) e envia de novo enquanto aparecer uma coluna nova que falta, até 2 vezes.

- [ ] **Passo 4: rodar e ver passar.** Esperado: 0 falha em `guia` e `app`.

- [ ] **Passo 5: SQL fase 4.**
  - Escrever primeiro `supabase/tests/fase4.test.mjs`, no arcabouço do `fase3.test.mjs` (fases 1, 2, 3 e depois a 4), com os casos:
    - a coluna existe e aceita null;
    - texto de 21 letras é recusado;
    - rodar a fase 4 duas vezes não dá erro;
    - um membro lê o `cut` de uma sessão do clube concluída de outro membro;
    - rodar a fase 1, a 2 e a 3 de novo, e depois a 4, mantém a coluna.
  - Rodar: `node supabase/tests/fase4.test.mjs`. Esperado: FAIL, porque o arquivo da fase 4 ainda não existe.
  - Escrever o `supabase/supabase-clube-fase4.sql`, com um comentário de cabeçalho no estilo da fase 3.
  - Rodar de novo. Esperado: 0 falha. Rodar também a `fase2` e a `fase3`: 0 falha.

- [ ] **Passo 6: interface, com o teste primeiro.**
  - Verificações:
    - **`ui-inicio.js`, na folha:**
      - o fieldset "Corte" tem 5 opções com pelo menos 44 px;
      - escolher um charuto figurado marca Diagonal e mostra "Sugerido pela bitola";
      - um parejo marca Reto;
      - o Avulso vem sem marcação;
      - tocar na marcada desmarca;
      - "Começar sessão" passa o `cut` para a sessão, usando o gravador falso que o teste já usa.
    - **`ui-sabores.js`, na tela da sessão:**
      - o fieldset "Corte" aparece ao lado do Momento;
      - tocar em "Em V" grava `draft.cut==='Em V'` com o gravador falso.
  - Rodar e ver falhar. Depois implementar:
    - a folha: `state.inicioCorte`, preenchido com `corteSugerido` ao escolher o charuto;
    - a sessão: `optBtns('cut', CORTES, s.cut)` com os rótulos de `corteLabel`, com a ação de tocar de novo desmarcar;
    - o detalhe e o post: a linha "Corte: X" quando houver valor;
    - o Paladar: o painel "Corte e nota", em barras (`hbar`), só quando 2 cortes ou mais têm pelo menos 2 sessões com nota cada.
  - Rodar e ver passar a 360 px no escuro e a 390 px no claro.

- [ ] **Passo 7: commit.** `git add index.html tests/guia.test.js tests/app.test.js tests/ui-inicio.js tests/ui-sabores.js` e `git commit -m "feat: tipo de corte na sessão (fase 4 do SQL)"`.

### Task 2: Mandala do perfil

**Arquivos:**
- `index.html`: `@pure:sabores`, o `viewPaladar` (por volta de 2743), o CSS e os `data-act` `mandala-nota` e `mandala-n`.
- Testes: `tests/sabores.test.js` e, novo, `tests/ui-paladar.js`.

**Interfaces produzidas:**
- `perfilGustativo(sessions: object[], opt: {n?: number}) -> {n, top, fams, tipos, terco, nunca, insights}`, como no desenho. Considera só `status==='concluida'` com pelo menos uma nota.
- `mandalaSvg(p, opt: {sel?: string}) -> string`.
- `state.mandalaN` (padrão 12) e `state.mandalaNota`.

- [ ] **Passo 1: testes Node que falham** (`sabores.test.js`, com sessões montadas no teste).
  - Com 3 sessões, Cedro em 3, Cacau em 2 e Couro em 1:
    - `top[0].n==='Cedro'` e `top[0].c===3`;
    - a soma de `fams[].pct` dá 100 ±1;
    - `n===3`.
  - Com `opt.n=8` e 20 notas distintas, `top.length===8`. Com 5 notas distintas e `n=12`, `top.length===5`.
  - Uma nota fora do `NOTA_INFO` (por exemplo 'xyz') é ignorada, sem exceção.
  - Uma sessão aberta e uma concluída sem notas não contam.
  - `tipos`: com as notas 'Doce' (gosto) e 'Cedro' (aroma), uma vez cada, `tipos.aroma===50` e `tipos.gosto===50`.
  - `terco`: com o 1º terço só de Madeira e o 3º só de Especiarias em 3 sessões, `terco.fam` é o id de Especiarias e `terco.para - terco.de >= 10`. Com 2 sessões, `terco===null`.
  - `nunca` lista as famílias de `MISSION_FAMS` sem marcação.
  - `insights.length<=5`; a primeira cita as duas famílias dominantes e um percentual. Nenhuma contém "trag".
  - `mandalaSvg`:
    - começa com `<svg` e tem `viewBox`;
    - tem uma pétala por item do top (`data-act="mandala-nota"`), cada uma com `aria-label`;
    - com `sel` igual a um nome, essa pétala recebe a classe `on`;
    - um nome com `<` sai escapado.

- [ ] **Passo 2: rodar e ver falhar.** `node tests/sabores.test.js`. Esperado: só os novos em FAIL.

- [ ] **Passo 3: implementar `perfilGustativo` e `mandalaSvg`.**
  - Geometria: `viewBox="-180 -180 360 360"`, como a `rodaSvg`.
  - Cada pétala é um caminho em gota do raio 40 até `40+110*c/cmax`, com uma fatia transparente por trás para o toque.
  - Anel de famílias entre os raios 26 e 36, e o centro com 2 linhas de texto.
  - Os rótulos ficam no raio 160, com `text-anchor` pelo lado e encurtados em 12 letras com "…".

- [ ] **Passo 4: rodar e ver passar.** Esperado: 0 falha.

- [ ] **Passo 5: interface, com o teste primeiro.**
  - Criar `tests/ui-paladar.js`, no molde do `ui-curadoria.js`: sessões falsas só na memória, com `syncedAt = updatedAt`, e restauração no `finally`.
  - Verificações:
    - com 2 sessões, o painel mostra o vazio "faltam 1";
    - com 4 sessões, o painel "Sua mandala de sabores" vem entre a jornada e a análise;
    - o SVG tem 12 pétalas ou menos;
    - os chips 8, 12 e 16 trocam a contagem de pétalas, com `aria-pressed`;
    - tocar numa pétala abre o cartão com o nome, a contagem, a nota média e "Lembra:", e o foco volta à pétala;
    - Enter numa pétala com o foco também abre o cartão;
    - as leituras são 5 ou menos;
    - a 360 px, sem rolagem horizontal e com o SVG dentro da largura;
    - o painel "Corte e nota" aparece com os dados certos (da Task 1).
  - Rodar e ver falhar. Implementar o `mandalaHtml()`, os `data-act` e o CSS, com cores por token. Rodar e ver passar a 360 px no escuro e a 390 px no claro.

- [ ] **Passo 6: commit.** `git add index.html tests/sabores.test.js tests/ui-paladar.js` e `git commit -m "feat: mandala do perfil gustativo no Paladar"`.

### Task 3: Versão, documentação e verificação

- [ ] **Passo 1:** `APP_VERSION='2.21.0'` e o `APP_BUILD` pelo `date`.
- [ ] **Passo 2: `CLAUDE.md`.**
  - A versão atual.
  - O `cut` no modelo de dados da sessão.
  - A fase 4 na tabela de arquivos, com o teste.
  - O corte na Sessão e no Paladar.
  - A mandala no Paladar.
  - O `ui-paladar.js` e as verificações novas na lista de testes.
- [ ] **Passo 3: verificação completa.**
  - As 8 suítes Node e as SQL `fase2`, `fase3` e `fase4`: 0 falha.
  - Os 8 `ui-*.js` (incluindo o `ui-paladar`) a 360 px no escuro e, os que mudaram, a 390 px no claro: 0 FAIL, com o console limpo.
- [ ] **Passo 4: commit.** `git add index.html CLAUDE.md` e `git commit -m "feat: 2.21.0 com o tipo de corte e a mandala do perfil"`.
