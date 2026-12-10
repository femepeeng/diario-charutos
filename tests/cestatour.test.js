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

console.log(ok + ' ok, ' + falhas + ' falhas');
if (falhas) process.exit(1);
