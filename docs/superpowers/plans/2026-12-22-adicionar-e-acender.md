# Adicionar e acender (2.40.0): plano

> **Para quem executa:** superpowers:executing-plans, tarefa por tarefa. Sem commit e sem push até o OK do Felipe.

**Goal:** uma busca única (Estoque, Acervo, Catálogo ou nome novo) dentro de "Iniciar sessão" e num botão "+" em Hoje, Diário, Cesta e Catálogo.

**Architecture:** uma função pura (`buscaCharutos`) decide os resultados; a folha `#inicio-folha` de hoje ganha dois modos (`iniciar` e `add`) com a mesma busca; as gravações passam por `charutoDaEscolha`, que reaproveita o charuto de mesmo nome ou cria.

**Tech Stack:** `index.html` único, sem build; testes em Node (`vm`) e scripts de interface no navegador.

**Spec:** `docs/superpowers/specs/2026-12-22-adicionar-e-acender-design.md`

## Global Constraints

- Nenhuma mudança de dados, SQL, backup, clube ou chaves do aparelho.
- Alvos de 44 px ou mais ("+" com 56 px); 360 e 390 px sem rolagem horizontal; temas claro e escuro.
- Nada gravado antes de "Começar sessão", "Já tenho" ou "Lista de desejos".
- Sem preço nem loja; sem "Pôr na cesta" no "+".
- `APP_VERSION='2.40.0'`, `APP_BUILD='22/12/2026'`.

## Review Focus

- Nome digitado que já existe com outra grafia ("COHIBA  siglo ii"): usa o existente, não duplica. (Tarefa 2)
- Texto só com espaços ou símbolos: não oferece "+ Adicionar" e Começar fica desativado. (Tarefa 1)
- Nome com `<`, aspas ou `&`: aparece como texto. (Tarefa 3)
- Sessão aberta chega de outro aparelho com a folha aberta: avisa e não cria charuto. (Tarefa 2)
- Editar o texto depois de tocar em "+ Adicionar": a escolha acompanha o texto. (Tarefa 3)

---

### Tarefa 1: `buscaCharutos` (pura)

**Files:** `index.html` (bloco `@pure:catalogo`), `tests/catalogo.test.js`

**Produces:** `buscaCharutos(cigars, base, q)` → `{est:[cigar], acv:[cigar], cat:[item], nCat:number, novo:string}`; `base` é o retorno de `estudoItens`; `BUSCA_MAX=6`.

- [x] Testes: vazio com Estoque (só `est`); vazio sem Estoque (`acv` com todos); vazio sem nada; 1 letra (sem `cat`); grupos na ordem; charuto do Acervo não se repete em `cat`; limite de 6 com `nCat`; nome exato primeiro em `cat`; apelido "romeu e julieta" no Acervo e no Catálogo; sem acento; `novo` vazio com nome exato, com espaços e com símbolos; `novo` = "Java Express" com espaços colapsados, até 120 letras.
- [x] Ver falhar, implementar, ver passar: `node tests/catalogo.test.js`.

### Tarefa 2: gravação

**Files:** `index.html` (junto de `iniciarSessao` e `addFromCatalog`), `tests/app.test.js`

**Consumes:** `normName`, `catalogItems`, `put`, `cflags`, `statusFrom`, `iniciarSessao`.

**Produces:** a escolha é `{t:'acervo'|'cat'|'novo', id}` (em `novo`, `id` é o nome). `charutoNovo(nome, it, status)` → registro; `cigarSaver(c)` → promessa (trocável por `__t.setCigarSaver`); `charutoDaEscolha(e, status)` → charuto do Acervo ou `null`; `comecarEscolha(e, opts)` → sessão ou `null`; `jaTenho(e)` → promessa do charuto ou `null`.

- [x] Testes: começar com item do Catálogo cria um charuto `historico` com origem, bitola, capa e força de fabricante, e a sessão aponta para ele; nome novo cria só com o nome; "COHIBA  siglo ii" usa o existente sem gravar charuto; com sessão aberta nada é criado e o aviso aparece; `jaTenho` cria como `estoque`, e num charuto `cesta` vira `cesta,estoque`; `jaTenho` com gravação que falha não mostra o aviso de sucesso.
- [x] Ver falhar, implementar (o `addFromCatalog` passa a usar `charutoNovo`), ver passar: `node tests/app.test.js`.

### Tarefa 3: a folha com a busca

**Files:** `index.html` (folha, eventos, CSS), `tests/ui-inicio.js`, `tests/inicio.test.js`, `tests/ui-guia.js`

**Produces:** `abrirFolha(escolha, modo, de)`: `modo` `'iniciar'|'add'`, `de` = seletor do botão que recebe o foco de volta. Ações: `inicio-escolher` (`data-t`, `data-id`), `add-abrir`, `add-fumar`, `add-tenho`, `add-desejo`.

- [x] A escolha fica marcada na lista; fora dos resultados, aparece no topo como "Escolhido". A escolha `novo` acompanha o texto.
- [x] Modo `iniciar`: foco no título (o teclado não abre). Modo `add`: foco na busca; com escolha pronta, no título.
- [x] Saem `inicio-aba`, `inicioCharutos`, `abaInicial`, `state.inicioAba`, `state.inicioAvulso` e o CSS `.ifseg`, se nada mais usar.
- [x] `ui-inicio.js`: troca as verificações de abas e Avulso pelas da busca, do nome novo, do texto escapado e dos destinos. `inicio.test.js`: tira os dois testes das funções removidas.

### Tarefa 4: "+", ficha do Catálogo e diário vazio

**Files:** `index.html`, `tests/ui-catalogo.js`, `tests/ui-inicio.js`, `tests/ui-guia.js`

- [x] `maisHtml()`: em `inicio`, `historico`, `acervo`, `paladar`, `cesta` e no Catálogo com a barra; vazio antes de os registros carregarem.
- [x] Ficha: "Adicionar" principal (`add-abrir` com o id do item); os outros botões viram secundários.
- [x] "Adicionar primeiro charuto" abre a folha `add`.
- [x] Testes: onde aparece e onde não aparece; 56 px; não cobre o último botão da página.

### Tarefa 5: fechamento

- [x] Versão, CLAUDE.md, todos os `tests/*.test.js`, todas as suítes `ui-*.js` e conferência visual em 360 e 390 px, claro e escuro.
