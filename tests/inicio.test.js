// Testes das funções puras da nova Início (2.13.0): lista da folha "Iniciar sessão", progresso do nível e textos do herói.
// Uso: node tests/inicio.test.js
// Avalia, num sandbox vm, os blocos @pure:base, @pure:sabores (normSabor), @pure:inicio e @pure:novidades de index.html.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = tag => [...html.matchAll(new RegExp('\\/\\* @pure:' + tag + ' \\*\\/([\\s\\S]*?)\\/\\* @end:' + tag + ' \\*\\/', 'g'))].map(m => m[1]);
const NOMES = ['inicioMeta', 'nivelProgresso', 'quandoTexto', 'ultimaSessaoTexto', 'relogioTexto', 'resumoDiario', 'recebidosLinhas', 'haMin', 'vivosOrdem', 'temaEfetivo', 'temaBtnHtml', 'abaDe', 'hojeCartoes', 'APP_VERSION', 'NOVIDADES', 'novidadesPendentes'];
const sb = {};
vm.createContext(sb);
vm.runInContext(pick('base').concat(pick('sabores'), pick('inicio'), pick('novidades')).join('\n') + '\nthis.__x={' + NOMES.map(n => n + ':typeof ' + n + '!=="undefined"?' + n + ':undefined').join(',') + '};', sb);
const X = sb.__x;
const plain = v => JSON.parse(JSON.stringify(v));

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + e.message); }
}

console.log('Nova Início: funções puras');

const A = { id: 'a', name: 'Partagás D4', status: 'estoque', order: 2, origin: 'Cuba', strength: 4, vitola: '124 x 50' };
const B = { id: 'b', name: 'Bolívar', status: 'cesta', order: 1, strength: 4, vitola: '124 x 50' };
const C = { id: 'c', name: 'Cohiba', status: 'estoque,cesta', order: 3 };
const D = { id: 'd', name: 'Davidoff', status: '', order: 4 };
const AGORA = new Date(2026, 10, 28, 12, 0).getTime();
const dia = n => new Date(2026, 10, 28 - n, 12, 0).toISOString();

