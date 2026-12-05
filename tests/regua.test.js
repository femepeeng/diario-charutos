// Testes das funções puras da Régua de bitola (2.23.0): conversões, polegadas, vitolas clássicas, zonas do mapa contra o vitolaClass, SVG, busca de próximos e medida do ícone.
// Uso: node tests/regua.test.js
// Avalia, num sandbox vm, os blocos @pure:base, @pure:curadoria e @pure:regua de index.html.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = tag => [...html.matchAll(new RegExp('\\/\\* @pure:' + tag + ' \\*\\/([\\s\\S]*?)\\/\\* @end:' + tag + ' \\*\\/', 'g'))].map(m => m[1]);
const NOMES = ['RG_CARTAO','RG_CAM_TAN','reguaCamFocalPx','reguaCamDistMm','reguaCamRingMm','reguaCamLenMm','reguaCamLinhasPx','reguaRingDoMm','reguaPxMmValido','reguaPxMmDaLargura','reguaCirculoPx','reguaBuscaRes','REGUA_LIM','REGUA_VITOLAS','REGUA_TIPICAS','REGUA_ZONAS_DEF','REGUA_MAPA','mmDoRing','polegadasTexto','reguaLimita','reguaZonas','reguaSilhuetaSvg','reguaCorteSvg','reguaMapaSvg','reguaMapaPonto','reguaPerto','reguaMedidaIcone','reguaIndiceNomes','normName','vitolaClass','parseVitola'];
const sb = {};
vm.createContext(sb);
vm.runInContext(pick('base').concat(pick('curadoria'), pick('regua')).join('\n') + '\nthis.__x={' + NOMES.map(n => n + ':typeof ' + n + '!=="undefined"?' + n + ':undefined').join(',') + '};', sb);
const X = sb.__x;

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); }
}
const eq = (a, b, m) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, m); // objetos do vm são de outro realm
const need = n => assert.ok(X[n] !== undefined, n + ' não encontrada no bloco @pure:regua');

console.log('Régua de bitola: funções puras');

test('mmDoRing: ring x 25,4 / 64', () => {
  need('mmDoRing');
  assert.strictEqual(Math.round(X.mmDoRing(50) * 10) / 10, 19.8);
  assert.strictEqual(Math.round(X.mmDoRing(64) * 10) / 10, 25.4);
});

test('polegadasTexto: 1/8 mais próximo, fração simplificada', () => {
  need('polegadasTexto');
  [[124,'4 7/8"'],[152,'6"'],[129,'5 1/8"'],[192,'7 1/2"'],[194,'7 5/8"'],[178,'7"'],[76,'3"'],[140,'5 1/2"'],[100,'3 7/8"'],[165,'6 1/2"'],[6,'1/4"'],[1,'0"']]
    .forEach(([mm, t]) => assert.strictEqual(X.polegadasTexto(mm), t, mm + ' mm'));
});

test('REGUA_LIM e REGUA_MAPA', () => {
  need('REGUA_LIM'); need('REGUA_MAPA');
  eq(X.REGUA_LIM, {lenMin:76, lenMax:241, ringMin:26, ringMax:70});
  eq(X.REGUA_MAPA, {x0:30, w:290, y0:8, h:200});
});

test('REGUA_VITOLAS: 13 entradas, valores exatos da tabela do desenho', () => {
  need('REGUA_VITOLAS');
  const V = JSON.parse(JSON.stringify(X.REGUA_VITOLAS));
  assert.strictEqual(V.length, 13);
  eq(V.map(v => v[0]), ['Petit Corona','Corona','Coronas Gordas','Robusto','Toro','Churchill','Cervantes','Lancero','Laguito Nº 2','Double Corona','Gordo','Pirâmide','Campana']);
  eq(V.map(v => [v[2], v[3]]), [[129,42],[142,42],[143,46],[124,50],[152,50],[178,47],[165,42],[192,38],[152,38],[194,49],[152,60],[156,52],[140,52]]);
  eq(V.map(v => v[5]), ['habanos','habanos','fabrica','habanos','mercado','habanos','fabrica','habanos','fabrica','habanos','mercado','habanos','fabrica']);
  eq(V.map(v => v[4]), ['parejo','parejo','parejo','parejo','parejo','parejo','parejo','parejo','parejo','parejo','parejo','piramide','belicoso']);
  eq(V[0], ['Petit Corona','Mareva',129,42,'parejo','habanos']);
  eq(V[12], ['Campana','Campana',140,52,'belicoso','fabrica']);
  eq(V[4].slice(0, 1).concat(V[4].slice(2)), ['Toro',152,50,'parejo','mercado']);
  assert.strictEqual(V[7][1], 'Laguito Nº 1');
  assert.strictEqual(V[9][1], 'Prominente');
});

