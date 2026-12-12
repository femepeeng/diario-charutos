// Testes das funções puras da curadoria: Catálogo da aba Cesta (ex-Para provar) e parecidos do Lado a lado.
// Uso: node tests/curadoria.test.js
// Avalia, num sandbox vm, os trechos de index.html entre /* @pure:curadoria */ e /* @end:curadoria */.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const blocks = [...html.matchAll(/\/\* @pure:curadoria \*\/([\s\S]*?)\/\* @end:curadoria \*\//g)].map(m => m[1]);
const sb = {};
vm.createContext(sb);
const NOMES = ['WRAPPERS', 'parseVitola', 'vitolaClass', 'CAT_LINES', 'CAT_ITEMS', 'normName', 'countryOf', 'matchLine', 'catWrapper',
  'catalogItems', 'cigarAttrs', 'tasteProfile', 'scoreItem', 'curate', 'similarTo', 'capaLabel', 'CAT_FV'];
vm.runInContext(blocks.join('\n') + '\nthis.__x={' + NOMES.map(n => n + ':typeof ' + n + '!=="undefined"?' + n + ':undefined').join(',') + '};', sb);
const X = sb.__x;

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); }
}
const need = n => assert.ok(X[n] !== undefined, n + ' não encontrado no bloco @pure:curadoria');

console.log('Curadoria "Para provar": funções puras');

// ---- Catálogo ----
test('CAT_LINES: [marca, linha, país, capa, força, segmento] com valores válidos', () => {
  need('CAT_LINES'); need('WRAPPERS');
  const ids = Object.keys(X.CAT_LINES);
  assert.ok(ids.length >= 90, 'linhas: ' + ids.length);
  ids.forEach(id => {
    const L = X.CAT_LINES[id];
    assert.strictEqual(L.length, 6, id);
    assert.ok(typeof L[0] === 'string' && L[0], id + ' sem marca');
    assert.ok(L[3] === '' || X.WRAPPERS[L[3]], id + ' capa inválida: ' + L[3]);
    assert.ok(L[4] === null || (Number.isInteger(L[4]) && L[4] >= 1 && L[4] <= 5), id + ' força inválida: ' + L[4]);
    assert.ok(['c', 'f', 'n'].includes(L[5]), id + ' segmento inválido');
  });
});
test('catalogItems: nomes únicos e itens completos (as contagens estão no teste da 2.17.0)', () => {
  need('catalogItems');
  const it = X.catalogItems();
  const nomes = it.map(i => i.name);
  const dup = nomes.filter((x, k) => nomes.indexOf(x) !== k);
  assert.deepStrictEqual(Array.from(dup), [], 'nomes repetidos');
  it.forEach(i => assert.ok(i.id && i.brand && i.seg, 'item incompleto: ' + i.name));
});
test('catálogo sem preço, loja, código ou contato (Lei 9.294/1996, art. 3-A)', () => {
  const txt = JSON.stringify(X.CAT_LINES) + JSON.stringify(X.CAT_ITEMS);
  assert.ok(!/R\$|\d+,\d{2}\b|2\s?GO|whats|jamaris|moema|97211|\bcaixa\b|\blata\b|petaca|\bbdl\b|EMP-|CI-[A-Z]/i.test(txt), 'texto proibido no catálogo');
});
test('itens trazem formato pela bitola e forma (figurado ou parejo)', () => {
  const it = X.catalogItems();
  const m4 = it.find(i => i.name === 'Montecristo Nº 4');
  assert.ok(m4, 'Montecristo Nº 4 não está no catálogo');
  assert.strictEqual(m4.fmt, 'Petit Corona');
  assert.strictEqual(m4.fig, false);
  const tor = it.find(i => i.name === 'Don Diego Torpedo');
  assert.ok(tor && tor.fig === true, 'Torpedo deveria ser figurado');
  const mel = it.find(i => i.name === 'Oliva Serie V Melanio Robusto');
  assert.ok(mel && mel.fmt === 'Robusto' && mel.country === 'Nicarágua' && mel.strength === 4);
});

