/* Verificações de interface da ficha do charuto e do "Antes de acender" (2.41.0), rodadas no navegador com o app aberto.
   Uso no console (ou javascript_tool): eval(await (await fetch('/tests/ui-ficha.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Não grava nada: troca charutos e sessões só na memória, com um gravador de sessão falso. No fim, restaura tudo. */
(async function () {
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s, em) { return Array.prototype.slice.call((em || document).querySelectorAll(s)); }
  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  /* {País: 'Nicarágua', …} da primeira lista da ficha, na ordem da tela. */
  function linhas(el) { var o = {}, dl = el && el.querySelector('.ficha dl'); qa('dt', dl || document.createElement('i')).forEach(function (dt) { o[txt(dt)] = txt(dt.nextElementSibling); }); return o; }
  function dicas() { return qa('.hint li').map(txt); }
  function cabe() { return document.documentElement.scrollWidth <= innerWidth; }
  function terco(i) { q('[role="tab"][data-act="step"][data-id="' + i + '"]').click(); return wait(80); }
  function sessao(id, cigarId, nome, extra) { return Object.assign({ id: id, cigarId: cigarId, cigarName: nome, status: 'aberta', visibility: 'private', mission: 'flor', createdAt: new Date().toISOString(),
    timer: { acc: 0, running: false, resumedAt: null }, thirds: [0, 1, 2].map(function () { return { notes: [], intensity: 0, text: '' }; }) }, extra || {}); }
  var S = __t.state, bk = { c: S.cigars, s: S.sessions, tab: S.tab, view: S.view, step: S.step, est: S.estudo, acv: S.acvFilter, det: S.detailId }, gravAntes = null;
  var MEL = 'Oliva Serie V Melanio Robusto', FIVE = 'País,Capa,Capote,Recheio,Formato', ontem = new Date(Date.now() - 864e5).toISOString();
  try {
    gravAntes = __t.setSessionSaver(function () { return Promise.resolve(true); });
    S.cigars = [{ id: 'f-mel', name: MEL, status: 'estoque', strength: 4 }, { id: 'f-nada', name: 'Charuto <b>"da" feira</b> & cia', status: 'estoque' }];
    S.sessions = [sessao('f-velha', 'f-mel', MEL, { status: 'concluida', createdAt: ontem, finishedAt: ontem, durationMin: 60, draw: 'Presa', burn: 'Uniforme', feel: 'Bem' })];
    __t.sessao(sessao('f-1', 'f-mel', MEL)); await wait(120);

    check('1º terço: "Antes de acender" fala deste charuto, na ordem aprovada', txt(q('.hint b')) === 'Antes de acender' && dicas().join('|') ===
      'Corte reto, no máximo 2 a 3 mm.|Ring 52, grosso: gire mais tempo até o pé acender por igual.|Encorpado (4 de 5): coma antes e vá devagar.|Na sua última vez: tiragem presa. Confira antes de acender.');
    var f = q('#ficha-sessao'), l = linhas(f);
    check('a ficha da sessão mostra país, capa, capote, recheio e formato, nessa ordem', Object.keys(l).join() === FIVE && l['País'] === 'Nicarágua' && l.Capa === 'Sumatra, cultivada no Equador' &&
      l.Capote === 'Nicarágua' && l.Recheio === 'Nicarágua (Jalapa)' && l.Formato === 'Robusto, 127 mm, ring 52');
    var d = f.querySelector('details'), su = d && d.querySelector('summary');
    check('"Ver ficha completa" vem fechado, com 44 px, e abre o resto', !!d && !d.open && txt(su) === 'Ver ficha completa' && su.getBoundingClientRect().height >= 43.5 && (su.click(), d.open) && /Duração típica/.test(txt(d)));
    check('sem rolagem horizontal no 1º terço', cabe());
    for (var i = 1; i < 3; i++) {
      await terco(i);
      check((i + 1) + 'º terço: a ficha continua à vista, sem "Antes de acender" e sem rolagem horizontal', linhas(q('#ficha-sessao')).Recheio === 'Nicarágua (Jalapa)' && !/Antes de acender/.test(txt(q('.hint'))) && !!q('.hint') && cabe());
    }
    await terco(3);
    check('no Fechamento a ficha não aparece', !q('#ficha-sessao'));

    __t.sessao(sessao('f-2', 'f-nada', S.cigars[1].name)); await wait(80);
    l = linhas(q('#ficha-sessao'));
    check('charuto sem dado: "sem informação" nas cinco linhas, só dicas gerais e nada vira HTML', FIVE.split(',').every(function (k) { return l[k] === 'sem informação'; }) && dicas().length === 2 && !q('#ficha-sessao b, .hint li b') && cabe());
    __t.sessao(sessao('f-3', '', MEL)); await wait(80);
    check('charuto digitado, fora do Acervo, também tem a ficha', linhas(q('#ficha-sessao')).Recheio === 'Nicarágua (Jalapa)');
    __t.sessao(sessao('f-velha', 'f-mel', MEL, { status: 'concluida', draw: 'Presa' })); await wait(80);
    check('ao editar um registro, nem ficha nem "Antes de acender"', !q('#ficha-sessao') && !q('.hint li'));
    __t.sessao(null); await wait(60);

    S.view = 'home'; S.tab = 'acervo'; S.acvFilter = 'estoque'; __t.render(); await wait(80);
    var ac = qa('#app .card details').filter(function (x) { return txt(x.querySelector('summary')) === 'Ficha do charuto'; }); ac.forEach(function (x) { x.open = true; });
    var l1 = linhas(ac[0]), l2 = linhas(ac[1]);
    check('Acervo: cada cartão tem a ficha nova, e só o que falta pede a bitola e a capa', ac.length === 2 && l1.Recheio === 'Nicarágua (Jalapa)' && l1.Capote === 'Nicarágua' && !/Informe a bitola/.test(txt(ac[0])) &&
      l2.Recheio === 'sem informação' && /Informe a bitola/.test(txt(ac[1])) && /Escolha a capa em Editar/.test(txt(ac[1])) && cabe());
    S.detailId = 'f-velha'; S.view = 'detail'; __t.render(); await wait(80);
    var hi = qa('#app details').filter(function (x) { return txt(x.querySelector('summary')) === 'Ficha do charuto'; })[0]; if (hi) hi.open = true;
    check('Histórico: a sessão guardada mostra a ficha nova', !!hi && Object.keys(linhas(hi)).join() === FIVE && linhas(hi).Capa === 'Sumatra, cultivada no Equador' && cabe());

    var it = __t.catalogItems().filter(function (x) { return x.name === MEL; })[0];
    S.estudo = null; S.view = 'home'; S.tab = 'acervo'; S.acvFilter = 'estoque'; __t.render(); await wait(80);
    q('[data-act="estudo-abrir"]').click(); await wait(150); S.estudo.q = MEL; S.estudo.ficha = it.id; __t.render(); await wait(200);
    l = linhas(q('#estudo-lista .efc'));
    check('Catálogo: a ficha tem as cinco linhas uma vez só', Object.keys(l).slice(0, 5).join() === FIVE && qa('#estudo-lista .efc dt').filter(function (x) { return txt(x) === 'Formato'; }).length === 1 && cabe());
  } catch (e) { R.push('FAIL erro: ' + (e && e.stack || e)); }
  finally {
    __t.sessao(null); if (gravAntes) __t.setSessionSaver(gravAntes);
    S.cigars = bk.c; S.sessions = bk.s; S.tab = bk.tab; S.view = bk.view; S.step = bk.step; S.estudo = bk.est; S.acvFilter = bk.acv; S.detailId = bk.det; __t.render(); await wait(60);
  }
  var falhas = R.filter(function (s) { return s.indexOf('FAIL') === 0; }).length;
  return { ok: falhas === 0, falhas: falhas, resultados: R };
})();
