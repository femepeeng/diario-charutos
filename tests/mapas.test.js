// Testes das funções puras dos Mapas do paladar (2.27.0): provados, barras, o que falta, preferências, recompraria e o mapa de bitolas.
// Uso: node tests/mapas.test.js
// Avalia, num sandbox vm, os blocos @pure:base, @pure:curadoria, @pure:catalogo, @pure:regua e @pure:mapas de index.html.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), crypto = require('crypto');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = tag => [...html.matchAll(new RegExp('\\/\\* @pure:' + tag + ' \\*\\/([\\s\\S]*?)\\/\\* @end:' + tag + ' \\*\\/', 'g'))].map(m => m[1]);
const NOMES = ['mapasDados','mapasFaixa','mapasBarras','mapasFalta','mapasPrefs','mapasRecompra','mapasBitolasSvg','reguaMapaSvg','catalogItems','parseVitola','vitolaClass','_mx','_my','_rn'];
const sb = {};
vm.createContext(sb);
vm.runInContext(pick('base').concat(pick('curadoria'), pick('catalogo'), pick('regua'), pick('mapas')).join('\n') + '\nthis.__x={' + NOMES.map(n => n + ':typeof ' + n + '!=="undefined"?' + n + ':undefined').join(',') + '};', sb);
const X = sb.__x;

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); }
}
const eq = (a, b, m) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, m); // objetos do vm são de outro realm
const need = n => assert.ok(X[n] !== undefined, n + ' não encontrada no bloco @pure:mapas');

function mk(id, name, brand, country, wrapper, strength, fv, bitola, fig) {
  const p = X.parseVitola ? X.parseVitola(bitola) : null;
  return {id, name, brand, lineLabel: '', line: id, seg: 'c', country, wrapper, strength, forcaVarejo: fv, bitola, p, fmt: p ? X.vitolaClass(p)[0] : '', fig: !!fig};
}
const ITENS = () => [
  mk('a', 'Montecristo Nº 4', 'Montecristo', 'Cuba', 'cubana', 3, null, '129 x 42'),
  mk('b', 'Padron 2000', 'Padron', 'Nicarágua', 'maduro', null, 2, '127 x 50'),
  mk('c', 'Diadema Fig', 'Diadema', 'Brasil', '', null, null, '160 x 52', true),
  mk('d', 'Sem Bitola', 'Xis', '', '', null, null, ''),
  mk('e', 'Grande Demais', 'Ypsilon', 'Cuba', '', null, null, '300 x 60')];
const CIGARS = [
  {id: 'c1', name: 'Montecristo Nº 4', status: ''},
  {id: 'c2', name: 'Padron 2000', status: 'estoque'},
  {id: 'c3', name: 'Avulso Havana', origin: 'Havana', vitola: '140 x 50', status: ''}];
const SESS = [
  {id: 's1', cigarId: 'c1', cigarName: 'Montecristo Nº 4', status: 'concluida', rating: 8, strength: 4, rebuy: 'Não', endedAt: 100, createdAt: 90},
  {id: 's2', cigarId: 'apagado', cigarName: 'montecristo no 4', status: 'concluida', rating: 9, strength: 5, rebuy: 'Sim', endedAt: 200, createdAt: 190},
  {id: 's3', cigarId: 'c3', cigarName: 'Avulso Havana', status: 'concluida', rating: 6, strength: 2, rebuy: '', endedAt: 300, createdAt: 290},
  {id: 's4', cigarId: 'c2', cigarName: 'Padron 2000', status: 'aberta', rating: null, strength: null, createdAt: 400}];
const D = () => X.mapasDados(ITENS(), CIGARS, SESS);
const ent = (d, nome) => d.ents.filter(e => e.nome === nome);
const E = (o) => Object.assign({key: o.nome || 'x', nome: 'x', noCat: true, pais: '', forca: '', capa: '', fmt: '', marca: '', len: null, ring: null, fig: false, estado: 'provado', est: false, notas: [], sess: []}, o);

