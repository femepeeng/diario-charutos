// Testes das funções do app que gravam no armazenamento (IndexedDB e localStorage), rodadas com dublês.
// Uso: node tests/app.test.js
// Extrai de index.html o código de put, saveErr, pedById, pedGuardar e wipeLocalForAccount, e dos auxiliares
// clone, cigarById, upsertState, sortAll e uid (do "function" até a chave que fecha o corpo), mais os blocos
// @pure:curadoria e @pure:cesta. Roda tudo num sandbox vm em que putRec, clearStore, loadAll, ls, toast e render
// são dublês: nada toca num banco de verdade.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = tag => [...html.matchAll(new RegExp('\\/\\* @pure:' + tag + ' \\*\\/([\\s\\S]*?)\\/\\* @end:' + tag + ' \\*\\/', 'g'))].map(m => m[1]);
/* Código-fonte de uma função do app, pulando o que está entre aspas ao contar as chaves. */
function fonte(nome) {
  const m = new RegExp('(?:async )?function ' + nome + '\\(').exec(html);
  if (!m) throw new Error(nome + ' não encontrada em index.html');
  let prof = 0, aspa = '';
  for (let j = html.indexOf('{', m.index); j < html.length; j++) {
    const ch = html[j];
    if (aspa) { if (ch === '\\') j++; else if (ch === aspa) aspa = ''; continue; }
    if (ch === "'" || ch === '"' || ch === '`') aspa = ch;
    else if (ch === '{') prof++;
    else if (ch === '}' && --prof === 0) return html.slice(m.index, j + 1);
  }
  throw new Error(nome + ': chaves sem par');
}
/* Função que ainda não existe vira um comentário: o teste dela falha sozinho, sem derrubar o arquivo. */
const APP = ['put', 'saveErr', 'pedById', 'pedGuardar', 'wipeLocalForAccount', 'clone', 'cigarById', 'upsertState', 'sortAll', 'uid',
  'enviadosHtml', 'flush', 'finishSaved', 'newSession', 'iniciarSessao', 'cflags', 'statusFrom', 'charutoNovo', 'charutoDaEscolha', 'comecarEscolha', 'jaTenho', 'openSession', 'topNotes',
  'nz', 'stamp', 'sessionRow', 'rowToSession', 'subirSessoes', 'missingSql', 'carregarVivos', 'carregarRecebidos'].map(n => { try { return fonte(n); } catch (e) { return '/* ' + n + ' ausente */'; } }).join('\n');
const DUBLES = `
var T = { toasts: [], renders: 0, persisted: 0, loads: 0, writes: [], lsMap: {} };
var state = { cigars: [], sessions: [], confirm: '', pedOpen: null };
var cesta = cestaLoad(null), cloud = { user: { id: 'u2' }, ownerMismatch: true }, photoURL = {};
var URL = { revokeObjectURL: function () {} };
function toast(m) { T.toasts.push(m); }
function render() { T.renders++; }
function cestaPersist() { T.persisted++; }
function scheduleSync() {}
function sync() { T.syncs = (T.syncs || 0) + 1; }
T.timeouts = [];
function setTimeout(f, ms) { T.timeouts.push(ms); f(); return 1; }
function isMember() { return !!T.member; }
function rerender() { T.rerenders = (T.rerenders || 0) + 1; }
var clubApi = null;
function ls(k, v) { if (v === undefined) return k in T.lsMap ? T.lsMap[k] : null; if (v === null) { delete T.lsMap[k]; return null; } T.lsMap[k] = String(v); }
function putRec(col, o) { T.writes.push(o); return OPT.putRec(o); }
function clearStore() { return Promise.resolve(); }
function loadAll() { T.loads++; return OPT.loadAll ? OPT.loadAll() : Promise.resolve(); }
var draft = null, saveTimer = null, sessionSaver = function (d) { return put('sessions', d); }, cigarSaver = function (c) { return put('cigars', c); };
function clearTimeout() {}
T.anuncios = []; T.entradas = [];
function enterSession(s) { T.entradas.push(s); }
function pickMission() { return 'terra'; }
function lastMoment() { return ''; }
function journey() { return { sessoes: state.sessions.length }; }
function announce(antes, depois) { T.anuncios.push([antes, depois]); }
`;
/* Um app novo por teste; putRec decide se cada gravação confirma, falha ou fica pendente, e loadAll (opcional) se a leitura funciona. */
function app(putRec, loadAll) {
  const sb = { OPT: { putRec, loadAll } };
  vm.createContext(sb);
  vm.runInContext(pick('base').concat(pick('curadoria'), pick('cesta'), pick('guia')).join('\n') + '\n' + APP + '\n' + DUBLES, sb);
  return sb;
}
const plain = v => JSON.parse(JSON.stringify(v));
const flush = () => new Promise(r => setImmediate(r));
/* Pedido com Cohiba Siglo II (no Acervo, com Cesta: vira Estoque) e Montecristo Nº 4 (fora do Acervo: é criado). */
function montar(sb, cigars) {
  sb.state.cigars = cigars || [{ id: 'k1', name: 'Cohiba Siglo II', status: 'cesta', strength: 4, order: 1 }];
  sb.cesta.enviados = [{ id: 'p1', em: '2026-11-24T15:00:00.000Z', seg: 'todos', texto: 't', itens: [
    { key: 'cohiba siglo ii', name: 'Cohiba Siglo II', bitola: '129 x 42', origin: 'Cuba', strength: 4, wrapper: 'cubana', cigarId: 'k1', veio: true },
    { key: 'montecristo n 4', name: 'Montecristo Nº 4', bitola: '129 x 42', origin: 'Cuba', strength: 3, wrapper: 'cubana', cigarId: '', veio: true }] }];
}