// ---- Normalização ----
test('normName: Nº, No., # e acentos não atrapalham a comparação', () => {
  need('normName');
  assert.strictEqual(X.normName('Montecristo #4'), X.normName('Montecristo Nº 4'));
  assert.strictEqual(X.normName('Montecristo No. 4'), 'montecristo 4');
  assert.strictEqual(X.normName('Partagás Serie D No.4'), 'partagas serie d 4');
  assert.strictEqual(X.normName('  Nub   Cameroon 358 '), 'nub cameroon 358');
});
test('countryOf: reconhece origem escrita de vários jeitos', () => {
  need('countryOf');
  assert.strictEqual(X.countryOf('Cuba'), 'Cuba');
  assert.strictEqual(X.countryOf('Havana, Cuba'), 'Cuba');
  assert.strictEqual(X.countryOf('nicaragua'), 'Nicarágua');
  assert.strictEqual(X.countryOf('Rep. Dominicana'), 'República Dominicana');
  assert.strictEqual(X.countryOf('Honduras'), 'Honduras');
  assert.strictEqual(X.countryOf('Bahia'), 'Brasil');
  assert.strictEqual(X.countryOf(''), '');
});
test('matchLine: acha marca e linha pelo nome escrito no diário', () => {
  need('matchLine');
  const a = X.matchLine('Liga Privada No. 9 Toro');
  assert.ok(a && a.brand === 'Drew Estate' && a.line === 'de9', JSON.stringify(a));
  const b = X.matchLine('Montecristo #4');
  assert.ok(b && b.brand === 'Montecristo' && b.line === '', JSON.stringify(b));
  const c = X.matchLine('Arturo Fuente Hemingway Short Story');
  assert.ok(c && c.brand === 'A. Fuente' && c.line === 'afhe', JSON.stringify(c));
  const d = X.matchLine('Oliva Serie V Melanio Robusto');
  assert.ok(d && d.line === 'olm', JSON.stringify(d));
  const e = X.matchLine('Flor de Oliva Toro');
  assert.ok(e && e.brand === 'Flor de Oliva', JSON.stringify(e));
  assert.strictEqual(X.matchLine('Charuto artesanal do tio'), null);
});
test('catWrapper: nome do item, depois linha, depois origem', () => {
  need('catWrapper');
  const it = X.catalogItems(), w = n => (it.find(i => i.name === n) || {}).wrapper;
  assert.strictEqual(w('A. Fuente Hemingway Best Seller Maduro'), 'maduro');
  assert.strictEqual(w('A. Fuente Hemingway Signature'), 'camaroes');
  assert.strictEqual(w('Perla del Mar Toro Shade'), 'connecticut');
  assert.strictEqual(w('Cohiba Siglo I'), 'cubana');
  assert.strictEqual(w('Dona Flor Puro Mata Fina'), 'matafina');
  assert.strictEqual(w('Macanudo Inspirado Brazilian Shade Toro'), '');
  assert.strictEqual(w('Oliva Serie V Melanio Maduro Robusto'), 'maduro');
});

test('capaLabel: não repete "Capa" quando o rótulo já começa com ela', () => {
  need('capaLabel');
  assert.strictEqual(X.capaLabel('cubana'), 'Capa cubana');
  assert.strictEqual(X.capaLabel('maduro'), 'Capa Maduro');
  assert.strictEqual(X.capaLabel(''), '');
});

