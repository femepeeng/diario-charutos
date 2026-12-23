// Testes das funções puras do Catálogo de estudo (2.19.0): Escala de Força de varejo, raridade, faixas, força de referência e filtros cruzados.
// Uso: node tests/catalogo.test.js
// Avalia, num sandbox vm, os blocos @pure:base, @pure:curadoria e @pure:catalogo de index.html.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = tag => [...html.matchAll(new RegExp('\\/\\* @pure:' + tag + ' \\*\\/([\\s\\S]*?)\\/\\* @end:' + tag + ' \\*\\/', 'g'))].map(m => m[1]);
const NOMES = ['desejosLe','desejosTem','desejosTroca','desejosTira','desejosJunta','escalaVarejo','ESTUDO_DIMS','raridadeDe','faixaRing','faixaComp','forcaRef','estudoItens','estudoFiltra','estudoFacetas','estudoOrdena','estudoSemFiltro','catalogItems','parseVitola','vitolaClass','normName','estudoToks','buscaCharutos'];
const sb = {};
vm.createContext(sb);
vm.runInContext(pick('base').concat(pick('curadoria'), pick('catalogo')).join('\n') + '\nthis.__x={' + NOMES.map(n => n + ':typeof ' + n + '!=="undefined"?' + n + ':undefined').join(',') + '};', sb);
const X = sb.__x;

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); }
}
const eq = (a, b, m) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, m); // objetos do vm são de outro realm
const need = n => assert.ok(X[n] !== undefined, n + ' não encontrada no bloco @pure:catalogo');

console.log('Catálogo de estudo: funções puras');

test('escalaVarejo: grafias da loja viram 1 a 5; ambíguo ou vazio vira null', () => {
  need('escalaVarejo');
  const f = X.escalaVarejo;
  [['Suave',1],['Leve',1],['Suave a médio',2],['Leve a Médio',2],['Médio a Leve',2],['Média',3],['Medio',3],
   ['Médio-Forte',4],['Média - Forte',4],['Médio á Forte',4],['é de média a forte e o final de boca é l',4],['Forte',5]]
    .forEach(([t, v]) => assert.strictEqual(f(t), v, t));
  [['Suave/Médio/Forte'],[''],[null],['Intenso']].forEach(([t]) => assert.strictEqual(f(t), null, String(t)));
});
test('escalaVarejo: pontuação final, caixa e as grafias que a loja realmente usa', () => {
  need('escalaVarejo');
  const f = X.escalaVarejo;
  [['Médio a Forte;',4],['Media;',3],['Forte.',5],['Suave a Médio.',2],['Médio Forte',4],['Médio a forte',4],['Medio a Forte',4],['Suave a Media',2],
   ['Média a Forte',4],['  SUAVE  ',1],['Médio - Bitola: 150mm x 21mm',3],['Suave a Médio;',2]]
    .forEach(([t, v]) => assert.strictEqual(f(t), v, t));
  // Dois graus que não formam uma faixa de vizinhos, ou que não estão ligados por "a", traço ou barra: sem valor.
  [['Suave a Forte'],['Médio e Forte e Leve'],['Médio e Forte'],[undefined],[42]].forEach(([t]) => assert.strictEqual(f(t), null, String(t)));
});

test('ESTUDO_DIMS: 13 dimensões na ordem dos botões, cada uma com texto didático', () => {
  need('ESTUDO_DIMS');
  eq(X.ESTUDO_DIMS.map(d => d.id), ['pais','forca','formato','capa','raridade','origem','marca','ring','comp','forma','acervo','degust','desejo']);
  X.ESTUDO_DIMS.forEach(d => { assert.ok(d.rotulo && d.explica && d.explica.length < 330, d.id); });
});

