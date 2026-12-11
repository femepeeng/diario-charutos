/* Verificações do botão de tema no cabeçalho (2.28.0), rodadas no navegador com o app aberto.
   Uso: eval(await (await fetch('/tests/ui-tema.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Não grava no diário: só mexe na chave localStorage diario-tema e no
   atributo data-theme, e devolve os dois (e state.tab/view/contaSec) no fim. */
(async function () {
  var R = [], S = __t.state, html = document.documentElement, wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function bt() { return document.querySelector('#app header.top [data-act="tema"]'); }
  function claroSist() { return matchMedia('(prefers-color-scheme: light)').matches; }
  function efetivo() { var a = html.getAttribute('data-theme'); return a === 'light' || a === 'dark' ? a : (claroSist() ? 'light' : 'dark'); }
  function meta() { var m = document.querySelector('meta[name="theme-color"]'); return m ? m.getAttribute('content').toUpperCase() : ''; }
  var antes = { chave: localStorage.getItem('diario-tema'), attr: html.getAttribute('data-theme'), tab: S.tab, view: S.view, contaSec: S.contaSec, meta: meta() };
  try {
    var abas = ['inicio', 'acervo', 'historico', 'paladar', 'cesta', 'conta'];
    for (var i = 0; i < abas.length; i++) {
      S.view = 'home'; S.tab = abas[i]; __t.render(); await wait(30);
      var b = bt(), r = b && b.getBoundingClientRect();
      check('aba ' + abas[i] + ': botão de tema no cabeçalho, 44 px ou mais', !!b && r.width >= 43.5 && r.height >= 43.5);
    }
    S.tab = 'inicio'; __t.render(); await wait(30);
    var t0 = efetivo(), b0 = bt();
    check('rótulo diz o tema para o qual o toque leva', b0 && b0.getAttribute('aria-label') === (t0 === 'dark' ? 'Usar o tema claro' : 'Usar o tema escuro'));
    b0.focus(); b0.click(); await wait(30);
    var t1 = efetivo();
    check('o toque troca o tema', t1 !== t0 && html.getAttribute('data-theme') === t1);
    check('a escolha fica guardada (diario-tema)', localStorage.getItem('diario-tema') === t1);
    check('a cor da barra do sistema acompanha', meta() === (t1 === 'light' ? '#E9E1D2' : '#15100C'));
    check('o rótulo muda e o foco fica no botão', bt() && bt().getAttribute('aria-label') === (t1 === 'dark' ? 'Usar o tema claro' : 'Usar o tema escuro') && document.activeElement === bt());
    S.tab = 'acervo'; __t.render(); await wait(30);
    check('a escolha vale nas outras abas', efetivo() === t1 && bt() && bt().getAttribute('aria-label') === (t1 === 'dark' ? 'Usar o tema claro' : 'Usar o tema escuro'));
    bt().click(); await wait(30);
    check('o segundo toque volta ao tema de antes', efetivo() === t0 && localStorage.getItem('diario-tema') === t0);
    var w0 = innerWidth;
    check('sem rolagem horizontal (' + w0 + ' px)', document.documentElement.scrollWidth <= w0);
    var hdr = document.querySelector('#app header.top .toprow'), h1 = hdr && hdr.querySelector('h1');
    check('o título não fica por baixo dos botões', !!h1 && h1.getBoundingClientRect().right <= bt().getBoundingClientRect().left + 0.5);
  } catch (e) { check('sem erro: ' + e.message, false); }
  finally {
    if (antes.chave == null) localStorage.removeItem('diario-tema'); else localStorage.setItem('diario-tema', antes.chave);
    if (antes.attr == null) html.removeAttribute('data-theme'); else html.setAttribute('data-theme', antes.attr);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', antes.meta);
    S.tab = antes.tab; S.view = antes.view; S.contaSec = antes.contaSec; __t.render();
  }
  var falhas = R.filter(function (x) { return x.indexOf('FAIL') === 0; }).length;
  return { ok: !falhas, falhas: falhas, resultados: R };
})();
