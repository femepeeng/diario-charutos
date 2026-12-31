// Testes do bloco @pure:minhacesta (2.42.0): a cesta guardada, a loja de cada charuto, os totais e o texto do pedido.
// Uso: node tests/minhacesta.test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = tag => [...html.matchAll(new RegExp('\\/\\* @pure:' + tag + ' \\*\\/([\\s\\S]*?)\\/\\* @end:' + tag + ' \\*\\/', 'g'))].map(m => m[1]).join('\n');
const X = { console }; X.window = X; vm.createContext(X);
for (const id of ['tour-motor', 'tour-mapas', 'tour-dados']) vm.runInContext(html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>'))[1], X);
vm.runInContext(['base', 'guia', 'curadoria', 'catalogo', 'cesta', 'cestatour', 'listas', 'minhacesta'].map(pick).join('\n'), X);
let ok = 0, falhas = 0;
function t(nome, f) { try { f(); ok++; console.log('ok', nome); } catch (e) { falhas++; console.log('FALHA', nome, '-', e.message); } }
const J = o => JSON.parse(JSON.stringify(o)), igual = (a, b) => assert.deepStrictEqual(J(a), J(b));
const cand = (loja, chave, nome, pix, cartao) => ({ loja, chave, nome, bitola: '', preco: { pix, cartao: cartao || pix } });
const C = [cand('C2Go', 'a-1', 'Alfa', 100, 120), cand('Loja X', 'a-1', 'Alfa Robusto da Loja', 110), cand('C2Go', 'b-1', 'Beta', 50, 55), cand('Loja Y', 'g-1', 'Gama', 80), cand('Loja X', 'b-1', 'Beta', 0)];
const I = X.minhaCestaIndice(C), ids = { alfa: 'a-1', beta: 'b-1', gama: 'g-1' }, LJ = ['C2Go', 'Loja X', 'Loja Y'];
const monta = (l, pag) => X.minhaCestaMonta(l, I, { pag: pag || 'pix', idDe: k => ids[k] || '', lojas: LJ });
const d = (nome, loja) => ({ nome, bitola: '', loja: loja || '', em: '' });

t('ler: ausente, lixo, repetido e mais de 100', () => {
  for (const r of [null, '', 'xx', '{}', '3', '[null,1,{"nome":3},{"nome":"  "}]']) igual(X.minhaCestaLe(r), []);
  const l = X.minhaCestaLe('[{"nome":" Cohiba  Robusto ","preco":9},{"nome":"cohiba robusto"},{"nome":"B","bitola":5,"loja":7,"em":1}]');
  igual(l, [{ nome: 'Cohiba  Robusto', bitola: '', loja: '', em: '' }, { nome: 'B', bitola: '', loja: '', em: '' }]);
  assert.strictEqual(X.minhaCestaLe(Array.from({ length: 130 }, (_, i) => ({ nome: 'C ' + i }))).length, 100);
});
t('pôr: conta só os novos, não repete com outra grafia e não altera a lista recebida', () => {
  const a = [d('Bolívar Belicosos')], r = X.minhaCestaPoe(a, [{ nome: 'BOLIVAR BELICOSOS' }, { nome: 'Beta', bitola: '124 x 50', loja: 'C2Go' }], '2026-12-31');
  assert.strictEqual(r.n, 1); assert.strictEqual(r.cheia, false); assert.strictEqual(a.length, 1);
  igual(r.lista[1], { nome: 'Beta', bitola: '124 x 50', loja: 'C2Go', em: '2026-12-31' });
});
t('pôr: com 100 a cesta está cheia e diz isso', () => {
  const l = Array.from({ length: 99 }, (_, i) => d('C ' + i)), r = X.minhaCestaPoe(l, [{ nome: 'Um' }, { nome: 'Dois' }], '');
  assert.strictEqual(r.lista.length, 100); assert.strictEqual(r.n, 1); assert.strictEqual(r.cheia, true);
  assert.strictEqual(X.minhaCestaPoe(l, [{ nome: 'c 5' }], '').cheia, false);
});
t('a loja padrão é a mais barata no pagamento escolhido; a escolhida vence', () => {
  let m = monta([d('Alfa')]); assert.strictEqual(m.grupos[0].loja, 'C2Go'); igual(m.grupos[0].itens[0].ofertas.map(c => c.loja), ['C2Go', 'Loja X']);
  assert.strictEqual(monta([d('Alfa')], 'cartao').grupos[0].loja, 'Loja X');
  assert.strictEqual(monta([d('Alfa', 'Loja X')]).grupos[0].loja, 'Loja X');
});
t('loja escolhida que deixou de vender: passa para a mais barata; nenhuma vende: Sem loja, sem sumir', () => {
  assert.strictEqual(monta([d('Alfa', 'Loja que fechou')]).grupos[0].loja, 'C2Go');
  const m = monta([d('Java Express', 'C2Go')]); igual(m.grupos, []); igual(m.sem.map(x => x.nome), ['Java Express']);
});
t('preço zero não é oferta', () => { igual(monta([d('Beta', 'Loja X')]).grupos.map(g => g.loja), ['C2Go']); });
t('grupos na ordem das lojas, com total no Pix e no cartão', () => {
  const m = monta([d('Gama'), d('Beta'), d('Alfa')]);
  igual(m.grupos.map(g => [g.loja, g.itens.length, g.pix, g.cartao]), [['C2Go', 2, 150, 175], ['Loja Y', 1, 80, 80]]);
});
t('sem o motor de preços, tudo fica em Sem loja', () => {
  igual(X.minhaCestaMonta([d('Alfa')], X.minhaCestaIndice([]), { pag: 'pix', idDe: () => '', lojas: [] }), { grupos: [], sem: [d('Alfa')] });
});
t('dados reais: todo charuto vendido é achado pelo nome do catálogo, mesmo com outro nome na loja', () => {
  const b = X.Tour.montaBase(Object.assign({}, X.TOUR_DADOS.abas, { Cestas: [] }), [], X.TOUR_DADOS.lojas), idx = X.minhaCestaIndice(b.cands);
  const its = X.catalogItems(), porId = {}, porNome = {}; its.forEach(i => { porId[i.id] = i; const k = X.normName(i.name); if (!porNome[k]) porNome[k] = i.id; });
  let outro = 0; const perdidos = [];
  b.cands.forEach(c => { if (!(c.preco.pix > 0)) return; const it = porId[c.chave], nome = it ? it.name : c.nome, k = X.normName(nome);
    if (it && X.normName(c.nome) !== k) outro++;
    if (!X.minhaCestaOfertas(idx, k, porNome[k] || '', 'pix').some(o => o.loja === c.loja)) perdidos.push(c.loja + ': ' + nome); });
  igual(perdidos, []); assert.ok(outro > 0, 'há charutos com outro nome na loja');
});
t('marcados com Cesta no Acervo entram uma vez, com a data deles; tirado não volta', () => {
  const cg = [{ id: '1', name: 'Alfa', vitola: '124 x 50', status: 'cesta', updatedAt: 1000 }, { id: '2', name: 'alfa', status: 'cesta,estoque' }, { id: '3', name: 'Beta', status: 'estoque' }, { id: '4', name: 'Gama', status: 'cesta' }];
  igual(X.minhaCestaMarcados(cg, {}), [{ nome: 'Alfa', bitola: '124 x 50', loja: '', em: '1970-01-01T00:00:01.000Z' }, { nome: 'Gama', bitola: '', loja: '', em: '1970-01-01T00:00:00.000Z' }]);
  igual(X.minhaCestaMarcados(cg, { 'cesta|alfa': { s: null, at: 5 }, 'cesta|gama': { s: '{}', at: 5 } }), []);
});
t('interesse do Sommelier: conta a cesta nova e ignora a marca antiga', () => {
  const cg = [{ id: '1', name: 'Alfa', status: 'cesta' }, { id: '2', name: 'Beta', status: 'cesta,estoque' }, { id: '3', name: 'Gama', status: 'historico' }];
  const r = X.minhaCestaInteresse(cg, [d('Gama')]), P = X.tasteProfile(r, []);
  igual(P.owned, { alfa: 'acervo', beta: 'estoque', gama: 'cesta' }); assert.strictEqual(cg[0].status, 'cesta');
});
t('texto: C2Go com o pagamento, loja on-line como lista, sem loja só os nomes; nunca com preço', () => {
  const m = monta([d('Alfa'), d('Gama'), Object.assign(d('Java Express'), { bitola: '100 x 40' })]), M = X.Mapas;
  const a = X.minhaCestaTexto(m.grupos[0], 'cartao', M), b = X.minhaCestaTexto(m.grupos[1], 'pix', M), c = X.minhaCestaTexto({ loja: '', itens: m.sem.map(x => ({ d: x })) }, 'pix', M);
  assert.strictEqual(a, 'Olá! Gostaria de fazer um pedido:\n1 Alfa\nPagamento: cartão'); assert.ok(/^Lista de compra \(Loja Y\):\n1 Gama/.test(b));
  assert.strictEqual(c, 'Lista de compra:\n1 Java Express (100 x 40)'); assert.ok(!/R\$|\b(80|100|120),/.test(a + b + c));
});
console.log('\n' + ok + ' ok, ' + falhas + ' falha(s)');
process.exit(falhas ? 1 : 0);