const testes = [];
function test(nome, fn) { testes.push([nome, fn]); }

// ---- Guardar no estoque ----
test('Guardar no estoque espera as gravações: o pedido só sai depois que todas confirmam', async () => {
  const pend = [], sb = app(() => new Promise(res => pend.push(res)));
  montar(sb);
  const r = sb.pedGuardar('p1'); await flush();
  assert.strictEqual(sb.cesta.enviados.length, 1, 'o pedido saiu antes de as gravações confirmarem');
  assert.strictEqual(pend.length, 2, 'eram 2 gravações');
  pend.forEach(f => f()); await r; await flush();
  assert.strictEqual(sb.cesta.enviados.length, 0, 'o pedido não saiu depois das gravações');
  assert.ok(sb.T.persisted > 0, 'a Cesta não foi gravada');
  assert.strictEqual(sb.T.toasts[sb.T.toasts.length - 1], '2 charutos foram para o Estoque, no Acervo.');
});
test('uma gravação que falha mantém o pedido, recarrega o estado e pede para tentar de novo', async () => {
  let n = 0; const sb = app(() => (++n === 2 ? Promise.reject(new Error('falhou')) : Promise.resolve()));
  montar(sb);
  await sb.pedGuardar('p1'); await flush();
  assert.strictEqual(sb.cesta.enviados.length, 1, 'o pedido saiu mesmo com a gravação falhando');
  assert.strictEqual(sb.T.loads, 1, 'o estado não foi recarregado do armazenamento');
  assert.ok(/Tente de novo/.test(sb.T.toasts[sb.T.toasts.length - 1] || ''), sb.T.toasts.join(' | '));
  assert.ok(!sb.T.toasts.some(t => /foram para o Estoque/.test(t)), 'avisou sucesso: ' + sb.T.toasts.join(' | '));
});
test('gravação e leitura falhando: o estado volta ao de antes do toque, e o segundo toque grava de novo e mantém o pedido', async () => {
  const perdida = () => Promise.reject(new Error('Connection to Indexed Database server lost'));
  const sb = app(perdida, perdida);
  montar(sb);
  assert.strictEqual(await sb.pedGuardar('p1'), false);
  await flush();
  assert.deepStrictEqual(plain(sb.state.cigars.map(c => [c.name, c.status])), [['Cohiba Siglo II', 'cesta']], 'a memória ficou com o que não foi gravado');
  assert.strictEqual(sb.T.writes.length, 2);
  await sb.pedGuardar('p1'); await flush();
  assert.strictEqual(sb.T.writes.length, 4, 'o segundo toque não tentou gravar de novo');
  assert.strictEqual(sb.cesta.enviados.length, 1, 'o pedido saiu sem nada gravado');
});
test('dois toques seguidos: o pedido só sai quando as gravações do primeiro confirmam', async () => {
  const pend = [], sb = app(() => new Promise(res => pend.push(res)));
  montar(sb);
  const r1 = sb.pedGuardar('p1'), r2 = sb.pedGuardar('p1');
  await r2; await flush();
  assert.strictEqual(sb.cesta.enviados.length, 1, 'o segundo toque tirou o pedido antes de o primeiro gravar');
  pend.forEach(f => f()); await r1; await flush();
  assert.strictEqual(sb.cesta.enviados.length, 0);
  assert.strictEqual(sb.T.writes.length, 2, 'gravou ' + sb.T.writes.length + ' vezes');
});
test('com tudo já no Estoque, nada a gravar: o pedido sai na hora', async () => {
  const sb = app(() => Promise.reject(new Error('não deveria gravar')));
  montar(sb, [{ id: 'k1', name: 'Cohiba Siglo II', status: 'estoque', strength: 4 }, { id: 'k2', name: 'Montecristo Nº 4', status: 'estoque', strength: 3 }]);
  await sb.pedGuardar('p1'); await flush();
  assert.strictEqual(sb.T.writes.length, 0);
  assert.strictEqual(sb.cesta.enviados.length, 0);
});