test('REGUA_TIPICAS: as 8 medidas típicas', () => {
  need('REGUA_TIPICAS');
  eq(X.REGUA_TIPICAS, {'Petit Corona':[129,42],'Corona':[142,42],'Corona Gorda':[143,46],'Robusto':[124,50],'Toro':[152,50],'Churchill':[178,47],'Lancero / Panetela':[192,38],'Double Corona':[194,49]});
});

test('Zonas e regra batem: toda grade inteira de 80 a 240 x 26 a 70 cai em exatamente uma zona, com o nome do vitolaClass', () => {
  need('reguaZonas');
  const zs = JSON.parse(JSON.stringify(X.reguaZonas()));
  assert.ok(zs.length >= 12);
  let n = 0;
  for (let L = 80; L <= 240; L++) for (let G = 26; G <= 70; G++) {
    const dentro = zs.filter(z => L >= z.len0 && L <= z.len1 && G >= z.ring0 && G <= z.ring1);
    assert.strictEqual(dentro.length, 1, 'L=' + L + ' G=' + G + ' em ' + dentro.length + ' zonas');
    assert.strictEqual(dentro[0].nome, X.vitolaClass({len: L, ring: G})[0], 'L=' + L + ' G=' + G);
    n++;
  }
  assert.strictEqual(n, 161 * 45);
  zs.forEach(z => { assert.ok(z.curto && z.curto.length <= 14, z.nome); });
});

test('reguaLimita: limita ao intervalo e avisa', () => {
  need('reguaLimita');
  eq(X.reguaLimita(70, 18), {len:76, ring:26, limitado:true});
  eq(X.reguaLimita(124, 50), {len:124, ring:50, limitado:false});
  assert.strictEqual(X.reguaLimita(260, 50).len, 241);
  assert.strictEqual(X.reguaLimita(124, 90).ring, 70);
  eq(X.reguaLimita(76, 26), {len:76, ring:26, limitado:false});
  eq(X.reguaLimita(241, 70), {len:241, ring:70, limitado:false});
});

test('reguaMapaPonto: centro de zona dá medida na faixa; margens e eixos dão null', () => {
  need('reguaMapaPonto');
  const M = X.REGUA_MAPA, zs = JSON.parse(JSON.stringify(X.reguaZonas()));
  zs.forEach(z => {
    const x = M.x0 + ((z.len0 + z.len1) / 2 - 80) / 160 * M.w, y = M.y0 + (70 - (z.ring0 + z.ring1) / 2) / 44 * M.h;
    const p = X.reguaMapaPonto(x, y);
    assert.ok(p, z.nome);
    assert.ok(p.len >= z.len0 - 0.5 && p.len <= z.len1 + 0.5 && p.ring >= z.ring0 - 0.5 && p.ring <= z.ring1 + 0.5, z.nome + ' ' + JSON.stringify(p));
    assert.strictEqual(X.vitolaClass(p)[0], z.nome, 'o centro cai no formato da própria zona');
  });
  assert.strictEqual(X.reguaMapaPonto(5, 5), null);
  assert.strictEqual(X.reguaMapaPonto(100, 230), null);
  assert.strictEqual(X.reguaMapaPonto(29, 100), null);
  assert.strictEqual(X.reguaMapaPonto(321, 100), null);
  assert.strictEqual(X.reguaMapaPonto(100, 7), null);
  eq(X.reguaMapaPonto(30, 208), {len:80, ring:26});
  eq(X.reguaMapaPonto(320, 8), {len:240, ring:70});
});

