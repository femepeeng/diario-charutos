// Testes da Cesta do Tour (2.29.0): o motor do Tour embutido no index.html e o bloco @pure:cestatour.
// Uso: node tests/cestatour.test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

/* Roda os três <script id="tour-…"> num vm cujo window é o próprio contexto. */
function carregaTour() {
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  for (const id of ['tour-motor', 'tour-mapas', 'tour-dados']) {
    const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>'));
    if (!m) throw new Error(id + ' não encontrado no index.html');
    vm.runInContext(m[1], ctx);
  }
  return { Tour: ctx.Tour, Mapas: ctx.Mapas, TOUR_DADOS: ctx.TOUR_DADOS };
}

let ok = 0, falhas = 0;
function t(nome, f) { try { f(); ok++; console.log('ok', nome); } catch (e) { falhas++; console.log('FALHA', nome, '-', e.message); } }

t('motor embutido', () => {
  const { Tour, Mapas, TOUR_DADOS } = carregaTour();
  assert.strictEqual(typeof Tour.sugere, 'function');
  assert.strictEqual(typeof Mapas.provados, 'function');
  assert.ok(TOUR_DADOS.abas.Todos.length > 1);
  assert.ok(Tour.montaBase(TOUR_DADOS.abas, [], TOUR_DADOS.lojas).cands.length > 0);
});

/* Blocos puros do app (base, curadoria, cesta, cestatour) num vm, com o motor do Tour ao lado. */
const pick = tag => [...html.matchAll(new RegExp('\\/\\* @pure:' + tag + ' \\*\\/([\\s\\S]*?)\\/\\* @end:' + tag + ' \\*\\/', 'g'))].map(m => m[1]).join('\n');
const TT = carregaTour(), P = { console }; vm.createContext(P);
for (const b of ['base', 'curadoria', 'cesta', 'catalogo', 'cestatour']) vm.runInContext(pick(b), P);
const { Tour, Mapas: M, TOUR_DADOS: D } = TT;
const sess = (id, cigarId, nome, status, extra) => Object.assign({ id, cigarId, cigarName: nome, status, thirds: [], rating: 8 }, extra);
const chaves = hist => Tour.montaBase(D.abas, hist, D.lojas).cands.map(c => c.chave);
/* objetos do vm têm outro protótipo: compara pelo JSON */
const eq = (a, b) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b);
const PAD = { v: 1, n: 5, orc: 600, loja: 'C2Go', pag: 'pix', cats: ['Cubanos', 'Fora de Cuba', 'Nacionais'], filtros: {}, ringMin: 0, ringMax: 0 };