// ---- 2.12.1: Guardando… e o aviso do fim de sessão ----
test('Guardar no estoque mostra Guardando… e desativa o botão enquanto grava', async () => {
  const pend = [], sb = app(() => new Promise(res => pend.push(res)));
  montar(sb);
  sb.cesta.enviados.push({ id: 'p2', em: '2026-11-25T15:00:00.000Z', seg: 'todos', texto: 't2',
    itens: [{ key: 'outro', name: 'Outro', bitola: '', origin: '', strength: 0, wrapper: '', cigarId: '', veio: true }] });
  assert.strictEqual(typeof sb.enviadosHtml, 'function', 'enviadosHtml não encontrada');
  const antes = sb.T.renders, r = sb.pedGuardar('p1');
  assert.ok(sb.T.renders > antes, 'não redesenhou ao travar');
  const partes = sb.enviadosHtml().split('<details class="ped"').slice(1), parte = id => partes.find(x => x.indexOf('data-ped="' + id + '"') >= 0) || '';
  assert.ok(/data-act="pedguardar" data-id="p1" disabled>Guardando…</.test(parte('p1')), 'o p1 não mostra Guardando…');
  assert.ok(/data-act="pedguardar" data-id="p2">Guardar no estoque</.test(parte('p2')), 'o p2 deixou de mostrar Guardar no estoque');
  pend.forEach(f => f()); await r; await flush();
  assert.ok(sb.enviadosHtml().indexOf('Guardando…') < 0, 'continuou Guardando… depois de gravar');
});
test('fim de sessão com a gravação falhando: fica o aviso de falha, sem "salva"', async () => {
  const sb = app(() => Promise.reject(new Error('falhou')));
  sb.draft = { id: 's1', thirds: [] };
  assert.strictEqual(typeof sb.finishSaved, 'function', 'finishSaved não encontrada');
  await sb.finishSaved(false); await flush();
  assert.ok(sb.T.toasts.indexOf('Não foi possível salvar. Tente de novo.') >= 0, sb.T.toasts.join(' | '));
  assert.ok(sb.T.toasts.indexOf('Sessão salva no diário') < 0, 'avisou "salva" com a gravação falhando');
});
test('fim de sessão com a gravação pendente: nada de "salva" antes de confirmar', async () => {
  const pend = [], sb = app(() => new Promise(res => pend.push(res)));
  sb.draft = { id: 's1', thirds: [] };
  assert.strictEqual(typeof sb.finishSaved, 'function', 'finishSaved não encontrada');
  const r = sb.finishSaved(false); await flush();
  assert.ok(sb.T.toasts.indexOf('Sessão salva no diário') < 0, 'avisou antes de gravar');
  pend.forEach(f => f()); await r; await flush();
  assert.ok(sb.T.toasts.indexOf('Sessão salva no diário') >= 0, 'não avisou depois de gravar');
});
test('fim de sessão com a gravação certa: "Sessão salva no diário", ou "Alterações salvas" na edição', async () => {
  const sb = app(() => Promise.resolve());
  sb.draft = { id: 's1', thirds: [] };
  assert.strictEqual(typeof sb.finishSaved, 'function', 'finishSaved não encontrada');
  await sb.finishSaved(false); await flush();
  assert.strictEqual(sb.T.toasts[sb.T.toasts.length - 1], 'Sessão salva no diário');
  await sb.finishSaved(true); await flush();
  assert.strictEqual(sb.T.toasts[sb.T.toasts.length - 1], 'Alterações salvas');
});

test('fim de sessão com a gravação falhando: nem nível nem conquista cobrem o aviso de falha', async () => {
  const sb = app(() => Promise.reject(new Error('falhou')));
  sb.draft = { id: 's1', thirds: [] };
  await sb.finishSaved(false, { sessoes: 0 }); await flush();
  assert.strictEqual(sb.T.anuncios.length, 0, 'anunciou nível ou conquista de uma sessão que não foi gravada');
  assert.strictEqual(sb.T.toasts[sb.T.toasts.length - 1], 'Não foi possível salvar. Tente de novo.');
});
test('fim de sessão gravada: anuncia o que a sessão rendeu depois de "salva"; na edição, não anuncia', async () => {
  const sb = app(() => Promise.resolve());
  sb.draft = { id: 's1', thirds: [] };
  await sb.finishSaved(false, { sessoes: 0 }); await flush();
  assert.strictEqual(sb.T.anuncios.length, 1, 'não anunciou o que a sessão rendeu');
  assert.deepStrictEqual(plain(sb.T.anuncios[0]), [{ sessoes: 0 }, { sessoes: 1 }]);
  await sb.finishSaved(true, { sessoes: 1 }); await flush();
  assert.strictEqual(sb.T.anuncios.length, 1, 'anunciou numa edição');
});

