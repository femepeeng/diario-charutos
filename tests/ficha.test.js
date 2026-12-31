// Testes da ficha do charuto e do "Antes de acender" (2.41.0).
// Uso: node tests/ficha.test.js
// Avalia, num sandbox vm, os blocos @pure:base, guia, curadoria, regua e ficha de index.html.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = tag => [...html.matchAll(new RegExp('\\/\\* @pure:' + tag + ' \\*\\/([\\s\\S]*?)\\/\\* @end:' + tag + ' \\*\\/', 'g'))].map(m => m[1]);
const NOMES = ['CAT_BLEND', 'blendDe', 'fichaDados', 'antesDeAcender', 'CAT_LINES', 'WRAPPERS', 'catalogItems', 'normName'];
const sb = {};
vm.createContext(sb);
vm.runInContext(['base', 'guia', 'curadoria', 'regua', 'ficha'].reduce((a, t) => a.concat(pick(t)), []).join('\n') +
  '\nthis.__x={' + NOMES.map(n => n + ':typeof ' + n + '!=="undefined"?' + n + ':undefined').join(',') + '};', sb);
const X = sb.__x;

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); }
}
const plain = o => JSON.parse(JSON.stringify(o));
const blend = c => { const d = plain(X.fichaDados(c)); return [d.pais, d.capa, d.capote, d.recheio]; };
const MEL = 'Oliva Serie V Melanio Robusto';

console.log('Ficha do charuto e "Antes de acender"');

// ---- dados da ficha ----
test('charuto do catálogo: país, capa, capote e recheio pesquisados, formato pela bitola do item', () => {
  const d = plain(X.fichaDados({ name: MEL }));
  assert.deepStrictEqual([d.pais, d.capa, d.capote, d.recheio], ['Nicarágua', 'Sumatra, cultivada no Equador', 'Nicarágua', 'Nicarágua (Jalapa)']);
  assert.ok(d.p && d.p.ring === 52 && d.fmt === 'Robusto', JSON.stringify(d.p));
  assert.strictEqual(d.capaEstimada, false); assert.strictEqual(d.peloNome, false);
});
test('nome digitado que não é um item, mas tem marca e linha: composição da linha, avisada como "pelo nome"', () => {
  const d = plain(X.fichaDados({ name: 'oliva serie v melanio gordo especial' }));
  assert.deepStrictEqual([d.pais, d.recheio, d.peloNome, d.p], ['Nicarágua', 'Nicarágua (Jalapa)', true, null]);
});
test('o que está no diário vence o catálogo: país, capa, bitola e força', () => {
  const d = plain(X.fichaDados({ name: MEL, origin: 'Nicarágua, Estelí', wrapper: 'maduro', vitola: '6 x 60', strength: 2 }));
  assert.deepStrictEqual([d.pais, d.w, d.capa, d.forca], ['Nicarágua, Estelí', 'maduro', 'Maduro', 2]);
  assert.strictEqual(d.p.ring, 60);
});
test('capa do diário igual à do catálogo fica com o texto detalhado', () => {
  assert.strictEqual(X.fichaDados({ name: MEL, wrapper: 'sumatra' }).capa, 'Sumatra, cultivada no Equador');
});
test('versão que a composição não cobre não herda a da linha', () => {
  const d = plain(X.fichaDados({ name: 'Oliva Serie G Maduro Robusto' }));
  assert.deepStrictEqual([d.capote, d.recheio], ['', '']);
  assert.ok(!/Camar/.test(d.capa), d.capa); assert.strictEqual(d.w, 'maduro'); assert.strictEqual(d.capaEstimada, true);
});
test('cubano do catálogo: Cuba nos três', () => {
  const it = X.catalogItems().filter(i => i.seg === 'c')[0];
  assert.deepStrictEqual(blend({ name: it.name }), ['Cuba', 'Cubana', 'Cuba', 'Cuba']);
});
test('marca cubana com outro país no diário: vale o diário e a composição cubana não aparece', () => {
  const d = plain(X.fichaDados({ name: 'Montecristo White Robusto', origin: 'República Dominicana' }));
  assert.deepStrictEqual([d.pais, d.capote, d.recheio], ['República Dominicana', '', '']);
  assert.ok(!/cuba/i.test(d.capa), d.capa);
});
test('país do diário escrito de outro jeito ainda é o mesmo país', () => {
  assert.strictEqual(X.fichaDados({ name: MEL, origin: 'nicaragua' }).recheio, 'Nicarágua (Jalapa)');
});
test('país que o app não reconhece não esconde a composição; marca cubana exige Cuba no texto', () => {
  const r = (name, origin) => X.fichaDados({ name, origin }).recheio;
  assert.strictEqual(r('Oliva Serie V Melanio Robusto', 'Nica'), 'Nicarágua (Jalapa)');
  assert.ok(r('Alonso Menendez Robusto Escuro', 'Nacional'));
  assert.strictEqual(r('Cohiba Siglo II', 'Cubana'), 'Cuba');
  assert.strictEqual(r('Cohiba Siglo II', 'EUA'), '');
});
test('nome desconhecido, vazio ou nulo: tudo vazio, sem quebrar', () => {
  [{ name: 'Java Express' }, { name: '' }, {}, null].forEach(c => {
    const d = plain(X.fichaDados(c));
    assert.deepStrictEqual([d.pais, d.capa, d.capote, d.recheio, d.fmt, d.p, d.forca], ['', '', '', '', '', null, 0], JSON.stringify(c));
  });
});
test('força: a do diário, depois a do fabricante, depois a do varejo (aproximada)', () => {
  const its = X.catalogItems(), fab = its.find(i => i.strength), var_ = its.find(i => !i.strength && i.forcaVarejo);
  const a = X.fichaDados({ name: fab.name, strength: 0 }), b = X.fichaDados({ name: var_.name });
  assert.deepStrictEqual([a.forca, a.forcaAprox], [fab.strength, false]);
  assert.deepStrictEqual([b.forca, b.forcaAprox], [var_.forcaVarejo, true]);
});