console.log('Mapas do paladar: funções puras');

test('agrupa por nome normalizado, inclusive cigarId apagado', () => {
  need('mapasDados');
  const d = D(), e = ent(d, 'Montecristo Nº 4');
  assert.strictEqual(e.length, 1);
  assert.strictEqual(e[0].estado, 'provado');
  assert.strictEqual(e[0].sess.length, 2);
  eq(e[0].notas, [8, 9]);
  assert.strictEqual(d.provadosCat, 1);
  assert.strictEqual(d.totalCat, 5);
  assert.strictEqual(d.comNota, 3);
});

test('provado fora do catálogo vira Ent noCat:false com cigarAttrs e a bitola do Acervo', () => {
  const d = D(), e = ent(d, 'Avulso Havana');
  assert.strictEqual(d.provadosFora, 1);
  assert.strictEqual(e.length, 1);
  assert.strictEqual(e[0].noCat, false);
  assert.strictEqual(e[0].pais, 'Cuba');
  assert.strictEqual(e[0].len, 140);
  assert.strictEqual(e[0].ring, 50);
});

test('sessão em andamento não conta; charuto do Estoque sem sessão fora do catálogo não entra', () => {
  const d = X.mapasDados(ITENS(), CIGARS.concat([{id: 'c9', name: 'Fora Total', status: 'estoque'}]), SESS);
  assert.strictEqual(ent(d, 'Fora Total').length, 0);
  assert.strictEqual(ent(d, 'Padron 2000')[0].sess.length, 0);
});

test('força do provado é a sentida arredondada; a dos demais é a forcaRef', () => {
  const d = D();
  assert.strictEqual(ent(d, 'Montecristo Nº 4')[0].forca, '5'); // (4+5)/2 = 4,5 -> 5
  assert.strictEqual(ent(d, 'Padron 2000')[0].forca, '2');       // varejo
  assert.strictEqual(ent(d, 'Diadema Fig')[0].forca, '');
  assert.strictEqual(ent(d, 'Avulso Havana')[0].forca, '2');
});

test('estado estoque e explorar, e a marca est', () => {
  const d = D();
  assert.strictEqual(ent(d, 'Padron 2000')[0].estado, 'estoque');
  assert.strictEqual(ent(d, 'Padron 2000')[0].est, true);
  assert.strictEqual(ent(d, 'Diadema Fig')[0].estado, 'explorar');
  assert.strictEqual(ent(d, 'Montecristo Nº 4')[0].est, false);
});

test('mapasFaixa nas bordas', () => {
  need('mapasFaixa');
  eq([8.5, 8.4, 7, 6.9, 5, 4.9, null].map(n => X.mapasFaixa(n)), ['n1', 'n2', 'n2', 'n3', 'n3', 'n4', 'n0']);
});

test('mapasBarras conta cada charuto uma vez, com nota das sessões e semDado', () => {
  need('mapasBarras');
  const b = X.mapasBarras(D(), 'pais');
  assert.strictEqual(b.semDado, 1);
  const cu = b.linhas[0];
  assert.strictEqual(cu.v, 'Cuba');
  assert.strictEqual(cu.total, 3);
  assert.strictEqual(cu.provados, 2);
  assert.strictEqual(cu.estoque, 0);
  assert.strictEqual(cu.nSess, 3);
  assert.strictEqual(Math.round(cu.nota * 100), 767);
  const ni = b.linhas.filter(l => l.v === 'Nicarágua')[0];
  assert.strictEqual(ni.estoque, 1);
  assert.strictEqual(ni.nota, null);
});