// ---- Perfil e curadoria ----
const CIG = [
  { id: 'c1', name: 'Montecristo #4', origin: 'Cuba', vitola: '129 x 42', strength: 3 },
  { id: 'c2', name: 'Partagás Serie D Nº 4', origin: 'Cuba', vitola: '124 x 50', strength: 5 },
  { id: 'c3', name: 'Oliva Serie V Melanio Robusto', origin: 'Nicarágua', vitola: '5 x 52', strength: 4, status: 'cesta' },
  { id: 'c4', name: 'Hoyo de Monterrey Epicure No. 2', origin: 'Cuba', vitola: '124 x 50', strength: 2 }
];
const SES = [
  { cigarId: 'c1', cigarName: 'Montecristo #4', status: 'concluida', rating: 9, strength: 3 },
  { cigarId: 'c1', cigarName: 'Montecristo #4', status: 'concluida', rating: 8.5, strength: 3 },
  { cigarId: 'c2', cigarName: 'Partagás Serie D Nº 4', status: 'concluida', rating: 5, strength: 5 },
  { cigarId: 'c4', cigarName: 'Hoyo de Monterrey Epicure No. 2', status: 'concluida', rating: 8, strength: 2 },
  { cigarId: 'c3', cigarName: 'Oliva Serie V Melanio Robusto', status: 'aberta' }
];
test('tasteProfile: média, faixa de força e médias por marca', () => {
  need('tasteProfile');
  const P = X.tasteProfile(CIG, SES);
  assert.strictEqual(P.n, 4);
  assert.ok(Math.abs(P.mean - 7.625) < 1e-9, 'média ' + P.mean);
  assert.deepStrictEqual(Array.from(P.range), [2, 3]);
  assert.deepStrictEqual(Array.from(P.by.brand['Montecristo']), [9, 8.5]);
  assert.deepStrictEqual(Array.from(P.by.country['Cuba']).length, 4);
  assert.ok(P.tasted[X.normName('Montecristo Nº 4')] != null, 'Montecristo Nº 4 deveria constar como provado');
  assert.strictEqual(P.owned[X.normName('Oliva Serie V Melanio Robusto')], 'cesta');
});
test('curate: a marca que você mais gostou vem primeiro, sem repetir o que já provou', () => {
  need('curate');
  const P = X.tasteProfile(CIG, SES), R = X.curate(X.catalogItems(), P, {});
  assert.strictEqual(R[0].it.brand, 'Montecristo', 'primeiro: ' + R[0].it.name);
  assert.ok(R[0].why.some(w => /Marca Montecristo/.test(w)), R[0].why.join(' | '));
  assert.ok(!R.some(r => X.normName(r.it.name) === X.normName('Montecristo Nº 4')), 'charuto já provado apareceu');
  assert.ok(!R.some(r => r.why.concat(r.warn).some(w => /Capa Capa/.test(w))), '"Capa Capa" no texto');
});
test('curate: marca de nota baixa e força acima da faixa ficam para o fim, com aviso', () => {
  const P = X.tasteProfile(CIG, SES), R = X.curate(X.catalogItems(), P, {});
  const idx = R.map((r, k) => r.it.brand === 'Partagás' ? k : -1).filter(k => k >= 0);
  assert.ok(idx.length >= 3, 'Partagás sumiu da lista');
  idx.forEach(k => assert.ok(k > R.length / 2, 'Partagás na posição ' + k + ' de ' + R.length));
  const p = R[idx[0]];
  assert.ok(p.warn.some(w => /acima da sua faixa/.test(w)), p.warn.join(' | '));
});
test('curate: item do acervo vem marcado (cesta) e não some', () => {
  const P = X.tasteProfile(CIG, SES), R = X.curate(X.catalogItems(), P, {});
  const m = R.find(r => r.it.name === 'Oliva Serie V Melanio Robusto');
  assert.ok(m, 'item da cesta sumiu');
  assert.strictEqual(m.owned, 'cesta');
});
test('curate: filtro por segmento e busca sem acento; a busca mostra também o já provado', () => {
  const P = X.tasteProfile(CIG, SES), it = X.catalogItems();
  const C = X.curate(it, P, { seg: 'c' });
  assert.ok(C.every(r => r.it.seg === 'c'));
  // Os cubanos do catálogo menos os 3 provados no diário de teste (eram 19 de 22 até a 2.16.0).
  const nc = it.filter(i => i.seg === 'c').length;
  assert.ok(nc > 22, 'cubanos no catálogo: ' + nc);
  assert.strictEqual(C.length, nc - 3, 'cubanos não provados: ' + C.length);
  const Q = X.curate(it, P, { q: 'partagas' });
  assert.ok(Q.length >= 4 && Q.every(r => r.it.brand === 'Partagás'), Q.map(r => r.it.name).join(', '));
  const d4 = Q.find(r => r.it.name === 'Partagás Serie D Nº 4');
  assert.ok(d4 && d4.tasted === 5, 'D4 deveria vir com a sua nota 5');
});
test('curate com menos de 3 sessões: faixa inicial suave a média', () => {
  const P = X.tasteProfile(CIG, SES.slice(0, 1)), R = X.curate(X.catalogItems(), P, {});
  assert.strictEqual(P.range, null);
  const forte = R.find(r => r.it.strength === 5), leve = R.find(r => r.it.strength === 2);
  assert.ok(forte.warn.some(w => /acima/.test(w)), forte.warn.join(' | '));
  assert.ok(leve.why.some(w => /para começar/.test(w)), leve.why.join(' | '));
  assert.ok(R.indexOf(leve) < R.indexOf(forte));
});
test('diário vazio: os primeiros são os mais suaves com referência, e de marcas variadas', () => {
  const P = X.tasteProfile([], []), R = X.curate(X.catalogItems(), P, {});
  assert.strictEqual(R[0].it.strength, 2, 'primeiro: ' + R[0].it.name + ' força ' + R[0].it.strength);
  const marcas = new Set(R.slice(0, 8).map(r => r.it.brand));
  assert.ok(marcas.size >= 6, 'marcas nos 8 primeiros: ' + [...marcas].join(', '));
});
test('com perfil, a lista também varia de marca sem tirar a melhor do topo', () => {
  const P = X.tasteProfile(CIG, SES), R = X.curate(X.catalogItems(), P, {});
  assert.strictEqual(R[0].it.brand, 'Montecristo');
  const top = R.slice(0, 12).map(r => r.it.brand), max = Math.max(...top.map(b => top.filter(x => x === b).length));
  assert.ok(max <= 4, 'uma marca ocupa ' + max + ' dos 12 primeiros: ' + top.join(', '));
});
test('similarTo: parecidos com uma sessão saem da mesma linha, sem o próprio charuto', () => {
  need('similarTo');
  const P = X.tasteProfile(CIG, SES), it = X.catalogItems();
  const S = X.similarTo({ name: 'Oliva Serie V Melanio Robusto', origin: 'Nicarágua', vitola: '5 x 52' }, 4, it, P, 3);
  assert.strictEqual(S.length, 3);
  S.forEach(r => { assert.strictEqual(r.it.line, 'olm', r.it.name); assert.notStrictEqual(r.it.name, 'Oliva Serie V Melanio Robusto'); });
  assert.ok(S[0].why.some(w => /mesma linha/.test(w)), S[0].why.join(' | '));
});