// ---- tabela de composição ----
test('CAT_BLEND: linha existe, textos certos, regra alcançável e com algum dado', () => {
  const its = X.catalogItems();
  Object.keys(X.CAT_BLEND).forEach(lid => {
    assert.ok(X.CAT_LINES[lid], 'linha inexistente: ' + lid);
    const L = X.CAT_LINES[lid], da = its.filter(i => i.line === lid).map(i => i.name).concat(X.CAT_BLEND[lid].map(r => [L[0], L[1], r[0]].join(' '))).map(n => JSON.stringify(X.blendDe(lid, n)));
    X.CAT_BLEND[lid].forEach(r => {
      assert.ok([1, 4, 5].includes(r.length) && r.every(t => typeof t === 'string'), lid + ' ' + JSON.stringify(r));
      assert.ok(r.length === 1 ? r[0] : r.slice(1).some(Boolean), 'regra vazia em ' + lid);
      assert.strictEqual(r[0], X.normName(r[0]), 'palavras sem acento e em minúsculas: ' + lid + ' ' + r[0]);
      assert.ok(!r[0] || da.indexOf(JSON.stringify(r.length === 1 ? null : { capa: r[1], capote: r[2], recheio: r[3], pais: r[4] || '' })) >= 0, 'regra encoberta por outra: ' + lid + ' "' + r[0] + '"');
    });
  });
});
test('CAT_BLEND: sem endereço, preço, loja ou marcação', () => {
  const t = JSON.stringify(X.CAT_BLEND);
  assert.ok(!/https?:|www\.|\.com|\.de\b|R\$|loja|tabacaria|<|>|undefined|null/i.test(t));
});
test('a capa pesquisada não contradiz a capa do catálogo', () => {
  const re = { connecticut: /connecticut|shade/i, camaroes: /camar/i, sumatra: /sumatra|equador/i, matafina: /mata fina/i, cubana: /cubana/i };
  X.catalogItems().forEach(i => {
    const b = X.fichaDados({ name: i.name });
    if (b.capa && re[i.wrapper]) assert.ok(re[i.wrapper].test(b.capa), i.name + ': catálogo ' + i.wrapper + ', ficha ' + b.capa);
  });
});
test('cobertura: a maior parte do catálogo tem recheio', () => {
  const its = X.catalogItems(), com = its.filter(i => X.fichaDados({ name: i.name }).recheio).length;
  assert.ok(com / its.length >= 0.6, com + ' de ' + its.length);
});