test('raridadeDe: 5 valores pelo nome, na ordem de prioridade, só com rótulo da linha e item', () => {
  need('raridadeDe');
  const f = X.raridadeDe;
  [['Opus X','El Gran Opus Vintage 2020','safra'],['Rare Pink Vintage 1960','Happy Ending','regular'],['','Connossieur B (LCDH)','exclusivo'],
   ['','Siglo de Oro Year of The Rabbit','comemorativo'],['','Cabildos Edição Limitada 2024','limitada'],['Serie V Melanio','Gran Toro Edição Limitada 2024','limitada'],
   ['','Edición Limitada San José 13','limitada'],['Serie 2','Reposado 10 Anos','safra'],['','25 Anos','regular'],['','Añejado 1999 Cosecha','safra']]
    .forEach(([r, n, v]) => assert.strictEqual(f(r, n).v, v, r + ' | ' + n));
  const m = f('', 'Gran Edição Limitada Year of the Dragon');
  assert.strictEqual(m.v, 'limitada');
  eq(m.motivos, ['Edição Limitada', 'Year of']);
  eq(f('', 'Siglo Edición Limitada').motivos, ['Edición Limitada']);
});

test('faixaRing e faixaComp: fronteiras da ficha', () => {
  need('faixaRing'); need('faixaComp');
  [[44,'fino'],[45,'medio'],[51,'medio'],[52,'grosso'],[55,'grosso'],[56,'muito'],[null,'']].forEach(([r, v]) => assert.strictEqual(X.faixaRing(r), v, String(r)));
  [[115,'curto'],[116,'medio'],[150,'medio'],[151,'longo'],[null,'']].forEach(([r, v]) => assert.strictEqual(X.faixaComp(r), v, String(r)));
});

test('forcaRef: fabricante vale primeiro, varejo só sem ele, com a fonte', () => {
  need('forcaRef');
  eq(X.forcaRef({ strength: 4, forcaVarejo: 2 }), { v: 4, fonte: 'fabricante' });
  eq(X.forcaRef({ strength: null, forcaVarejo: 2 }), { v: 2, fonte: 'varejo' });
  eq(X.forcaRef({ strength: null, forcaVarejo: null }), { v: null, fonte: '' });
});

// Catálogo de teste: 6 itens
const mk = (id, name, brand, lineLabel, country, seg, strength, fv, bit, wrapper, fig) => {
  const p = bit ? X.parseVitola(bit) : null;
  return { id, name, brand, lineLabel, country, seg, strength, forcaVarejo: fv, bitola: bit || '', wrapper: wrapper || '', fig: !!fig, p, fmt: p ? X.vitolaClass(p)[0] : '' };
};
let CAT6 = [];
const L6 = () => X.estudoItens(CAT6, [], []);
const ids = l => l.map(x => x.it.id);
if (X.parseVitola) CAT6 = [
  mk('a-0', 'Partagás Serie D Nº 4', 'Partagás', 'Serie D', 'Cuba', 'c', 4, null, '124 x 50', 'cubana'),
  mk('a-1', 'Cohiba Behike 54', 'Cohiba', 'Behike', 'Cuba', 'c', 5, null, '150 x 54', 'cubana'),
  mk('b-0', 'Padron 1964 Anniversary Exclusivo', 'Padron', '1964 Anniversary', 'Nicarágua', 'f', 5, null, '152 x 54', 'maduro'),
  mk('b-1', 'Arturo Fuente Hemingway Short Story', 'Arturo Fuente', 'Hemingway', 'República Dominicana', 'f', 3, null, '102 x 48', 'camaroes', true),
  mk('c-0', 'Davidoff Nicaragua Toro', 'Davidoff', 'Nicaragua', 'Nicarágua', 'f', null, 3, '152 x 52', ''),
  mk('d-0', 'Alonso Menendez Robusto', 'Alonso Menendez', 'Classico', '', 'n', null, null, '', '')
];

test('estudoItens: valores por dimensão, "sem referência" como vazio', () => {
  need('estudoItens');
  const l = L6(), d = l[4].a, e = l[5].a;
  assert.strictEqual(d.forca, '3'); assert.strictEqual(d.pais, 'Nicarágua'); assert.strictEqual(d.origem, 'f');
  assert.strictEqual(d.ring, 'grosso'); assert.strictEqual(d.comp, 'longo'); assert.strictEqual(d.forma, 'parejo');
  assert.strictEqual(l[2].a.raridade, 'exclusivo'); assert.strictEqual(l[3].a.forma, 'figurado');
  assert.strictEqual(l[0].a.chave, 'partagas serie d 4');
  eq([e.pais, e.forca, e.ring, e.comp, e.capa, e.formato], ['', '', '', '', '', '']);
  eq(d.acervo, ['fora']); assert.strictEqual(d.degust, 'nunca'); assert.strictEqual(d.nota, null);
});

