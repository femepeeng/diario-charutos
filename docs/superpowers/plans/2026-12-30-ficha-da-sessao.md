# Ficha da sessão (2.41.0): plano

> **Para quem executa:** superpowers:executing-plans, tarefa por tarefa. Sem commit e sem push até o OK do Felipe.

**Goal:** durante a sessão, "Antes de acender" fala do charuto que está aceso e a ficha mostra país, capa, capote, recheio e formato nos três terços.

**Architecture:** um bloco puro novo (`@pure:ficha`) junta o que está no charuto do diário com o catálogo e com uma tabela de composição por linha; `fichaHtml` passa a desenhar a partir dele em todas as telas; `viewSession` usa a versão curta.

**Tech Stack:** `index.html` único, sem build; testes em Node (`vm`) e scripts de interface no navegador.

**Spec:** `docs/superpowers/specs/2026-12-30-ficha-da-sessao-design.md`

## Global Constraints

- Nenhuma mudança de dados, SQL, backup, clube ou chaves do aparelho.
- O que a pessoa escreveu no charuto vale mais que o catálogo.
- Composição só com fonte pública; sem fonte, "sem informação"; capa deduzida do nome, "estimada".
- Nenhum nome de loja, endereço ou preço no repositório; fontes em `dados-catalogo/blends/`.
- Nada que ensine a tragar.
- 360 e 390 px sem rolagem horizontal; alvos de 44 px; contraste de 4,5:1; temas claro e escuro.
- `APP_VERSION='2.41.0'`, `APP_BUILD='31/12/2026'`.

## Review Focus

- Nome digitado que o catálogo conhece, sem charuto no Acervo: a ficha sai completa. (Tarefa 1)
- Versão que a composição não cobre ("Oliva Serie G Maduro"): não herda a capa Camarões nem o resto. (Tarefa 1)
- País do diário diferente do catálogo (marca cubana com origem dominicana): vale o do diário e a composição cubana não aparece. (Tarefa 1)
- Nome com `<`, aspas ou `&`, e charuto sem nenhum dado: aparece como texto, com "sem informação". (Tarefa 3)
- Editar uma sessão antiga: não mostra "Antes de acender" nem conta a própria sessão como "última vez". (Tarefas 2 e 3)

---

### Tarefa 1: dados da ficha

**Files:** `index.html` (bloco novo `@pure:ficha`, depois de `@pure:regua`), `tests/ficha.test.js`

**Produces:**
- `CAT_BLEND` = `{idDaLinha: [[palavras, capa, capote, recheio], …]}`; vale a primeira regra cujas palavras estão todas no nome; `''` nas palavras = a linha inteira; `''` num campo = sem fonte.
- `blendDe(lid, nome)` → `{capa, capote, recheio}` ou `null`.
- `fichaDados(c)` → `{pais, paisPeloNome, w, capa, capaEstimada, capote, recheio, p, fmt, forca, forcaAprox, peloNome}`.

- [x] Testes: Melanio Robusto do catálogo (Nicarágua; Sumatra, Equador; Nicarágua; Jalapa); nome digitado sem Acervo; país, capa, bitola e força do diário vencem; capa do diário igual à do catálogo usa o texto detalhado; versão não coberta devolve `null`; cubano do catálogo com Cuba nos três; marca cubana com origem dominicana sem composição; nome desconhecido com tudo vazio; toda regra aponta para linha existente, tem 4 campos e vale para algum item; nenhum texto com endereço, preço ou nome de loja.
- [x] Ver falhar, implementar, ver passar: `node tests/ficha.test.js`.

### Tarefa 2: "Antes de acender"

**Files:** `index.html` (`@pure:ficha`), `tests/ficha.test.js`

**Produces:** `antesDeAcender(c, ultima)` → lista de frases, na ordem corte, bitola, capa fina, força, última vez.

- [x] Testes: exemplo aprovado do Melanio, frase por frase; figurado pede diagonal; ring 42, 50 e 52; sem bitola; Connecticut e Camarões ganham a linha da capa fina; força 3 ou desconhecida sem linha; tiragem presa, solta, queima torta, tunelou, tontura e mais de um problema; última sessão sem problema não gera linha; nenhuma frase com "tragar" ou "inalar".
- [x] Ver falhar, implementar, ver passar.

### Tarefa 3: telas

**Files:** `index.html` (`fichaHtml`, `estudoFichaHtml`, `THIRD_TIPS`, `viewSession`, CSS), `tests/app.test.js`, `tests/ui-ficha.js`

- `fichaHtml(c, name, {curta:true})`: as cinco linhas e "Ver ficha completa" (`<details class="terms">`) com o resto; sem `curta`, tudo aberto como hoje.
- `viewSession`: 1º terço com `antesDeAcender`; ficha curta nos três terços; nada disso ao editar.
- [x] Testes em Node: ficha curta com escape de HTML, "sem informação", e a sessão atual fora da "última vez".
- [x] Teste de interface: os três terços a 390 e 360 px, "Ver ficha completa" abre, sem rolagem horizontal, alvo de 44 px, Acervo, Histórico e Catálogo com capote e recheio.

### Tarefa 4: fechar

- [x] `APP_VERSION`, `APP_BUILD` e CLAUDE.md.
- [x] Todos os testes de Node e de interface, a 390 e 360 px, claro e escuro.
- [x] Mostrar ao Felipe e pedir o OK para commit e publicação.
