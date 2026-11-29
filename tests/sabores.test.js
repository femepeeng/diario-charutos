// Testes da roda de sabores: taxonomia, missões, busca e desenho da roda.
// Uso: node tests/sabores.test.js
// Avalia, num sandbox vm, os trechos de index.html entre /* @pure:base */ e /* @end:base */ e entre /* @pure:sabores */ e /* @end:sabores */.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = tag => [...html.matchAll(new RegExp('\\/\\* @pure:' + tag + ' \\*\\/([\\s\\S]*?)\\/\\* @end:' + tag + ' \\*\\/', 'g'))].map(m => m[1]);
const NOMES = ['FAMILIES', 'NOTA_INFO', 'LEGACY_MISSAO', 'MISSION_FAMS', 'normSabor', 'famOf', 'famById', 'sessNotes', 'missionHit', 'missionDone', 'buscaSabores',
  'RODA', 'rodaPt', 'rodaArc', 'rodaLinhas', 'rodaRot', 'rodaSvg', 'rodaCartao', 'rodaChips', 'rodaBuscaHtml', 'missaoCartao', 'notaIdx', 'perfilGustativo', 'mandalaSvg'];
const sb = {};
vm.createContext(sb);
vm.runInContext(pick('base').concat(pick('sabores')).join('\n') + '\nthis.__x={' + NOMES.map(n => n + ':typeof ' + n + '!=="undefined"?' + n + ':undefined').join(',') + '};', sb);
const X = sb.__x;
/* O que vem do sandbox tem outro Array.prototype; vira JSON simples antes de comparar. */
const plain = v => JSON.parse(JSON.stringify(v));

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); }
}

console.log('Roda de sabores: taxonomia, missões e busca');

// ---- Tarefa 1 ----
const IDS = ['fruta', 'flor', 'planta', 'especiaria', 'terra', 'madeira', 'tostado', 'cacau', 'castanha', 'doce', 'gosto'];
/* Os 28 sabores de antes da roda e a família de cada um na roda. */
const ATUAIS = {
  'Doce': 'gosto', 'Mel': 'doce', 'Baunilha': 'doce', 'Creme': 'doce', 'Caramelo': 'doce', 'Coco': 'doce',
  'Castanha': 'castanha', 'Amêndoa': 'castanha', 'Amendoim': 'castanha',
  'Cedro': 'madeira', 'Carvalho': 'madeira', 'Tostado': 'tostado',
  'Terroso': 'terra', 'Couro': 'terra', 'Feno': 'planta',
  'Cacau': 'cacau', 'Café': 'cacau', 'Chocolate amargo': 'cacau',
  'Pimenta': 'especiaria', 'Canela': 'especiaria', 'Cravo': 'especiaria',
  'Frutas secas': 'fruta', 'Cítrico': 'fruta', 'Floral': 'flor',
  'Salgado': 'gosto', 'Ácido': 'gosto', 'Amargo': 'gosto', 'Umami': 'gosto'
};
const todas = () => X.FAMILIES.reduce((a, f) => a.concat(f.notes), []);
const ses = (mission, notes) => ({ mission: mission, thirds: [{ notes: notes }, { notes: [] }, { notes: [] }] });

