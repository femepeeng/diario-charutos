// Testes das funções puras do Guia de bolso.
// Uso: node tests/guia.test.js
// Avalia, num sandbox vm, os trechos de index.html entre /* @pure:guia */ e /* @end:guia */.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const blocks = [...html.matchAll(/\/\* @pure:guia \*\/([\s\S]*?)\/\* @end:guia \*\//g)].map(m => m[1]);
const sb = {};
vm.createContext(sb);
vm.runInContext(blocks.join('\n') + '\nthis.__x={TRILHAS:typeof TRILHAS!=="undefined"?TRILHAS:undefined,trilhaProgresso:typeof trilhaProgresso!=="undefined"?trilhaProgresso:undefined,aprenderProximo:typeof aprenderProximo!=="undefined"?aprenderProximo:undefined,guiaChave:typeof guiaChave!=="undefined"?guiaChave:undefined,GUIDE:typeof GUIDE!=="undefined"?GUIDE:undefined,GUIDE_ILLS:typeof GUIDE_ILLS!=="undefined"?GUIDE_ILLS:undefined,TERROIR:typeof TERROIR!=="undefined"?TERROIR:undefined,GUIDE_TOOL:typeof GUIDE_TOOL!=="undefined"?GUIDE_TOOL:undefined,guideOfDay:typeof guideOfDay!=="undefined"?guideOfDay:undefined,humidorStatus:typeof humidorStatus!=="undefined"?humidorStatus:undefined,cutTipOf:typeof cutTipOf!=="undefined"?cutTipOf:undefined,VITOLAS_CORTE:typeof VITOLAS_CORTE!=="undefined"?VITOLAS_CORTE:undefined,guiaChave:typeof guiaChave!=="undefined"?guiaChave:undefined,guiaLidosValidos:typeof guiaLidosValidos!=="undefined"?guiaLidosValidos:undefined,CORTES:typeof CORTES!=="undefined"?CORTES:undefined,corteLabel:typeof corteLabel!=="undefined"?corteLabel:undefined,corteSugerido:typeof corteSugerido!=="undefined"?corteSugerido:undefined,corteNotas:typeof corteNotas!=="undefined"?corteNotas:undefined};', sb);
const X = sb.__x;

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); }
}

console.log('Guia de bolso: funções puras');

