// Testes das funções puras do Catálogo de estudo (2.19.0): hoje, a leitura da "Escala de Força" de varejo.
// Uso: node tests/catalogo.test.js
// Avalia, num sandbox vm, os blocos @pure:base, @pure:curadoria e @pure:catalogo de index.html.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = tag => [...html.matchAll(new RegExp('\\/\\* @pure:' + tag + ' \\*\\/([\\s\\S]*?)\\/\\* @end:' + tag + ' \\*\\/', 'g'))].map(m => m[1]);
const NOMES = ['escalaVarejo'];
const sb = {};
vm.createContext(sb);
vm.runInContext(pick('base').concat(pick('curadoria'), pick('catalogo')).join('\n') + '\nthis.__x={' + NOMES.map(n => n + ':typeof ' + n + '!=="undefined"?' + n + ':undefined').join(',') + '};', sb);
const X = sb.__x;

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); }
}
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

test('bloco catalogo sem caracteres combinantes crus (o regex de acento usa escapes)', () => {
  const combinante = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']');
  assert.ok(!combinante.test(pick('catalogo').join('')), 'há caractere combinante cru no bloco @pure:catalogo');
  need('escalaVarejo');
  assert.strictEqual(X.escalaVarejo('Médio a Forte'), 4, 'texto já decomposto (e + acento solto) tem de valer');
});

console.log(`\n${pass} ok, ${fail} falha(s)`);
process.exit(fail ? 1 : 0);