// ---- 2.13.0: iniciar sessão pela Início ----
test('iniciarSessao grava pelo sessionSaver, com o momento pedido, e entra na sessão', async () => {
  const sb = app(() => Promise.resolve());
  assert.strictEqual(typeof sb.iniciarSessao, 'function', 'iniciarSessao não encontrada');
  const gravadas = []; sb.sessionSaver = d => { gravadas.push(d); return Promise.resolve(true); };
  const s = sb.iniciarSessao({ id: 'k1', name: 'Cohiba Siglo II' }, { moment: 'Fim de noite' });
  assert.ok(s && s.cigarName === 'Cohiba Siglo II' && s.moment === 'Fim de noite', JSON.stringify(s));
  assert.strictEqual(gravadas.length, 1, 'não gravou pelo sessionSaver');
  assert.strictEqual(sb.T.entradas.length, 1, 'não entrou na sessão');
});
test('iniciarSessao usa a missão já mostrada na Início e depois a esquece', async () => {
  const sb = app(() => Promise.resolve());
  assert.strictEqual(typeof sb.iniciarSessao, 'function', 'iniciarSessao não encontrada');
  sb.sessionSaver = () => Promise.resolve(true); sb.state.proximaMissao = 'flor';
  const s = sb.iniciarSessao({ id: 'k1', name: 'Cohiba Siglo II' }, {});
  assert.strictEqual(s.mission, 'flor');
  assert.strictEqual(sb.state.proximaMissao, null);
  const s2 = sb.iniciarSessao({ id: '', name: 'Avulso' }, {});
  assert.strictEqual(s2.mission, '', 'a sessão avulsa ganhou missão');
});
test('com sessão aberta, iniciarSessao avisa e não cria', async () => {
  const sb = app(() => Promise.resolve());
  assert.strictEqual(typeof sb.iniciarSessao, 'function', 'iniciarSessao não encontrada');
  const gravadas = []; sb.sessionSaver = d => { gravadas.push(d); return Promise.resolve(true); };
  sb.state.sessions = [{ id: 'x', status: 'aberta', cigarName: 'Aberta' }];
  assert.strictEqual(sb.iniciarSessao({ id: 'k1', name: 'Outro' }, {}), null);
  assert.strictEqual(gravadas.length, 0);
  assert.strictEqual(sb.T.toasts[sb.T.toasts.length - 1], 'Termine ou retome a sessão em andamento primeiro.');
});
test('iniciarSessao: o momento desmarcado na folha fica vazio; sem opção (Acervo), vale o último momento', async () => {
  const sb = app(() => Promise.resolve());
  sb.sessionSaver = () => Promise.resolve(true); sb.lastMoment = () => 'Entardecer';
  const s = sb.iniciarSessao({ id: 'k1', name: 'Cohiba Siglo II' }, { moment: '' });
  assert.strictEqual(s.moment, '', 'o momento desmarcado voltou: ' + s.moment);
  const s2 = sb.iniciarSessao({ id: 'k1', name: 'Cohiba Siglo II' });
  assert.strictEqual(s2.moment, 'Entardecer');
});

// ---- Revisão final da 2.13.0: registro malformado do clube não derruba a Início ----
test('topNotes ignora terços, notas e sabores que não são lista ou texto', async () => {
  const sb = app(() => Promise.resolve());
  assert.strictEqual(typeof sb.topNotes, 'function', 'topNotes não encontrada');
  assert.deepStrictEqual(plain(sb.topNotes({ a: 1 }, 3)), []);
  assert.deepStrictEqual(plain(sb.topNotes('x', 3)), []);
  assert.deepStrictEqual(plain(sb.topNotes([{ notes: 'Cedro' }, null, { notes: ['Cacau', 'Cacau', { x: 1 }, 5] }, { notes: { x: 1 } }], 3)), ['Cacau']);
  assert.deepStrictEqual(plain(sb.topNotes([{ notes: ['Cedro', 'Cacau'] }, { notes: ['Cedro'] }], 5)), ['Cedro', 'Cacau']);
});

// ---- Troca de conta ----
test('Apagar os registros do aparelho também zera a Cesta', async () => {
  const sb = app(() => Promise.resolve());
  montar(sb); sb.cesta.fora = ['x']; sb.cesta.size = 7; sb.T.lsMap['diario-cesta'] = '{"v":1,"size":7}'; sb.T.lsMap['diario-cesta-tour'] = '{"n":7}';
  sb.minhaCesta = [{ nome: 'A' }]; sb.listas = { 'cesta|a': { s: '{}', at: 1 } }; sb.T.lsMap['diario-minha-cesta'] = '[]'; sb.T.lsMap['diario-listas'] = '{}'; // 2.42.0
  await sb.wipeLocalForAccount(); await flush();
  assert.deepStrictEqual(plain(sb.cesta), { v: 1, size: 5, seg: 'todos', fora: [], enviados: [] });
  assert.ok(!('diario-cesta' in sb.T.lsMap), 'diario-cesta continuou no localStorage');
  assert.ok(!('diario-cesta-tour' in sb.T.lsMap), 'diario-cesta-tour continuou no localStorage');
  assert.ok(!('diario-minha-cesta' in sb.T.lsMap) && !('diario-listas' in sb.T.lsMap), 'a Minha cesta ou o registro das listas continuou no localStorage');
  assert.deepStrictEqual([plain(sb.minhaCesta), plain(sb.listas)], [[], {}], 'a lista de uma conta não pode subir para a outra');
  assert.strictEqual(sb.T.lsMap['clube-owner'], 'u2');
});