test('reguaSilhuetaSvg: modo ícone sem réguas, aria-hidden, largura = len x 100 / 200', () => {
  need('reguaSilhuetaSvg');
  const s = X.reguaSilhuetaSvg(124, 50, 'parejo', {icone: true});
  assert.ok(s.indexOf('<svg') === 0 && s.indexOf('</svg>') > 0);
  assert.ok(s.indexOf('aria-hidden="true"') > 0);
  assert.ok(s.indexOf('width="62"') > 0, s.slice(0, 200));
  assert.ok(s.indexOf('viewBox') > 0);
  assert.ok(s.indexOf('<text') < 0, 'o ícone não tem rótulos');
  assert.ok(s.indexOf('role="img"') < 0);
  assert.ok(X.reguaSilhuetaSvg(192, 38, 'parejo', {icone: true}).indexOf('width="96"') > 0);
  assert.ok(X.reguaSilhuetaSvg(241, 50, 'parejo', {icone: true}).indexOf('width="121"') > 0);
  assert.ok(X.reguaSilhuetaSvg(124, 50, 'parejo', {icone: true, escala: 200}).indexOf('width="124"') > 0, 'escala própria (Início): 200 mm = 200 px');
});

test('reguaSilhuetaSvg: escala do ícone (px por 200 mm) muda a largura e o padrão continua 100 (Quadro dos tamanhos)', () => {
  need('reguaSilhuetaSvg');
  assert.ok(X.reguaSilhuetaSvg(124, 50, 'parejo', {icone: true, escala: 150}).indexOf('width="93"') > 0, '124 mm com 150 px por 200 mm = 93 px');
  assert.ok(X.reguaSilhuetaSvg(124, 50, 'parejo', {icone: true}).indexOf('width="62"') > 0, 'sem o parâmetro: 62');
  assert.ok(X.reguaSilhuetaSvg(124, 50, 'parejo', {icone: true, escala: 0}).indexOf('width="62"') > 0, 'escala inválida volta ao padrão');
  const a = X.reguaSilhuetaSvg(192, 38, 'parejo', {icone: true, escala: 130}), b = X.reguaSilhuetaSvg(124, 50, 'parejo', {icone: true, escala: 130});
  const w = t => +/width="([0-9]+)"/.exec(t)[1];
  assert.ok(Math.abs(w(a) / w(b) - 192 / 124) * w(b) <= 1, 'mesma escala: a razão das larguras segue a dos comprimentos');
});

test('reguaSilhuetaSvg: variante vertical do ícone (Quadro dos tamanhos): em pé, cabeça para cima, largura = diâmetro, altura = comprimento', () => {
  need('reguaSilhuetaSvg');
  const s = X.reguaSilhuetaSvg(194, 49, 'parejo', {icone: true, vertical: true, escala: 200});
  assert.ok(s.indexOf('<svg') === 0 && s.indexOf('aria-hidden="true"') > 0 && s.indexOf('<text') < 0 && s.indexOf('role="img"') < 0);
  assert.ok(s.indexOf('height="194"') > 0, 'a 200 px por 200 mm, 1 px por mm: ' + s.slice(0, 220));
  assert.ok(s.indexOf('width="19"') > 0, 'diâmetro de ring 49 = 19,4 mm');
  assert.ok(/viewBox="0 0 19\.\d+ 194"/.test(s), 'o quadro do SVG é diâmetro x comprimento');
  assert.ok(s.indexOf('rotate(-90)') > 0 && s.indexOf('translate(0,194)') > 0, 'o corpo horizontal é girado: pé embaixo, cabeça em cima');
  assert.ok(s.indexOf('var(--ember)') > 0, 'a anilha continua');
  assert.ok(s.indexOf('id=') < 0, 'o ícone não emite id');
  const a = X.reguaSilhuetaSvg(192, 38, 'parejo', {icone: true, vertical: true, escala: 200}), b = X.reguaSilhuetaSvg(124, 50, 'parejo', {icone: true, vertical: true, escala: 200});
  const h = t => +/height="([0-9]+)"/.exec(t)[1];
  assert.ok(Math.abs(h(a) / h(b) - 192 / 124) * h(b) <= 1, 'mesma escala: a razão das alturas segue a dos comprimentos');
  ['parejo', 'piramide', 'belicoso', 'perfecto', 'xyz', undefined].forEach(f => assert.ok(X.reguaSilhuetaSvg(156, 52, f, {icone: true, vertical: true, escala: 200}).indexOf('NaN') < 0, String(f)));
  assert.notStrictEqual(X.reguaSilhuetaSvg(156, 52, 'piramide', {icone: true, vertical: true}), X.reguaSilhuetaSvg(156, 52, 'parejo', {icone: true, vertical: true}));
  assert.ok(X.reguaSilhuetaSvg(124, 50, 'parejo', {icone: true, vertical: true}).indexOf('height="62"') > 0, 'sem escala: o padrão do Acervo, 100');
  assert.ok(X.reguaSilhuetaSvg(124, 50, 'parejo', {icone: true}).indexOf('rotate') < 0, 'sem vertical, o ícone horizontal não muda');
});

