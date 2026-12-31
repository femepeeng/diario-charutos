# Minha cesta (2.42.0): plano

> Execução nesta sessão, tarefa por tarefa, com teste antes do código. Sem commit, sem envio e sem mexer no banco real até o Felipe autorizar.

**Objetivo:** uma cesta só, guardada, separada por loja, de onde sai o pedido, igual no celular e no computador.

**Arquitetura:** a cesta é uma lista em localStorage, no modelo da Lista de desejos. Um registro à parte (`diario-listas`) guarda a última versão e a hora de cada item das três listas; a sincronização compara esse registro com a tabela `list_items`. O preço é calculado na hora com o motor do Tour.

**Desenho:** `docs/superpowers/specs/2026-12-22-minha-cesta-design.md`

## Restrições
- App em um arquivo, sem build. Funções puras entre marcadores `@pure`. ES5 no código do app.
- 360 e 390 px sem rolagem horizontal, alvos de 44 px, contraste 4,5:1, temas claro e escuro.
- Preço nunca em localStorage de lista, IndexedDB, backup ou banco.
- `CESTA_MODO='classica'` não muda. A pasta `supabase/` fica fora do GitHub.

## Pontos de atenção (cada um com teste)
1. Aparelho novo ou com lista vazia nunca apaga o que está na nuvem.
2. O banco devolve o JSON com as chaves em outra ordem: não pode parecer mudança.
3. Charuto tirado num aparelho não volta pelo outro, nem pela marca antiga do Acervo.
4. Backup importado ganha do que foi apagado antes.
5. Relógio do aparelho atrasado: a mudança nova ainda vale sobre a anterior do mesmo item.

## Tarefas
- [x] **1. Banco (fase 5).** `supabase/supabase-clube-fase5.sql` e `supabase/tests/fase5.test.mjs`. Tabela `list_items(owner_id, list, item_key, data, client_updated_at, updated_at)`, chave `(owner_id, list, item_key)`, RLS só do dono, nada para `anon`.
- [x] **2. Listas entre aparelhos** (`@pure:listas`, `tests/listas.test.js`): `listaTxt(v)`, `listasLe(raw)`, `listasMarca(reg, atuais, agora, inicial)`, `listasJunta(reg, rows) -> {reg, mudou}`, `listasSobe(reg, rows) -> [id]`, `listasDe(reg) -> {cesta, desejo, pedido}`, `listaLinha(id, e, dono)`.
- [x] **3. Minha cesta** (`@pure:minhacesta`, `tests/minhacesta.test.js`): `minhaCestaLe(raw)`, `minhaCestaTem(l, nome)`, `minhaCestaPoe(l, itens, em) -> {lista, n, cheia}`, `minhaCestaTira(l, nomes)`, `minhaCestaMarcados(cigars, reg)`, `minhaCestaOfertas(cands, nome, id, pag)`, `minhaCestaMonta(lista, cands, o) -> {grupos, sem}`, `minhaCestaPedido(grupo, pag, loja, M)`.
- [x] **4. Ligação no app:** variáveis, gravação, sincronização, entrada dos marcados, backup, troca de conta, dono do aparelho.
- [x] **5. Aba Cesta:** Minha cesta, folha do pedido, Pedidos enviados, desejos, Sugerir e Sommelier que abrem com um toque; sai a edição dentro da Sugestão.
- [x] **6. Pôr na cesta** no "+", no Catálogo, no cartão do Acervo e no Paladar; número na barra; a marca antiga deixa de valer fora da clássica.
- [x] **7. Testes de tela:** `ui-minha-cesta.js` novo; `ui-cesta-tour.js`, `ui-catalogo.js` e `ui-inicio.js` ajustados. Dois aparelhos simulados com o banco falso em memória.
- [x] **8. Fechamento:** versão, CLAUDE.md, todas as suítes, telas a 390 claro e 360 escuro.
- [ ] Mostrar ao Felipe e pedir o OK para aplicar no banco e publicar.
