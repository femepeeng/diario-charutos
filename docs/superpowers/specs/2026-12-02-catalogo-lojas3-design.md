# Catálogo: terceira e quarta lojas, com capas (2.24.0)

Aprovado pelo Felipe em 02/12/2026 ("Aprovo"). Segue as regras da 2.22.0 (`2026-11-29-catalogo-loja2-design.md`), que continuam valendo. Este desenho registra só o que muda.

Os nomes e endereços das lojas não entram no repositório. Ficam em `dados-catalogo\loja3\` (a terceira loja, de produtos variados) e `dados-catalogo\loja4\` (a quarta, só de cubanos), fora do Git.

## Fontes

- **Terceira loja:** cerca de 225 páginas de produto, pelo sitemap de produtos. A ficha técnica, quando existe (em cerca de metade das páginas da amostra), traz Marca, Linha, Vitola ou Formato, Medida ("5 x 52"), Origem, Capa, Capote, Miolo e Fortaleza ou Intensidade.
- **Quarta loja:** cerca de 55 páginas de cubanos, pelas 8 páginas de marca. A ficha técnica traz Bitola ("54 x 120 mm" ou "140mm x 21mm"), Escala de Força, Tempo de fumada e Notas de sabor.
- **Ficaram de fora por decisão de acesso:**
  - uma loja cujo `robots.txt` bloqueia os robôs de IA, inclusive os da Anthropic;
  - uma loja que põe uma verificação antirrobô antes das páginas (a linha Capitol). Contornar essa verificação não é permitido. O Felipe pode colar os dados à mão se quiser.

## O que muda em relação à 2.22.0

1. **Capa (novidade).**
   - Uma capa da ficha que corresponde a um tipo conhecido do app (`WRAPPERS`) preenche a capa vazia:
     - da linha (`CAT_LINES[3]`), quando todas as páginas vinculadas da linha que dizem uma capa concordam (pelo menos uma) e nenhuma diz outra;
     - senão, a do item (`CAT_ITEMS[3]`), quando o item não tem capa efetiva (nem própria nem da linha).
   - Correspondência, só quando é clara:
     - Connecticut (Shade, equatoriana, Ecuador Connecticut) → `connecticut`;
     - Habano (Ecuador Habano, Habano 2000) → `habano`;
     - Corojo → `corojo`;
     - Cameroon/Camarões → `camaroes`;
     - Sumatra (Ecuador Sumatra) → `sumatra`;
     - Maduro e Oscuro → `maduro`;
     - Mata Fina → `matafina`;
     - Colorado e Natural → `natural`.
   - Termos ambíguos ou fora do vocabulário (Clara, Candela, San Andrés, Broadleaf sem "Maduro", Cubra, Arapiraca, Besuki, Criollo, Rosado, Sun Grown, Habano Rosado) **não** preenchem nada e são contados no relatório.
   - Nunca sobrescreve. Uma divergência com a capa que já existe vai para `divergencias.md`.
2. **Capote e miolo.** O app não tem lugar para eles. Ficam guardados nos dados coletados, fora do Git, para uma versão futura de composição, e não entram no `index.html`.
3. **Força de varejo.**
   - A Fortaleza ou Intensidade da terceira loja e a Escala de Força da quarta passam pela mesma `escalaVarejo`. Os sinônimos novos que aparecerem (por exemplo "Média a encorpada", "média", "encorpada") são mapeados no `cruza.js`, com a regra conservadora da 2.22.0: o que for ambíguo fica sem.
   - Só preenchem o `'0'`. Num conflito fica o valor que já existia, e o caso vai para o relatório.
4. **Bitola da quarta loja.** O formato é "ring x comprimento mm" ou "comprimento mm x diâmetro mm". Um número até 26 é diâmetro em mm. Na ordem "54 x 120", o maior é o comprimento. Na dúvida, o campo fica vazio.
5. **Fora do app, como antes:** preço, estoque, nome e endereço da loja, tempo de fumada, notas de sabor e descrição.

## Continuam valendo (2.22.0)

- Coerência da página: comprimento com até 3 mm de diferença e ring com até 1.
- Unidade, caixa, maço, petaca, tubo e "cabinet" do mesmo charuto viram um item; kits, packs, amostradores e coleções ficam de fora.
- Proteção contra duplicatas, com tradução, código colado e nome contido. O que for duvidoso fica de fora.
- Preencher, nunca sobrescrever. Ids antigos intocados: o que é novo entra no fim.
- O país da linha pela regra da 2.22.0, com as páginas suspeitas travando.
- O ring pelo cepo ou pela conta exata.
- Um teste que compara com a foto do catálogo anterior: nenhum valor não vazio muda.

## Entregas

- **Fora do Git, em `dados-catalogo\loja3\` e `loja4\`:** os scripts, os dados brutos, o `plano.json`, o `divergencias.md` e o `relatorio.txt`. O cruzamento das duas lojas sai num plano único, para um mesmo charuto das duas não virar dois.
- **No `index.html`:** os acréscimos e preenchimentos, a versão 2.24.0 e a nova foto `tests/fixtures/catalogo-2.23.json`.
- **No `CLAUDE.md`:** o parágrafo "Validação da 2.24.0" (sem nomes de loja), a pendência 4 com os números e a regra da capa.

## Abordagens consideradas

- **Escolhida:** reaproveitar e estender o `cruza.js` e o `aplica.js` da 2.22.0, endurecidos em três rodadas de revisão.
- **Recusada:** reescrever do zero. Perderia as proteções contra duplicatas e as travas de país.
- **Recusada:** guardar capote e miolo no `index.html`. Exige campo novo no catálogo e uma tela que os use, e fica para uma versão de composição.