test('inicioMeta: origem, força e bitola, só o que existe', () => {
  assert.strictEqual(X.inicioMeta(A), 'Cuba · força 4/5 · 124 x 50');
  assert.strictEqual(X.inicioMeta(B), 'força 4/5 · 124 x 50');
  assert.strictEqual(X.inicioMeta({}), '');
});
test('nivelProgresso: barra, faltam N e nível máximo', () => {
  const p = plain(X.nivelProgresso({ xp: 28, name: 'Iniciante', floor: 0, next: [40, 'Apreciador'] }));
  assert.strictEqual(p.pct, 70); assert.strictEqual(p.faltam, 12); assert.strictEqual(p.proximo, 'Apreciador'); assert.strictEqual(p.max, false);
  const m = plain(X.nivelProgresso({ xp: 500, name: 'Mestre', floor: 450, next: null }));
  assert.strictEqual(m.max, true); assert.strictEqual(m.pct, 100); assert.strictEqual(m.faltam, 0);
});
test('quandoTexto: hoje, ontem, há N dias e data', () => {
  assert.strictEqual(X.quandoTexto(dia(0), AGORA), 'hoje');
  assert.strictEqual(X.quandoTexto(dia(1), AGORA), 'ontem');
  assert.strictEqual(X.quandoTexto(dia(3), AGORA), 'há 3 dias');
  assert.strictEqual(X.quandoTexto(dia(40), AGORA), 'em 19/10');
  assert.strictEqual(X.quandoTexto('x', AGORA), '');
});
test('ultimaSessaoTexto: a concluída mais recente, nota com vírgula', () => {
  const ss = [
    { cigarName: 'Antiga', status: 'concluida', rating: 9, endedAt: dia(10) },
    { cigarName: 'Oliva V Melanio', status: 'concluida', rating: 7.5, endedAt: dia(3) },
    { cigarName: 'Aberta', status: 'aberta', createdAt: dia(0) }];
  assert.strictEqual(X.ultimaSessaoTexto(ss, AGORA), 'Última sessão: Oliva V Melanio · nota 7,5 · há 3 dias');
  assert.strictEqual(X.ultimaSessaoTexto([{ cigarName: 'Sem nota', status: 'concluida', rating: null, endedAt: dia(1) }], AGORA), 'Última sessão: Sem nota · ontem');
  assert.strictEqual(X.ultimaSessaoTexto([{ cigarName: 'Aberta', status: 'aberta' }], AGORA), '');
});
test('relogioTexto: hh:mm:ss com zeros, sem negativo', () => {
  assert.strictEqual(typeof X.relogioTexto, 'function', 'relogioTexto fora do bloco @pure:inicio');
  assert.strictEqual(X.relogioTexto(0), '00:00:00');
  assert.strictEqual(X.relogioTexto(65000), '00:01:05');
  assert.strictEqual(X.relogioTexto(3723999), '01:02:03');
  assert.strictEqual(X.relogioTexto(-5000), '00:00:00');
  assert.strictEqual(X.relogioTexto(36 * 3600000), '36:00:00');
});
test('resumoDiario: sessões, última, nota média, favorito e estoque com origens', () => {
  assert.strictEqual(typeof X.resumoDiario, 'function', 'resumoDiario fora do bloco @pure:inicio');
  const cigs = [{ id: 'a', status: 'estoque', origin: 'Cuba' }, { id: 'b', status: 'estoque,cesta', origin: ' cuba ' }, { id: 'c', status: 'cesta', origin: 'Nicarágua' },
    { id: 'd', status: 'estoque', origin: 'Havana' }, { id: 'e', status: 'estoque', origin: '' }];
  const ss = [
    { cigarName: 'Oliva V (Torpedo)', status: 'concluida', rating: 9, endedAt: dia(10) },
    { cigarName: 'Partagás', status: 'concluida', rating: 7, endedAt: dia(2) },
    { cigarName: 'Sem nota', status: 'concluida', rating: null, endedAt: dia(1) },
    { cigarName: 'Aberta', status: 'aberta', createdAt: dia(0) }];
  const r = plain(X.resumoDiario(cigs, ss, AGORA));
  assert.strictEqual(r.sessoes, 3); assert.strictEqual(r.ultima, 'ontem');
  assert.strictEqual(r.media, 8); assert.strictEqual(r.comNota, 2);
  assert.deepStrictEqual(r.fav, { nome: 'Oliva V', nota: 9 });
  assert.strictEqual(r.estoque, 4, 'estoque conta quem tem estoque, com ou sem cesta');
  assert.strictEqual(r.origens, 1, 'Cuba, " cuba " e Havana são a mesma origem; vazia não conta');
  const v = plain(X.resumoDiario([], [], AGORA));
  assert.deepStrictEqual(v, { sessoes: 0, ultima: '', media: null, comNota: 0, fav: null, estoque: 0, origens: 0 });
});

// ---- 2.18.0: Fumando agora ----
test('recebidosLinhas: brindes e comentários juntos, do mais novo ao mais antigo, com o comentário cortado em 80 letras', () => {
  const f = X.recebidosLinhas;
  assert.strictEqual(typeof f, 'function', 'recebidosLinhas não encontrada');
  const mv = { brindes: [{ nome: 'Ana', em: '2026-11-28T20:05:00Z' }, { nome: 'Caio', em: '2026-11-28T20:01:00Z' }],
    comentarios: [{ nome: 'Bruno', body: 'Boa fumada!', em: '2026-11-28T20:06:00Z' }, { nome: 'Dani', body: 'x'.repeat(100), em: '2026-11-28T20:03:00Z' }] };
  assert.deepStrictEqual(plain(f(mv, 3)), ['Bruno: Boa fumada!', 'Ana brindou', 'Dani: ' + 'x'.repeat(79) + '…']);
  assert.strictEqual(f(mv, 10).length, 4);
  assert.deepStrictEqual(plain(f(null, 3)), []);
  assert.deepStrictEqual(plain(f({ brindes: null, comentarios: [{ nome: '', body: '  oi  ', em: '' }] }, 3)), ['Membro: oi']);
});
test('haMin: agora, há N min e há N h M min; início no futuro (relógio do celular) ou data inválida vira "agora"', () => {
  const f = X.haMin, ag = Date.parse('2026-11-28T21:00:00Z');
  assert.strictEqual(typeof f, 'function', 'haMin não encontrada');
  assert.strictEqual(f('2026-11-28T20:59:40Z', ag), 'agora');
  assert.strictEqual(f('2026-11-28T20:48:00Z', ag), 'há 12 min');
  assert.strictEqual(f('2026-11-28T19:55:00Z', ag), 'há 1 h 5 min');
  assert.strictEqual(f('2026-11-28T19:00:00Z', ag), 'há 2 h');
  assert.strictEqual(f('2026-11-28T21:10:00Z', ag), 'agora');
  assert.strictEqual(f('', ag), 'agora');
  assert.strictEqual(f(null, ag), 'agora');
});
test('vivosOrdem: quem começou por último vem primeiro, sem repetir nem item sem uid, com nome, charuto e "há N min"', () => {
  const f = X.vivosOrdem, ag = Date.parse('2026-11-28T21:00:00Z');
  assert.strictEqual(typeof f, 'function', 'vivosOrdem não encontrada');
  const L = [
    { uid: 'a', display_name: 'Ana', cigar_name: 'Montecristo Nº 4', started_at: '2026-11-28T20:30:00Z' },
    { uid: 'b', display_name: '', cigar_name: '', started_at: '2026-11-28T20:50:00Z' },
    { uid: 'a', display_name: 'Ana', cigar_name: 'Montecristo Nº 4', started_at: '2026-11-28T20:30:00Z' },
    { display_name: 'Sem uid', started_at: '2026-11-28T20:55:00Z' }];
  assert.deepStrictEqual(plain(f(L, ag)), [
    { uid: 'b', nome: 'Membro', charuto: 'Charuto', ha: 'há 10 min' },
    { uid: 'a', nome: 'Ana', charuto: 'Montecristo Nº 4', ha: 'há 30 min' }]);
  assert.deepStrictEqual(plain(f(null, ag)), []);
});