test('reguaSilhuetaSvg: modo completo com réguas em mm e polegadas, role e aria-label', () => {
  const s = X.reguaSilhuetaSvg(124, 50, 'parejo');
  assert.ok(s.indexOf('role="img"') > 0 && s.indexOf('aria-label="') > 0);
  assert.ok(s.indexOf('aria-hidden') < 0);
  assert.ok(s.indexOf('viewBox="0 0 258 66"') > 0);
  assert.ok(s.indexOf('>200</text>') > 0 && s.indexOf('>mm</text>') > 0, 'régua em mm');
  assert.ok(s.indexOf('>9&quot;</text>') > 0 && s.indexOf('>0&quot;</text>') > 0, 'régua em polegadas');
  // rótulos de pelo menos 10 px reais a 360 px: o svg tem ~328 px para 258 unidades
  (s.match(/font:[0-9]+ ([0-9.]+)px/g) || []).forEach(f => assert.ok(parseFloat(f.split(' ')[1]) * 328 / 258 >= 10, f));
  assert.ok(s.indexOf('<path') > 0 && s.indexOf('stroke-dasharray') > 0);
});

test('reguaSilhuetaSvg: forma desconhecida desenha como parejo; as 4 formas desenham, sem exceção', () => {
  const base = X.reguaSilhuetaSvg(124, 50, 'parejo'), xyz = X.reguaSilhuetaSvg(124, 50, 'xyz');
  assert.strictEqual(xyz, base);
  assert.strictEqual(X.reguaSilhuetaSvg(124, 50, undefined, {icone: true}), X.reguaSilhuetaSvg(124, 50, 'parejo', {icone: true}));
  ['piramide', 'belicoso', 'perfecto'].forEach(f => {
    const s = X.reguaSilhuetaSvg(150, 52, f);
    assert.ok(s.indexOf('<path') > 0 && s !== base && s.indexOf('NaN') < 0, f);
  });
  [[76, 26], [241, 70], [30, 8], [400, 100]].forEach(([l, g]) => {
    ['parejo', 'piramide', 'belicoso', 'perfecto'].forEach(f => {
      assert.ok(X.reguaSilhuetaSvg(l, g, f).indexOf('NaN') < 0 && X.reguaSilhuetaSvg(l, g, f, {icone: true}).indexOf('NaN') < 0, l + 'x' + g + ' ' + f);
    });
  });
});

test('reguaCorteSvg: viewBox, três camadas, círculo do ring 64 e legenda da Anatomia', () => {
  need('reguaCorteSvg');
  const s = X.reguaCorteSvg(50);
  assert.ok(s.indexOf('viewBox') > 0 && s.indexOf('role="img"') > 0 && s.indexOf('aria-label="') > 0);
  assert.ok(s.indexOf('folha externa: boa parte do aroma') > 0 && s.indexOf('envolve a tripa e dá forma') > 0 && s.indexOf('blend que define força e sabor') > 0);
  assert.ok(s.indexOf('stroke-dasharray') > 0);
  assert.ok(s.indexOf('ring 64 = 1&quot;') > 0);
  [26, 70].forEach(g => assert.ok(X.reguaCorteSvg(g).indexOf('NaN') < 0));
  // 168 unidades de largura para ~328 px: fonte mínima de 5,3 unidades = 10,3 px
  (s.match(/font:[0-9]+ ([0-9.]+)px/g) || []).forEach(f => assert.ok(parseFloat(f.split(' ')[1]) * 328 / 168 >= 10, f));
});