test('estudoFiltra: soma dentro da dimensão, cruza entre dimensões, busca sem acento', () => {
  need('estudoFiltra');
  const l = L6();
  eq(ids(X.estudoFiltra(l, { pais: ['Cuba', 'Nicarágua'] }, '')), ['a-0', 'a-1', 'b-0', 'c-0']);
  eq(ids(X.estudoFiltra(l, { pais: ['Cuba'], forca: ['5'] }, '')), ['a-1']);
  eq(ids(X.estudoFiltra(l, {}, 'partagas')), ['a-0']);
  eq(ids(X.estudoFiltra(l, {}, 'PARTAGÁS serie')), ['a-0']);
  eq(ids(X.estudoFiltra(l, { pais: [''] }, '')), ['d-0']);
  assert.strictEqual(X.estudoFiltra(l, { pais: [], forca: [] }, '').length, 6);
});

test('estudoFacetas: contagem cruzada, o próprio filtro da dimensão não conta, zeros aparecem', () => {
  need('estudoFacetas');
  const l = L6(), F = { pais: ['Cuba'] };
  const forca = X.estudoFacetas(l, F, '', 'forca');
  eq(forca, [{ v: '3', n: 0 }, { v: '4', n: 1 }, { v: '5', n: 1 }, { v: '', n: 0 }]);
  const pais = X.estudoFacetas(l, F, '', 'pais'), get = v => pais.find(o => o.v === v).n;
  assert.strictEqual(get('Cuba'), 2); assert.strictEqual(get('Nicarágua'), 2); assert.strictEqual(get(''), 1);
  assert.strictEqual(pais[pais.length - 1].v, '');
  const ac = X.estudoFacetas(l, {}, '', 'acervo');
  eq(ac, [{ v: 'fora', n: 6 }]);
});

test('estudoOrdena: força, ring, comprimento e nome, com "sem dado" no fim', () => {
  need('estudoOrdena');
  const l = L6();
  eq(ids(X.estudoOrdena(l, 'forca')), ['b-1', 'c-0', 'a-0', 'a-1', 'b-0', 'd-0']);
  assert.strictEqual(ids(X.estudoOrdena(l, 'ring')).pop(), 'd-0');
  assert.strictEqual(ids(X.estudoOrdena(l, 'comp')).pop(), 'd-0');
  assert.strictEqual(ids(X.estudoOrdena(l, 'comp'))[0], 'b-1');
  eq(ids(X.estudoOrdena(l, 'nome')), ['d-0', 'b-1', 'a-1', 'c-0', 'b-0', 'a-0']);
  eq(ids(l), ['a-0', 'a-1', 'b-0', 'b-1', 'c-0', 'd-0'], 'não muda a lista de entrada');
});

test('estudoSemFiltro: quantos voltam sem cada valor ativo', () => {
  need('estudoSemFiltro');
  const l = L6(), F = { pais: ['Cuba'], forca: ['3'] };
  assert.strictEqual(X.estudoFiltra(l, F, '').length, 0);
  eq(X.estudoSemFiltro(l, F, ''), [{ dim: 'pais', v: 'Cuba', n: 2 }, { dim: 'forca', v: '3', n: 2 }]);
  const F2 = { pais: ['Cuba', 'Nicarágua'] };
  eq(X.estudoSemFiltro(l, F2, '').map(o => o.n), [2, 2]);
});