t('conhecidos: diário vazio', () => {
  const h = P.cestaTourConhecidos([], [], D.abas, M);
  eq(h, []);
  assert.strictEqual(chaves(h).length, chaves([]).length);
});
t('conhecidos: provado e estoque', () => {
  const cigars = [{ id: 'c1', name: 'Cohiba Robusto', status: '' }, { id: 'c2', name: 'Bolívar Belicosos Finos', status: 'estoque' }, { id: 'c3', name: 'Montecristo Nº 2', status: '' }];
  const sessions = [sess('s1', 'c1', 'Cohiba Robusto', 'concluida'), sess('s2', 'c3', 'Montecristo Nº 2', 'aberta')];
  const h = P.cestaTourConhecidos(cigars, sessions, D.abas, M);
  assert.strictEqual(h.length, 2);
  const fora = new Set(h.map(x => x.chave).filter(Boolean)), cs = chaves(h);
  assert.strictEqual(fora.size, 2, 'os dois casam com o cardápio');
  fora.forEach(k => assert.ok(!cs.includes(k), k + ' ainda é candidato'));
});
t('conhecidos: estoque já provado aparece uma vez', () => {
  const h = P.cestaTourConhecidos([{ id: 'c1', name: 'Cohiba Robusto', status: 'estoque' }], [sess('s1', 'c1', 'Cohiba Robusto', 'concluida')], D.abas, M);
  assert.strictEqual(h.length, 1);
});
t('conhecidos: força de referência', () => {
  const h = P.cestaTourConhecidos([{ id: 'c2', name: 'Charuto Inventado Xyz', status: 'estoque', strength: 3 }], [], D.abas, M);
  assert.strictEqual(h[0].forca, 'Médio');
});
t('pedido item sem preço', () => {
  const x = { nome: 'Cohiba Robusto', bitola: '124 x 50', pais: 'Cuba', forca: 'Médio', capa: 'Cubana', preco: { pix: 555, cartao: 610 }, url: 'https://x', loja: 'L' };
  const it = P.cestaTourPedidoItem(x, M);
  assert.deepStrictEqual(Object.keys(it), ['key', 'name', 'bitola', 'origin', 'strength', 'wrapper', 'cigarId', 'veio']);
  assert.strictEqual(it.strength, 3); assert.strictEqual(it.name, 'Cohiba Robusto'); assert.strictEqual(it.cigarId, null); assert.strictEqual(it.veio, false);
  assert.ok(!/preco|R\$|http/.test(JSON.stringify(it)));
});
t('texto C2Go e loja', () => {
  const its = [{ nome: 'A B', bitola: '124 x 50', produto: 'A B 124 X 50' }];
  assert.ok(/\nPagamento: Pix$/.test(P.cestaTourTexto(its, 'pix', 'C2Go', M)));
  assert.ok(/^Lista de compra \(Loja X\):\n1 A B/.test(P.cestaTourTexto(its, 'cartao', 'Loja X', M)));
});
t('load: lixo e faixas', () => {
  eq(P.cestaTourLoad('x'), PAD);
  eq(P.cestaTourLoad(null), PAD);
  eq(P.cestaTourLoad('[1]'), PAD);
  const r = P.cestaTourLoad(JSON.stringify({ n: 0, orc: -5, pag: 'boleto', loja: '', cats: ['Marte'], filtros: { sabor: ['a'], pais: [1, 'Cuba'] }, ringMin: 5, ringMax: 99 }));
  eq(r, Object.assign({}, PAD, { filtros: { pais: ['Cuba'] } }));
  assert.strictEqual(P.cestaTourLoad('{"n":30.7}').n, 30);
  assert.strictEqual(P.cestaTourLoad('{"loja":"*"}').loja, '*');
});
t('save ida e volta', () => {
  const x = { v: 1, n: 7, orc: 1200, loja: 'Loja X', pag: 'cartao', cats: ['Cubanos'], filtros: { capa: ['Maduro'] }, ringMin: 40, ringMax: 56 };
  eq(P.cestaTourLoad(P.cestaTourSave(x)), x);
});

t('url: só https', () => {
  assert.strictEqual(P.cestaTourUrl('https://loja.com.br/x'), 'https://loja.com.br/x');
  ['javascript:alert(1)', '/caminho', 'http://x.com', '', null, undefined, 42].forEach(u => assert.strictEqual(P.cestaTourUrl(u), '', String(u)));
});
t('pedidos enviados saem da sugestão pelo nome', () => {
  const cands = [{ chave: 'a', nome: 'Cohiba Robusto' }, { chave: 'b', nome: 'Partagás Serie D Nº 4' }, { chave: 'c', nome: 'Cohíba  robusto' }];
  const env = [{ id: 'p1', itens: [{ name: 'COHIBA ROBUSTO' }] }];
  eq(P.cestaTourForaEnviados(cands, env), ['a', 'c']);
  eq(P.cestaTourForaEnviados(cands, []), []);
});

