// Testes do bloco @pure:listas (2.42.0): a cesta, os desejos e os pedidos enviados em todos os aparelhos.
// Uso: node tests/listas.test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = tag => [...html.matchAll(new RegExp('\\/\\* @pure:' + tag + ' \\*\\/([\\s\\S]*?)\\/\\* @end:' + tag + ' \\*\\/', 'g'))].map(m => m[1]).join('\n');
const X = { console }; vm.createContext(X);
vm.runInContext(['base', 'guia', 'curadoria', 'listas'].map(pick).join('\n'), X);
let ok = 0, falhas = 0;
function t(nome, f) { try { f(); ok++; console.log('ok', nome); } catch (e) { falhas++; console.log('FALHA', nome, '-', e.message); } }
const J = o => JSON.parse(JSON.stringify(o)), igual = (a, b) => assert.deepStrictEqual(J(a), J(b));
const it = (nome, em, mais) => Object.assign({ nome, bitola: '', loja: '', em: em || '2026-12-01T00:00:00.000Z' }, mais);
const L = (cesta, desejo, pedido) => ({ cesta: cesta || [], desejo: desejo || [], pedido: pedido || [] });
const nomes = l => J(l).map(x => x.nome || x.id).join('|');

/* Aparelho e nuvem de mentira: a nuvem devolve o JSON com as chaves em outra ordem, como o jsonb. */
const vira = v => Array.isArray(v) ? v.map(vira) : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? 1 : -1)).reduce((o, k) => (o[k] = vira(v[k]), o), {}) : v;
function nuvem() { const m = {}; return { m, rows: () => Object.values(m).map(vira), poe: r => { r = J(r); m[r.list + '|' + r.item_key] = r; } }; }
function aparelho() {
  const a = { reg: {}, l: L(), envios: 0,
    muda(l, agora) { a.l = l; a.reg = X.listasMarca(a.reg, l, agora); },
    sync(n) { const rows = n.rows(), j = X.listasJunta(a.reg, rows); a.reg = j.reg; if (j.mudou) a.l = J(X.listasDe(a.reg));
      const s = X.listasSobe(a.reg, rows); a.envios = s.length; s.forEach(id => n.poe(X.listaLinha(id, a.reg[id], 'dono'))); return j.mudou; } };
  return a;
}

