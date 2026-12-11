# Sugestão do Sommelier: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** um bloco "Sugestão do Sommelier" no fim da Cesta do Tour, com 3 a 5 charutos entre R$ 300 e R$ 500, escolhidos pelo histórico, um passo acima em raridade, preço, força e formato.

**Architecture:** uma função pura `sommelierSugere` no `@pure:cestatour`. Ela recebe os candidatos que a Cesta do Tour já monta (`t.base.cands`), o perfil (`tasteProfile`) e um mapa de itens do catálogo, e devolve o conjunto escolhido com os motivos. A tela chama a função na hora de desenhar, sobre a loja e o pagamento escolhidos, e o botão "Usar esta sugestão" põe o conjunto no `t.res` como uma opção a mais. O pedido sai pelo caminho que já existe.

**Tech Stack:** `index.html` (ES5 no código do app), testes em Node `vm` e de interface no preview `diario`.

**Spec:** `docs/superpowers/specs/2026-12-10-sommelier-design.md`

## Global Constraints

- Faixa fixa: de 3 a 5 charutos, total entre R$ 300 e R$ 500 no pagamento escolhido (`o.pag`), no máximo um charuto por marca, de uma loja só.
- Fora: provados, Estoque e Pedidos enviados (a `fora` que o `tourSugerir` já monta, mais os excluídos da base). Só entram candidatos com item do catálogo (`catalogItems()` pelo `c.chave`).
- Pesos: afinidade > raridade > preço > degrau. Com `P.n < 3`, a afinidade não conta e aparece o aviso "Com menos de 3 sessões com nota, o sommelier usa só raridade, preço, força e formato."
- O texto diz o que foi medido; nunca "complexo" como afirmação de sabor. Nada que ensine a tragar.
- Sem SQL. Sem gravação nova: a sugestão fica na memória. 44 px, 360 px, os dois temas. Versão 2.30.0, build pela `date`.
- Não editar os três `<script id="tour-…">`.

## Review Focus

1. Loja com menos de 3 candidatos ou nada que caiba na faixa: a mensagem diz o mais próximo, sem erro (teste no Task 1).
2. "Todas as lojas": uma sugestão por loja, fica a de maior pontuação (teste no Task 1).
3. Candidato sem item do catálogo ou sem preço no pagamento: fica de fora, sem NaN (teste no Task 1).
4. `render()` em segundo plano não troca a sugestão nem perde o foco do botão (teste no Task 2).
5. "Usar esta sugestão" e depois o pedido: o pedido gravado continua sem preço (teste no Task 2).

---

### Task 1: `sommelierSugere` (pura)

**Files:**
- Modify: `index.html` (`@pure:cestatour`, antes de `/* @end:cestatour */`)
- Test: `tests/cestatour.test.js` (carregar também `catalogo`, para `raridadeDe`, `faixaRing`, `faixaComp`, `forcaRef`)

**Interfaces:**
- Produces: `sommelierSugere(cands, opt) -> {itens:[{c, it, why:[string]}], total:number, nota:number, aviso:string, msg:string}`
  - `opt = {pag:'pix'|'cartao', loja:string|'*', fora:Set|{chave:1}, itemDe:function(chave)->catalogItem|null, P:tasteProfile, forcaMedia:number|null}`
  - `itens` vazio quando nada cabe; então `msg` explica ("Nenhum conjunto de 3 a 5 charutos fica entre R$ 300 e R$ 500 nesta loja; o mais perto custa R$ X." ou "Faltam charutos nesta loja para a sugestão do sommelier.").
  - `aviso` = o texto do pouco histórico quando `P.n < 3`, senão `''`.
- Consumes: `scoreItem(it,P)` (curadoria), `raridadeDe(lineLabel, nome)`, `faixaRing`, `faixaComp`, `forcaRef` (catálogo).

**Pontuação** (sua escolha nos detalhes, mantendo a ordem dos pesos): afinidade = `scoreItem(it,P).score` × 1 (0 com `P.n<3`); raridade ≠ `regular` = +0,8; preço por charuto no terço mais caro da loja = +0,5; degrau: força de referência entre `forcaMedia` e `forcaMedia+1` (sem média, 3 ou 4) = +0,4, e `faixaComp==='longo'` ou ring ≥ 52 = +0,3. Os `why` saem do `scoreItem` (1º motivo) mais "Edição limitada"/"Safra"/…, "um degrau acima: força N/5", "formato longo" ou "ring N".

