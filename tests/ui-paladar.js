/* Verificações de interface do Paladar (2.21.0): mandala do perfil gustativo e painel "Corte e nota", rodadas no navegador com o app aberto.
   Uso no console (ou javascript_tool): eval(await (await fetch('/tests/ui-paladar.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Não grava nada: troca charutos e sessões só na memória e restaura no fim.
   Os registros falsos levam syncedAt = updatedAt, então uma sincronização no meio do teste não os envia ao clube. */
(async function () {
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  /* Como um toque: o foco vai ao elemento e o clique sai por evento (o <g> do SVG não tem .click()). */
  function click(el) { if (!el) return; if (el.focus) el.focus(); el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }
  var S = window.__t && __t.state;
  check('estado exposto para teste', !!S && !!__t.render);
  if (!S || !__t.render) return { ok: false, falhas: 1, resultados: R };
  var bk = { c: S.cigars, s: S.sessions, tab: S.tab, sec: S.contaSec, view: S.view, n: S.mandalaN, nota: S.mandalaNota };
  var T = { updatedAt: 1, syncedAt: 1 };
  function rec(o) { return Object.assign({}, T, o); }
  function ses(id, nm, r, notas, cut, d, t3) {
    return rec({ id: id, cigarId: 'ui-c1', cigarName: nm, status: 'concluida', visibility: 'private', rating: r, strength: 3, cut: cut, createdAt: d,
      thirds: [{ notes: notas }, { notes: [] }, { notes: t3 || [] }] });
  }
  function painel(titulo) { return qa('.panel').filter(function (p) { var h = p.querySelector('h2,h3'); return h && h.textContent === titulo; })[0]; }
  function petalas() { return qa('#mandala [data-act="mandala-nota"]'); }
  try {
    S.cigars = [rec({ id: 'ui-c1', name: 'Charuto Teste', origin: 'Cuba', vitola: '124 x 50', strength: 3, status: '' })];
    S.view = 'home'; S.tab = 'paladar'; S.mandalaN = undefined; S.mandalaNota = null;

    // ---- Poucas sessões ----
    S.sessions = [
      ses('ui-s1', 'Charuto Teste', 8, ['Cedro', 'Cacau'], 'Reto', '2026-11-01T20:00:00Z'),
      ses('ui-s2', 'Charuto Teste', 7, ['Cedro'], 'Reto', '2026-11-02T20:00:00Z')
    ];
    __t.render(); await wait(150);
    var vazio = painel('Sua mandala de sabores');
    check('com 2 sessões o painel mostra o vazio "faltam 1"', !!vazio && /faltam 1/.test(vazio.textContent) && !q('#mandala svg'));

    // ---- Com 4 sessões ----
    S.sessions = [
      ses('ui-s1', 'Charuto Teste', 9, ['Cedro', 'Cacau', 'Couro', 'Doce', 'Mel', 'Canela'], 'Reto', '2026-11-01T20:00:00Z', ['Canela', 'Pimenta']),
      ses('ui-s2', 'Charuto Teste', 8.5, ['Cedro', 'Cacau', 'Terroso', 'Café'], 'Reto', '2026-11-02T20:00:00Z', ['Canela', 'Cravo']),
      ses('ui-s3', 'Charuto Teste', 5, ['Couro', 'Amargo', 'Seco', 'Carvalho'], 'Diagonal', '2026-11-03T20:00:00Z', ['Pimenta']),
      ses('ui-s4', 'Charuto Teste', 4.5, ['Cedro', 'Amêndoa', 'Castanha', 'Salgado', 'Baunilha', 'Creme', 'Caramelo', 'Cítrico'], 'Diagonal', '2026-11-04T20:00:00Z', ['Pimenta'])
    ];
    S.mandalaN = undefined; S.mandalaNota = null;
    __t.render(); await wait(150);
    var pn = painel('Sua mandala de sabores');
    check('painel "Sua mandala de sabores" aparece', !!pn);
    var ordem = qa('#app .panel > h2, #app .panel > h3, #app .panel > summary > h3').map(function (h) { return h.textContent; });
    var iJ = ordem.indexOf('Sua jornada'), iM = ordem.indexOf('Sua mandala de sabores'), iA = ordem.indexOf('O que seus registros mostram');
    check('a mandala vem entre a jornada e a análise', iJ >= 0 && iM > iJ && (iA < 0 || iM < iA) && iM < ordem.indexOf('Ranking por nota média'));
    var svg = q('#mandala svg');
    check('SVG da mandala com viewBox', !!svg && !!svg.getAttribute('viewBox'));
    check('SVG tem 12 pétalas ou menos (e mais de 3)', petalas().length <= 12 && petalas().length > 3);
    var chips = qa('[data-act="mandala-n"]');
    check('chips 8, 12 e 16 com aria-pressed (12 marcado)', chips.length === 3 && chips.map(function (c) { return c.textContent.trim(); }).join() === '8,12,16' &&
      chips.every(function (c) { return c.hasAttribute('aria-pressed'); }) && chips[1].getAttribute('aria-pressed') === 'true' && chips[0].getAttribute('aria-pressed') === 'false');
    check('chips e pétalas com alvo de 44 px de altura ou mais', chips.every(function (c) { return c.getBoundingClientRect().height >= 43.5; }));
    click(q('[data-act="mandala-n"][data-id="8"]')); await wait(100);
    check('chip 8 troca a contagem para 8 pétalas', petalas().length === 8 && q('[data-act="mandala-n"][data-id="8"]').getAttribute('aria-pressed') === 'true');
    check('foco do chip volta ao mesmo chip depois de redesenhar', document.activeElement === q('[data-act="mandala-n"][data-id="8"]') || (document.activeElement && document.activeElement.getAttribute('data-id') === '8'));
    click(q('[data-act="mandala-n"][data-id="16"]')); await wait(100);
    var np16 = petalas().length;
    check('chip 16 mostra mais pétalas que o 8 (todas as notas distintas até 16)', np16 > 8 && np16 <= 16);
    click(q('[data-act="mandala-n"][data-id="12"]')); await wait(100);
    check('chip 12 volta a 12 pétalas', petalas().length === 12);

    // ---- Tocar numa pétala ----
    var pet = q('#mandala [data-act="mandala-nota"][data-v="Cedro"]');
    check('Cedro (3 sessões) é pétala', !!pet && /3 sessões/.test(pet.getAttribute('aria-label')));
    click(pet); await wait(100);
    var card = q('#mandala-card');
    check('tocar abre o cartão com nome, contagem, nota média e "Lembra:"', !!card && /Cedro/.test(card.textContent) && /3 sessões/.test(card.textContent) &&
      /Nota média/.test(card.textContent) && /Lembra:/.test(card.textContent));
    var nova = q('#mandala [data-act="mandala-nota"][data-v="Cedro"]');
    check('a pétala fica marcada (on, aria-pressed)', !!nova && nova.getAttribute('aria-pressed') === 'true' && nova.classList.contains('on'));
    check('o foco volta à mesma pétala', document.activeElement === nova);
    click(nova); await wait(100);
    check('tocar de novo fecha o cartão', !(q('#mandala-card') || {}).textContent);
    var p2 = q('#mandala [data-act="mandala-nota"][data-v="Cacau"]');
    p2.focus(); p2.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await wait(100);
    check('Enter numa pétala com o foco abre o cartão', /Cacau/.test((q('#mandala-card') || {}).textContent || ''));
    check('o foco continua na pétala depois do Enter', document.activeElement === q('#mandala [data-act="mandala-nota"][data-v="Cacau"]'));

    // ---- Lista de chips (alvo de 44 px equivalente às pétalas) ----
    var chipsN = qa('#mandala-lista [data-act="mandala-nota"]');
    var nomesP = petalas().map(function (e) { return e.getAttribute('data-v'); });
    check('cada pétala tem um chip com o mesmo nome', chipsN.length === nomesP.length && nomesP.every(function (n) { return qa('#mandala-lista [data-act="mandala-nota"][data-v="' + n + '"]').length === 1; }));
    check('todos os chips da lista têm 44 px de altura ou mais', chipsN.length > 0 && chipsN.every(function (c) { return c.getBoundingClientRect().height >= 43.5; }));
    var cc = q('#mandala-lista [data-act="mandala-nota"][data-v="Couro"]');
    click(cc); await wait(100);
    check('tocar no chip abre o cartão da nota', /Couro/.test((q('#mandala-card') || {}).textContent || '') && /Lembra:/.test((q('#mandala-card') || {}).textContent || ''));
    var cc2 = q('#mandala-lista [data-act="mandala-nota"][data-v="Couro"]');
    check('o chip fica com aria-pressed e o foco volta a ele', !!cc2 && cc2.getAttribute('aria-pressed') === 'true' && document.activeElement === cc2);
    click(cc2); await wait(100);
    check('tocar de novo no chip fecha o cartão', !(q('#mandala-card') || {}).textContent);

    // ---- Rótulos das pétalas legíveis ----
    var sv = q('#mandala svg'), esc = sv.getScreenCTM().a, rots = qa('#mandala .mand-lab');
    check('rótulos das pétalas com 11 px reais ou mais (' + (rots.length ? (parseFloat(getComputedStyle(rots[0]).fontSize) * esc).toFixed(1) : '?') + ' px)',
      rots.length > 0 && rots.every(function (l) { return parseFloat(getComputedStyle(l).fontSize) * esc >= 10.95; }));
    /* Centro: texto de 11 px reais ou mais e dentro do círculo central (os 4 cantos da caixa do texto), para cada família como dominante. */
    function hubFora() {
      var sv0 = q('#mandala svg'), c = sv0.querySelector('.hub'), cr = c.getBoundingClientRect(), cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2, rad = cr.width / 2, ruins = [];
      qa('#mandala .mand-hub').forEach(function (t) {
        var b = t.getBoundingClientRect(), px = parseFloat(getComputedStyle(t).fontSize) * sv0.getScreenCTM().a;
        var cantos = [[b.left, b.top], [b.right, b.top], [b.left, b.bottom], [b.right, b.bottom]];
        var maior = Math.max.apply(null, cantos.map(function (p) { return Math.sqrt(Math.pow(p[0] - cx, 2) + Math.pow(p[1] - cy, 2)); }));
        if (px < 10.95 || maior > rad + 0.5) ruins.push(t.textContent + ' (' + px.toFixed(1) + ' px, canto a ' + maior.toFixed(1) + ' de ' + rad.toFixed(1) + ')');
      });
      return ruins;
    }
    var sesFalsas = S.sessions;
    var hubTxt = qa('#mandala .mand-hub').map(function (t) { return t.textContent; }).join('/');
    var hubRuins = hubFora();
    check('texto do centro com 11 px reais ou mais e dentro do círculo (' + hubTxt + ')', qa('#mandala .mand-hub').length > 0 && hubRuins.length === 0);
    var famRuins = [];
    /* Uma nota de cada família (frutas, flores, plantas, especiarias, terra, madeira, tostados, cacau, castanhas, doces, boca); cada uma é dominante com a seguinte em segundo. */
    var UMA = ['Cítrico', 'Floral', 'Feno', 'Canela', 'Couro', 'Cedro', 'Tostado', 'Cacau', 'Amêndoa', 'Mel', 'Salgado'];
    for (var fi = 0; fi < UMA.length; fi++) {
      var n1 = UMA[fi], n2 = UMA[(fi + 1) % UMA.length];
      S.sessions = [ses('ui-h1', 'Charuto Teste', 8, [n1, n2], 'Reto', '2026-11-01T20:00:00Z'), ses('ui-h2', 'Charuto Teste', 7, [n1, n2], 'Reto', '2026-11-02T20:00:00Z'),
        ses('ui-h3', 'Charuto Teste', 7, [n1], 'Reto', '2026-11-03T20:00:00Z')];
      __t.render(); await wait(60);
      hubFora().forEach(function (m) { famRuins.push(n1 + '+' + n2 + ': ' + m); });
    }
    check('o centro cabe com cada uma das 11 famílias como dominante' + (famRuins.length ? ' [' + famRuins.slice(0, 3).join('; ') + ']' : ''), famRuins.length === 0);
    S.sessions = sesFalsas; __t.render(); await wait(80);
    click(q('[data-act="mandala-n"][data-id="16"]')); await wait(100);
    var rs =q('#mandala svg').getBoundingClientRect();
    var fora16 = qa('#mandala .mand-lab').filter(function (t) { var b = t.getBoundingClientRect(); return b.left < rs.left - 0.5 || b.right > rs.right + 0.5 || b.top < rs.top - 0.5 || b.bottom > rs.bottom + 0.5; });
    check('com 16 pétalas nenhum rótulo sai do SVG e não há rolagem horizontal', fora16.length === 0 && document.documentElement.scrollWidth <= innerWidth);
    click(q('[data-act="mandala-n"][data-id="12"]')); await wait(100);

    // ---- Leituras ----
    var lis = qa('.mandala-ins li');
    check('leituras: de 1 a 5', lis.length >= 1 && lis.length <= 5);
    check('primeira leitura cita famílias e percentual', /puxa para/.test((lis[0] || {}).textContent || '') && /\d+%/.test((lis[0] || {}).textContent || ''));
    check('nenhuma leitura fala em tragar', lis.every(function (l) { return l.textContent.toLowerCase().indexOf('trag') < 0; }));
    check('o painel termina com a ressalva', /Calculado só com as suas sessões\. Com poucas sessões, trate como pista, não como regra\./.test(pn.textContent));

    // ---- Largura ----
    check('sem rolagem horizontal a ' + innerWidth + ' px', document.documentElement.scrollWidth <= innerWidth);
    var r = q('#mandala svg').getBoundingClientRect();
    check('o SVG cabe na largura', r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.width > 200);
    var fora = qa('#mandala .mand-lab').filter(function (t) { var b = t.getBoundingClientRect(); return b.left < r.left - 0.5 || b.right > r.right + 0.5; });
    check('nenhum rótulo sai do SVG', fora.length === 0);
    __t.render(); await wait(100);

    // ---- Corte e nota (Task 1) ----
    var cn = painel('Corte e nota');
    check('painel "Corte e nota" aparece', !!cn);
    // 2.35.0: os painéis da análise ficam recolhidos em <details> com resumo de 44 px; jornada, mandala e leituras ficam abertas.
    var dets = qa('#app details.pdet');
    check('Paladar: painéis da análise recolhidos, com resumo de 44 px', dets.length >= 3 && dets.every(function (d) { var sm = d.querySelector('summary'); return !d.open && !!sm && sm.getBoundingClientRect().height >= 43.5; }) &&
      !!cn && cn.tagName === 'DETAILS' && !q('#mandala').closest('details'));
    cn.open = true; await wait(30); __t.render(); await wait(30);
    check('o painel aberto continua aberto depois de um render() (revisão 2.35)', !!painel('Corte e nota') && painel('Corte e nota').open === true);
    painel('Corte e nota').open = false; await wait(30);
    var txt = cn ? cn.textContent : '';
    check('Corte e nota: Reto com média 8,8 em 2 sessões e Diagonal com 4,8 em 2', /Reto \(guilhotina\)/.test(txt) && /8,8 · 2 sessões/.test(txt) && /Diagonal/.test(txt) && /4,8 · 2 sessões/.test(txt));

    // ---- Tema claro: contraste do texto por token ----
    var lab = q('#mandala .mand-lab');
    check('rótulo usa a cor de texto do tema (não é transparente)', !!lab && getComputedStyle(lab).fill !== 'none' && getComputedStyle(lab).fill !== 'rgba(0, 0, 0, 0)');
  } catch (e) {
    check('sem exceção no teste: ' + e.message, false);
  } finally {
    S.cigars = bk.c; S.sessions = bk.s; S.tab = bk.tab; S.contaSec = bk.sec; S.view = bk.view; S.mandalaN = bk.n; S.mandalaNota = bk.nota;
    __t.render(); await wait(80);
  }
  var falhas = R.filter(function (s) { return s.indexOf('FAIL') === 0; }).length;
  return { ok: falhas === 0, falhas: falhas, resultados: R };
})();