// ---- Antes de acender ----
const A = (c, u) => plain(X.antesDeAcender(c, u));
test('o exemplo aprovado, frase por frase', () => {
  assert.deepStrictEqual(A({ name: MEL }, { draw: 'Presa' }), [
    'Corte reto, no máximo 2 a 3 mm.',
    'Ring 52, grosso: gire mais tempo até o pé acender por igual.',
    'Encorpado (4 de 5): coma antes e vá devagar.',
    'Na sua última vez: tiragem presa. Confira antes de acender.']);
});
test('figurado pede corte diagonal', () => {
  assert.strictEqual(A({ name: 'Qualquer Torpedo' })[0], 'Corte diagonal suave, só na ponta.');
});
test('bitola fina, média, grossa e desconhecida', () => {
  const r = v => A({ name: 'X', vitola: v })[1];
  assert.strictEqual(r('5 x 42'), 'Ring 42, fino: esquenta rápido. Acenda sem pressa e espace as baforadas.');
  assert.strictEqual(r('5 x 50'), 'Ring 50, médio: gire até a borda acender por igual.');
  assert.strictEqual(r('6 x 60'), 'Ring 60, grosso: gire mais tempo até o pé acender por igual.');
  assert.strictEqual(r(''), 'Gire com a chama perto, sem encostar, até o pé acender por igual.');
});
test('folha cultivada em Connecticut não é a folha Connecticut', () => {
  const d = X.fichaDados({ name: 'Drew Estate Liga Privada 10 Selección de Mercado Toro' });
  assert.strictEqual(d.capa, 'Criollo, cultivada em Connecticut (EUA)');
  assert.strictEqual(d.w, '');
  assert.ok(!X.antesDeAcender({ name: 'Drew Estate Liga Privada 10 Selección de Mercado Toro' }).join(' ').includes('fina: mantenha'));
});
test('charuto maduro no catálogo nunca vira folha fina (a Broadleaf é de Connecticut, mas é grossa)', () => {
  const ruins = X.catalogItems().filter(i => i.wrapper === 'maduro' && ['connecticut', 'camaroes'].includes(X.fichaDados({ name: i.name }).w)).map(i => i.name);
  assert.strictEqual(ruins.join('; '), '');
});
test('capa fina ganha a linha dela; as outras não', () => {
  assert.ok(A({ name: 'X', wrapper: 'connecticut' }).indexOf('Capa Connecticut, fina: mantenha a chama afastada para não queimar a folha.') >= 0);
  assert.ok(A({ name: 'X', wrapper: 'camaroes' }).indexOf('Capa Camarões, fina: mantenha a chama afastada para não queimar a folha.') >= 0);
  assert.ok(!A({ name: 'X', wrapper: 'maduro' }).some(t => /^Capa/.test(t)));
});
test('força: suave, média ou desconhecida, encorpada e aproximada', () => {
  const f = n => A({ name: 'X', strength: n }).filter(t => /de 5/.test(t));
  assert.deepStrictEqual(f(1), ['Suave (1 de 5): bom para treinar o retrohale, com pouca fumaça e devagar.']);
  assert.deepStrictEqual(f(3), []); assert.deepStrictEqual(f(0), []);
  assert.deepStrictEqual(f(5), ['Encorpado (5 de 5): coma antes e vá devagar.']);
  const v = X.catalogItems().find(i => !i.strength && i.forcaVarejo >= 4);
  assert.ok(A({ name: v.name }).some(t => t.indexOf('Encorpado (' + v.forcaVarejo + ' de 5, aproximado): ') === 0));
});
test('última vez: cada problema com o seu conselho, e o mal-estar vem primeiro', () => {
  const u = o => A({ name: 'X' }, o).filter(t => /última vez/.test(t));
  assert.deepStrictEqual(u({ draw: 'Solta' }), ['Na sua última vez: tiragem solta. Espace mais as baforadas.']);
  assert.deepStrictEqual(u({ burn: 'Torta' }), ['Na sua última vez: queima torta. Acenda a borda inteira por igual.']);
  assert.deepStrictEqual(u({ burn: 'Tunelou' }), ['Na sua última vez: a queima tunelou. Acenda a borda inteira por igual.']);
  assert.deepStrictEqual(u({ feel: 'Leve tontura', draw: 'Presa' }), ['Na sua última vez: leve tontura e tiragem presa. Coma antes e vá mais devagar.']);
  assert.deepStrictEqual(u({ feel: 'Mal-estar', draw: 'Presa', burn: 'Torta' }), ['Na sua última vez: mal-estar, tiragem presa e queima torta. Coma antes e vá mais devagar.']);
  assert.deepStrictEqual(u({ draw: 'Ideal', burn: 'Uniforme', feel: 'Bem' }), []);
  assert.deepStrictEqual(u(null), []); assert.deepStrictEqual(u({}), []);
});
test('nenhuma frase ensina a tragar', () => {
  const t = X.catalogItems().map(i => A({ name: i.name }, { draw: 'Presa' }).join(' ')).join(' ');
  assert.ok(!/trag(ar|ue)|inal(ar|e)|pulm/i.test(t));
});

console.log('\n' + pass + ' passaram, ' + fail + ' falharam');
process.exit(fail ? 1 : 0);