test('mapasBarras forca sai na ordem 1..5; capa com rótulo do WRAPPERS', () => {
  const f = X.mapasBarras(D(), 'forca');
  eq(f.linhas.map(l => l.v), ['2', '5']);
  assert.strictEqual(f.semDado, 3);
  const c = X.mapasBarras(D(), 'capa');
  assert.ok(c.linhas.every(l => l.rotulo && l.rotulo !== l.v || l.v === ''), 'rótulo legível');
});

test('mapasBarras zona só com bitola dentro da escala do mapa', () => {
  const z = X.mapasBarras(D(), 'zona');
  const tot = z.linhas.reduce((s, l) => s + l.total, 0);
  assert.strictEqual(tot, 4); // a, b, c, avulso (d sem bitola, e fora da escala)
  assert.strictEqual(z.semDado, 1, "fora da escala tem bitola: entra na nota da escala, não em sem dado");
});

test('mapasFalta só traz valores sem provado', () => {
  need('mapasFalta');
  const f = X.mapasFalta(D());
  eq(f.pais.map(x => x.v).sort(), ['Brasil', 'Nicarágua']);
  assert.ok(f.pais.every(x => x.total === 1));
  assert.ok(Array.isArray(f.fmt) && Array.isArray(f.forca) && Array.isArray(f.capa));
});

test('mapasPrefs: só com 2+ sessões com nota, até 5 e "mais", empate pelo n', () => {
  need('mapasPrefs');
  const ents = [];
  for (let i = 1; i <= 7; i++) ents.push(E({nome: 'M' + i, marca: 'Marca' + i, sess: i === 2 ? [{r: 8}, {r: 8}, {r: 8}] : [{r: 8 - i * 0.1}, {r: 8 - i * 0.1}]}));
  ents.push(E({nome: 'So1', marca: 'Solo', sess: [{r: 10}, {r: null}]}));
  const p = X.mapasPrefs({ents});
  assert.strictEqual(p.marca.linhas.length, 5);
  assert.strictEqual(p.marca.mais, 2);
  assert.strictEqual(p.marca.linhas[0].v, 'Marca2');
  assert.strictEqual(p.marca.linhas[0].n, 3);
  assert.ok(!p.marca.linhas.some(l => l.v === 'Solo'));
  assert.ok(!p.pais.linhas.length, 'sem dado fica de fora');
});

test('mapasPrefs forca usa a força de cada sessão', () => {
  const p = X.mapasPrefs({ents: [E({sess: [{r: 8, f: 4}, {r: 6, f: 4}, {r: 9, f: 2}]})]});
  eq(p.forca.linhas.map(l => [l.v, l.nota, l.n]), [['4', 7, 2]]);
});

test('mapasRecompra: a resposta mais recente respondida é Sim; marca Estoque', () => {
  need('mapasRecompra');
  eq(X.mapasRecompra(D()), [{nome: 'Montecristo Nº 4', estoque: false}]);
  const r = X.mapasRecompra({ents: [
    E({nome: 'Nao', sess: [{rebuy: 'Sim', t: 1}, {rebuy: 'Não', t: 2}]}),
    E({nome: 'Sim', est: true, sess: [{rebuy: 'Sim', t: 3}, {rebuy: '', t: 5}]})]});
  eq(r, [{nome: 'Sim', estoque: true}]);
});