// ---- 2.18.0: Fumando agora ----
const SESS = { id: 's1', cigarName: 'Cohiba Siglo II', status: 'aberta', createdAt: '2026-11-28T20:00:00.000Z', updatedAt: 5 };
test('sessionRow envia live em toda sessão (false sem o campo e na concluída); com a fase 3 ausente, não envia', async () => {
  const sb = app(() => Promise.resolve());
  assert.strictEqual(typeof sb.sessionRow, 'function', 'sessionRow não encontrada');
  assert.strictEqual(sb.sessionRow(Object.assign({}, SESS, { live: true }), 'u2').live, true);
  assert.strictEqual(sb.sessionRow(Object.assign({}, SESS, { live: true, status: 'concluida' }), 'u2').live, false, 'concluída foi com live');
  assert.strictEqual(sb.sessionRow(Object.assign({}, SESS, { live: false }), 'u2').live, false);
  assert.strictEqual(sb.sessionRow(SESS, 'u2').live, false, 'sessão sem o campo: todas as linhas de um lote precisam das mesmas chaves');
  sb.cloud.liveMissing = true;
  assert.ok(!('live' in sb.sessionRow(Object.assign({}, SESS, { live: true }), 'u2')), 'com a fase 3 ausente, live não vai');
});
test('subirSessoes: lote com sessão nova (com live) e antiga (sem o campo) sobe de uma vez, sem marcar a fase 3 ausente', async () => {
  // PostgREST usa a união das chaves do lote: chave ausente numa linha vira NULL, e o NOT NULL de live recusa o lote (23502).
  const sb = app(() => Promise.resolve());
  let n = 0; const fake = { from: () => ({ upsert: rows => { n++; const ks = rows.map(r => Object.keys(r).sort().join(','));
    return Promise.resolve(ks.every(k => k === ks[0]) ? { error: null } : { error: { code: '23502', message: 'null value in column "live" of relation "sessions" violates not-null constraint' } }); } }) };
  const r = await sb.subirSessoes(fake, [Object.assign({}, SESS, { live: true }), Object.assign({}, SESS, { id: 's0' })], 'u2');
  assert.strictEqual(r.error, null, 'o lote misto foi recusado');
  assert.strictEqual(n, 1);
  assert.ok(!sb.cloud.liveMissing, 'marcou a fase 3 como ausente');
});
test('subirSessoes: erro de NOT NULL não é confundido com a fase 3 ausente', async () => {
  const sb = app(() => Promise.resolve());
  let n = 0; const fake = { from: () => ({ upsert: () => { n++; return Promise.resolve({ error: { code: '23502', message: 'null value in column "live" of relation "sessions" violates not-null constraint' } }); } }) };
  const r = await sb.subirSessoes(fake, [Object.assign({}, SESS, { live: true })], 'u2');
  assert.ok(r.error && r.error.code === '23502', 'o erro não voltou');
  assert.strictEqual(n, 1, 'repetiu o envio');
  assert.ok(!sb.cloud.liveMissing, 'marcou a fase 3 como ausente');
});
test('rowToSession lê live; a linha sem a coluna não cria o campo', async () => {
  const sb = app(() => Promise.resolve());
  const r = { local_id: 's1', cigar_name: 'X', status: 'aberta', visibility: 'club', client_updated_at: 5 };
  assert.strictEqual(sb.rowToSession(Object.assign({}, r, { live: true })).live, true);
  assert.strictEqual(sb.rowToSession(Object.assign({}, r, { live: false })).live, false);
  assert.ok(!('live' in sb.rowToSession(r)));
});
test('subirSessoes: banco sem a coluna live marca liveMissing e manda de novo, sem ela', async () => {
  const sb = app(() => Promise.resolve());
  assert.strictEqual(typeof sb.subirSessoes, 'function', 'subirSessoes não encontrada');
  const envios = [], fake = { from: () => ({ upsert: rows => { envios.push(plain(rows));
    return Promise.resolve(envios.length === 1 ? { error: { code: 'PGRST204', message: "Could not find the 'live' column of 'sessions' in the schema cache" } } : { error: null }); } }) };
  const r = await sb.subirSessoes(fake, [Object.assign({}, SESS, { live: true })], 'u2');
  assert.strictEqual(r.error, null);
  assert.strictEqual(envios.length, 2);
  assert.strictEqual(envios[0][0].live, true);
  assert.ok(!('live' in envios[1][0]), 'a segunda tentativa ainda levou live');
  assert.strictEqual(sb.cloud.liveMissing, true);
});
test('subirSessoes: outro erro volta como erro, sem repetir', async () => {
  const sb = app(() => Promise.resolve());
  let n = 0; const fake = { from: () => ({ upsert: () => { n++; return Promise.resolve({ error: { code: '42501', message: 'permission denied' } }); } }) };
  const r = await sb.subirSessoes(fake, [Object.assign({}, SESS, { live: true })], 'u2');
  assert.ok(r.error && r.error.code === '42501');
  assert.strictEqual(n, 1);
  assert.ok(!sb.cloud.liveMissing);
});
// ---- 2.21.0: tipo de corte ----
const COL_CUT = { code: 'PGRST204', message: "Could not find the 'cut' column of 'sessions' in the schema cache" };
const COL_LIVE = { code: 'PGRST204', message: "Could not find the 'live' column of 'sessions' in the schema cache" };
test('sessionRow envia cut; sem cut no registro vai null; com cutMissing a chave some', async () => {
  const sb = app(() => Promise.resolve());
  const r1 = sb.sessionRow(Object.assign({}, SESS, { cut: 'Em V' }), 'u2');
  assert.strictEqual(r1.cut, 'Em V');
  assert.ok(!sb.cloud.cutMissing);
  assert.strictEqual(sb.sessionRow(SESS, 'u2').cut, null, 'sessão sem cut: a chave precisa ir (lote com as mesmas chaves)');
  sb.cloud.cutMissing = true;
  assert.ok(!('cut' in sb.sessionRow(Object.assign({}, SESS, { cut: 'Em V' }), 'u2')), 'com a fase 4 ausente, cut não vai');
});
test('sessionRow só envia corte da lista (CORTES): fora dela vai null, para não derrubar o lote no limite do banco', async () => {
  const sb = app(() => Promise.resolve());
  assert.strictEqual(sb.sessionRow(Object.assign({}, SESS, { cut: 'Diagonal' }), 'u2').cut, 'Diagonal');
  assert.strictEqual(sb.sessionRow(Object.assign({}, SESS, { cut: 'x'.repeat(25) }), 'u2').cut, null, 'corte de 25 letras subiu');
  assert.strictEqual(sb.sessionRow(Object.assign({}, SESS, { cut: 'Qualquer' }), 'u2').cut, null);
  assert.strictEqual(sb.sessionRow(Object.assign({}, SESS, { cut: '' }), 'u2').cut, null);
});
test('rowToSession lê cut; sem a coluna vira vazio', async () => {
  const sb = app(() => Promise.resolve());
  const r = { local_id: 's1', cigar_name: 'X', status: 'aberta', visibility: 'club', client_updated_at: 5 };
  assert.strictEqual(sb.rowToSession(r).cut, '');
  assert.strictEqual(sb.rowToSession(Object.assign({}, r, { cut: 'Reto' })).cut, 'Reto');
  assert.strictEqual(sb.rowToSession(Object.assign({}, r, { cut: null })).cut, '');
});
test('subirSessoes: banco sem a coluna cut marca cutMissing (não liveMissing) e manda de novo sem cut e com live', async () => {
  const sb = app(() => Promise.resolve());
  const envios = [], fake = { from: () => ({ upsert: rows => { envios.push(plain(rows));
    return Promise.resolve(envios.length === 1 ? { error: COL_CUT } : { error: null }); } }) };
  const r = await sb.subirSessoes(fake, [Object.assign({}, SESS, { live: true, cut: 'Reto' })], 'u2');
  assert.strictEqual(r.error, null);
  assert.strictEqual(envios.length, 2);
  assert.strictEqual(envios[0][0].cut, 'Reto');
  assert.ok(!('cut' in envios[1][0]), 'a segunda tentativa ainda levou cut');
  assert.strictEqual(envios[1][0].live, true, 'a segunda tentativa perdeu live');
  assert.strictEqual(sb.cloud.cutMissing, true);
  assert.ok(!sb.cloud.liveMissing, 'marcou live como ausente');
});
test('subirSessoes: falta live e depois cut: 3 envios e as duas marcas ligadas', async () => {
  const sb = app(() => Promise.resolve());
  const envios = [], fake = { from: () => ({ upsert: rows => { envios.push(plain(rows));
    return Promise.resolve(envios.length === 1 ? { error: COL_LIVE } : envios.length === 2 ? { error: COL_CUT } : { error: null }); } }) };
  const r = await sb.subirSessoes(fake, [Object.assign({}, SESS, { live: true, cut: 'Reto' })], 'u2');
  assert.strictEqual(r.error, null);
  assert.strictEqual(envios.length, 3);
  assert.ok(!('live' in envios[2][0]) && !('cut' in envios[2][0]));
  assert.strictEqual(sb.cloud.liveMissing, true);
  assert.strictEqual(sb.cloud.cutMissing, true);
});
test('subirSessoes: erro de coluna que se repete não entra em laço (no máximo 3 envios)', async () => {
  const sb = app(() => Promise.resolve());
  let n = 0; const fake = { from: () => ({ upsert: () => { n++; return Promise.resolve({ error: COL_CUT }); } }) };
  const r = await sb.subirSessoes(fake, [Object.assign({}, SESS, { cut: 'Reto' })], 'u2');
  assert.ok(r.error);
  assert.ok(n <= 3, 'enviou ' + n + ' vezes');
});
test('iniciarSessao com cut grava s.cut; sem cut (ou não texto) não cria o campo', async () => {
  const sb = app(() => Promise.resolve()); sb.sessionSaver = () => Promise.resolve(true);
  assert.strictEqual(sb.iniciarSessao({ id: 'k1', name: 'Cohiba Siglo II' }, { cut: 'Diagonal' }).cut, 'Diagonal');
  const sb2 = app(() => Promise.resolve()); sb2.sessionSaver = () => Promise.resolve(true);
  const s2 = sb2.iniciarSessao({ id: 'k1', name: 'X' }, {});
  assert.ok(!s2.cut, 'cut apareceu sem ser pedido');
});
test('iniciarSessao com live grava live:true e, sendo membro, sincroniza logo', async () => {
  const sb = app(() => Promise.resolve()); sb.sessionSaver = () => Promise.resolve(true); sb.T.member = true;
  const s = sb.iniciarSessao({ id: 'k1', name: 'Cohiba Siglo II' }, { live: true });
  assert.strictEqual(s.live, true);
  assert.strictEqual(sb.T.syncs, 1, 'não sincronizou');
  assert.deepStrictEqual(plain(sb.T.timeouts), [300]);
  const sb2 = app(() => Promise.resolve()); sb2.sessionSaver = () => Promise.resolve(true); sb2.T.member = true;
  const s2 = sb2.iniciarSessao({ id: 'k1', name: 'Cohiba Siglo II' }, { live: false });
  assert.strictEqual(s2.live, false); assert.ok(!sb2.T.syncs, 'sincronizou sem live');
  const sb3 = app(() => Promise.resolve()); sb3.sessionSaver = () => Promise.resolve(true);
  const s3 = sb3.iniciarSessao({ id: 'k1', name: 'Cohiba Siglo II' }, {});
  assert.ok(!('live' in s3), 'sem a chave (sem login ou sem a fase 3), a sessão ganhou o campo live');
  const sb4 = app(() => Promise.resolve()); sb4.sessionSaver = () => Promise.resolve(true);
  const s4 = sb4.iniciarSessao({ id: 'k1', name: 'Cohiba Siglo II' }, { live: true });
  assert.strictEqual(s4.live, true); assert.ok(!sb4.T.syncs, 'sincronizou sem ser membro');
});
test('encerrar grava a sessão com live:false', async () => {
  const gravadas = [], sb = app(o => { gravadas.push(plain(o)); return Promise.resolve(); });
  sb.draft = { id: 's1', status: 'concluida', live: true, thirds: [] };
  await sb.finishSaved(false); await flush();
  assert.ok(gravadas.length && gravadas[0].live === false, 'gravou com live: ' + JSON.stringify(gravadas));
  const g2 = [], sb2 = app(o => { g2.push(plain(o)); return Promise.resolve(); });
  sb2.draft = { id: 's2', status: 'concluida', thirds: [] };
  await sb2.finishSaved(false); await flush();
  assert.ok(g2.length && !('live' in g2[0]), 'a sessão sem o campo ganhou live');
});
test('carregarVivos: lista e brindes do clubApi; fase 3 ausente marca liveMissing; sem internet mantém o último resultado', async () => {
  const sb = app(() => Promise.resolve()); sb.T.member = true;
  assert.strictEqual(typeof sb.carregarVivos, 'function', 'carregarVivos não encontrada');
  const lista = [{ uid: 'v1', owner_id: 'u9', display_name: 'Ana', cigar_name: 'Montecristo Nº 4', started_at: '2026-11-28T20:00:00Z', live_at: '2026-11-28T20:10:00Z' }];
  let falhar = null;
  sb.clubApi = {
    live: () => falhar ? Promise.reject(new Error(falhar)) : Promise.resolve({ data: lista, error: null }),
    reacoes: uids => Promise.resolve({ data: [{ session_uid: 'v1', user_id: 'u2' }, { session_uid: 'v1', user_id: 'u7' }], error: null })
  };
  await sb.carregarVivos();
  assert.deepStrictEqual(plain(sb.cloud.vivos).map(x => x.uid), ['v1']);
  assert.deepStrictEqual(plain(sb.cloud.vivosBrindes), { v1: ['u2', 'u7'] });
  assert.ok(sb.cloud.vivosAt > 0);
  falhar = 'Failed to fetch';
  await sb.carregarVivos();
  assert.deepStrictEqual(plain(sb.cloud.vivos).map(x => x.uid), ['v1'], 'sem internet apagou a lista');
  assert.ok(!sb.cloud.liveMissing);
  sb.clubApi.live = () => Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'Could not find the function public.club_live' } });
  await sb.carregarVivos();
  assert.strictEqual(sb.cloud.liveMissing, true);
  const sb2 = app(() => Promise.resolve()); let chamou = 0;
  sb2.clubApi = { live: () => { chamou++; return Promise.resolve({ data: [], error: null }); } };
  await sb2.carregarVivos();
  assert.strictEqual(chamou, 0, 'consultou sem ser membro');
});
test('carregarRecebidos conta as buscas que não acham o uid (a sessão ainda não chegou ao clube)', async () => {
  const sb = app(() => Promise.resolve()); sb.T.member = true;
  sb.clubApi = { sessaoUid: () => Promise.resolve({ data: null, error: null }) };
  sb.draft = { id: 's1', status: 'aberta', live: true, thirds: [] };
  await sb.carregarRecebidos(); await sb.carregarRecebidos();
  assert.strictEqual(sb.cloud.meuVivo && sb.cloud.meuVivo.semUid, 2);
});
test('carregarRecebidos: busca o uid da sessão ao vivo uma vez e traz brindes e comentários com o nome', async () => {
  const sb = app(() => Promise.resolve()); sb.T.member = true;
  assert.strictEqual(typeof sb.carregarRecebidos, 'function', 'carregarRecebidos não encontrada');
  let pedidosUid = 0;
  sb.clubApi = {
    sessaoUid: id => { pedidosUid++; return Promise.resolve({ data: { uid: 'U-' + id }, error: null }); },
    reacoes: uids => Promise.resolve({ data: [{ session_uid: uids[0], user_id: 'u7', created_at: '2026-11-28T20:05:00Z', profiles: { display_name: 'Ana' } }], error: null }),
    comentarios: uids => Promise.resolve({ data: [{ id: 'c1', session_uid: uids[0], user_id: 'u8', body: 'Boa fumada', created_at: '2026-11-28T20:06:00Z', profiles: { display_name: 'Bruno' } }], error: null })
  };
  sb.draft = { id: 's1', status: 'aberta', live: true, thirds: [] };
  await sb.carregarRecebidos(); await sb.carregarRecebidos();
  assert.strictEqual(pedidosUid, 1, 'buscou o uid mais de uma vez');
  const mv = plain(sb.cloud.meuVivo);
  assert.strictEqual(mv.uid, 'U-s1');
  assert.deepStrictEqual(mv.brindes.map(b => b.nome), ['Ana']);
  assert.deepStrictEqual(mv.comentarios.map(c => c.nome + ': ' + c.body), ['Bruno: Boa fumada']);
  sb.draft.live = false; let chamou = 0; sb.clubApi.reacoes = () => { chamou++; return Promise.resolve({ data: [], error: null }); };
  await sb.carregarRecebidos();
  assert.strictEqual(chamou, 0, 'consultou com a sessão fora de Fumando agora');
});