test('taxonomia: 11 famílias na ordem do desenho', () => {
  assert.ok(Array.isArray(X.FAMILIES), 'FAMILIES não encontrado no bloco @pure:sabores');
  assert.deepStrictEqual(plain(X.FAMILIES.map(f => f.id)), IDS);
});
test('taxonomia: 80 opções sem nome repetido', () => {
  const t = todas();
  assert.strictEqual(t.length, 80);
  assert.strictEqual(new Set(t).size, 80);
});
test('taxonomia: opções por família', () => {
  assert.deepStrictEqual(plain(X.FAMILIES.map(f => f.notes.length)), [10, 4, 7, 12, 6, 5, 4, 8, 7, 8, 9]);
});
test('os 28 sabores de hoje continuam na roda', () => {
  const nomes = Object.keys(ATUAIS);
  assert.strictEqual(nomes.length, 28);
  nomes.forEach(n => assert.ok(X.famOf(n), n + ' sem família'));
});
test('os 28 sabores mudam de família só onde o desenho manda', () => {
  Object.keys(ATUAIS).forEach(n => assert.strictEqual(X.famOf(n).id, ATUAIS[n], n));
});
test('famílias e opções têm os textos do desenho', () => {
  X.FAMILIES.forEach(f => {
    ['label', 'short', 'desc', 'treino'].forEach(k => assert.ok(typeof f[k] === 'string' && f[k].trim(), f.id + '.' + k));
    assert.ok(/^#[0-9A-F]{6}$/i.test(f.color), f.id + '.color');
  });
  todas().forEach(n => assert.ok(X.NOTA_INFO[n] && X.NOTA_INFO[n].l && X.NOTA_INFO[n].l.trim(), n + ' sem "lembra"'));
  assert.strictEqual(X.NOTA_INFO['Cedro'].l, 'A madeira do lápis recém-apontado e da caixa de charutos.');
  assert.strictEqual(X.famById('gosto').label, 'Boca: gostos e sensações');
  assert.strictEqual(X.famById('madeira').short, 'Madeira');
});
test('opção geral: no máximo uma por família e sempre a primeira', () => {
  const gerais = [];
  X.FAMILIES.forEach(f => {
    const g = f.notes.filter(n => X.NOTA_INFO[n].g);
    assert.ok(g.length <= 1, f.id + ' tem ' + g.length + ' opções gerais');
    if (g.length) { assert.strictEqual(f.notes[0], g[0], f.id); gerais.push(g[0]); }
  });
  assert.deepStrictEqual(gerais, ['Frutado', 'Floral', 'Vegetal', 'Pimenta', 'Terroso', 'Amadeirado', 'Tostado', 'Castanha', 'Adocicado']);
});
test('Boca tem 5 gostos e 4 sensações', () => {
  ['Doce', 'Salgado', 'Ácido', 'Amargo', 'Umami'].forEach(n => assert.strictEqual(X.NOTA_INFO[n].k, 'gosto', n));
  ['Áspero', 'Seco', 'Picante', 'Cremoso'].forEach(n => assert.strictEqual(X.NOTA_INFO[n].k, 'sensacao', n));
  assert.strictEqual(todas().filter(n => X.NOTA_INFO[n].k === 'aroma').length, 71);
});
test('MISSION_FAMS são as 10 famílias de aroma', () => {
  assert.deepStrictEqual(plain(X.MISSION_FAMS), IDS.filter(i => i !== 'gosto'));
});
test('missão cumprida por nota da família nova', () => {
  const s = ses('especiaria', ['Canela']);
  assert.deepStrictEqual(plain(X.missionHit(s)), ['Canela']);
  assert.strictEqual(X.missionDone(s), true);
});
test('missão antiga continua cumprida com a nota que mudou de família', () => {
  [['fruta', 'Floral'], ['terra', 'Feno'], ['madeira', 'Tostado'], ['doce', 'Doce']]
    .forEach(p => assert.strictEqual(X.missionDone(ses(p[0], [p[1]])), true, p.join(' + ')));
});
test('missão não cumprida fora da família', () => {
  assert.strictEqual(X.missionDone(ses('fruta', ['Cedro'])), false);
  assert.strictEqual(X.missionDone({ thirds: [{ notes: ['Cedro'] }] }), false);
  assert.strictEqual(X.missionDone(ses('xyz', ['Cedro'])), false);
});
test('busca acha pelos nomes da imagem', () => {
  assert.deepStrictEqual(plain(X.buscaSabores('chumbo')), ['Grafite']);
  assert.deepStrictEqual(plain(X.buscaSabores('caju')), ['Castanha de caju']);
  assert.strictEqual(X.buscaSabores('flores')[0], 'Floral');
  assert.strictEqual(X.buscaSabores('sal')[0], 'Salgado');
});
test('busca ignora acento e maiúscula', () => {
  assert.deepStrictEqual(plain(X.buscaSabores('ACUCAR')), ['Açúcar mascavo']);
  assert.deepStrictEqual(plain(X.buscaSabores('cafe').slice(0, 4)), ['Café', 'Café torrado', 'Café expresso', 'Café com leite']);
});
test('busca põe primeiro quem começa pelo texto', () => {
  assert.deepStrictEqual(plain(X.buscaSabores('noz')), ['Noz-moscada', 'Noz']);
  assert.strictEqual(X.buscaSabores('pimenta')[0], 'Pimenta');
});
test('busca vazia e limite', () => {
  assert.deepStrictEqual(plain(X.buscaSabores('')), []);
  assert.deepStrictEqual(plain(X.buscaSabores('  ')), []);
  assert.strictEqual(X.buscaSabores('a').length, 16);
  assert.strictEqual(X.buscaSabores('a', 5).length, 5);
});

// ---- Tarefa 2 ----
const conta = (s, sub) => s.split(sub).length - 1;
test('rodaPt: topo, direita e baixo', () => {
  assert.strictEqual(typeof X.rodaPt, 'function', 'rodaPt fora do bloco @pure:sabores');
  assert.deepStrictEqual(plain(X.rodaPt(10, 0)), [0, -10]);
  assert.deepStrictEqual(plain(X.rodaPt(10, 90)), [10, 0]);
  assert.deepStrictEqual(plain(X.rodaPt(10, 180)), [0, 10]);
});
test('rodaArc: fatia de 90 graus', () => {
  assert.strictEqual(X.rodaArc(10, 20, 0, 90), 'M0 -20A20 20 0 0 1 20 0L10 0A10 10 0 0 0 0 -10Z');
});
test('rodaLinhas: quebra no espaço ou no hífen mais perto do meio', () => {
  assert.deepStrictEqual(plain(X.rodaLinhas('Canela')), ['Canela']);
  assert.deepStrictEqual(plain(X.rodaLinhas('Chocolate meio amargo')), ['Chocolate', 'meio amargo']);
  assert.deepStrictEqual(plain(X.rodaLinhas('Raspas de laranja')), ['Raspas de', 'laranja']);
  assert.deepStrictEqual(plain(X.rodaLinhas('Pimenta-do-reino')), ['Pimenta-', 'do-reino']);
  assert.deepStrictEqual(plain(X.rodaLinhas('Pimenta-verde')), ['Pimenta-verde']);
  assert.deepStrictEqual(plain(X.rodaLinhas('Cacau e café')), ['Cacau', 'e café']);
});
test('rodaRot: rótulo nunca de cabeça para baixo', () => {
  assert.deepStrictEqual([0, 90, 180, 270, 330].map(a => X.rodaRot(a)), [-90, 0, 90, 0, 60]);
});
test('rodaSvg fechada', () => {
  const s = X.rodaSvg({ fam: null, sel: ['Cedro', 'Canela'], terco: '1º terço', anim: '' });
  assert.strictEqual(conta(s, 'data-act="roda-fam"'), 11);
  assert.ok(s.indexOf('aria-label="Especiarias: 12 opções, 1 marcada"') >= 0, 'rótulo de Especiarias');
  assert.ok(s.indexOf('aria-label="Frutas: 10 opções"') >= 0, 'rótulo de Frutas');
  assert.strictEqual(conta(s, 'class="sl tick"'), 80);
  assert.strictEqual(conta(s, 'A177 177'), 2);
  ['1º TERÇO', '>2<', 'marcados'].forEach(t => assert.ok(s.indexOf(t) >= 0, 'centro: ' + t));
  assert.strictEqual(conta(s, 'fcnt'), 0);
  assert.strictEqual(conta(s, 'anim-'), 0);
});
test('rodaSvg aberta', () => {
  const s = X.rodaSvg({ fam: 'especiaria', sel: ['Canela', 'Cedro'], terco: '2º terço', anim: 'in' });
  assert.strictEqual(conta(s, 'data-act="note"'), 12);
  assert.strictEqual(conta(s, 'aria-pressed="true"'), 1);
  assert.strictEqual(conta(s, 'class="chk"'), 1);
  assert.ok(s.indexOf('aria-label="Pimenta, opção geral da família"') >= 0, 'opção geral');
  assert.strictEqual((s.match(/class="[^"]*\bgen\b/g) || []).length, 1);
  ['data-act="roda-volta"', 'Especiarias', '1 de 12'].forEach(t => assert.ok(s.indexOf(t) >= 0, 'centro: ' + t));
  assert.ok(/class="[^"]*\banim-in\b/.test(s), 'anim-in');
});
test('rodaSvg aberta usa o rótulo curto quando o nome é longo', () => {
  const s = X.rodaSvg({ fam: 'gosto', sel: [], terco: '1º terço', anim: '' });
  assert.ok(s.indexOf('>Boca<') >= 0, 'Boca no centro');
  assert.ok(s.indexOf('Boca: gostos e sensações') < 0);
});
test('rodaSvg com nota fora da taxonomia', () => {
  const s = X.rodaSvg({ fam: null, sel: ['Inventado'], terco: '1º terço', anim: '' });
  assert.strictEqual(conta(s, 'data-act="roda-fam"'), 11);
  assert.strictEqual(conta(s, 'A177 177'), 0);
});
test('rodaCartao nos três estados', () => {
  let h = X.rodaCartao({ foco: null, sel: [], terco: '1º terço' });
  assert.ok(h.indexOf('Como usar a roda') >= 0 && h.indexOf('Boca') >= 0, 'ajuda');
  h = X.rodaCartao({ foco: { t: 'fam', id: 'flor' }, sel: ['Rosa'], terco: '1º terço' });
  ['Família · 4 opções', 'Flores', 'Para treinar:', 'Marcado no 1º terço: Rosa.'].forEach(t => assert.ok(h.indexOf(t) >= 0, t));
  h = X.rodaCartao({ foco: { t: 'fam', id: 'flor' }, sel: [], terco: '1º terço' });
  assert.ok(h.indexOf('Nada marcado nesta família no 1º terço.') >= 0, 'família sem nada marcado');
  h = X.rodaCartao({ foco: { t: 'note', n: 'Cedro' }, sel: [], terco: '2º terço' });
  ['<span>Aroma</span>', 'Lembra:', 'A madeira do lápis recém-apontado e da caixa de charutos.', 'Marcar no 2º terço', 'btn primary'].forEach(t => assert.ok(h.indexOf(t) >= 0, t));
  h = X.rodaCartao({ foco: { t: 'note', n: 'Cedro' }, sel: ['Cedro'], terco: '2º terço' });
  assert.ok(h.indexOf('Desmarcar do 2º terço') >= 0 && h.indexOf('btn primary') < 0, 'desmarcar');
  assert.ok(X.rodaCartao({ foco: { t: 'note', n: 'Frutado' }, sel: [], terco: '1º terço' }).indexOf('Opção geral:') >= 0, 'opção geral');
  assert.ok(X.rodaCartao({ foco: { t: 'note', n: 'Amargo' }, sel: [], terco: '1º terço' }).indexOf('<span>Gosto</span>') >= 0, 'gosto');
  assert.ok(X.rodaCartao({ foco: { t: 'note', n: 'Seco' }, sel: [], terco: '1º terço' }).indexOf('<span>Sensação</span>') >= 0, 'sensação');
});
test('rodaCartao com nota fora da taxonomia ou família desconhecida', () => {
  const h = X.rodaCartao({ foco: { t: 'note', n: 'Inventado' }, sel: ['Inventado'], terco: '1º terço' });
  assert.ok(h.indexOf('Inventado') >= 0 && h.indexOf('Desmarcar do 1º terço') >= 0, 'nota fora da roda');
  assert.ok(X.rodaCartao({ foco: { t: 'fam', id: 'xyz' }, sel: [], terco: '1º terço' }).indexOf('Como usar a roda') >= 0, 'família desconhecida');
});
test('rodaChips', () => {
  assert.ok(X.rodaChips([]).indexOf('Nada marcado ainda.') >= 0);
  const h = X.rodaChips(['Cedro', 'Inventado']);
  assert.ok(h.indexOf('Neste terço · 2') >= 0, 'título');
  assert.strictEqual(conta(h, 'data-act="note"'), 2);
  assert.ok(h.indexOf('aria-label="Tirar Cedro"') >= 0, 'rótulo acessível');
  assert.ok(/background:#999"><\/span>Inventado/.test(h), 'ponto cinza no Inventado');
});
test('rodaBuscaHtml', () => {
  assert.strictEqual(X.rodaBuscaHtml('', []), '');
  assert.ok(X.rodaBuscaHtml('xyz', []).indexOf('Nenhum sabor com “xyz”.') >= 0, 'sem resultado');
  const h = X.rodaBuscaHtml('chumbo', ['Grafite']);
  ['data-val="Grafite"', 'data-abre', 'aria-pressed="true"'].forEach(t => assert.ok(h.indexOf(t) >= 0, t));
  assert.ok(X.rodaBuscaHtml('<b>', []).indexOf('&lt;b&gt;') >= 0, 'escapa o texto buscado');
});
test('missaoCartao', () => {
  assert.strictEqual(X.missaoCartao({ thirds: [] }), '');
  assert.strictEqual(X.missaoCartao(ses('xyz', [])), '');
  let h = X.missaoCartao(ses('flor', []));
  ['Missão de aroma: Flores', 'Abra Flores na roda e procure as 4 opções ao longo da sessão.', 'data-act="roda-fam" data-id="flor"', 'Abrir na roda']
    .forEach(t => assert.ok(h.indexOf(t) >= 0, t));
  h = X.missaoCartao(ses('fruta', ['Floral']));
  assert.ok(h.indexOf('Missão cumprida: Frutas') >= 0 && h.indexOf('Você marcou Floral. +5 pontos.') >= 0, 'cumprida');
});

// ---- 2.12.1 ----
test('notaIdx acha a nota pelo texto', () => {
  assert.strictEqual(typeof X.notaIdx, 'function', 'notaIdx fora do bloco @pure:sabores');
  assert.strictEqual(X.notaIdx(['Cedro', 5, null], '5'), 1);
  assert.strictEqual(X.notaIdx(['Cedro', 5, null], ''), 2);
  assert.strictEqual(X.notaIdx(['Cedro'], 'Cedro'), 0);
  assert.strictEqual(X.notaIdx(['Cedro'], 'Mel'), -1);
  assert.strictEqual(X.notaIdx([null, ''], ''), 0);
});
test('cartão Fora da roda com o texto novo', () => {
  const h = X.rodaCartao({ foco: { t: 'note', n: 'Inventado' }, sel: [], terco: '1º terço' });
  assert.ok(h.indexOf('Nota de outra versão do app ou de um backup editado à mão.') >= 0, h);
});
test('busca junta espaços repetidos', () => {
  assert.strictEqual(X.buscaSabores('pimenta  do')[0], 'Pimenta-do-reino');
});
test('VOLTAR com classe própria', () => {
  const s = X.rodaSvg({ fam: 'flor', sel: [], terco: '1º terço', anim: '' });
  assert.ok(s.indexOf('class="hub-back"') >= 0 && s.indexOf('‹ VOLTAR') >= 0, 'sem hub-back');
});
test('bloco sabores sem caracteres combinantes crus (o regex de acento usa escapes)', () => {
  const combinante = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']');
  assert.ok(!combinante.test(pick('sabores').join('')), 'há caractere combinante cru no bloco @pure:sabores');
  assert.strictEqual(X.normSabor('Açúcar'), 'acucar', 'normSabor deixou de tirar acentos');
});