/* Sugestão do Sommelier (2.30.0): candidatos e itens de catálogo sintéticos. */
const itens = {}, cand = (id, marca, preco, extra, it) => {
  itens[id] = Object.assign({ id, name: marca + ' ' + id, brand: marca, line: 'l' + id, lineLabel: 'Linha ' + id, country: 'Nicarágua', wrapper: 'habano', fmt: 'Robusto', fig: false, strength: 3 }, it);
  return Object.assign({ chave: id, loja: 'L1', nome: marca + ' ' + id, marca, preco: { pix: preco, cartao: preco }, len: 127, ring: 50 }, extra);
};
const P0 = P.tasteProfile([], []);
const opt = o => Object.assign({ pag: 'pix', loja: 'L1', fora: new Set(), itemDe: k => itens[k] || null, P: P0, forcaMedia: 3 }, o);
const base6 = () => [cand('a', 'A', 100), cand('b', 'B', 110), cand('c', 'C', 120), cand('d', 'D', 95), cand('e', 'E', 105), cand('f', 'A', 90)];
t('sommelier: 3 a 5, faixa e uma marca', () => {
  const r = P.sommelierSugere(base6(), opt());
  assert.ok(r.itens.length >= 3 && r.itens.length <= 5, 'n=' + r.itens.length);
  assert.ok(r.total >= 300 && r.total <= 500, 'total=' + r.total);
  assert.strictEqual(new Set(r.itens.map(x => x.it.brand)).size, r.itens.length);
  r.itens.forEach(x => assert.ok(x.why.length >= 1));
});
t('sommelier: raro e degrau ganham do comum de mesmo preço', () => {
  const cs = [cand('r', 'R', 150, { len: 178, ring: 54 }, { lineLabel: 'Edición Limitada', strength: 4 }), cand('s', 'R', 150), cand('u', 'U', 100), cand('v', 'V', 100)];
  const r = P.sommelierSugere(cs, opt());
  const ks = r.itens.map(x => x.c.chave);
  assert.ok(ks.includes('r') && !ks.includes('s'), ks.join());
  assert.ok(r.itens.find(x => x.c.chave === 'r').why.some(w => /Edição limitada/.test(w)));
});
t('sommelier: fora, sem item e sem preço ficam de fora', () => {
  const cs = base6().concat([cand('x', 'X', 0), Object.assign(cand('y', 'Y', 100), { chave: 'sem-item' }), cand('z', 'Z', 130)]);
  const r = P.sommelierSugere(cs, opt({ fora: new Set(['z']) }));
  const ks = r.itens.map(x => x.c.chave);
  ['x', 'sem-item', 'z'].forEach(k => assert.ok(!ks.includes(k), k));
  assert.ok(isFinite(r.total) && isFinite(r.nota));
});
t('sommelier: nada cabe dá msg com o mais perto', () => {
  const r = P.sommelierSugere([cand('a', 'A', 50), cand('b', 'B', 50), cand('c', 'C', 50)], opt());
  eq(r.itens, []);
  assert.ok(/o mais perto custa R\$ 150/.test(r.msg), r.msg);
  assert.ok(/Faltam charutos/.test(P.sommelierSugere([cand('a', 'A', 150)], opt()).msg));
});
t('sommelier: pouco histórico avisa', () => {
  assert.strictEqual(P.sommelierSugere(base6(), opt()).aviso, 'Com menos de 3 sessões com nota, o sommelier usa só raridade, preço, força e formato.');
});
t('sommelier: Todas as lojas fica com a melhor loja', () => {
  const l2 = [cand('m', 'M', 110, { loja: 'L2' }, { lineLabel: 'Edición Limitada' }), cand('n', 'N', 110, { loja: 'L2' }, { lineLabel: 'Cosecha 2015' }), cand('o', 'O', 110, { loja: 'L2' }, { lineLabel: 'Edición Limitada' })];
  const r = P.sommelierSugere(base6().concat(l2), opt({ loja: '*' }));
  assert.ok(r.itens.length && r.itens.every(x => x.c.loja === 'L2'), r.itens.map(x => x.c.loja).join());
});

t('sommelier: motivo de preço só no terço mais caro', () => {
  const r = P.sommelierSugere([cand('a', 'A', 60), cand('b', 'B', 100), cand('c', 'C', 110), cand('d', 'D', 150)], opt({ forcaMedia: 5 }));
  const barato = r.itens.find(x => x.c.chave === 'a');
  assert.ok(barato && !barato.why.some(w => /terço mais caro/.test(w)), barato && barato.why.join());
});
t('sommelier: força igual à média não é "um degrau acima"', () => {
  const r = P.sommelierSugere(base6(), opt({ forcaMedia: 3 }));
  assert.ok(r.itens[0].why.some(w => /na sua média: força 3\/5/.test(w)) && !r.itens[0].why.some(w => /um degrau acima/.test(w)), r.itens[0].why.join());
});
t('sommelier: caros demais juntos dão o mais perto, não "faltam"', () => {
  const r = P.sommelierSugere([cand('a', 'A', 400), cand('b', 'B', 400), cand('c', 'C', 400)], opt());
  assert.ok(/o mais perto custa R\$ 1\.200/.test(r.msg), r.msg);
  assert.ok(/nas lojas/.test(P.sommelierSugere([cand('a', 'A', 400), cand('b', 'B', 400), cand('c', 'C', 400)], opt({ loja: '*' })).msg));
});

/* Busca da cesta (2.31.0): inserir ou substituir um charuto na cesta da tela. */
const bc = (chave, nome, loja, pix) => ({ chave, nome, produto: '', loja, preco: { pix, cartao: pix + 10 } });
const BC = [bc('1', 'Cohiba Robusto', 'C2Go', 100), bc('2', 'Cohiba Siglo VI', 'C2Go', 200), bc('3', 'Partagás Serie D Nº 4', 'C2Go', 90),
  bc('4', 'Cohiba Robusto', 'Loja X', 120), bc('5', 'Cohiba Sem Preço', 'C2Go', 0)];
