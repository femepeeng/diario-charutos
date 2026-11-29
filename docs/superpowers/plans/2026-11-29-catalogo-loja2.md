# Catálogo com a segunda loja: plano de implementação (2.22.0)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** conferir o catálogo da curadoria com uma segunda loja, preencher o que falta (bitola, país da linha e força de varejo) e acrescentar os charutos novos, sem mudar nenhum id.

**Arquitetura:**
- Os scripts Node ficam em `C:\Users\femep\Documents\ClaudeDesing\dados-catalogo\loja2\`, fora do Git. São três:
  - `coleta.js`: sitemap → páginas → `paginas.json`;
  - `cruza.js`: agrupa, valida e cruza, gerando `plano.json`, `divergencias.md` e `relatorio.txt`;
  - `aplica.js`: grava `CAT_LINES`, `CAT_ITEMS` e `CAT_FV` no `index.html`, com `--seco` para só mostrar o efeito.
- Os scripts da 2.17.0 ficam na pasta acima (`gera-fv.js`, `cruza-*.json`, `vinculos-manuais.json`, `novos.json`) e servem de referência e de entrada.
- O endereço da loja é passado ao implementador no despacho e fica só em `dados-catalogo\loja2\`.

**Desenho:** `docs/superpowers/specs/2026-11-29-catalogo-loja2-design.md`

## Restrições globais

- Um pedido por vez, com 1 s de pausa, 3 tentativas e o mesmo agente de usuário de `dados-catalogo\le-escala.js`. A coleta respeita o `robots.txt` (sem carrinho e sem checkout) e retoma de onde parou.
- De cada página fica só o título, a origem, a bitola, o comprimento, o cepo, a vitola de galera e a fortaleza. Nada de preço, estoque, código, contato nem descrição de sabor.
- Coerência: o comprimento difere da bitola em no máximo 3 mm, e o cepo do diâmetro em no máximo 1 ring (1 ring = 0,397 mm). O cepo vale mais que o diâmetro quando existe.
- Preencher, nunca sobrescrever.
  - A bitola só entra num item vazio.
  - O país só entra numa linha vazia, e só com todas as páginas vinculadas concordando.
  - Uma divergência vai para `divergencias.md`.
- Ids antigos intocados: o que é novo entra só no fim de cada linha ou no fim do `CAT_LINES`, e o `CAT_FV` é estendido na mesma ordem.
- Força de varejo: `escalaVarejo`, com "Médio-Forte" igual a "Médio a Forte". A segunda loja só preenche o '0'. Num conflito entre as duas lojas fica o valor da primeira, e o caso entra no relatório.
- Nenhum nome ou endereço de loja, preço ou pontuação no `index.html`, no repositório ou nos commits.
- Versão 2.22.0, com `date` conferido. Commits na `main` local, sem push e sem `git add -A`. As mensagens terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Pontos de atenção na revisão

1. Uma página com comprimento e bitola contraditórios (o caso do Montecristo Nº 4) não preenche nada. Teste no `cruza.js`, com um caso fixo.
2. Um diâmetro arredondado pela loja ("15mm" para um ring 40) e sem cepo pode dar ring errado. O ring só é aceito se for coerente com a vitola de galera ou com o formato do nome, como nas regras da 2.17.0. Na dúvida, o campo fica vazio.
3. Um charuto da loja com dois pares possíveis no catálogo fica sem vínculo e não preenche nada.
4. Um kit ou uma coleção de charutos diferentes nunca vira item.
5. Um item antigo nunca perde país, bitola, força ou capa. Teste novo no `curadoria.test.js`.

---

### Task 1: Coleta

**Arquivos:** criar `dados-catalogo\loja2\coleta.js`; saídas `dados-catalogo\loja2\urls.json` e `paginas.json`.

- [ ] **Passo 1:** ler o `sitemap.xml` e o sub-sitemap. Guardar em `urls.json` só os endereços de produto que podem ser charuto: os que têm "charuto" no caminho, tirando os que são claramente acessório (cortador, isqueiro, cinzeiro, umidor, camiseta, boné, camisa, xícara, estojo, porta-charuto).
- [ ] **Passo 2:** ler cada página com a pausa e as tentativas das restrições. Extrair, da descrição do produto, `{url, titulo, origem, bitola, comprimento, cepo, galera, fortaleza}`, com os rótulos "Origem:", "Bitola:", "Comprimento:", "Cepo:", "Vitola de galera:" e "Fortaleza:". Gravar o progresso a cada 25 páginas, retomando pelo que já existe em `paginas.json`. Rodar em segundo plano.
- [ ] **Passo 3:** relatório da coleta. Quantos endereços, quantas páginas lidas, quantas falharam e quantas têm cada campo. Conferir, à mão, 5 páginas contra o navegador.
- [ ] **Passo 4:** sem commit, porque está fora do Git. O relatório vai para `task-1-report.md` no workspace.

### Task 2: Cruzamento e validação

**Arquivos:** criar `dados-catalogo\loja2\cruza.js` e `dados-catalogo\loja2\cruza.test.js` (Node, `assert`); saídas `plano.json`, `divergencias.md` e `relatorio.txt`.

**Interface produzida** (`plano.json`):

```
{
  bitolas: [{id, bitola}],
  paises:  [{linhaId, pais}],
  fv:      [{id, digito}],
  novosItens:  [{linhaId, nome, bitola, digitoFV}],
  novasLinhas: [{marca, linha, pais, capa: '', forca: null, seg, itens: [{nome, bitola, digitoFV}]}],
  conflitosFV: [...]
}
```

- [ ] **Passo 1: testes que falham** (`cruza.test.js`, com funções exportadas por `cruza.js`).
  - `coerente({comprimento: '140 mm', bitola: '129mm x 16mm'}) === false`.
  - `coerente({bitola: '124mm x 19,8mm'})` é verdadeiro, com ring 50.
  - O cepo 42 com o diâmetro de 16 mm é coerente (16,67 mm, dentro de 1 ring).
  - `agrupa`: os títulos "Charuto X Robusto - Unidade", "Charuto X Robusto - Caixa com 25" e "Charuto X Robusto Tubo - Unidade" dão um grupo só, e um "Kit …" dá nenhum.
  - `escala('Médio-Forte') === 4`, `escala('Suave') === 1` e `escala('Variável') === 0`.
  - O vínculo com dois candidatos dá nulo.
  - O preenchimento de país exige que as páginas da linha concordem: com 'Cuba' e 'Nicarágua' fica sem país.
- [ ] **Passo 2:** rodar `node cruza.test.js` e ver falhar.
- [ ] **Passo 3: implementar o `cruza.js`.**
  - Ler o catálogo atual do `index.html`, pelo `vm`, como faz o `gera-fv.js`.
  - Normalizar os nomes com as regras da 2.17.0: a marca do catálogo na frente, "Nº", "Edição Limitada", sem embalagem.
  - Agrupar, vincular, validar e gerar as saídas.
  - O `relatorio.txt` traz os números do desenho e as listas de recusados.
- [ ] **Passo 4:** rodar e ver passar. Rodar `node cruza.js` e ler o relatório.
  - Conferir à mão 10 itens novos: nome, bitola e país.
  - Conferir 10 bitolas preenchidas e 5 países preenchidos.
  - Contar as divergências.
- [ ] **Passo 5:** sem commit, porque está fora do Git. O relatório vai para `task-2-report.md`, com a amostra conferida.

### Task 3: Aplicar no catálogo

**Arquivos:**
- criar `dados-catalogo\loja2\aplica.js`;
- mudar `index.html` (`CAT_LINES`, `CAT_ITEMS`, `CAT_FV` e `APP_VERSION`/`APP_BUILD`), `tests/curadoria.test.js`, `tests/catalogo.test.js` e `CLAUDE.md`.

- [ ] **Passo 1: teste que falha** em `tests/curadoria.test.js`.
  - Guardar no teste uma foto do catálogo de antes: para cada id antigo, o país da linha, a bitola, a força e a capa, gerada uma vez a partir do commit antes da aplicação e gravada como fixture em `tests/fixtures/catalogo-2.21.json`.
  - Conferir que nenhum valor não vazio mudou e que só campos vazios foram preenchidos.
  - Atualizar as contagens esperadas para os números do `plano.json`, para o teste falhar antes da aplicação.
- [ ] **Passo 2:** rodar `node tests/curadoria.test.js` e ver falhar só nas contagens novas.
- [ ] **Passo 3:** `aplica.js` grava o `plano.json` no `index.html`, preservando o formato das linhas. Rodar primeiro com `--seco`.
- [ ] **Passo 4:** rodar as 8 suítes Node com 0 falha, e o `ui-curadoria.js`, o `ui-catalogo.js` e o `ui-cesta.js` no navegador a 360 px no escuro e a 390 px no claro, com 0 FAIL. Os testes que contam o tamanho do catálogo devem ler o tamanho de `catalogItems()`, e não um número fixo.
- [ ] **Passo 5:** versão 2.22.0 e `APP_BUILD` pelo `date`. No `CLAUDE.md`:
  - a "Versão atual";
  - na seção "Catálogo da curadoria", um parágrafo "Validação da 2.22.0", sem o nome da loja, com os números;
  - a pendência 4 com os números novos;
  - a regra de "preencher, nunca sobrescrever" e onde ficam os scripts.
- [ ] **Passo 6: commit.** `git add index.html tests/curadoria.test.js tests/catalogo.test.js tests/fixtures/catalogo-2.21.json CLAUDE.md` e `git commit -m "feat: 2.22.0, catálogo validado e enriquecido com uma segunda loja"`.