// ---- Mandala do perfil gustativo (2.21.0) ----
console.log('\nMandala do perfil gustativo');
const cs = (t1, t2, t3, rating, extra) => Object.assign({ status: 'concluida', rating: rating, createdAt: '2026-11-01T20:00:00Z', thirds: [{ notes: t1 || [] }, { notes: t2 || [] }, { notes: t3 || [] }] }, extra || {});
const tres = () => [cs(['Cedro', 'Cacau', 'Couro'], [], [], 8), cs(['Cedro', 'Cacau'], [], [], 7), cs(['Cedro'], [], [], 9)];
test('perfil: Cedro em 3, n=3, soma das famílias 100', () => {
  const p = plain(X.perfilGustativo(tres(), {}));
  assert.strictEqual(p.n, 3);
  assert.strictEqual(p.top[0].n, 'Cedro'); assert.strictEqual(p.top[0].c, 3);
  assert.strictEqual(p.top[1].n, 'Cacau'); assert.strictEqual(p.top[1].c, 2);
  const soma = p.fams.reduce((a, f) => a + f.pct, 0);
  assert.ok(Math.abs(soma - 100) <= 1, 'soma ' + soma);
  assert.strictEqual(p.top[0].avg, 8);
});
test('perfil: N limita o top (8 de 20; 5 de 5)', () => {
  const vinte = todas().slice(0, 20);
  assert.strictEqual(X.perfilGustativo([cs(vinte, [], [], 5)], { n: 8 }).top.length, 8);
  assert.strictEqual(X.perfilGustativo([cs(vinte.slice(0, 5), [], [], 5)], { n: 12 }).top.length, 5);
});
test('perfil: nota fora do NOTA_INFO é ignorada, sem exceção (inclusive nomes de Object.prototype)', () => {
  const p = plain(X.perfilGustativo([cs(['xyz', 'constructor', '__proto__', 'Cedro'], [], [], 5)], {}));
  assert.strictEqual(p.top.length, 1); assert.strictEqual(p.top[0].n, 'Cedro');
});
test('perfil: sessão aberta e concluída sem notas não contam', () => {
  const p = plain(X.perfilGustativo([cs(['Cedro'], [], [], 5, { status: 'aberta' }), cs([], [], [], 5), cs(['Cedro'], [], [], 5)], {}));
  assert.strictEqual(p.n, 1); assert.strictEqual(p.top[0].c, 1);
});
test('perfil: sem sessões devolve estrutura vazia', () => {
  const p = plain(X.perfilGustativo([], {}));
  assert.strictEqual(p.n, 0); assert.deepStrictEqual(p.top, []); assert.strictEqual(p.terco, null); assert.deepStrictEqual(p.insights, []);
});
test('perfil: tipos aroma e gosto 50/50', () => {
  const p = plain(X.perfilGustativo([cs(['Doce', 'Cedro'], [], [], 5)], {}));
  assert.strictEqual(p.tipos.aroma, 50); assert.strictEqual(p.tipos.gosto, 50); assert.strictEqual(p.tipos.sensacao, 0);
});
test('perfil: empate no top resolve pela sessão mais recente e depois pelo nome', () => {
  const p = plain(X.perfilGustativo([cs(['Cedro'], [], [], 5, { createdAt: '2026-11-01' }), cs(['Cacau'], [], [], 5, { createdAt: '2026-11-09' })], {}));
  assert.strictEqual(p.top[0].n, 'Cacau');
  const q = plain(X.perfilGustativo([cs(['Cedro', 'Cacau'], [], [], 5)], {}));
  assert.strictEqual(q.top[0].n, 'Cacau');
});
test('perfil: terço, a família que mais cresce do 1º para o 3º', () => {
  const mad = ['Cedro'], esp = ['Canela'];
  const p = plain(X.perfilGustativo([cs(mad, [], esp, 7), cs(mad, [], esp, 7), cs(mad, [], esp, 7)], {}));
  assert.ok(p.terco, 'sem terco');
  assert.strictEqual(p.terco.fam, 'especiaria');
  assert.ok(p.terco.para - p.terco.de >= 10);
  assert.strictEqual(X.perfilGustativo([cs(mad, [], esp, 7), cs(mad, [], esp, 7)], {}).terco, null);
});
test('perfil: terço exige 1º e 3º marcados nas 3 sessões', () => {
  const p = X.perfilGustativo([cs(['Cedro'], [], ['Canela'], 7), cs(['Cedro'], [], ['Canela'], 7), cs(['Cedro'], [], [], 7)], {});
  assert.strictEqual(p.terco, null);
});
test('perfil: nunca lista as famílias de aroma sem marcação', () => {
  const p = plain(X.perfilGustativo(tres(), {}));
  assert.ok(p.nunca.indexOf('flor') >= 0 && p.nunca.indexOf('madeira') < 0 && p.nunca.indexOf('cacau') < 0 && p.nunca.indexOf('gosto') < 0);
  p.nunca.forEach(id => assert.ok(X.MISSION_FAMS.indexOf(id) >= 0, id));
});
test('perfil: leituras (até 5), a primeira cita as 2 famílias e um percentual, sem "trag"', () => {
  const p = plain(X.perfilGustativo(tres(), {}));
  assert.ok(p.insights.length >= 1 && p.insights.length <= 5);
  assert.ok(/Madeira/.test(p.insights[0]) && /Cacau/.test(p.insights[0]) && /\d+%/.test(p.insights[0]), p.insights[0]);
  p.insights.forEach(t => assert.ok(t.toLowerCase().indexOf('trag') < 0, t));
  const q = plain(X.perfilGustativo([cs(['Cedro', 'Doce'], [], ['Canela'], 9), cs(['Cedro', 'Doce'], [], ['Canela'], 9), cs(['Couro', 'Cacau'], [], ['Canela'], 4)], { n: 12 }));
  assert.ok(q.insights.length <= 5);
  q.insights.forEach(t => assert.ok(t.toLowerCase().indexOf('trag') < 0, t));
});
test('perfil: a nota das melhores sessões (média 0,5 acima, 2 sessões ou mais)', () => {
  const p = plain(X.perfilGustativo([cs(['Cedro'], [], [], 9), cs(['Cedro'], [], [], 9), cs(['Mel'], [], [], 5), cs(['Couro'], [], [], 5)], {}));
  assert.ok(p.insights.some(t => /Cedro/.test(t) && /média/.test(t)), p.insights.join('|'));
});
test('perfil: a nota das melhores sessões sai só do top (nota fora do top com média maior não é escolhida)', () => {
  const ss = [cs(['Cacau', 'Mel'], [], [], 10), cs(['Cacau', 'Mel'], [], [], 10), cs(['Cacau'], [], [], 2), cs(['Couro'], [], [], 1)];
  const p = plain(X.perfilGustativo(ss, { n: 1 }));
  assert.strictEqual(p.top.length, 1); assert.strictEqual(p.top[0].n, 'Cacau');
  const ins = p.insights.filter(t => /acompanha as suas melhores/.test(t));
  assert.ok(ins.length === 1 && /Cacau/.test(ins[0]) && !/Mel/.test(ins[0]), ins.join('|'));
  assert.ok(!p.insights.some(t => /Mel/.test(t) && /acompanha/.test(t)));
});
test('mandalaSvg: svg com viewBox, uma pétala por item, aria-label', () => {
  const p = X.perfilGustativo(tres(), {}), s = X.mandalaSvg(p, {});
  assert.ok(s.indexOf('<svg') === 0 && s.indexOf('viewBox') > 0);
  const m = s.match(/data-act="mandala-nota"/g) || [];
  assert.strictEqual(m.length, p.top.length);
  const rot = s.match(/data-act="mandala-nota"[^>]*aria-label="[^"]+"/g) || [];
  assert.strictEqual(rot.length, p.top.length);
  assert.ok(/aria-label="Cedro: 3 sessões/.test(s), s.slice(0, 600));
});
test('perfil: no empate de 50% entre gosto/sensação e aroma não diz "mais do que aroma"', () => {
  const p = plain(X.perfilGustativo([cs(['Doce', 'Cedro'], [], [], 5)], {}));
  assert.strictEqual(p.tipos.aroma, 50); assert.strictEqual(p.tipos.gosto + p.tipos.sensacao, 50);
  assert.ok(!p.insights.some(t => /mais do que aroma/.test(t)), p.insights.join('|'));
  const q = plain(X.perfilGustativo([cs(['Doce', 'Salgado', 'Cedro'], [], [], 5)], {}));
  assert.ok(q.insights.some(t => /mais do que aroma/.test(t)), 'sem a frase com 67% de gosto: ' + q.insights.join('|'));
});
test('mandalaSvg: com uma só nota a pétala tem largura e a fatia tem área (não degenera)', () => {
  const p = X.perfilGustativo([cs(['Cedro'], [], [], 8), cs(['Cedro'], [], [], 7)], {});
  assert.strictEqual(p.top.length, 1);
  const s = X.mandalaSvg(p, {});
  assert.strictEqual((s.match(/data-act="mandala-nota"/g) || []).length, 1);
  const pet = s.match(/class="pet" transform="[^"]*" d="([^"]+)"/)[1];
  const nums = pet.match(/-?\d+(\.\d+)?/g).map(Number);
  /* M r0 0 C rm -w rn -w r1 0 C rn w rm w r0 0 Z: os controles precisam sair do eixo (w > 0) */
  assert.ok(Math.abs(nums[3]) > 1, 'pétala sem largura: ' + pet);
  const hit = s.match(/class="hit" d="([^"]+)"/)[1];
  const arcos = (hit.match(/A/g) || []).length;
  assert.ok(arcos >= 4, 'a fatia não tem os 2 arcos do anel inteiro (arcos=' + arcos + '): ' + hit);
});
test('mandalaSvg: sel marca a pétala com a classe on', () => {
  const p = X.perfilGustativo(tres(), {}), s = X.mandalaSvg(p, { sel: 'Cacau' });
  const ons = s.match(/<g class="[^"]*\bon\b[^"]*"[^>]*data-act="mandala-nota"[^>]*>/g) || [];
  assert.strictEqual(ons.length, 1);
  assert.ok(ons[0].indexOf('data-v="Cacau"') > 0);
});
test('mandalaSvg: nome com < sai escapado; perfil vazio não quebra', () => {
  const p = { n: 3, top: [{ n: 'A<b>"x', c: 2, fam: 'madeira', avg: 5 }], fams: [{ id: 'madeira', label: 'Madeira', color: '#fff', c: 2, pct: 100 }], tipos: {}, terco: null, nunca: [], insights: [] };
  const s = X.mandalaSvg(p, {});
  assert.ok(s.indexOf('A<b>') < 0 && s.indexOf('A&lt;b&gt;') >= 0, 'sem escape');
  assert.ok(X.mandalaSvg(X.perfilGustativo([], {}), {}).indexOf('<svg') === 0);
});


console.log(`\n${pass} ok, ${fail} falha(s)`);
process.exit(fail ? 1 : 0);