const bopt = x => Object.assign({ loja: 'C2Go', pag: 'pix', dentro: new Set(), selos: {}, naBase: new Set(['1', '2', '3', '4', '5']) }, x);
t('busca: menos de 2 letras dá a dica', () => {
  const r = P.cestaTourBusca(BC, 'c', bopt());
  assert.strictEqual(r.itens.length, 0); assert.ok(/2 letras/.test(r.msg));
});
t('busca: sem acento, só a loja, com preço, fora da cesta, em ordem de nome', () => {
  const r = P.cestaTourBusca(BC, 'COHIBA', bopt({ dentro: new Set(['2']) }));
  eq(r.itens.map(x => x.c.chave), ['1']); assert.strictEqual(r.n, 1);
  eq(P.cestaTourBusca(BC, 'partagas d', bopt()).itens.map(x => x.c.chave), ['3']);
});
t('busca: até 6 e o total', () => {
  const muitos = Array.from({ length: 9 }, (_, i) => bc('m' + i, 'Marca ' + (9 - i), 'C2Go', 50));
  const r = P.cestaTourBusca(muitos, 'marca', bopt({ naBase: new Set(muitos.map(c => c.chave)) }));
  assert.strictEqual(r.itens.length, 6); assert.strictEqual(r.n, 9); assert.strictEqual(r.itens[0].c.nome, 'Marca 1');
});
t('busca: nada achado diz a loja', () => {
  assert.ok(/Nenhum charuto.*Loja X/.test(P.cestaTourBusca(BC, 'partagas', bopt({ loja: 'Loja X' })).msg));
});
t('busca: selos de estoque e comprado antes', () => {
  const r = P.cestaTourBusca(BC, 'cohiba', bopt({ selos: { 'cohiba robusto': 'no estoque' }, naBase: new Set(['1']) }));
  eq(r.itens.map(x => x.selo), ['no estoque', 'já comprado']);
});
t('edita: substitui no lugar e refaz o total', () => {
  const c = { itens: [BC[0], BC[2]], total: 190, loja: 'C2Go', pontos: 3, som: true };
  const e = P.cestaTourEdita(c, BC[1], '1', 'pix');
  eq(e.itens.map(x => x.chave), ['2', '3']); assert.strictEqual(e.total, 290); assert.strictEqual(e.editada, true); assert.strictEqual(e.pontos, null);
  eq(c.itens.map(x => x.chave), ['1', '3']);
});
t('edita: sem alvo acrescenta; alvo sumido também', () => {
  const c = { itens: [BC[0]], total: 100, loja: 'C2Go' };
  assert.strictEqual(P.cestaTourEdita(c, BC[2], '', 'cartao').total, 210);
  assert.strictEqual(P.cestaTourEdita(c, BC[2], 'zz', 'pix').itens.length, 2);
});
t('edita: tirar um charuto', () => {
  const c = { itens: [BC[0], BC[2]], total: 190, loja: 'C2Go' };
  const e = P.cestaTourEdita(c, null, '3', 'pix');
  eq(e.itens.map(x => x.chave), ['1']); assert.strictEqual(e.total, 100);
});

/* Lista de desejos (2.38.0): os favoritos vendidos na loja da cesta, pelo id do catálogo ou pelo nome. */
t('desejos na loja: acha pelo id do catálogo, depois pelo nome; sem preço ou noutra loja fica sem; marca o que já está na cesta', () => {
  const ds = P.desejosLe([{ nome: 'Cohiba Siglo VI' }, { nome: 'Charuto Catalogo' }, { nome: 'Cohiba Sem Preço' }, { nome: 'Inexistente' }, { nome: 'Cohiba Robusto' }]);
  const idDe = k => k === P.normName('Charuto Catalogo') ? '3' : '';
  const r = P.desejosNaLoja(ds, BC, { loja: 'C2Go', pag: 'pix', dentro: new Set(['1']), idDe });
  eq(r.map(x => [x.d.nome, x.c ? x.c.chave : null, !!x.dentro]), [['Cohiba Siglo VI', '2', false], ['Charuto Catalogo', '3', false], ['Cohiba Sem Preço', null, false], ['Inexistente', null, false], ['Cohiba Robusto', '1', true]]);
  const r2 = P.desejosNaLoja(ds, BC, { loja: 'Loja X', pag: 'pix', dentro: new Set(), idDe });
  eq(r2.filter(x => x.c).map(x => x.c.chave), ['4']);
  eq(P.desejosNaLoja([], BC, { loja: 'C2Go', pag: 'pix', dentro: new Set(), idDe }), []);
});

console.log(ok + ' ok, ' + falhas + ' falhas');
if (falhas) process.exit(1);