// ---- Reforço do Acervo (2.10.0) ----
test('tasteProfile: charuto do Acervo sem nota entra no reforço; com nota, não', () => {
  const P = X.tasteProfile(CIG, SES);
  assert.ok(P.acv && P.acv.brand, 'acv ausente no perfil');
  assert.strictEqual(P.acv.brand['Oliva'], 1);
  const C2 = CIG.map(c => c.id === 'c1' ? Object.assign({}, c, { status: 'estoque' }) : c);
  assert.strictEqual(X.tasteProfile(C2, SES).acv.brand['Montecristo'], undefined, 'charuto já avaliado reforçou');
});
test('curate sem notas: um Hoyo no Estoque leva a marca ao topo, com o motivo', () => {
  const P = X.tasteProfile([{ id: 'h', name: 'Hoyo de Monterrey Epicure Nº 2', origin: 'Cuba', vitola: '124 x 50', strength: 2, status: 'estoque' }], []);
  const R = X.curate(X.catalogItems(), P, {});
  assert.strictEqual(R[0].it.brand, 'Hoyo de Monterrey', 'primeiro: ' + R[0].it.name);
  assert.ok(R[0].why.some(w => /Parecido com o que você tem no Acervo: marca Hoyo de Monterrey/.test(w)), R[0].why.join(' | '));
});
test('reforço do Acervo tem teto de 0,6', () => {
  const mk = (id, name) => ({ id, name, origin: 'Nicarágua', vitola: '5 x 52', strength: 4, status: 'estoque' });
  const PA = X.tasteProfile([mk('o1', 'Oliva Serie V Melanio Robusto'), mk('o2', 'Oliva Serie V Melanio Nº 4'), mk('o3', 'Oliva Serie V Melanio Double Toro')], []);
  const it = X.catalogItems().find(i => i.name === 'Oliva Serie V Melanio Maduro Robusto');
  assert.ok(it, 'Oliva Serie V Melanio Maduro Robusto não está no catálogo');
  const d = X.scoreItem(it, PA).score - X.scoreItem(it, X.tasteProfile([], [])).score;
  assert.ok(Math.abs(d - 0.6) < 1e-9, 'reforço ' + d);
});
test('com notas, a marca bem avaliada continua à frente do reforço', () => {
  const P = X.tasteProfile(CIG, SES), R = X.curate(X.catalogItems(), P, {});
  assert.strictEqual(R[0].it.brand, 'Montecristo', 'primeiro: ' + R[0].it.name);
  const ol = R.filter(r => r.it.brand === 'Oliva' && !r.owned);
  assert.ok(ol.length && ol.some(r => r.why.some(w => /Parecido com o que você tem no Acervo/.test(w))), 'nenhum Oliva traz o motivo do Acervo');
});