// ---- Tarefa 1 ----
const REGRAS = [
  'Conservação', '65–70% de umidade · 16–18 °C',
  'Viagem e praia', 'Hermético, longe do sol e de perfumes',
  'Corte', 'Reto de 2 a 3 mm nos parejos, diagonal nos figurados',
  'Acendimento', 'Chama limpa, toste sem encostar',
  'Ritmo e cinza', 'Uma baforada a cada 30 a 60 segundos',
  'Paladar', 'O retrohale revela as notas; charuto não se traga',
  'Quando parar', 'Quando o prazer acaba',
  // 2.16.0: tópicos novos, do mesmo livro
  'Envelhecimento', 'O tempo transforma, não garante',
  'Umidor e climatização', 'Estabilidade antes de tudo',
  'Tiragem travada', 'Abra caminho sem forçar',
  'Regiões produtoras', 'Cada terra, um perfil',
  'Degustação passo a passo', 'Veja, cheire, prove, compare',
  'Ritual e atenção plena', 'Sem pressa, sem distração'
];
test('GUIDE tem 13 tópicos com [titulo, html, regra] e as regras da especificação', () => {
  assert.ok(Array.isArray(X.GUIDE), 'GUIDE não encontrado no bloco @pure:guia');
  assert.strictEqual(X.GUIDE.length, 13);
  for (let i = 0; i < 13; i++) {
    assert.strictEqual(X.GUIDE[i][0], REGRAS[i * 2]);
    assert.ok(/<p>/.test(X.GUIDE[i][1]), 'html do tópico ' + i);
    assert.strictEqual(X.GUIDE[i][2], REGRAS[i * 2 + 1]);
  }
});
test('GUIDE_ILLS tem 13 ilustrações SVG decorativas, uma por tópico', () => {
  assert.ok(Array.isArray(X.GUIDE_ILLS), 'GUIDE_ILLS não encontrado no bloco @pure:guia');
  assert.strictEqual(X.GUIDE_ILLS.length, 13);
  X.GUIDE_ILLS.forEach((s, i) => {
    assert.ok(/^<svg [^>]*class="ill"/.test(s), 'classe ill na ilustração ' + i);
    assert.ok(/^<svg [^>]*viewBox="0 0 64 64"/.test(s), 'viewBox 64 na ilustração ' + i);
    assert.ok(/^<svg [^>]*aria-hidden="true"/.test(s), 'aria-hidden na ilustração ' + i);
    assert.ok(/class="s"/.test(s) && /<\/svg>$/.test(s), 'traço e fechamento na ilustração ' + i);
  });
  assert.strictEqual(new Set(X.GUIDE_ILLS).size, 13, 'as 13 ilustrações são diferentes');
});
test('o detalhe de cada tópico tem conteúdo de verdade (2.16.0): pelo menos 3 parágrafos ou itens', () => {
  X.GUIDE.forEach(g => assert.ok((g[1].match(/<(p|li)>/g) || []).length >= 3, g[0] + ' tem pouco conteúdo'));
});
test('Regiões produtoras traz as 6 origens, com o mesmo texto da ficha do Acervo (TERROIR)', () => {
  assert.ok(Array.isArray(X.TERROIR) && X.TERROIR.length === 6, 'TERROIR fora do bloco @pure:guia');
  const g = X.GUIDE.find(t => t[0] === 'Regiões produtoras');
  assert.ok(g, 'sem o tópico Regiões produtoras');
  const plano = g[1].replace(/<[^>]+>/g, '');
  X.TERROIR.forEach(t => assert.ok(plano.indexOf(t.t) >= 0, 'falta: ' + t.t));
});
test('nada no guia ensina a tragar, nem cita preço ou link', () => {
  X.GUIDE.forEach(g => {
    const t = (g[0] + ' ' + g[1] + ' ' + g[2]).replace(/<[^>]+>/g, ' ');
    assert.ok(!/pulm|trague|tragada|inspire a fumaça|inale/i.test(t), g[0] + ': fala em levar a fumaça para dentro');
    assert.ok(!/R\$|https?:\/\/|www\./i.test(t), g[0] + ': preço ou link');
  });
});
test('GUIDE_TOOL liga Conservação, Corte e Ritmo às ferramentas', () => {
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.GUIDE_TOOL)), { 0: 'umidor', 2: 'corte', 4: 'ritmo' });
});
test('guideOfDay usa o dia do ano mod 13 (o número de tópicos)', () => {
  assert.strictEqual(typeof X.guideOfDay, 'function', 'guideOfDay não encontrado');
  assert.strictEqual(X.guideOfDay(new Date(2026, 0, 1)), 1);
  assert.strictEqual(X.guideOfDay(new Date(2026, 0, 13)), 0);
  assert.strictEqual(X.guideOfDay(new Date(2026, 11, 31)), 365 % 13);
});