**Escolha:** só candidatos da loja, com preço > 0 e ≤ 500, fora de `fora`, com item; os 25 de maior pontuação; busca exaustiva de combinações de 3 a 5 com marcas distintas e total em [300, 500]; fica a de maior soma; empate, a de mais charutos. Com `loja:'*'`, roda por loja e fica a de maior `nota`.

- [ ] **Step 1: testes que falham** em `tests/cestatour.test.js`:

```js
t('sommelier: 3 a 5, faixa e uma marca', () => {
  const r = P.sommelierSugere(candsFixos, optBase);
  assert.ok(r.itens.length >= 3 && r.itens.length <= 5);
  assert.ok(r.total >= 300 && r.total <= 500);
  assert.strictEqual(new Set(r.itens.map(x => x.it.brand)).size, r.itens.length);
});
t('sommelier: raro e degrau ganham do comum de mesmo preço', () => { /* dois candidatos iguais menos "Edición Limitada": o raro entra */ });
t('sommelier: fora, sem item e sem preço ficam de fora', () => { /* nenhum desses em r.itens; total sem NaN */ });
t('sommelier: nada cabe dá msg com o mais perto', () => { /* 3 candidatos de R$ 50: itens [], msg contém "o mais perto custa R$ 150" */ });
t('sommelier: pouco histórico avisa', () => { /* P.n=1: r.aviso === texto da Global Constraints */ });
t('sommelier: Todas as lojas fica com a melhor loja', () => { /* duas lojas, uma com conjunto de nota maior: todos os itens dessa loja */ });
```

- [ ] **Step 2:** `node tests/cestatour.test.js` → FALHA "sommelierSugere is not a function".
- [ ] **Step 3:** implementar em ES5 no `@pure:cestatour`.
- [ ] **Step 4:** `node tests/cestatour.test.js` → 17 ok, 0 falhas; `node tests/cesta.test.js` e `node tests/curadoria.test.js` verdes.
- [ ] **Step 5:** commit `feat(cesta): sugestão do sommelier (função pura)`.

### Task 2: bloco na tela, versão e documentação

**Files:**
- Modify: `index.html` (`viewCestaTour`, clique `som-usar`, CSS `.somc`), `APP_VERSION='2.30.0'`
- Modify: `CLAUDE.md` (versão; parágrafo "Sugestão do Sommelier" na Cesta do Tour; testes)
- Test: `tests/ui-cesta-tour.js`

**Interfaces:**
- Consumes: `sommelierSugere` (Task 1); `tourBase`, `tourLojaSel`, `tasteProfile(state.cigars,state.sessions)`, `catalogItems()`, `cestaTourForaEnviados`.
- Produces: `tourSommelierHtml(t) -> string` (`<div class="panel" id="tour-sommelier">`, título "Sugestão do Sommelier", subtítulo "3 a 5 charutos entre R$ 300 e R$ 500, um passo acima do que você costuma fumar", o aviso, um cartão `.card.somc` por charuto com nome, loja, preço e a linha "Por que: …", o total e o botão `data-act="som-usar"` "Usar esta sugestão"; com `msg`, só o texto). O resultado fica em `t.som` com a chave `(baseKey, loja, pag)` e só é recalculado quando ela muda.
- `som-usar`: `t.res = {cestas:[cesta do sommelier no formato de uma opção do Tour.sugere], …}`, `t.idx=0`, texto do pedido refeito, render e rolagem até `#tour-res`.

- [ ] **Step 1:** verificações que falham em `tests/ui-cesta-tour.js`: 24 bloco no fim (último `.panel` de `#app` é `#tour-sommelier`); 25 de 3 a 5 cartões, total entre 300 e 500 no texto; 26 cada cartão tem "Por que:"; 27 pouco histórico mostra o aviso; 28 "Usar esta sugestão" leva os mesmos nomes ao `#tour-res` e ao `#tour-pedido`, sem "R$" no pedido gravado da loja on-line ("Já comprei" num `cesta` falso); 29 `render()` em segundo plano mantém a sugestão e o foco no botão; 30 44 px e 360 px sem rolagem horizontal.
- [ ] **Step 2:** rodar `ui-cesta-tour.js` no preview → as 7 falham.
- [ ] **Step 3:** implementar; `APP_VERSION='2.30.0'`, `APP_BUILD` pela `date`; CLAUDE.md.
- [ ] **Step 4:** `ui-cesta-tour.js` 30/30; os 11 testes de Node e os 14 de interface verdes; captura a 360 px nos dois temas.
- [ ] **Step 5:** commit `feat(cesta): Sugestão do Sommelier na Cesta do Tour (2.30.0)`. Push só com o OK do Felipe.