// ---- 2.17.0: catálogo ampliado com a listagem pública de uma loja on-line (28/11/2026) ----
test('2.17.0: os itens de antes mantêm id e nome (o catálogo só cresce no fim de cada linha)', () => {
  const byId = {}; X.catalogItems().forEach(i => { byId[i.id] = i.name; });
  [['mon-0', 'Montecristo Nº 4'], ['par-1', 'Partagás Serie D Nº 4'], ['coh-4', 'Cohiba Siglo VI'], ['jam-5', 'JAMM Robusto Premium'],
    ['vf2-6', 'Vegafina Serie 2 Toro'], ['dfl-1', 'Dona Flor Seleção'], ['afgr-14', 'A. Fuente Gran Reserva Spanish Lonsdale Natural']]
    .forEach(([id, n]) => assert.strictEqual(byId[id], n, id));
});
test('2.17.0: Cuba, nacionais e fora de Cuba ganharam itens', () => {
  const it = X.catalogItems();
  const c = it.filter(i => i.seg === 'c').length, n = it.filter(i => i.seg === 'n').length;
  assert.ok(c >= 100, 'cubanos: ' + c);
  assert.ok(n >= 200, 'nacionais: ' + n);
  assert.ok(it.length >= 1200, 'total: ' + it.length);
});
test('2.17.0: nome sem embalagem nem kit; bitola vazia ou legível', () => {
  X.catalogItems().forEach(i => {
    assert.ok(!/\b(unidade|caixa|ma[cç]o|petaca|lata|display|tonel|jarra|humidor|kit|sampler|amostrador|cinzeiro|gift)\b/i.test(i.name), 'embalagem no nome: ' + i.name);
    assert.ok(!i.bitola || X.parseVitola(i.bitola), 'bitola ilegível: ' + i.name + ' [' + i.bitola + ']');
  });
});
test('2.17.0: o mesmo charuto não entra duas vezes com o nome do site', () => {
  const nomes = X.catalogItems().map(i => i.name);
  assert.ok(!nomes.some(n => /^(Arturo Fuente|Romeu e Julieta|Partagas|Bolivar)\b/.test(n)), 'marca com o nome do site em vez do catálogo');
  ['Vegafina Year of the Dragon', 'Vegafina 1998 VF52', 'Buena Vista DFK Robusto', 'A. Fuente Rosado Magnum R52', 'Nub SunGrown 460']
    .forEach(n => assert.ok(!nomes.includes(n), 'duplicado: ' + n));
  ['Vegafina Classic Ano do Dragão', 'Vegafina 1998 52', 'Buena Vista Dark Fire Kentucky Robusto', 'A. Fuente Magnum R52 Sun Grown', 'Nub Sun Grown 460']
    .forEach(n => assert.ok(nomes.includes(n), 'sumiu: ' + n));
  assert.ok(nomes.includes('Montecristo Wide Edmundo') && nomes.includes('Montecristo Edmundo'), 'Wide Edmundo é outro charuto');
});
test('2.17.0: itens novos de cada segmento, com origem e capa', () => {
  const it = X.catalogItems(), f = n => it.find(i => i.name === n);
  const b = f('Cohiba Behike 52'); assert.ok(b && b.seg === 'c' && b.country === 'Cuba' && b.strength === 4, 'Cohiba Behike 52: ' + JSON.stringify(b));
  const r = f('Romeo y Julieta Nº 1 Tubos'); assert.ok(r && r.seg === 'c', 'Romeo y Julieta Nº 1 Tubos');
  const d = f('Partagás Serie D Nº 5'); assert.ok(d && d.fmt, 'Partagás Serie D Nº 5: ' + JSON.stringify(d));
  const l = f('Leite & Alves Robusto Besuki Wrapper'); assert.ok(l && l.seg === 'n' && l.country === 'Brasil', 'Leite & Alves Robusto Besuki Wrapper');
  const m = f('Dannemann Robusto Mata Fina'); assert.ok(m && m.wrapper === 'matafina', 'Dannemann Robusto Mata Fina: ' + JSON.stringify(m));
  const p = f('Rocky Patel Decade Toro'); assert.ok(p && p.seg === 'f', 'Rocky Patel Decade Toro');
  const u = f('Drew Estate Undercrown Shade Gran Toro'); assert.ok(u && u.wrapper === 'connecticut' && u.country === 'Nicarágua', 'Undercrown Shade Gran Toro: ' + JSON.stringify(u));
});
test('2.17.0: marca escrita como no Brasil ou como no site é reconhecida no diário', () => {
  const a = X.matchLine('Romeu e Julieta Churchill'); assert.ok(a && a.brand === 'Romeo y Julieta', JSON.stringify(a));
  const b = X.matchLine("Isaura by Bucanero's Diva"); assert.ok(b && b.brand === 'Isaura', JSON.stringify(b));
  const c = X.matchLine('Compay Cigars Robusto'); assert.ok(c && c.brand === 'Compay', JSON.stringify(c));
  const d = X.matchLine('Leite & Alves Junior'); assert.ok(d && d.brand === 'Leite & Alves' && d.country === 'Brasil', JSON.stringify(d));
});