test('reguaMapaSvg: viewBox, as áreas, a medida marcada e rótulos de pelo menos 10 px', () => {
  need('reguaMapaSvg');
  const s = X.reguaMapaSvg(124, 50);
  assert.ok(s.indexOf('viewBox="0 0 330 240"') > 0 && s.indexOf('role="img"') > 0);
  assert.strictEqual((s.match(/class="zona"/g) || []).length, X.reguaZonas().length);
  assert.strictEqual((s.match(/class="zona"/g) || []).length, 13);
  assert.ok(s.indexOf('<circle') > 0 && s.indexOf('comprimento (mm)') > 0);
  (s.match(/font:[0-9]+ ([0-9.]+)px/g) || []).forEach(f => assert.ok(parseFloat(f.split(' ')[1]) * 328 / 330 >= 10, f));
  assert.ok(X.reguaMapaSvg(60, 90).indexOf('NaN') < 0 && X.reguaMapaSvg(300, 10).indexOf('NaN') < 0);
});

test('reguaMapaSvg: nenhum texto sai sem escape (rótulo curto injetado)', () => {
  need('REGUA_ZONAS_DEF');
  const z0 = X.REGUA_ZONAS_DEF[0], antes = z0.curto;
  z0.curto = '<b>x</b>&';
  try {
    const s = X.reguaMapaSvg(124, 50);
    assert.ok(s.indexOf('<b>') < 0, 'tag solta');
    assert.ok(s.indexOf('&lt;b&gt;x&lt;/b&gt;&amp;') > 0, 'rótulo escapado');
  } finally { z0.curto = antes; }
  const bruto = X.reguaSilhuetaSvg(124, 50, 'parejo', {uid: '"><script>'});
  assert.ok(bruto.indexOf('<script') < 0);
});

test('reguaPerto: n conta até 3 mm e 1 ring; top até 5, só itens com p, empate pelo nome', () => {
  need('reguaPerto');
  const itens = [
    {name: 'C', p: {len: 130, ring: 50}}, {name: 'B', p: {len: 126, ring: 51}}, {name: 'A', p: {len: 124, ring: 50}}, {name: 'Sem bitola', p: null},
    {name: 'Longe', p: {len: 200, ring: 30}}
  ];
  const r = X.reguaPerto(itens, 124, 50);
  assert.strictEqual(r.n, 2);
  assert.strictEqual(r.top[0].name, 'A');
  assert.strictEqual(r.top.length, 4);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r.top.map(i => i.name))), ['A', 'B', 'C', 'Longe']);
  const tr = X.reguaPerto([{name: 'Z', p: {len: 124, ring: 50}}, {name: 'M', p: {len: 124, ring: 50}}], 124, 50);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(tr.top.map(i => i.name))), ['M', 'Z']);
  const muitos = []; for (let i = 0; i < 9; i++) muitos.push({name: 'n' + i, p: {len: 124 + i, ring: 50}});
  assert.strictEqual(X.reguaPerto(muitos, 124, 50).top.length, 5);
  const v = X.reguaPerto([], 124, 50); assert.strictEqual(v.n, 0); assert.strictEqual(v.top.length, 0);
  const lim3 = X.reguaPerto([{name: 'a', p: {len: 127, ring: 51}}, {name: 'b', p: {len: 128, ring: 50}}, {name: 'c', p: {len: 124, ring: 52}}], 124, 50);
  assert.strictEqual(lim3.n, 1);
});