test('temaEfetivo: a escolha guardada vale mais que o sistema; valor inválido segue o sistema', () => {
  assert.strictEqual(typeof X.temaEfetivo, 'function', 'temaEfetivo fora do bloco @pure:inicio');
  assert.strictEqual(X.temaEfetivo('light', false), 'light');
  assert.strictEqual(X.temaEfetivo('dark', true), 'dark');
  assert.strictEqual(X.temaEfetivo(null, true), 'light');
  assert.strictEqual(X.temaEfetivo(null, false), 'dark');
  assert.strictEqual(X.temaEfetivo('azul', true), 'light');
});

test('temaBtnHtml: diz o que o toque faz, sem emoji e com ícone escondido do leitor', () => {
  assert.strictEqual(typeof X.temaBtnHtml, 'function', 'temaBtnHtml fora do bloco @pure:inicio');
  const e = X.temaBtnHtml('dark'), c = X.temaBtnHtml('light');
  assert.ok(/data-act="tema"/.test(e) && /aria-label="Usar o tema claro"/.test(e), e);
  assert.ok(/aria-label="Usar o tema escuro"/.test(c), c);
  assert.ok(/<svg[^>]*aria-hidden="true"/.test(e) && /<svg[^>]*aria-hidden="true"/.test(c));
  const sem = s => s.replace(/aria-label="[^"]*"|title="[^"]*"/g, '');
  assert.notStrictEqual(sem(e), sem(c), 'o ícone muda com o tema');
  assert.ok(!/[🌀-🫿☀-➿]/u.test(e + c), 'sem emoji');
});

test('abaDe: qual botão da barra fica marcado (2.33.0)', () => {
  assert.strictEqual(typeof X.abaDe, 'function', 'abaDe fora do bloco @pure:inicio');
  assert.strictEqual(X.abaDe('inicio'), 'inicio');
  assert.strictEqual(X.abaDe('historico'), 'diario');
  assert.strictEqual(X.abaDe('acervo'), 'diario');
  assert.strictEqual(X.abaDe('paladar'), 'diario');
  assert.strictEqual(X.abaDe('cesta'), 'cesta');
  assert.strictEqual(X.abaDe('catalogo'), 'catalogo');
  assert.strictEqual(X.abaDe('aprender'), 'aprender');
  assert.strictEqual(X.abaDe('conta'), '');
  assert.strictEqual(X.abaDe('clube'), '');
  assert.strictEqual(X.abaDe('qualquer'), '');
});