// ---- 2.19.0: força de varejo, separada da de fabricante ----
test('2.19.0: CAT_FV alinhado a CAT_ITEMS, só com 0 a 5', () => {
  need('CAT_FV'); need('CAT_ITEMS');
  Object.keys(X.CAT_FV).forEach(id => {
    assert.ok(X.CAT_ITEMS[id], 'CAT_FV tem a linha ' + id + ', que não existe em CAT_ITEMS');
    assert.strictEqual(typeof X.CAT_FV[id], 'string', id);
    assert.strictEqual(X.CAT_FV[id].length, X.CAT_ITEMS[id].length, id + ': comprimento ' + X.CAT_FV[id].length + ' contra ' + X.CAT_ITEMS[id].length + ' itens');
    assert.ok(/^[0-5]*$/.test(X.CAT_FV[id]), id + ' tem valor fora de 0 a 5');
  });
});
test('2.19.0: forcaVarejo nos itens, e strength igual ao de antes', () => {
  need('CAT_FV');
  const it = X.catalogItems(), f = id => it.find(i => i.id === id);
  [['coh-1', 4], ['afox-20', 5], ['olm-0', 4], ['bol-0', 5]].forEach(([id, s]) => assert.strictEqual(f(id).strength, s, id + ' strength'));
  const com = it.filter(i => i.forcaVarejo != null), sem = it.filter(i => i.forcaVarejo == null);
  assert.ok(com.length >= 700, 'itens com força de varejo: ' + com.length);
  com.forEach(i => assert.ok(Number.isInteger(i.forcaVarejo) && i.forcaVarejo >= 1 && i.forcaVarejo <= 5, i.id + ': ' + i.forcaVarejo));
  sem.forEach(i => assert.strictEqual(i.forcaVarejo, null, i.id + ' devia ter null, não undefined'));
  assert.strictEqual(com.length + sem.length, it.length);
  // O vínculo do item vem pela posição: o '0' vira null e o dígito vira número.
  Object.keys(X.CAT_FV).forEach(id => X.CAT_FV[id].split('').forEach((ch, k) => assert.strictEqual(f(id + '-' + k).forcaVarejo, ch === '0' ? null : +ch, id + '-' + k)));
});
test('2.19.0: a Cesta não usa a força de varejo', () => {
  const P = X.tasteProfile(CIG, SES), base = { id: 'x-0', name: 'Teste Charuto', brand: 'Teste', line: '', lineLabel: '', country: '', wrapper: '', fmt: '', fig: false, seg: 'f' };
  const a = X.scoreItem(Object.assign({ strength: null, forcaVarejo: 2 }, base), P), b = X.scoreItem(Object.assign({ strength: null }, base), P);
  assert.deepStrictEqual(a.why, b.why); assert.deepStrictEqual(a.warn, b.warn); assert.strictEqual(a.score, b.score);
  assert.ok(![].concat(a.why, a.warn).some(t => /for[cç]a/i.test(t)), 'motivo ou aviso de força com strength null: ' + JSON.stringify(a));
  const it = X.catalogItems(), sem = it.map(i => { const c = Object.assign({}, i); delete c.forcaVarejo; return c; });
  const ord = (L, Q) => X.curate(L, Q, {}).map(r => r.it.id).join(',');
  assert.strictEqual(ord(it, P), ord(sem, P), 'a ordem do curate mudou com o forcaVarejo');
  const Q = X.tasteProfile([], []);
  assert.strictEqual(ord(it, Q), ord(sem, Q), 'sem sessões, a ordem mudou');
});

test('2.19.0: Cohiba Short é 83 mm x ring 26 (não ring 65)', () => {
  const c = X.catalogItems().find(i => i.name === 'Cohiba Short');
  assert.ok(c && c.p, 'Cohiba Short sem bitola');
  assert.strictEqual(c.p.len, 83); assert.strictEqual(c.p.ring, 26);
  assert.strictEqual(c.fmt, 'Cigarrilha / Panetela curta');
});