test('reguaMedidaIcone: 1) bitola própria', () => {
  need('reguaMedidaIcone');
  const f = X.reguaMedidaIcone;
  let m = JSON.parse(JSON.stringify(f({name: 'Qualquer', vitola: '124 x 50'}, [])));
  assert.strictEqual(m.fonte, 'propria'); assert.strictEqual(m.len, 124); assert.strictEqual(m.ring, 50); assert.strictEqual(m.forma, 'parejo'); assert.strictEqual(m.fmt, 'Robusto');
  assert.strictEqual(f({vitola: '5 x 50'}, []).len, 127);
  assert.strictEqual(f({vitola: '150 x 23 mm'}, []).ring, 58);
  assert.strictEqual(f({vitola: '5 1/2 x 50', name: 'x'}, []).len, 140);
  assert.strictEqual(f({vitola: '70 x 7 mm', name: 'Puritos'}, []).len, 70);
});

test('reguaMedidaIcone: 2) item do catálogo de mesmo nome, só se houver um', () => {
  const f = X.reguaMedidaIcone;
  const cat = [{name: 'Partagás Serie D Nº 4', p: {len: 124, ring: 50, mm: 19.8}, fig: false}, {name: 'Outro', p: {len: 150, ring: 40}}];
  let m = f({vitola: 'x', name: 'Partagas serie d No 4'.replace('No', 'Nº')}, cat);
  assert.ok(m && m.fonte === 'catalogo' && m.len === 124 && m.ring === 50, JSON.stringify(m));
  m = f({vitola: 'x', name: 'Partagás Serie D Nº 4'}, cat);
  assert.strictEqual(m.fonte, 'catalogo');
  assert.strictEqual(f({vitola: '', name: 'Partagás Serie D Nº 4'}, cat.concat([{name: 'Partagás Serie D Nº 4', p: {len: 124, ring: 50}}])), null, 'dois iguais: não usa o catálogo');
  m = f({name: 'Algum Robusto'}, cat.concat([{name: 'Algum Robusto', p: null}]));
  assert.strictEqual(m.fonte, 'tipica', 'item do catálogo sem bitola cai para a medida típica');
  const fg = f({name: 'Partagás Serie P Nº 2'}, [{name: 'Partagás Serie P Nº 2', p: {len: 156, ring: 52}, fig: true}]);
  assert.strictEqual(fg.forma, 'piramide');
});

test('reguaIndiceNomes: nome normalizado -> itens, uma vez por lista (memo pela identidade do array)', () => {
  need('reguaIndiceNomes');
  const cat = [{name: 'Partagás Serie D Nº 4', p: {len: 124, ring: 50}}, {name: 'Outro', p: {len: 150, ring: 40}}, {name: 'partagas serie d nº 4', p: {len: 124, ring: 50}}];
  const ix = X.reguaIndiceNomes(cat);
  assert.strictEqual(ix, X.reguaIndiceNomes(cat), 'mesmo array, mesmo índice');
  assert.notStrictEqual(ix, X.reguaIndiceNomes(cat.slice()), 'array novo, índice novo');
  assert.strictEqual(ix[X.normName('Partagás Serie D Nº 4')].length, 2);
  assert.strictEqual(ix[X.normName('Outro')].length, 1);
  assert.strictEqual(ix['constructor'], undefined, 'sem protótipo: nome "constructor" não vira item');
  assert.strictEqual(ix['__proto__'], undefined);
  assert.deepStrictEqual(Object.keys(X.reguaIndiceNomes(null)), []);
  assert.deepStrictEqual(Object.keys(X.reguaIndiceNomes([null, {name: ''}, {name: 'A'}])), ['a']);
  // o resultado do ícone é o mesmo da varredura direta (nome com um item, com dois e sem nenhum)
  const f = X.reguaMedidaIcone, um = f({name: 'Outro'}, cat), dois = f({vitola: '', name: 'Partagás Serie D Nº 4'}, cat), nenhum = f({name: 'Nada Disso'}, cat);
  assert.ok(um && um.fonte === 'catalogo' && um.len === 150 && um.ring === 40, JSON.stringify(um));
  assert.strictEqual(dois, null, 'dois itens iguais: não usa o catálogo');
  assert.strictEqual(nenhum, null);
  assert.strictEqual(f({name: 'constructor'}, cat), null, 'nome "constructor" não quebra');
});