// ---- 2.40.0: adicionar e acender ----
const charutos = sb => sb.T.writes.filter(w => !w.thirds);
test('comecarEscolha com item do Catálogo cria o charuto no Arquivo e liga a sessão a ele', async () => {
  const sb = app(() => Promise.resolve()), it = sb.catalogItems().filter(x => x.strength && x.wrapper && x.bitola && x.country)[0];
  const s = sb.comecarEscolha({ t: 'cat', id: it.id }, { moment: 'Fim de noite', cut: 'Reto' }); await flush();
  const c = plain(sb.state.cigars[0]);
  assert.strictEqual(sb.state.cigars.length, 1);
  assert.deepStrictEqual([c.name, c.origin, c.vitola, c.strength, c.wrapper, c.status], [it.name, it.country, it.bitola, it.strength, it.wrapper, 'historico']);
  assert.deepStrictEqual([s.cigarId, s.cigarName, s.moment, s.cut], [c.id, it.name, 'Fim de noite', 'Reto']);
});
test('comecarEscolha: a força de varejo não entra no charuto', async () => {
  const sb = app(() => Promise.resolve()), it = sb.catalogItems().filter(x => !x.strength && x.forcaVarejo)[0];
  sb.comecarEscolha({ t: 'cat', id: it.id }, {});
  assert.strictEqual(sb.state.cigars[0].strength, 0);
});
test('comecarEscolha com nome novo cria só com o nome; com nome que já existe, usa o existente', async () => {
  const sb = app(() => Promise.resolve());
  const s = sb.comecarEscolha({ t: 'novo', id: 'Java Express' }, {}); await flush();
  const c = plain(sb.state.cigars[0]);
  assert.deepStrictEqual([c.name, c.origin, c.vitola, c.strength, c.wrapper, c.status], ['Java Express', '', '', 0, '', 'historico']);
  assert.strictEqual(s.cigarId, c.id);
  const sb2 = app(() => Promise.resolve()); sb2.state.cigars = [{ id: 'k1', name: 'Cohiba Siglo II', status: 'cesta' }];
  const s2 = sb2.comecarEscolha({ t: 'novo', id: 'COHIBA  siglo ii' }, {}); await flush();
  assert.deepStrictEqual([s2.cigarId, s2.cigarName, sb2.state.cigars.length, charutos(sb2).length], ['k1', 'Cohiba Siglo II', 1, 0]);
});
test('comecarEscolha com sessão aberta avisa e não cria charuto', async () => {
  const sb = app(() => Promise.resolve()); sb.state.sessions = [{ id: 'x', status: 'aberta', cigarName: 'Aberta' }];
  assert.strictEqual(sb.comecarEscolha({ t: 'novo', id: 'Java Express' }, {}), null);
  assert.deepStrictEqual([sb.state.cigars.length, sb.T.writes.length], [0, 0]);
  assert.strictEqual(sb.T.toasts[0], 'Termine ou retome a sessão em andamento primeiro.');
});
test('comecarEscolha: charuto que sumiu, item inexistente ou escolha vazia não começam', async () => {
  const sb = app(() => Promise.resolve());
  [{ t: 'acervo', id: 'nao' }, { t: 'cat', id: 'nao' }, { t: 'novo', id: '  ' }, null].forEach(e => assert.strictEqual(sb.comecarEscolha(e, {}), null, JSON.stringify(e)));
  assert.strictEqual(sb.T.writes.length, 0);
});
test('jaTenho: novo entra no Estoque; o da Cesta ganha Estoque; o do Estoque não regrava', async () => {
  const sb = app(() => Promise.resolve());
  sb.state.cigars = [{ id: 'k1', name: 'Cohiba Siglo II', status: 'cesta' }, { id: 'k2', name: 'Oliva', status: 'estoque' }];
  await sb.jaTenho({ t: 'novo', id: 'Java Express' });
  assert.strictEqual(sb.state.cigars.filter(c => c.name === 'Java Express')[0].status, 'estoque');
  await sb.jaTenho({ t: 'acervo', id: 'k1' });
  assert.strictEqual(sb.cigarById('k1').status, 'cesta,estoque');
  const n = sb.T.writes.length; await sb.jaTenho({ t: 'acervo', id: 'k2' });
  assert.strictEqual(sb.T.writes.length, n);
  assert.strictEqual(sb.T.toasts[0], 'No seu estoque: Java Express');
});
test('jaTenho com gravação que falha não diz que guardou', async () => {
  const sb = app(() => Promise.reject(new Error('cheio')));
  await sb.jaTenho({ t: 'novo', id: 'Java Express' }); await flush();
  assert.ok(sb.T.toasts.length >= 1 && !sb.T.toasts.some(t => /No seu estoque/.test(t)), JSON.stringify(sb.T.toasts));
});

(async () => {
  console.log('App: funções que gravam no armazenamento (com dublês)');
  let pass = 0, fail = 0;
  for (const [nome, fn] of testes) {
    try { await fn(); pass++; console.log('  ok   ' + nome); }
    catch (e) { fail++; console.log('  FAIL ' + nome + '\n       ' + e.message); }
  }
  console.log(`\n${pass} ok, ${fail} falha(s)`);
  process.exit(fail ? 1 : 0);
})();