test('estudoItens com o diário: acervo (estoque), degustação e nota', () => {
  need('estudoItens');
  const cigars = [{ id: 'k1', name: 'Cohiba Behike 54', status: 'estoque,cesta' }, { id: 'k2', name: 'partagás serie d nº 4', status: '' }];
  const sessions = [{ cigarId: 'k1', cigarName: 'Cohiba Behike 54', status: 'concluida', rating: 9 }, { cigarId: 'k1', cigarName: 'x', status: 'concluida', rating: 8 },
    { cigarId: 'k1', cigarName: 'x', status: 'aberta', rating: 2 }, { cigarId: null, cigarName: 'Davidoff Nicaragua Toro', status: 'concluida', rating: null }];
  const l = X.estudoItens(CAT6, cigars, sessions);
  eq(l[1].a.acervo, ['estoque', 'acervo']); assert.strictEqual(l[1].a.degust, 'provado'); assert.strictEqual(l[1].a.nota, 8.5);
  eq(l[0].a.acervo, ['acervo']); assert.strictEqual(l[0].a.degust, 'nunca');
  assert.strictEqual(l[4].a.degust, 'provado'); assert.strictEqual(l[4].a.nota, null);
  eq(ids(X.estudoFiltra(l, { acervo: ['estoque'], degust: ['provado'] }, '')), ['a-1']);
  eq(ids(X.estudoFiltra(l, { acervo: ['acervo'] }, '')), ['a-0', 'a-1']);
});

test('busca com o nome de marca como se escreve no Brasil: "romeu e julieta" e "arturo fuente"', () => {
  need('estudoItens'); need('estudoFiltra');
  const l = X.estudoItens(X.catalogItems(), [], []);
  const n = q => X.estudoFiltra(l, {}, q);
  const marca = (r, b) => r.every(x => x.it.brand === b);
  ['romeu e julieta', 'Romeu y Julieta', 'romeo e julieta', 'ROMEU E JULIETA'].forEach(q => {
    const r = n(q); assert.ok(r.length >= 18, q + ': ' + r.length); assert.ok(marca(r, 'Romeo y Julieta'), q + ' só Romeo y Julieta');
  });
  assert.strictEqual(n('romeu e julieta').length, n('romeo y julieta').length);
  const af = n('arturo fuente'); assert.ok(af.length >= 100, 'arturo fuente: ' + af.length); assert.ok(marca(af, 'A. Fuente'));
  assert.strictEqual(af.length, n('a fuente').length);
  const hm = n('hemingway'); assert.ok(hm.length > 0 && hm.length < af.length, 'hemingway só a linha: ' + hm.length + ' de ' + af.length);
  assert.ok(hm.every(x => /hemingway/.test(x.a.chave)), 'hemingway: só itens da linha');
  assert.ok(n('don carlos').length < af.length && n('opus x').length < af.length);
  ['romeu e julieta churchill','arturo fuente hemingway','arturo fuente don carlos','romeu e julieta short'].forEach(q => {
    const o = q.replace('romeu e julieta', 'romeo y julieta').replace('arturo fuente', 'a fuente');
    assert.ok(n(o).length > 0, o); eq(n(q).map(x => x.it.id), JSON.parse(JSON.stringify(n(o).map(x => x.it.id))), q);
  });
  assert.ok(n('romeu e julieta churchill').length < n('romeu e julieta').length && n('romeu e julieta churchill').length > 0);
});

test('desempenho: estudoItens + filtro + facetas das 12 dimensões sobre os itens reais em menos de 150 ms', () => {
  need('estudoItens'); need('estudoFiltra'); need('estudoFacetas');
  const itens = X.catalogItems();
  assert.ok(itens.length > 1300, 'catálogo real carregado: ' + itens.length); // o tamanho vem do catalogItems(), sem número fixo
  const t0 = Date.now();
  const l = X.estudoItens(itens, [], []);
  const F = { pais: ['Cuba', 'Nicarágua'], forca: ['4', '5'] };
  const r = X.estudoFiltra(l, F, 'cohiba');
  X.ESTUDO_DIMS.forEach(d => X.estudoFacetas(l, F, 'cohiba', d.id));
  const ms = Date.now() - t0;
  console.log('       (medido: ' + ms + ' ms, ' + itens.length + ' itens, ' + r.length + ' no filtro)');
  assert.ok(ms < 150, ms + ' ms');
});

test('bloco catalogo sem caracteres combinantes crus (o regex de acento usa escapes)', () => {
  const combinante = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']');
  assert.ok(!combinante.test(pick('catalogo').join('')), 'há caractere combinante cru no bloco @pure:catalogo');
  need('escalaVarejo');
  assert.strictEqual(X.escalaVarejo('Médio a Forte'), 4, 'texto já decomposto (e + acento solto) tem de valer');
});