test('reguaMedidaIcone: 3) medida típica do formato do nome; 4) sem pista = null', () => {
  const f = X.reguaMedidaIcone;
  let m = JSON.parse(JSON.stringify(f({name: 'Algum Robusto'}, [])));
  assert.deepStrictEqual(m, {len: 124, ring: 50, forma: 'parejo', fonte: 'tipica', fmt: 'Robusto'});
  m = f({name: 'Alguma Lancero', vitola: 'x'}, []); assert.strictEqual(m.len, 192);
  assert.strictEqual(f({name: 'Sem pista'}, []), null);
  assert.strictEqual(f({name: 'Sem pista', vitola: 'abc'}, null), null);
  assert.strictEqual(f({}, []), null);
  assert.strictEqual(f(null, []), null);
  assert.strictEqual(f({name: 'Sem pista', vitola: '5000 x 50'}, []), null, 'medida absurda cai para o próximo passo');
});

test('reguaMedidaIcone: figurado dá forma piramide', () => {
  const f = X.reguaMedidaIcone;
  assert.strictEqual(f({name: 'Montecristo Torpedo', vitola: '154 x 52'}, []).forma, 'piramide');
  assert.strictEqual(f({name: 'Cohiba Piramides Extra', vitola: '150 x 53'}, []).forma, 'piramide');
  assert.strictEqual(f({name: 'Algum Robusto Torpedo'}, []).forma, 'piramide');
  assert.strictEqual(f({name: 'Qualquer', vitola: '156 x 52 x 20/64'}, []).forma, 'piramide');
});

test('SVGs com len/ring não numéricos não imprimem NaN nem undefined', () => {
  [[undefined, undefined], ['abc', null], [NaN, 'x']].forEach(([l, g]) => {
    ['parejo', 'piramide'].forEach(f => {
      [X.reguaSilhuetaSvg(l, g, f), X.reguaSilhuetaSvg(l, g, f, {icone: true}), X.reguaCorteSvg(g), X.reguaMapaSvg(l, g)].forEach(s => assert.ok(!/NaN|undefined|Infinity/.test(s), String(l) + ' ' + String(g)));
    });
  });
});

// ---- Medir o seu charuto (2.25.0) ----
test('RG_CARTAO: cartão ISO/IEC 7810 ID-1, 85,60 x 53,98 mm, cantos de 3,18 mm', () => {
  need('RG_CARTAO');
  eq(X.RG_CARTAO, {w:85.6, h:53.98, raio:3.18});
});

test('reguaPxMmValido: só número de 2,5 a 9', () => {
  need('reguaPxMmValido');
  const f = X.reguaPxMmValido;
  [2.5, 3.78, 6.04, 9, '5.5'].forEach(v => assert.strictEqual(f(v), true, String(v)));
  [2.49, 9.01, 0, -4, NaN, Infinity, null, undefined, '', 'abc', {}].forEach(v => assert.strictEqual(f(v), false, String(v)));
});

test('reguaPxMmDaLargura: largura do lado curto (53,98 mm) em px dividida por 53,98', () => {
  need('reguaPxMmDaLargura');
  assert.strictEqual(X.reguaPxMmDaLargura(53.98), 1);
  assert.strictEqual(Math.round(X.reguaPxMmDaLargura(326) * 1000) / 1000, 6.039);
  assert.ok(!isFinite(X.reguaPxMmDaLargura('x')));
});

test('reguaCirculoPx: diâmetro do ring em px, arredondado a 0,1', () => {
  need('reguaCirculoPx');
  assert.strictEqual(X.reguaCirculoPx(50, 6), 119.1);   // 19,84375 mm x 6
  assert.strictEqual(X.reguaCirculoPx(64, 5), 127);     // 25,4 mm x 5
  assert.strictEqual(X.reguaCirculoPx(26, 2.5), 25.8);  // 10,31875 mm x 2,5
  assert.strictEqual(X.reguaCirculoPx(50, 'x'), null, 'sem calibração válida não há círculo');
  assert.strictEqual(X.reguaCirculoPx(50, 12), null, 'calibração fora da faixa');
});

const fk = (name, p, id) => ({it: {id: id || name, name, p}, a: {}});
test('reguaBuscaRes: menos de 2 letras é "curta"', () => {
  need('reguaBuscaRes');
  const L = [fk('Cohiba Robusto', {len:124, ring:50})];
  ['', ' ', 'a', ' é '].forEach(q => assert.strictEqual(X.reguaBuscaRes(L, q, 6).estado, 'curta', JSON.stringify(q)));
  assert.strictEqual(X.reguaBuscaRes(null, 'co', 6).estado, 'nada');
});

