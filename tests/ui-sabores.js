/* Verificações de interface da roda de sabores, rodadas no navegador com o app aberto.
   Uso no console (ou javascript_tool): eval(await (await fetch('/tests/ui-sabores.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Não grava nada: abre uma sessão falsa só na memória (__t.sessao) e troca o gravador
   da sessão por um falso (__t.setSessionSaver), que só conta as chamadas. No fim, fecha a sessão e devolve o gravador. */
(async function () {
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  /* As fatias são <g> de SVG, que não têm .click(): o clique vai por evento. */
  function tap(el) { if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }
  function tecla(el, k) { if (el) el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }
  function fams() { return qa('#roda [data-act="roda-fam"]'); }
  function notas() { return qa('#roda [data-act="note"]'); }
  function fam(id) { return q('#roda [data-act="roda-fam"][data-id="' + id + '"]'); }
  function nota(n) { return q('#roda [data-act="note"][data-val="' + n + '"]'); }
  function texto(s) { var e = q(s); return e ? e.textContent : ''; }
  function cur() { var d = __t.sessao(); return d ? d.thirds[__t.state.step].notes : []; }
  function cabem() { return qa('#roda text[data-max]').every(function (t) { return t.getBBox().width <= +t.getAttribute('data-max') + 0.5; }); }
  function buscar(v) { var i = q('#sabor-q'); if (!i) return; i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }

  var S = __t.state, bk = { tab: S.tab, view: S.view, step: S.step, sec: S.contaSec }, nGrav = 0, gravAntes = null;
  var falsa = { id: 't-roda', cigarId: '', cigarName: 'Teste da roda', status: 'aberta', visibility: 'private', mission: 'flor', createdAt: new Date().toISOString(),
    timer: { acc: 0, running: false, resumedAt: null },
    thirds: [{ notes: ['Cedro'], intensity: 0, text: '' }, { notes: [], intensity: 0, text: '' }, { notes: [], intensity: 0, text: '' }] };
  try {
    gravAntes = __t.setSessionSaver(function () { nGrav++; return Promise.resolve(true); });
    __t.sessao(falsa); await wait(120);

    check('a roda fechada mostra 11 famílias', fams().length === 11);

    /* 2.21.0: tipo de corte na tela da sessão, ao lado do Momento. Tocar na marcada desmarca; o gravador falso conta a gravação. */
    var fsCorte = qa('fieldset').filter(function (f) { var l = f.querySelector('legend'); return !!l && l.textContent.trim() === 'Corte'; })[0];
    function cortes() { return qa('[data-act="set"][data-field="cut"]'); }
    check('a tela da sessão tem o fieldset "Corte" ao lado do Momento, com 5 opções de 44 px',
      !!fsCorte && cortes().length === 5 && cortes().map(function (b) { return b.textContent.trim(); }).join('|') === 'Reto (guilhotina)|Diagonal|Em V|Furador (punch)|Outro' &&
      cortes().every(function (b) { return b.getBoundingClientRect().height >= 43.5; }) &&
      !!q('[data-act="set"][data-field="moment"]') && fsCorte.parentNode === q('[data-act="set"][data-field="moment"]').closest('fieldset').parentNode);
    var gravC = nGrav;
    tap(cortes()[2]); await wait(80);
    check('tocar em "Em V" grava draft.cut e marca o botão', __t.sessao().cut === 'Em V' && cortes()[2].getAttribute('aria-pressed') === 'true');
    await wait(900);
    check('o corte vai ao gravador da sessão (falso)', nGrav > gravC);
    tap(cortes()[2]); await wait(80);
    check('tocar de novo na opção marcada desmarca', !__t.sessao().cut && cortes()[2].getAttribute('aria-pressed') === 'false');
    tap(cortes()[3]); await wait(60);
    check('Furador grava o valor curto, sem o "(punch)"', __t.sessao().cut === 'Furador');
    tap(cortes()[3]); await wait(60);

    /* Toque de verdade no anel de fora (raio 156, no meio de Especiarias): o elemento achado no ponto precisa abrir a família. */
    q('#roda').scrollIntoView({ block: 'center' }); await wait(30);
    var svg0 = q('#roda svg'), ang = (3 * 360 / 11 - 90) * Math.PI / 180, pt0 = svg0.createSVGPoint();
    pt0.x = 156 * Math.cos(ang); pt0.y = 156 * Math.sin(ang); pt0 = pt0.matrixTransform(svg0.getScreenCTM());
    var noAnel = document.elementFromPoint(pt0.x, pt0.y), alvoAnel = noAnel && noAnel.closest ? noAnel.closest('[data-act]') : null;
    tap(noAnel); await wait(30);
    check('tocar no anel de fora abre a família', !!alvoAnel && alvoAnel.getAttribute('data-id') === 'especiaria' && notas().length === 12);
    tap(q('#roda [data-act="roda-volta"]')); await wait(30);

    tap(fam('especiaria')); await wait(30);
    check('tocar numa família abre a roda nela', notas().length === 12 && texto('#roda-card').indexOf('Especiarias') >= 0);
    __t.render(); await wait(10);
    check('redesenhar sem abrir nem voltar não anima de novo', !q('#roda .anim-in'));

    tap(nota('Canela'));
    check('toque logo depois de abrir é ignorado', !!nota('Canela') && nota('Canela').getAttribute('aria-pressed') === 'false' && cur().indexOf('Canela') < 0);

    await wait(350); tap(nota('Canela'));
    check('tocar na nota marca no terço, mostra o cartão e o chip',
      cur().indexOf('Canela') >= 0 && texto('#roda-card').indexOf('Lembra:') >= 0 && !!q('#roda-sel [data-val="Canela"]'));

    tap(q('#roda-card [data-act="note"]'));
    check('o botão do cartão desmarca', cur().indexOf('Canela') < 0);

    tap(nota('Canela')); tap(q('#roda-sel [data-act="note"][data-val="Canela"]'));
    check('o chip tira a nota', cur().indexOf('Canela') < 0 && !q('#roda-sel [data-val="Canela"]'));

    tap(q('#roda [data-act="roda-volta"]'));
    check('voltar fecha a roda', fams().length === 11);

    buscar('chumbo');
    var achou = !!q('#sabor-res [data-val="Grafite"]');
    tap(q('#sabor-res [data-val="Grafite"]'));
    check('a busca acha pelo nome da imagem e marca',
      achou && cur().indexOf('Grafite') >= 0 && notas().length === 6 && (q('#sabor-q') || {}).value === 'chumbo' &&
      !!q('#sabor-res [data-val="Grafite"]') && q('#sabor-res [data-val="Grafite"]').getAttribute('aria-pressed') === 'true');

    function alto(el) { return !!el && el.getBoundingClientRect().height >= 43.5; }
    check('chips e resultados da busca com pelo menos 44 px de altura',
      qa('#roda-sel .opt').length > 0 && qa('#roda-sel .opt').every(alto) && qa('#sabor-res .opt').length > 0 && qa('#sabor-res .opt').every(alto));

    var inp = q('#sabor-q');
    /* Cursor no meio do texto: um campo recriado põe o cursor no fim ou no começo, então só passa se o app devolver a posição. */
    if (inp) { inp.focus(); buscar('canela'); inp.setSelectionRange(2, 2); }
    __t.render(); await wait(30);
    var ae = document.activeElement;
    check('a busca mantém o foco num redesenho', !!ae && ae.id === 'sabor-q' && ae.value === 'canela' && ae.selectionStart === 2 && ae.selectionEnd === 2);
    buscar('');

    tap(q('#roda [data-act="roda-volta"]')); await wait(30);
    var fr = fam('fruta'); if (fr) fr.focus();
    tecla(fr, 'Enter'); await wait(30);
    var foco = document.activeElement, abriu = notas().length === 10 && !!foco && foco.getAttribute && foco.getAttribute('data-act') === 'note';
    await wait(350);
    var v = foco && foco.getAttribute ? foco.getAttribute('data-val') : '';
    tecla(document.activeElement, 'Enter'); await wait(30);
    check('Enter abre a família e marca a nota pelo teclado',
      abriu && !!v && cur().indexOf(v) >= 0 && !!document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-val') === v);

    tap(q('#roda [data-act="roda-volta"]')); await wait(30);
    var cabeTudo = cabem(), naoCabe = [];
    var IDS = ['fruta', 'flor', 'planta', 'especiaria', 'terra', 'madeira', 'tostado', 'cacau', 'castanha', 'doce', 'gosto'];
    for (var fi = 0; fi < IDS.length; fi++) {
      tap(fam(IDS[fi])); await wait(20);
      if (!cabem()) { cabeTudo = false; naoCabe.push(IDS[fi]); }
      tap(q('#roda [data-act="roda-volta"]')); await wait(20);
    }
    check('nenhum rótulo passa do espaço da fatia (roda fechada e as 11 famílias abertas)' + (naoCabe.length ? ': ' + naoCabe.join(', ') : ''), cabeTudo && IDS.length === 11);

    tap(q('[data-act="step"][data-id="1"]')); await wait(60);
    check('trocar de terço fecha a roda e mostra as notas do terço',
      fams().length === 11 && texto('#roda-sel').indexOf('Nada marcado ainda.') >= 0 && __t.state.saborQ === '');

    var abrir = q('.mission [data-act="roda-fam"]');
    check('"Abrir na roda" tem pelo menos 44 px de altura', alto(abrir));
    window.scrollTo(0, 0); await wait(60);
    tap(abrir); await wait(700);
    var rr = q('#roda') ? q('#roda').getBoundingClientRect() : null;
    check('a missão pendente abre a família na roda', notas().length === 4);
    check('"Abrir na roda" leva a roda para a tela', !!rr && rr.top + rr.height / 2 > 0 && rr.top + rr.height / 2 < innerHeight);

    // ---- 2.12.1 ----
    tap(q('[data-act="step"][data-id="2"]')); await wait(60);
    __t.sessao().thirds[2].notes = [5]; __t.render(); await wait(30);
    tap(q('#roda-sel [data-act="note"][data-val="5"]')); await wait(30);
    check('nota que não é texto sai pelo chip', __t.sessao().thirds[2].notes.length === 0);

    __t.sessao().thirds[2].notes = ['Cedro']; __t.render(); await wait(30);
    var ch = q('#roda-sel [data-act="note"][data-val="Cedro"]'); if (ch) { ch.focus(); ch.click(); } await wait(30);
    var ae3 = document.activeElement;
    check('tirar o último chip leva o foco à roda, e não à busca',
      __t.sessao().thirds[2].notes.length === 0 && !!ae3 && !!ae3.closest && !!ae3.closest('#roda') && ae3.id !== 'sabor-q');

    var ab = q('.mission [data-act="roda-fam"]'); if (ab) { ab.focus(); ab.click(); } await wait(700);
    check('"Abrir na roda" com o foco passa o foco para a primeira nota', !!q('#roda [data-act="note"]') && document.activeElement === q('#roda [data-act="note"]'));

    var soltar, pronta = new Promise(function (r) { soltar = r; });
    Object.defineProperty(document, 'fonts', { value: { status: 'loading', ready: pronta }, configurable: true });
    __t.render(); await wait(30);
    var rot = q('#roda text[data-max]'); if (rot) rot.style.fontSize = '30px';
    soltar(); await wait(60);
    delete document.fonts;
    check('rodaFit roda de novo quando as fontes terminam de carregar', !!rot && rot.style.fontSize !== '30px');

    var svg = q('#roda svg'), k = svg ? svg.getBoundingClientRect().width / 360 : 0;
    function circulo(theta, r0, r1) { var s = Math.sin(theta * Math.PI / 360); return r1 * (1 - s) / (1 + s) >= r0 ? k * 2 * r1 * s / (1 + s) : 0; }
    check('alvo de toque de pelo menos 44 px (' + Math.round(circulo(360 / 11, 52, 140)) + ' e ' + Math.round(circulo(30, 52, 175)) + ' px)',
      circulo(360 / 11, 52, 140) >= 44 && circulo(30, 52, 175) >= 44);
    check('sem rolagem horizontal', document.documentElement.scrollWidth <= innerWidth);

    await wait(700);
    check('nada foi gravado no diário', nGrav >= 1 && !__t.state.sessions.some(function (s) { return s.id === 't-roda'; }));

    /* A lição não é aberta: abrir grava a leitura. O texto já está no <details> fechado. */
    __t.sessao(null); S.tab = 'aprender'; S.view = 'home'; __t.render(); await wait(80);
    var lic = q('details[data-lesson="paladar"]');
    check('a lição Treinando o paladar fala da roda', !!lic && lic.innerHTML.indexOf('a roda de sabores ajuda') >= 0);

    /* 2.21.0: painel "Corte e nota" no Paladar, com sessões concluídas só na memória (syncedAt = updatedAt: nunca sobem). */
    var sessAntes = S.sessions, upC = Date.now();
    function feita(i, cut, nota) { return { id: 'ui-cn' + i, cigarName: 'Teste ' + i, status: 'concluida', visibility: 'private', cut: cut, rating: nota,
      createdAt: new Date(upC - i * 86400000).toISOString(), endedAt: new Date(upC - i * 86400000).toISOString(), thirds: [], timer: { acc: 0, running: false }, updatedAt: upC, syncedAt: upC }; }
    S.sessions = [feita(1, 'Reto', 8), feita(2, 'Reto', 9), feita(3, 'Diagonal', 7), feita(4, 'Diagonal', 7.5), feita(5, 'Em V', 10)];
    S.tab = 'paladar'; __t.render(); await wait(80);
    var pc = qa('#app .panel').filter(function (p) { var h = p.querySelector('h3'); return !!h && h.textContent.trim() === 'Corte e nota'; })[0];
    check('Paladar: "Corte e nota" mostra Reto (8,5) e Diagonal, e deixa de fora o Em V (1 sessão)',
      !!pc && /Reto/.test(pc.textContent) && /8,5/.test(pc.textContent) && /Diagonal/.test(pc.textContent) && !/Em V/.test(pc.textContent) && pc.querySelectorAll('.hbars > *').length === 2);
    S.sessions = [feita(1, 'Reto', 8), feita(2, 'Reto', 9), feita(3, 'Diagonal', 7)]; __t.render(); await wait(80);
    check('Paladar: com só 1 corte com 2+ sessões, o painel não aparece',
      !qa('#app .panel h3').some(function (h) { return h.textContent.trim() === 'Corte e nota'; }));
    S.sessions = sessAntes; __t.render(); await wait(40);
  } catch (e) {
    check('sem exceção no teste: ' + e.message, false);
  } finally {
    if (typeof sessAntes !== 'undefined') S.sessions = sessAntes;
    if (__t.sessao) __t.sessao(null);
    if (gravAntes && __t.setSessionSaver) __t.setSessionSaver(gravAntes);
    S.tab = bk.tab; S.view = bk.view; S.step = bk.step; S.contaSec = bk.sec;
    __t.render(); await wait(60);
  }
  var falhas = R.filter(function (s) { return s.indexOf('FAIL') === 0; }).length;
  return { ok: falhas === 0, falhas: falhas, resultados: R };
})();