/* Lista de desejos (2.38.0): só no aparelho, pelo nome normalizado, sem o id do catálogo. */
const DIT = { name: 'Cohiba Siglo VI', bitola: '150 x 52', brand: 'Cohiba', lineLabel: 'Línea 1492' };
test('desejosLe: valor inválido vira lista vazia; repetido pelo nome e item sem nome saem; teto de 200', () => {
  need('desejosLe');
  [null, '', 'xx', '{}', '[1,2]', 42, undefined].forEach(v => eq(X.desejosLe(v), [], String(v)));
  eq(X.desejosLe(JSON.stringify([{ nome: 'Cohiba Siglo VI', bitola: '150 x 52', linha: 'Cohiba Línea 1492', em: '2026-12-11' }, { nome: 'COHIBA siglo vi' }, { nome: '' }, { bitola: 'x' }])),
    [{ nome: 'Cohiba Siglo VI', bitola: '150 x 52', linha: 'Cohiba Línea 1492', em: '2026-12-11' }]);
  const muitos = Array.from({ length: 250 }, (_, i) => ({ nome: 'Charuto ' + i }));
  assert.strictEqual(X.desejosLe(muitos).length, 200);
  eq(X.desejosLe([{ nome: 'A', bitola: 5, linha: null }]), [{ nome: 'A', bitola: '', linha: '', em: '' }]);
});
test('desejosTroca e desejosTem: marca guardando nome, bitola e linha; o segundo toque tira; acento e caixa não importam', () => {
  need('desejosTroca');
  const l1 = X.desejosTroca([], DIT, '2026-12-11');
  eq(l1, [{ nome: 'Cohiba Siglo VI', bitola: '150 x 52', linha: 'Cohiba Línea 1492', em: '2026-12-11' }]);
  assert.strictEqual(X.desejosTem(l1, 'cohiba  SIGLO vi'), true);
  assert.strictEqual(X.desejosTem(l1, 'Cohiba Siglo V'), false);
  eq(X.desejosTroca(l1, { name: 'COHIBA Siglo VI' }, 'x'), []);
  assert.strictEqual(l1.length, 1, 'não muda a lista recebida');
});
test('desejosTira: sai o que foi pedido, pelo nome normalizado', () => {
  need('desejosTira');
  const l = X.desejosLe([{ nome: 'Cohiba Siglo VI' }, { nome: 'Partagás Serie D Nº 4' }]);
  eq(X.desejosTira(l, ['partagas serie d no 4', 'outro']).map(d => d.nome), ['Cohiba Siglo VI']);
  eq(X.desejosTira(l, [X.normName('Partagás Serie D Nº 4')]).map(d => d.nome), ['Cohiba Siglo VI']);
});
test('desejosJunta: backup importado soma à lista do aparelho, sem repetir', () => {
  need('desejosJunta');
  eq(X.desejosJunta(X.desejosLe([{ nome: 'A' }]), [{ nome: 'a' }, { nome: 'B' }, 'lixo']).map(d => d.nome), ['A', 'B']);
  eq(X.desejosJunta(X.desejosLe([{ nome: 'A' }]), null).map(d => d.nome), ['A']);
});
test('estudoItens: dimensão Lista de desejos (sim/nao) pelo nome; filtro e facetas', () => {
  need('estudoItens');
  if (!CAT6.length) return;
  const l = X.estudoItens(CAT6, [], [], X.desejosLe([{ nome: CAT6[0].name.toUpperCase() }]));
  assert.strictEqual(l[0].a.desejo, 'sim');
  assert.ok(l.slice(1).every(x => x.a.desejo === 'nao'));
  eq(ids(X.estudoFiltra(l, { desejo: ['sim'] }, '')), [CAT6[0].id]);
  eq(X.estudoFacetas(l, {}, '', 'desejo'), [{ v: 'sim', n: 1 }, { v: 'nao', n: CAT6.length - 1 }]);
  assert.strictEqual(X.estudoItens(CAT6, [], [])[0].a.desejo, 'nao', 'sem lista: nao');
});