test('reguaBuscaRes: nada, só sem bitola, e com bitola em ordem de nome, até o máximo', () => {
  const f = X.reguaBuscaRes;
  eq(f([], 'xyz', 6), {estado:'nada', itens:[], sem:0, total:0});
  const sem = [fk('Marca A', null), fk('Marca B', null)];
  eq(f(sem, 'marca', 6), {estado:'sem', itens:[], sem:2, total:0});
  const L = [fk('Zeta', {len:150, ring:52}), fk('Ábaco', {len:124, ring:50}), fk('Meio', null), fk('beta', {len:140, ring:42}), fk('Gama', {len:178, ring:47})];
  const r = f(L, 'qualquer', 3);
  assert.strictEqual(r.estado, 'ok');
  assert.strictEqual(r.total, 4);
  assert.strictEqual(r.sem, 1);
  eq(r.itens.map(i => i.name), ['Ábaco', 'beta', 'Gama'], 'ordem sem acento e sem caixa, cortada no máximo');
  assert.strictEqual(f(L, 'qualquer').itens.length, 4, 'sem max: 6 por padrão');
});

const near = (a, b, tol) => typeof a === 'number' && Math.abs(a - b) <= tol;
test('reguaCamFocalPx: lado maior x zoom / (2 x 0,66535)', () => {
  need('reguaCamFocalPx'); need('RG_CAM_TAN');
  assert.ok(near(X.RG_CAM_TAN, 0.8 * Math.tan(39.75 * Math.PI / 180), 1e-4));
  assert.ok(near(X.reguaCamFocalPx(1080, 1920, 1), 1442.84, 0.05));
  assert.ok(near(X.reguaCamFocalPx(1920, 1080), 1442.84, 0.05), 'sem zoom vale 1');
  assert.ok(near(X.reguaCamFocalPx(1080, 1920, 2), 2885.68, 0.1), 'zoom multiplica');
});
test('reguaCamDistMm: f x 85,6 / cartão', () => {
  need('reguaCamDistMm');
  assert.ok(near(X.reguaCamDistMm(856, 1442.84), 144.284, 0.01));
});
test('reguaCamRingMm e reguaCamLinhasPx: ring 50 com cartão de 856 px, e a ida e volta', () => {
  need('reguaCamRingMm'); need('reguaCamLinhasPx');
  assert.ok(near(X.reguaCamRingMm(213.09, 856, 1442.84), 19.844, 0.01));
  assert.ok(near(X.reguaCamLinhasPx(19.8438, 856, 1442.84), 213.09, 0.02));
  assert.ok(near(X.reguaCamRingMm(X.reguaCamLinhasPx(15, 700, 2000), 700, 2000), 15, 1e-6));
});
test('reguaCamLenMm: 1610,77 px com d = 19,844 mm dá 150 mm', () => {
  need('reguaCamLenMm');
  assert.ok(near(X.reguaCamLenMm(1610.77, 856, 1442.84, 19.8438), 150, 0.02));
});
test('reguaRingDoMm: mm x 64 / 25,4 arredondado', () => {
  need('reguaRingDoMm');
  assert.strictEqual(X.reguaRingDoMm(19.844), 50);
  assert.strictEqual(X.reguaRingDoMm(23.8), 60);
});
test('conta da câmera: entradas inválidas devolvem null', () => {
  [X.reguaCamFocalPx(0, 0, 1), X.reguaCamDistMm(0, 1000), X.reguaCamRingMm(NaN, 856, 1442), X.reguaCamRingMm(100, -1, 1442),
   X.reguaCamLenMm(100, 856, 0, 20), X.reguaCamLinhasPx('x', 856, 1442), X.reguaRingDoMm(-3)].forEach((v, i) => assert.strictEqual(v, null, 'caso ' + i));
});


console.log('\n' + pass + ' ok, ' + fail + ' falha(s)');
process.exit(fail ? 1 : 0);