test('hojeCartoes: no máximo 2 cartões, na ordem pedido, lição e nível (2.34.0)', () => {
  assert.strictEqual(typeof X.hojeCartoes, 'function', 'hojeCartoes fora do bloco @pure:inicio');
  const ses = notas => ({ status: 'concluida', thirds: [{ notes: notas }, { notes: [] }, { notes: [] }] });
  const base = { enviados: [], sessoes: [], licaoPaladarLida: false, guiaPaladarLido: false, guiaPaladarIdx: 5, prog: { faltam: 40, max: false, proximo: 'Conhecedor' } };
  const f = d => plain(X.hojeCartoes(Object.assign({}, base, d)));
  assert.deepStrictEqual(f({}), [], 'nada medido, nada mostrado');
  const ped = f({ enviados: [{ itens: [{ name: 'A', veio: true }, { name: 'B' }, { name: 'C', veio: false }] }] });
  assert.strictEqual(ped.length, 1);
  assert.deepStrictEqual([ped[0].tipo, ped[0].act, ped[0].id], ['pedido', 'tab', 'cesta']);
  assert.ok(/2 charutos ainda não chegaram/.test(ped[0].texto), ped[0].texto);
  assert.deepStrictEqual(f({ enviados: [{ itens: [{ name: 'A', veio: true }] }] }), [], 'pedido todo chegado não conta');
  const tres = [ses(['Cedro', 'Couro']), ses(['Cedro']), ses(['Pimenta-do-reino'])];
  const li = f({ sessoes: tres });
  assert.deepStrictEqual([li[0].tipo, li[0].act, li[0].id], ['licao', 'aprender-licao', 'paladar']);
  assert.ok(/apareceram em 2 das suas 3 últimas sessões/.test(li[0].texto), li[0].texto);
  const gu = f({ sessoes: tres, licaoPaladarLida: true });
  assert.deepStrictEqual([gu[0].tipo, gu[0].act, gu[0].id], ['licao', 'guia', '5']);
  assert.deepStrictEqual(f({ sessoes: tres, licaoPaladarLida: true, guiaPaladarLido: true }), [], 'os dois lidos: sem cartão');
  assert.deepStrictEqual(f({ sessoes: [ses(['Cedro']), ses(['Couro'])] }), [], 'família em uma sessão só não basta');
  assert.deepStrictEqual(f({ sessoes: [ses(['Cedro']), ses(['Cedro']), ses([]), ses(['Cedro'])] }).length, 1, 'só as 3 mais recentes');
  const nv = f({ prog: { faltam: 1, max: false, proximo: 'Conhecedor' } });
  assert.deepStrictEqual([nv[0].tipo, nv[0].titulo, nv[0].act, nv[0].id], ['nivel', 'Falta 1 ponto para Conhecedor', 'tab', 'aprender']);
  assert.deepStrictEqual(f({ prog: { faltam: 16, max: false, proximo: 'X' } }), []);
  assert.deepStrictEqual(f({ prog: { faltam: 0, max: true, proximo: '' } }), []);
  const todos = f({ enviados: [{ itens: [{ name: 'B' }] }], sessoes: tres, prog: { faltam: 10, max: false, proximo: 'X' } });
  assert.deepStrictEqual(todos.map(c => c.tipo), ['pedido', 'licao']);
});

// ---- Aviso de atualização (2.42.1). Regra do Felipe: toda versão publicada diz aos membros o que mudou. ----
test('a versão atual tem o texto do aviso, claro e curto', () => {
  const N = plain(X.NOVIDADES);
  assert.strictEqual(N[0].v, X.APP_VERSION, 'escreva a entrada da ' + X.APP_VERSION + ' no começo de NOVIDADES');
  assert.strictEqual(new Set(N.map(n => n.v)).size, N.length, 'versão repetida');
  N.forEach(n => {
    assert.ok(n.itens.length >= 1 && n.itens.length <= 4, n.v + ': de 1 a 4 linhas');
    n.itens.forEach(i => {
      assert.ok(i.length === 2 && i[0].length > 0 && i[0].length <= 30 && i[1].length > 0 && i[1].length <= 140, n.v + ': ' + i[0]);
      assert.ok(!/R\$|https?:|localStorage|SQL|\p{Extended_Pictographic}/u.test(i.join(' ')), n.v + ': preço, endereço, termo técnico ou emoji em ' + i[0]);
    });
  });
});
test('novidadesPendentes: só as que a pessoa não viu, até 3', () => {
  const L = ['5', '4', '3', '2', '1'].map(v => ({ v, itens: [] })), f = vista => plain(X.novidadesPendentes(L, vista)).map(n => n.v).join('');
  assert.strictEqual(f('5'), '', 'em dia');
  assert.strictEqual(f('4'), '5');
  assert.strictEqual(f('3'), '54', 'pulou uma');
  assert.strictEqual(f('1'), '543', 'pulou muitas: as 3 últimas');
  assert.strictEqual(f(null), '543', 'vinha de antes do aviso existir');
  assert.strictEqual(f('0.9'), '543', 'versão fora da lista');
});

console.log(`\n${pass} ok, ${fail} falha(s)`);
process.exit(fail ? 1 : 0);
