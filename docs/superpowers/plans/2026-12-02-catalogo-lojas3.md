# Catálogo com a terceira e a quarta lojas: plano de implementação (2.24.0)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** conferir e completar o catálogo da curadoria com duas lojas novas. Entram bitola, país da linha, força de varejo e **capa**, além dos charutos novos. Nenhum id e nenhum valor existente muda.

**Arquitetura:**
- Reaproveitar os scripts da 2.22.0 em `dados-catalogo\loja2\`:
  - `coleta.js`;
  - `cruza.js` (com `cruzaTudo`, a proteção contra duplicatas e as travas de país);
  - `aplica.js`, com os mesmos testes `cruza.test.js`.
- Copiar para `dados-catalogo\loja3\`, com uma coleta por loja (`coleta-loja3.js` e `coleta-loja4.js`) e um `cruza.js` que recebe as páginas das duas lojas e gera um plano único.
- Os endereços das fontes ficam em `dados-catalogo\loja3\fontes.txt`, fora do Git.

**Desenho:** `docs/superpowers/specs/2026-12-02-catalogo-lojas3-design.md`, que estende `docs/superpowers/specs/2026-11-29-catalogo-loja2-design.md`.

## Restrições globais

- A coleta faz um pedido por vez, com 1 s de pausa, 3 tentativas e o mesmo agente de usuário da 2.22.0, e retoma de onde parou.
- Os endereços vêm **só** de `dados-catalogo\loja3\fontes.txt`. Nenhum nome ou endereço de loja vai para o repositório nem para as mensagens de commit.
- Não acessar as duas lojas que o `fontes.txt` lista como "Não acessar".
- De cada página fica só o título e os campos técnicos: Marca, Linha, Vitola ou Formato, Medida ou Bitola, Origem, Capa, Capote, Miolo, Fortaleza, Intensidade ou Escala de Força. Nada de preço, estoque, tempo de fumada, notas de sabor nem descrição.
- As regras da 2.22.0 continuam valendo sem exceção: coerência, agrupamento, kits fora, duplicatas, preencher sem sobrescrever, ids estáveis, país pela concordância com trava de suspeitas, e `CAT_FV` só no '0'.
- A capa segue a tabela de correspondência do desenho, só termos claros. Preenche a linha quando as páginas concordam; senão, o item sem capa efetiva. Os ambíguos são contados no relatório e não preenchem nada.
- Versão 2.24.0, com `date` conferido. Commits na `main` local, sem push e sem `git add -A`. As mensagens terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Pontos de atenção na revisão

1. Um mesmo charuto nas duas lojas novas, ou já no catálogo com outro nome, não pode virar item duplicado. Teste no `cruza.test.js` (Task 2).
2. Capa ambígua ("Clara", "San Andrés", "Habano Rosado") não preenche nada. Teste (Task 2).
3. A bitola da quarta loja em "54 x 120 mm" dá 120 x 54, e "140mm x 21mm" dá 140 x 53. Teste (Task 2).
4. Charutos aromatizados ("infusionado", "Vanilla", "Sweet Tip") são charutos: entram como os demais, sem força inventada. Kits, packs e combos nunca entram. Teste (Task 2).
5. Nenhum valor não vazio do catálogo muda: a foto `catalogo-2.23.json` (Task 3).

---

### Task 1: Coleta das duas lojas

**Arquivos (fora do Git):**
- criar `dados-catalogo\loja3\coleta-loja3.js` e `coleta-loja4.js`, a partir de `dados-catalogo\loja2\coleta.js`;
- saídas `dados-catalogo\loja3\paginas-loja3.json` e `paginas-loja4.json`.

- [ ] **Passo 1:** ler os sitemaps e as páginas de marca do `fontes.txt`, e guardar a lista de endereços de produto. Tirar acessórios e roupas pelo endereço, como na 2.22.0.
- [ ] **Passo 2:** ler cada página e extrair:
  - os rótulos da ficha técnica, com acento ou sem, por exemplo "Ficha técnica" e "Ficha Técnica";
  - o título do produto pelo `<h1>`.
  Gravar o progresso a cada 25 páginas. Rodar em segundo plano.
- [ ] **Passo 3:** escrever o relatório da coleta:
  - quantos endereços e quantas páginas foram lidos;
  - quantas falharam;
  - quantas páginas têm cada campo;
  - a conferência de 5 páginas de cada loja contra o HTML bruto.
- [ ] **Passo 4:** sem commit, porque fica fora do Git. O relatório vai para `task-1-report.md`.

### Task 2: Cruzamento, capas e validação

**Arquivos (fora do Git):** `dados-catalogo\loja3\cruza.js` e `cruza.test.js`, estendidos a partir dos da `loja2`, e as saídas `plano.json`, `divergencias.md` e `relatorio.txt`.

**Interface produzida** (`plano.json`):

```
{
  bitolas, paises, fv, novosItens, novasLinhas, conflitosFV,
  capasLinha: [{linhaId, capa}],
  capasItem: [{id, capa}]
}
```

O formato de cada lista é o da 2.22.0. `capa` é uma chave de `WRAPPERS`.

- [ ] **Passo 1: testes que falham.** Comece com os testes da `loja2`, que precisam continuar passando, e acrescente:
  - `capaChave('Connecticut equatoriana') === 'connecticut'`, `'Ecuador Habano'` → `'habano'`, `'Maduro'` → `'maduro'`, e `'Clara'`, `'San Andrés'` e `'Habano Rosado'` → `null`;
  - a capa da linha só sai quando as páginas concordam; um item recebe capa só quando não há capa efetiva; nunca sobrescreve;
  - bitola da quarta loja: `'54 x 120 mm'` → 120 x 54, `'140mm x 21mm'` → 140 x 53;
  - a escala de força com os sinônimos novos que aparecerem nos dados ("Média a encorpada" → 4, "média" → 3, "encorpada" → 4), e os ambíguos → 0;
  - um charuto presente nas duas lojas novas vira um item só;
  - "Kit"/"Pack"/"Combo" nunca vira item;
  - um aromatizado entra como charuto, sem força inventada.
- [ ] **Passo 2:** rodar `node cruza.test.js` e ver falhar.
- [ ] **Passo 3:** implementar. Rodar `node cruza.js` e ler o relatório. Conferir à mão:
  - 10 itens novos;
  - 10 capas preenchidas;
  - 5 bitolas;
  - 5 países;
  - a lista de duplicatas prováveis.
- [ ] **Passo 4:** sem commit, porque fica fora do Git. O relatório vai para `task-2-report.md`, com a amostra conferida e os números.

### Task 3: Aplicar no catálogo, versão e documentação

**Arquivos:**
- `dados-catalogo\loja3\aplica.js`, estendido para a capa da linha e do item;
- `index.html` (`CAT_LINES`, `CAT_ITEMS`, `CAT_FV`, `APP_VERSION` e `APP_BUILD`);
- `tests/curadoria.test.js`, com a foto nova `tests/fixtures/catalogo-2.23.json`;
- `CLAUDE.md`.

- [ ] **Passo 1: teste que falha.** Gerar `catalogo-2.23.json` do catálogo antes da aplicação, com o mesmo formato da `catalogo-2.21.json`, que **fica** no repositório. Apontar o teste de "nenhum valor não vazio mudou" para a foto nova e atualizar as contagens esperadas. Ver falhar.
- [ ] **Passo 2:** rodar `aplica.js --seco` e depois aplicar. O aplica recusa sobrescrever.
- [ ] **Passo 3:** rodar as 9 suítes Node (0 falha). Rodar o `ui-curadoria.js`, o `ui-catalogo.js`, o `ui-cesta.js` e o `ui-regua.js` no navegador, a 360 px no escuro e a 390 px no claro (0 FAIL).
- [ ] **Passo 4:** versão 2.24.0, com o `APP_BUILD` pelo `date`. No `CLAUDE.md`:
  - a "Versão atual";
  - a "Validação da 2.24.0", sem nomes de loja, com os números;
  - a regra da capa;
  - onde ficam os scripts;
  - a pendência 4 com os números novos.
  Use a ferramenta Edit para os caminhos com barra invertida.
- [ ] **Passo 5: commit.** `git add index.html tests/curadoria.test.js tests/fixtures/catalogo-2.23.json CLAUDE.md` e `git commit -m "feat: 2.24.0, catálogo completado com duas lojas e capas"`.