// ---- 2.22.0 e 2.24.0: validação do catálogo com outras fontes. Preencher, nunca sobrescrever ----
// Cada foto de antes (tests/fixtures/catalogo-2.21.json e catalogo-2.23.json) guarda, por id antigo: [nome, país da linha, bitola, força, capa, dígito do CAT_FV].
// Nas próximas ampliações, gere outra foto ANTES de aplicar e acrescente-a aqui; as fotos antigas continuam valendo (nenhum valor não vazio muda desde a 2.21).
const FOTO = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'catalogo-2.21.json'), 'utf8'));
const FOTO23 = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'catalogo-2.23.json'), 'utf8'));
// 2.39.0: as divergências decididas pela regra do Felipe (mais informação; empate, sorteio) são as únicas trocas permitidas: {id: [campo, de, para]}.
const DECIDIDAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'divergencias-2.39.json'), 'utf8'));
function confereNaoMudou(foto, total, rotulo) {
  need('CAT_FV');
  const it = {}; X.catalogItems().forEach(i => { it[i.id] = i; });
  const ids = Object.keys(foto);
  assert.strictEqual(ids.length, total, 'a foto de antes tem ' + total + ' itens');
  const erros = [];
  ids.forEach(id => {
    const [nome, pais, bit, forca, capa, fv] = foto[id], i = it[id];
    if (!i) { erros.push(id + ' sumiu'); return; }
    if (i.name !== nome) erros.push(id + ' mudou de nome: ' + nome + ' -> ' + i.name);
    const fvAgora = (X.CAT_FV[i.line] || '').charAt(+id.slice(i.line.length + 1)) || '0';
    [['país', pais, i.country || ''], ['bitola', bit, i.bitola || ''], ['força', forca, i.strength == null ? null : i.strength], ['capa', capa, i.wrapper || ''], ['força de varejo', fv, fvAgora]]
      .forEach(([campo, antes, agora]) => {
        const vazio = antes === '' || antes === null || antes === '0';
        const dec = DECIDIDAS[id];
        if (dec && dec[0] === campo && dec[1] === antes && dec[2] === agora) return;
        if (!vazio && antes !== agora) erros.push(id + ' ' + campo + ': ' + JSON.stringify(antes) + ' -> ' + JSON.stringify(agora));
      });
  });
  assert.deepStrictEqual(erros, [], rotulo + ': ' + erros.slice(0, 8).join('\n       '));
}
test('2.22.0: nenhum item antigo (foto da 2.21) perdeu ou trocou país, bitola, força, capa ou força de varejo (só vazio vira preenchido)', () => {
  confereNaoMudou(FOTO, 1287, 'foto 2.21');
});
test('2.24.0: nenhum item da foto da 2.23 perdeu ou trocou país, bitola, força, capa ou força de varejo (só vazio vira preenchido)', () => {
  confereNaoMudou(FOTO23, 1395, 'foto 2.23');
});
// A revisão final da 2.24.0 tirou 3 dos 45 itens do plano (sem confirmação em fonte pública ou fora do escopo): ficaram 42, 21 deles nas linhas novas.
test('2.39.0: as divergências decididas estão aplicadas, e só nas bitolas listadas', () => {
  const it = {}; X.catalogItems().forEach(i => { it[i.id] = i; });
  const ids = Object.keys(DECIDIDAS);
  assert.strictEqual(ids.length, 11, 'decididas: ' + ids.length);
  ids.forEach(id => {
    const [campo, , para] = DECIDIDAS[id];
    assert.strictEqual(campo, 'bitola', id);
    assert.ok(it[id], id + ' existe');
    assert.strictEqual(it[id].bitola, para, id + ' bitola');
  });
});
test('2.24.0: tamanho do catálogo: 42 charutos novos no fim, 6 linhas novas no fim, ids de antes intactos', () => {
  const it = X.catalogItems(), lines = Object.keys(X.CAT_LINES), antigos = Object.keys(FOTO23);
  assert.strictEqual(it.length, 1395 + 42, 'total: ' + it.length);
  assert.strictEqual(lines.length, 193 + 6, 'linhas: ' + lines.length);
  // Os ids de antes continuam sendo os primeiros de cada linha: o que é novo só entra no fim dela.
  const porLinha = {}; antigos.forEach(id => { const l = id.replace(/-\d+$/, ''); porLinha[l] = (porLinha[l] || 0) + 1; });
  Object.keys(porLinha).forEach(l => {
    for (let k = 0; k < porLinha[l]; k++) assert.ok(FOTO23[l + '-' + k], l + '-' + k + ' não é um id antigo na posição de antes');
  });
  const novos = it.filter(i => !FOTO23[i.id]);
  assert.strictEqual(novos.length, 42);
  // As 6 linhas novas são as últimas do CAT_LINES e só têm itens novos (21 itens).
  const ultimas = lines.slice(-6);
  ultimas.forEach(l => assert.ok(X.CAT_ITEMS[l].length > 0 && X.CAT_ITEMS[l].every((_, k) => !FOTO23[l + '-' + k]), l));
  assert.strictEqual(ultimas.reduce((a, l) => a + X.CAT_ITEMS[l].length, 0), 21, 'itens das linhas novas');
  // Os 1287 da 2.21 e os 108 da 2.22 continuam nas mesmas posições.
  assert.strictEqual(Object.keys(FOTO).filter(id => !FOTO23[id]).length, 0, 'a foto da 2.21 cabe na da 2.23');
});
test('2.24.0: contagens depois do enriquecimento (país, bitola, força de varejo e capa)', () => {
  const it = X.catalogItems();
  assert.strictEqual(it.filter(i => i.country).length, 1130, 'com país');
  assert.strictEqual(it.filter(i => !i.bitola).length, 143, 'sem bitola');
  assert.strictEqual(it.filter(i => i.forcaVarejo != null).length, 1105, 'com força de varejo');
  assert.strictEqual(it.filter(i => FOTO23[i.id] && !FOTO23[i.id][1] && i.country).length, 5, 'itens antigos que ganharam país');
  assert.strictEqual(it.filter(i => FOTO23[i.id] && !FOTO23[i.id][2] && i.bitola).length, 1, 'itens antigos que ganharam bitola');
  assert.strictEqual(it.filter(i => FOTO23[i.id] && FOTO23[i.id][5] === '0' && i.forcaVarejo != null).length, 3, 'itens antigos que ganharam força de varejo');
  assert.strictEqual(it.filter(i => FOTO23[i.id] && !FOTO23[i.id][4] && i.wrapper).length, 4, 'itens antigos que ganharam capa');
  assert.strictEqual(it.filter(i => i.wrapper).length, 499, 'com capa');
});
test('2.24.0: a capa preenchida é de um tipo conhecido e vem só onde não havia capa efetiva', () => {
  need('WRAPPERS');
  const W = X.WRAPPERS, it = X.catalogItems();
  const ganhou = it.filter(i => FOTO23[i.id] && !FOTO23[i.id][4] && i.wrapper);
  assert.deepStrictEqual(Array.from(ganhou.map(i => i.id + ':' + i.wrapper).sort()), ['afgr-4:camaroes', 'deu-3:maduro', 'dfl-15:matafina', 'dfl-1:matafina']);
  ganhou.forEach(i => assert.ok(W[i.wrapper], 'capa fora de WRAPPERS: ' + i.id));
  // Só se grava a capa do item (4º elemento) onde a capa efetiva era vazia: nenhum item antigo com capa de antes tem o 4º elemento mudado.
  Object.keys(FOTO23).forEach(id => { if (FOTO23[id][4]) assert.strictEqual(it.find(i => i.id === id).wrapper, FOTO23[id][4], id); });
});
test('2.24.0: toda capa de item é um tipo de WRAPPERS, a própria (4º elemento) e a que o catalogItems resolve', () => {
  need('WRAPPERS'); need('CAT_ITEMS');
  const W = X.WRAPPERS, it = X.catalogItems(), fora = [];
  Object.keys(X.CAT_ITEMS).forEach(l => X.CAT_ITEMS[l].forEach((x, k) => { if (x.length > 3 && x[3] !== '-' && !W[x[3]]) fora.push(l + '-' + k + ' (própria): ' + JSON.stringify(x[3])); }));
  it.forEach(i => { if (i.wrapper && !W[i.wrapper]) fora.push(i.id + ': ' + i.wrapper); });
  assert.deepStrictEqual(fora, [], 'capa fora de WRAPPERS');
  // 4 itens antigos ganharam a capa própria e 10 itens novos entraram com ela (eram 11 no plano; a revisão final tirou um).
  const propria = it.filter(i => { const x = X.CAT_ITEMS[i.line][+i.id.slice(i.line.length + 1)]; return x.length > 3 && x[3] !== '-'; });
  assert.strictEqual(propria.filter(i => FOTO23[i.id]).length, 4, 'itens antigos com capa própria');
  assert.strictEqual(propria.filter(i => !FOTO23[i.id]).length, 10, 'itens novos com capa própria');
});

// ---- 2.12.1 ----
test('bloco curadoria sem caracteres combinantes crus (o regex de acento usa escapes)', () => {
  const combinante = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']');
  assert.ok(!combinante.test(blocks.join('')), 'há caractere combinante cru no bloco @pure:curadoria');
  assert.strictEqual(X.normName('Ávila  Sêrie'), X.normName('avila  serie'), 'normName deixou de tirar acentos');
});

console.log(`\n${pass} ok, ${fail} falha(s)`);
process.exit(fail ? 1 : 0);