// ---- Tarefa 2 ----
test('humidorStatus: faixa ideal (65–70% e 16–18 °C)', () => {
  assert.strictEqual(typeof X.humidorStatus, 'function', 'humidorStatus não encontrado');
  assert.strictEqual(X.humidorStatus('67', '17').nivel, 'ideal');
  assert.strictEqual(X.humidorStatus(65, 16).nivel, 'ideal');
  assert.strictEqual(X.humidorStatus('70', '18').nivel, 'ideal');
});
test('humidorStatus aceita vírgula decimal', () => {
  assert.strictEqual(X.humidorStatus('67,5', '16,5').nivel, 'ideal');
});
test('humidorStatus: umidade alta é atenção e cita mofo', () => {
  const r = X.humidorStatus('80', '17');
  assert.strictEqual(r.nivel, 'atencao'); assert.ok(/mofo/.test(r.texto), r.texto);
});
test('humidorStatus: entre 70% e 75% é a faixa de reidratação; acima de 75%, risco de mofo', () => {
  const r = X.humidorStatus('72', '17');
  assert.strictEqual(r.nivel, 'atencao'); assert.ok(/reidrata/.test(r.texto) && /65–70%/.test(r.texto) && !/mofo/.test(r.texto), r.texto);
  const m = X.humidorStatus('78', '17');
  assert.strictEqual(m.nivel, 'atencao'); assert.ok(/mofo/.test(m.texto), m.texto);
});
test('humidorStatus: umidade baixa é atenção e cita ressecamento', () => {
  const r = X.humidorStatus('60', '17');
  assert.strictEqual(r.nivel, 'atencao'); assert.ok(/resseca/.test(r.texto), r.texto);
});
test('humidorStatus: temperatura fora de 16–18 °C (abaixo de 24) é atenção e lembra a faixa', () => {
  const r = X.humidorStatus('67', '21');
  assert.strictEqual(r.nivel, 'atencao'); assert.ok(/16.*18/.test(r.texto), r.texto);
});
test('humidorStatus: 24 °C ou mais é risco e cita o besouro', () => {
  assert.strictEqual(X.humidorStatus('67', '24').nivel, 'risco');
  const r = X.humidorStatus('67', '25');
  assert.strictEqual(r.nivel, 'risco'); assert.ok(/besouro/.test(r.texto), r.texto);
});
test('humidorStatus: campo vazio pede os dois valores', () => {
  assert.strictEqual(X.humidorStatus('', '17').nivel, 'vazio');
  assert.strictEqual(X.humidorStatus('67', '  ').nivel, 'vazio');
});
test('humidorStatus: valor absurdo ou não numérico é inválido', () => {
  assert.strictEqual(X.humidorStatus('150', '17').nivel, 'invalido');
  assert.strictEqual(X.humidorStatus('67', '-15').nivel, 'invalido');
  assert.strictEqual(X.humidorStatus('abc', '17').nivel, 'invalido');
  assert.ok(X.humidorStatus('150', '17').texto.length > 0);
});
test('VITOLAS_CORTE lista as 10 vitolas da especificação', () => {
  assert.deepStrictEqual(Array.from(X.VITOLAS_CORTE || []), ['Petit Corona', 'Corona', 'Robusto', 'Toro', 'Churchill', 'Lancero', 'Torpedo', 'Pirâmide', 'Belicoso', 'Perfecto']);
});
test('cutTipOf: figurados diagonal, parejos reto', () => {
  assert.strictEqual(typeof X.cutTipOf, 'function', 'cutTipOf fora do bloco @pure:guia');
  ['Torpedo', 'Pirâmide', 'Belicoso', 'Perfecto'].forEach(v => assert.ok(/diagonal/.test(X.cutTipOf({ vitola: v })), v));
  ['Petit Corona', 'Corona', 'Robusto', 'Toro', 'Churchill', 'Lancero'].forEach(v => assert.ok(/corte reto/.test(X.cutTipOf({ vitola: v })), v));
});

// ---- 2.20.0: selo de lido ----
test('guiaChave: minúsculas, sem acento, hífen', () => {
  assert.strictEqual(X.guiaChave('Conservação'), 'conservacao');
  assert.strictEqual(X.guiaChave('Umidor e climatização'), 'umidor-e-climatizacao');
  assert.strictEqual(X.guiaChave('Ritmo e cinza'), 'ritmo-e-cinza');
});
test('guiaChave: os 13 tópicos têm chaves distintas', () => {
  const ks = X.GUIDE.map(g => X.guiaChave(g[0]));
  assert.strictEqual(new Set(ks).size, X.GUIDE.length);
});
test('guiaLidosValidos: ignora chave inexistente, repetida e não texto', () => {
  assert.deepStrictEqual(Array.from(X.guiaLidosValidos(['corte', 'inexistente', 'corte', 7, 'paladar'])), ['corte', 'paladar']);
});
test('guiaLidosValidos: entrada que não é lista vira vazia', () => {
  assert.deepStrictEqual(Array.from(X.guiaLidosValidos(null)), []);
  assert.deepStrictEqual(Array.from(X.guiaLidosValidos('corte')), []);
  assert.deepStrictEqual(Array.from(X.guiaLidosValidos({})), []);
});

// ---- 2.21.0: tipo de corte ----
test('CORTES: as 5 opções, na ordem', () => {
  assert.deepStrictEqual(Array.from(X.CORTES || []), ['Reto', 'Diagonal', 'Em V', 'Furador', 'Outro']);
});
test('corteSugerido: figurado Diagonal, parejo Reto, sem dados vazio', () => {
  assert.strictEqual(typeof X.corteSugerido, 'function', 'corteSugerido fora do bloco @pure:guia');
  assert.strictEqual(X.corteSugerido({ name: 'Partagás Serie P Nº 2', vitola: '156 x 52' }), 'Diagonal');
  assert.strictEqual(X.corteSugerido({ name: 'Robusto', vitola: '124 x 50' }), 'Reto');
  assert.strictEqual(X.corteSugerido({}), '');
  assert.strictEqual(X.corteSugerido(null), '');
  assert.strictEqual(X.corteSugerido({ name: '  ', vitola: '' }), '');
});
test('corteLabel: Furador (punch); vazio continua vazio; Reto (guilhotina); os outros iguais', () => {
  assert.strictEqual(typeof X.corteLabel, 'function', 'corteLabel fora do bloco @pure:guia');
  assert.strictEqual(X.corteLabel('Furador'), 'Furador (punch)');
  assert.strictEqual(X.corteLabel(''), '');
  assert.strictEqual(X.corteLabel('Em V'), 'Em V');
  assert.strictEqual(X.corteLabel('Reto'), 'Reto (guilhotina)');
});