test('mapasBitolasSvg: fora de escala contado, sem NaN/undefined, rótulos >= 10 px, figurado em losango', () => {
  need('mapasBitolasSvg');
  const r = X.mapasBitolasSvg(D());
  assert.strictEqual(r.foraEscala, 1);
  assert.ok(!/NaN|undefined/.test(r.svg));
  [...r.svg.matchAll(/font:\s*\d+\s+([\d.]+)px/g)].forEach(m => assert.ok(+m[1] >= 10, m[0]));
  assert.ok(/<path[^>]*class="mp-fig/.test(r.svg));
  assert.ok(/class="mp-p mp-n1"/.test(r.svg), 'provado com nota 8,5 na faixa n1');
  assert.ok(/class="mp-e"/.test(r.svg) && /mp-x"/.test(r.svg));
  assert.ok(!/stroke:var\(--ember\)/.test(r.svg), 'sem o marcador da Régua');
});

test('pontos repetidos ganham o deslocamento fixo dx=(k*37%7)-3, dy=((k*53%7)-3)*0.6', () => {
  const its = [mk('p', 'Um', 'A', 'Cuba', '', null, null, '127 x 50'), mk('q', 'Dois', 'B', 'Cuba', '', null, null, '127 x 50')];
  const svg = X.mapasBitolasSvg(X.mapasDados(its, [], [])).svg;
  const cx = [...svg.matchAll(/class="mp-x"[^>]*cx="([\d.]+)"|cx="([\d.]+)"[^>]*class="mp-x"/g)].map(m => +(m[1] || m[2]));
  const x0 = X._mx(127), y0 = X._my(50);
  eq(cx.sort((a, b) => a - b), [X._rn(x0 - 3), X._rn(x0 - 1)]);
  const cy = [...svg.matchAll(/class="mp-x"[^>]*cy="([\d.]+)"|cy="([\d.]+)"[^>]*class="mp-x"/g)].map(m => +(m[1] || m[2]));
  eq(cy.sort((a, b) => a - b), [X._rn(y0 - 1.8), X._rn(y0 + 0.6)]);
});

test('reguaMapaSvg sem opt não muda; com opt tira o marcador e põe os pontos', () => {
  const s = X.reguaMapaSvg(124, 50) + X.reguaMapaSvg(200, 38);
  assert.strictEqual(crypto.createHash('md5').update(s).digest('hex'), 'a67460b681a12270aff6b90d62747b9f');
  const o = X.reguaMapaSvg(null, null, {pontos: '<g id="pts"></g>', semMarca: true, aria: 'Mapa X'});
  assert.ok(o.indexOf('<g id="pts"></g>') > 0 && !/--ember/.test(o) && /aria-label="Mapa X"/.test(o));
});

test('mapa: nomes das áreas por cima dos pontos; ponto deslocado nunca sai do gráfico', () => {
  const its = [mk('p', 'Borda', 'A', 'Cuba', '', null, null, '80 x 26'), mk('q', 'Borda2', 'B', 'Cuba', '', null, null, '80 x 26')];
  const svg = X.mapasBitolasSvg(X.mapasDados(its, [], [])).svg;
  assert.ok(svg.indexOf('class="mp-pts"') < svg.indexOf('>Cigarrilha<'), 'pontos antes dos nomes');
  [...svg.matchAll(/class="mp-x" cx="([d.]+)" cy="([d.]+)"/g)].forEach(m => {
    assert.ok(+m[1] >= 30 && +m[1] <= 320, 'x ' + m[1]); assert.ok(+m[2] >= 8 && +m[2] <= 208, 'y ' + m[2]); });
});

test('nenhuma saída com preço, loja ou link', () => {
  const d = D();
  const txt = JSON.stringify([X.mapasBarras(d, 'pais'), X.mapasFalta(d), X.mapasPrefs(d), X.mapasRecompra(d)]) + X.mapasBitolasSvg(d).svg;
  assert.ok(!/R\$|pix|loja|https?:/i.test(txt.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '')));
});

test('base real: 1437 itens e a soma das barras de país + semDado fecha', () => {
  const d = X.mapasDados(X.catalogItems(), [], []);
  assert.strictEqual(d.totalCat, 1437);
  assert.strictEqual(d.provadosCat, 0);
  const b = X.mapasBarras(d, 'pais');
  assert.strictEqual(b.linhas.reduce((s, l) => s + l.total, 0) + b.semDado, 1437);
  const r = X.mapasBitolasSvg(d);
  assert.ok(!/NaN|undefined/.test(r.svg));
});

console.log('\n' + pass + ' ok, ' + fail + ' falha(s)');
process.exitCode = fail ? 1 : 0;