t('texto do item não depende da ordem das chaves', () => {
  assert.strictEqual(X.listaTxt({ b: 1, a: { d: [{ y: 1, x: 2 }], c: null } }), X.listaTxt({ a: { c: null, d: [{ x: 2, y: 1 }] }, b: 1 }));
  assert.notStrictEqual(X.listaTxt({ a: [1, 2] }), X.listaTxt({ a: [2, 1] }));
});
t('ler: ausente, lixo e entradas inválidas', () => {
  for (const r of [null, '', 'xx', '[]', '3', '{"a":1}', '{"cesta|x":{"s":1,"at":2}}', '{"cesta|x":{"s":"{}"}}', '{"outra|x":{"s":"{}","at":2}}']) igual(X.listasLe(r), {});
  igual(X.listasLe('{"cesta|x":{"s":"{}","at":2},"pedido|y":{"s":null,"at":3}}'), { 'cesta|x': { s: '{}', at: 2 }, 'pedido|y': { s: null, at: 3 } });
});
t('marcar: novo, igual, mudado e tirado', () => {
  let r = X.listasMarca({}, L([it('Cohiba')]), 100); assert.strictEqual(r['cesta|cohiba'].at, 100);
  let r2 = X.listasMarca(r, L([it('Cohiba')]), 200); assert.strictEqual(r2['cesta|cohiba'].at, 100);
  r2 = X.listasMarca(r2, L([it('Cohiba', '', { loja: 'C2Go' })]), 300); assert.strictEqual(r2['cesta|cohiba'].at, 300);
  r2 = X.listasMarca(r2, L(), 400); igual(r2['cesta|cohiba'], { s: null, at: 400 });
  igual(X.listasMarca(r2, L(), 500), r2);
  assert.strictEqual(r['cesta|cohiba'].at, 100, 'não altera o registro recebido');
});
t('marcar: relógio atrasado ainda vale sobre a mudança anterior do item', () => {
  let r = X.listasMarca({}, L([it('A')]), 1000); r = X.listasMarca(r, L(), 500); igual(r['cesta|a'], { s: null, at: 1001 });
});
t('marcar: na primeira vez vale a data do item; sem data, o começo dos tempos', () => {
  const r = X.listasMarca({}, L([it('A'), it('B', 'xx')]), 9e15, true);
  assert.strictEqual(r['cesta|a'].at, Date.parse('2026-12-01T00:00:00.000Z')); assert.strictEqual(r['cesta|b'].at, 1);
});
t('mesmo nome na cesta e nos desejos são itens separados; pedido usa o id', () => {
  const r = X.listasMarca({}, L([it('A')], [it('A')], [{ id: 'p1', em: '', itens: [] }]), 1);
  igual(Object.keys(r).sort(), ['cesta|a', 'desejo|a', 'pedido|p1']);
});
t('pôr no celular aparece no computador, e nada fica indo e voltando', () => {
  const n = nuvem(), c = aparelho(), p = aparelho();
  c.muda(L([it('Cohiba'), it('Bolívar', '2026-12-02T00:00:00.000Z')], [it('Fuente')], [{ id: 'p1', em: '2026-12-03', itens: [{ name: 'X', veio: false }], texto: 'oi' }]), 100);
  c.sync(n); assert.strictEqual(p.sync(n), true);
  assert.strictEqual(nomes(p.l.cesta), 'Cohiba|Bolívar'); assert.strictEqual(nomes(p.l.desejo), 'Fuente'); assert.strictEqual(nomes(p.l.pedido), 'p1');
  for (const a of [c, p, c, p]) { assert.strictEqual(a.sync(n), false); assert.strictEqual(a.envios, 0); a.muda(a.l, 999); }
});
t('tirar no computador some no celular e não volta', () => {
  const n = nuvem(), c = aparelho(), p = aparelho();
  c.muda(L([it('A'), it('B')]), 100); c.sync(n); p.sync(n);
  p.muda(L([it('B')]), 200); p.sync(n); c.sync(n); assert.strictEqual(nomes(c.l.cesta), 'B');
  c.sync(n); p.sync(n); assert.strictEqual(nomes(p.l.cesta), 'B');
});
t('os dois mudam o mesmo item sem internet: vence o mais recente nos dois', () => {
  const n = nuvem(), c = aparelho(), p = aparelho(); c.muda(L([it('A')]), 100); c.sync(n); p.sync(n);
  c.muda(L([it('A', '', { loja: 'C2Go' })]), 300); p.muda(L(), 200);
  p.sync(n); c.sync(n); p.sync(n);
  assert.strictEqual(c.l.cesta[0].loja, 'C2Go'); assert.strictEqual(p.l.cesta[0].loja, 'C2Go');
});
t('gravação antiga que passou por cima da nova na nuvem é corrigida', () => {
  const n = nuvem(), c = aparelho(); c.muda(L([it('A', '', { loja: 'C2Go' })]), 300); c.sync(n);
  n.poe(X.listaLinha('cesta|a', { s: X.listaTxt(it('A')), at: 200 }, 'dono'));
  c.sync(n); assert.strictEqual(c.envios, 1); assert.strictEqual(n.m['cesta|a'].data.loja, 'C2Go');
});
t('aparelho novo, vazio, recebe tudo e não apaga nada', () => {
  const n = nuvem(), c = aparelho(), novo = aparelho(); c.muda(L([it('A')], [it('B')]), 100); c.sync(n);
  novo.muda(L(), 900); novo.sync(n);
  assert.strictEqual(nomes(novo.l.cesta) + nomes(novo.l.desejo), 'AB'); c.sync(n); assert.strictEqual(nomes(c.l.cesta), 'A');
});
t('primeira vez com listas diferentes nos dois: soma sem repetir', () => {
  const n = nuvem(), c = aparelho(), p = aparelho();
  c.l = L([], [it('A'), it('B')]); c.reg = X.listasMarca({}, c.l, 1, true); p.l = L([], [it('b '), it('C')]); p.reg = X.listasMarca({}, p.l, 1, true);
  c.sync(n); p.sync(n); c.sync(n);
  assert.strictEqual(nomes(c.l.desejo).toLowerCase().replace(/ /g, '').split('|').sort().join(''), 'abc'); assert.strictEqual(c.l.desejo.length, p.l.desejo.length);
});
t('importar um backup ganha do que foi apagado antes', () => {
  const n = nuvem(), c = aparelho(); c.muda(L([it('A')]), 100); c.sync(n); c.muda(L(), 200); c.sync(n);
  c.muda(L([it('A')]), 300); c.sync(n); assert.ok(n.m['cesta|a'].data); assert.strictEqual(nomes(c.l.cesta), 'A');
});
t('tirado que nunca subiu não vai para a nuvem; nuvem apagada recebe de novo o que existe', () => {
  const n = nuvem(), c = aparelho(); c.muda(L([it('A'), it('B')]), 1); c.muda(L([it('B')]), 2); c.sync(n); igual(Object.keys(n.m), ['cesta|b']);
  delete n.m['cesta|b']; c.sync(n); igual(Object.keys(n.m), ['cesta|b']);
});
t('linhas estranhas da nuvem são ignoradas', () => {
  const j = X.listasJunta({}, [null, { list: 'outra', item_key: 'x', data: {}, client_updated_at: 1 }, { list: 'cesta', item_key: '', data: {}, client_updated_at: 1 }, { list: 'cesta', item_key: 'a', data: 'texto', client_updated_at: 1 }, { list: 'cesta', item_key: 'a', data: {}, client_updated_at: 'x' }]);
  igual(j, { reg: {}, mudou: false });
});
t('a linha da nuvem leva dono, lista, chave, item e hora, e nada mais', () => {
  igual(X.listaLinha('pedido|a|b', { s: '{"id":"a|b"}', at: 7 }, 'u'), { owner_id: 'u', list: 'pedido', item_key: 'a|b', data: { id: 'a|b' }, client_updated_at: 7 });
  assert.strictEqual(X.listaLinha('cesta|a', { s: null, at: 7 }, 'u').data, null);
});
t('as listas saem na ordem em que os itens entraram', () => {
  const r = X.listasMarca({}, L([it('Z', '2026-12-03'), it('A', '2026-12-05'), it('M', '2026-12-01')]), 1);
  assert.strictEqual(nomes(X.listasDe(r).cesta), 'M|Z|A');
});
console.log('\n' + ok + ' ok, ' + falhas + ' falha(s)');
process.exit(falhas ? 1 : 0);