test('corteNotas: nota média por corte, só cortes com 2+ sessões com nota, e só se houver 2+ cortes assim', () => {
  assert.strictEqual(typeof X.corteNotas, 'function', 'corteNotas fora do bloco @pure:guia');
  const S = (cut, r) => ({ cut, rating: r });
  const r = X.corteNotas([S('Reto', 8), S('Reto', 9), S('Diagonal', 7), S('Diagonal', 8), S('Em V', 10), S('', 9), S(undefined, 3)]);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r)), [{ v: 'Reto', avg: 8.5, n: 2 }, { v: 'Diagonal', avg: 7.5, n: 2 }]);
  assert.deepStrictEqual(Array.from(X.corteNotas([S('Reto', 8), S('Reto', 9), S('Diagonal', 7)])), [], 'um corte só com 2 sessões não basta');
  assert.deepStrictEqual(Array.from(X.corteNotas([S('Reto', 8), S('Reto', 9)])), []);
  assert.deepStrictEqual(Array.from(X.corteNotas([])), []);
});

test('TRILHAS: 3 trilhas com os 21 conteúdos, cada um uma vez (2.34.0)', () => {
  assert.ok(Array.isArray(X.TRILHAS), 'TRILHAS fora do bloco @pure:guia');
  const licIds = [...html.slice(html.indexOf('var LESSONS=['), html.indexOf('var GUIDE=[')).matchAll(/^  \['([a-z]+)','/gm)].map(m => m[1]);
  assert.strictEqual(licIds.length, 8);
  assert.strictEqual(X.TRILHAS.map(t => t.nome).join('|'), 'Conhecer o charuto|A degustação|Guardar e cuidar');
  const itens = X.TRILHAS.reduce((a, t) => a.concat(t.itens), []);
  assert.strictEqual(itens.length, 21);
  const chaves = itens.map(i => i[0] + ':' + i[1]);
  assert.strictEqual(new Set(chaves).size, 21, 'sem repetidos');
  const titulos = X.GUIDE.map(g => g[0]);
  itens.forEach(i => assert.ok(i[0] === 'guia' ? titulos.indexOf(i[1]) >= 0 : licIds.indexOf(i[1]) >= 0, 'não existe: ' + i));
  assert.strictEqual(itens.filter(i => i[0] === 'guia').length, 13);
});

test('trilhaProgresso e aprenderProximo contam pelos selos de hoje', () => {
  const t0 = X.TRILHAS[0], gl = [X.guiaChave('Regiões produtoras')], ll = ['anatomia', 'campo'];
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.trilhaProgresso(t0, gl, ll))), { lidos: 3, total: 7 });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.trilhaProgresso(X.TRILHAS[2], [], []))), { lidos: 0, total: 5 });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.aprenderProximo([], []))), { t: 0, i: 0 }, 'nada lido: primeiro da primeira');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.aprenderProximo(gl, ll))), { t: 0, i: 2 }, 'a trilha com mais lidos, primeiro que falta');
  const g2 = [X.guiaChave('Corte'), X.guiaChave('Acendimento'), X.guiaChave('Ritmo e cinza'), X.guiaChave('Degustação passo a passo')];
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.aprenderProximo(g2, ll))), { t: 1, i: 4 });
  const tudo = X.TRILHAS.reduce((a, t) => a.concat(t.itens), []);
  assert.strictEqual(X.aprenderProximo(tudo.filter(i => i[0] === 'guia').map(i => X.guiaChave(i[1])), tudo.filter(i => i[0] === 'licao').map(i => i[1])), null, 'tudo lido');
});

console.log(`\n${pass} ok, ${fail} falha(s)`);
process.exit(fail ? 1 : 0);