// ---- 2.40.0: busca única (Iniciar sessão e "+") ----
const BC = { est: { id: 'e', name: 'Partagás Serie D Nº 4', status: 'estoque' }, estCesta: { id: 'ec', name: 'Oliva Serie V', status: 'cesta,estoque' },
  arq: { id: 'q', name: 'Romeo y Julieta Mille Fleurs', status: 'historico' }, ces: { id: 'c', name: 'Partagás Lusitanias', status: 'cesta' } };
const itBC = (id, name) => ({ id, name, brand: '', lineLabel: '', country: 'Cuba', bitola: '', p: null });
const baseBC = X.estudoItens ? X.estudoItens(['Partagás Serie P Nº 2', 'Partagas Lusitanias', 'Partagás Shorts', 'Partagás Aristocrats', 'Partagás Coronas', 'Partagás Habaneros', 'Partagás Presidentes',
  'Partagás Princess', 'Partagás Super', 'Romeo y Julieta Churchill', 'A Fuente Serie Lusitania Extra', 'Serie P'].map((n, i) => itBC('k' + i, n)), [], []) : [];
const buscaBC = (cs, q) => { need('buscaCharutos'); const r = X.buscaCharutos(cs, baseBC, q); return { est: r.est.map(c => c.id), acv: r.acv.map(c => c.id), cat: r.cat.map(i => i.name), nCat: r.nCat, novo: r.novo }; };
const todosBC = [BC.est, BC.estCesta, BC.arq, BC.ces];
test('buscaCharutos: vazio mostra o Estoque; sem Estoque, o Acervo; sem nada, vazio', () => {
  eq(buscaBC(todosBC, ''), { est: ['e', 'ec'], acv: [], cat: [], nCat: 0, novo: '' });
  eq(buscaBC([BC.arq, BC.ces], ' '), { est: [], acv: ['q', 'c'], cat: [], nCat: 0, novo: '' });
  eq(buscaBC([], ''), { est: [], acv: [], cat: [], nCat: 0, novo: '' });
  eq(buscaBC(null, null), { est: [], acv: [], cat: [], nCat: 0, novo: '' });
});
test('buscaCharutos: 1 letra procura só no Acervo', () => {
  const r = buscaBC(todosBC, 'o');
  eq([r.est, r.acv, r.cat, r.nCat, r.novo], [['ec'], ['q'], [], 0, 'o']);
});
test('buscaCharutos: Estoque, Acervo e Catálogo sem repetir; até 6 com o total', () => {
  const r = buscaBC(todosBC, 'PARTAGAS');
  eq(r.est, ['e']); eq(r.acv, ['c']);
  assert.strictEqual(r.nCat, 8, 'Lusitanias já está no Acervo e não conta');
  assert.strictEqual(r.cat.length, 6);
  eq(r.cat.slice(0, 2), ['Partagás Aristocrats', 'Partagás Coronas']);
  assert.ok(r.cat.indexOf('Partagas Lusitanias') < 0);
  assert.strictEqual(r.novo, 'PARTAGAS');
});
test('buscaCharutos: o nome exato vem primeiro e esconde o "+ Adicionar"', () => {
  const r = buscaBC([], 'serie p');
  eq(r.cat, ['Serie P', 'Partagás Serie P Nº 2']);
  assert.strictEqual(r.novo, '');
  assert.strictEqual(buscaBC(todosBC, 'partagas  SERIE d nº 4').novo, '', 'exato no Acervo');
});
test('buscaCharutos: apelido de marca vale no Acervo e no Catálogo', () => {
  const r = buscaBC(todosBC, 'romeu e julieta');
  eq([r.acv, r.cat], [['q'], ['Romeo y Julieta Churchill']]);
});
test('buscaCharutos: nome novo, só com espaços ou símbolos, e longo', () => {
  eq(buscaBC(todosBC, '  Java   Express '), { est: [], acv: [], cat: [], nCat: 0, novo: 'Java Express' });
  assert.strictEqual(buscaBC(todosBC, '   ').novo, '');
  assert.strictEqual(buscaBC(todosBC, '!!').novo, '');
  assert.strictEqual(buscaBC([], 'x'.repeat(200)).novo.length, 120);
});

console.log(`\n${pass} ok, ${fail} falha(s)`);
process.exit(fail ? 1 : 0);
