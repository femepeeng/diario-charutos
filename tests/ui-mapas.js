/* Verificações de interface dos Mapas do paladar (2.27.0): entradas, seções, listas por toque, "Ver no Catálogo", painéis iguais aos do Paladar,
   ilustrações, largura, rótulos, cores nos dois temas e nenhuma gravação. Rodadas no navegador com o app aberto.
   Uso no console (ou javascript_tool): eval(await (await fetch('/tests/ui-mapas.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Não grava nada: troca charutos e sessões só na memória e restaura no fim
   (S.cigars, S.sessions, S.tab, S.view, S.contaSec, S.acvFilter, S.estudo, S.mapas, o tema e a rolagem). Os registros falsos levam syncedAt = updatedAt. */
(async function () {
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function act(a, id) { return q('[data-act="' + a + '"]' + (id != null ? '[data-id="' + CSS.escape(id) + '"]' : '')); }
  function click(el) { if (!el) return; if (el.focus) el.focus(); el.click(); }
  function painel(root, titulo) { return Array.prototype.slice.call(root.querySelectorAll('.panel')).filter(function (p) { var h = p.querySelector('h3'); return h && h.textContent === titulo; })[0]; }
  function lum(c) { var m = String(c).match(/[\d.]+/g); if (!m) return 0; return 0.2126 * ch(+m[0]) + 0.7152 * ch(+m[1]) + 0.0722 * ch(+m[2]);
    function ch(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); } }
  function contraste(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  var S = window.__t && __t.state;
  check('estado e ganchos expostos para teste', !!S && !!__t.render && !!__t.mapasDados && !!__t.estudoProvados && !!__t.renderN);
  if (!S || !__t.render || !__t.mapasDados) return { ok: false, falhas: 1, resultados: R };
  var bk = { c: S.cigars, s: S.sessions, tab: S.tab, view: S.view, sec: S.contaSec, acv: S.acvFilter, estudo: S.estudo, mapas: S.mapas, tema: document.documentElement.getAttribute('data-theme'), y: window.scrollY };
  var lsAntes = Object.keys(localStorage).sort().join('|');
  var proto = window.IDBObjectStore && IDBObjectStore.prototype, gravou = 0, orig = {};
  if (proto) ['put', 'add', 'delete', 'clear'].forEach(function (k) { orig[k] = proto[k]; proto[k] = function () { gravou++; return orig[k].apply(this, arguments); }; });
  var T = { updatedAt: 1, syncedAt: 1 };
  function rec(o) { return Object.assign({}, T, o); }
  try {
    var cat = __t.catalogItems();
    var cub = cat.filter(function (i) { return i.country === 'Cuba' && i.p; });
    var A = cub[0], B = cub[1], C = cat.filter(function (i) { return i.country && i.country !== 'Cuba' && i.p; })[0];
    function ses(id, cid, nm, r, f, notas, d, rebuy) {
      return rec({ id: id, cigarId: cid, cigarName: nm, status: 'concluida', visibility: 'private', rating: r, strength: f, rebuy: rebuy || '', createdAt: d, endedAt: d, moment: 'Noite',
        thirds: [{ notes: notas }, { notes: [] }, { notes: [] }] });
    }
    var CIG = [rec({ id: 'ui-m1', name: A.name, vitola: A.bitola, strength: 1, status: '' }), rec({ id: 'ui-m2', name: B.name, vitola: B.bitola, strength: 3, status: 'estoque' }),
      rec({ id: 'ui-m3', name: C.name, vitola: C.bitola, strength: 3, status: '' })];
    var SES = [ses('ui-ms1', 'ui-m1', A.name, 9, 4, ['Cedro', 'Cacau'], '2026-11-01T20:00:00Z', 'Sim'), ses('ui-ms2', 'ui-m1', A.name, 8, 4, ['Cedro', 'Café'], '2026-11-03T20:00:00Z', 'Sim'),
      ses('ui-ms3', 'ui-m3', C.name, 5, 2, ['Couro', 'Café'], '2026-11-05T20:00:00Z', 'Não'), ses('ui-ms4', 'ui-m3', C.name, 6, 2, ['Couro', 'Cacau'], '2026-11-07T20:00:00Z', '')];
    function monta() { S.cigars = CIG.slice(); S.sessions = SES.slice(); S.estudo = null; S.mapas = null; }
    monta(); S.view = 'home'; S.tab = 'paladar'; S.contaSec = 'paladar'; __t.render(); await wait(100);

    // 1. Entradas
    var bP = act('mapas-abrir'), pan = q('#app .panel, #app .journey, #app .empty');
    check('1a. botão no topo do Paladar, 44 px', !!bP && bP.getBoundingClientRect().height >= 44 && (!pan || (bP.compareDocumentPosition(pan) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0));
    S.tab = 'acervo'; __t.render(); await wait(60);
    var bE = act('estudo-abrir'), bA = act('mapas-abrir');
    check('1b. no Acervo, logo abaixo do Catálogo', !!bA && !!bE && bE.nextElementSibling === bA && bA.getBoundingClientRect().height >= 44);
    S.cigars = []; S.sessions = []; __t.render(); await wait(60);
    check('1c. também com o Acervo vazio', !!act('mapas-abrir') && act('estudo-abrir').nextElementSibling === act('mapas-abrir'));
    monta(); __t.render(); await wait(60);

    // 2. Abrir e voltar (Acervo e Paladar)
    window.scrollTo(0, 0); click(act('mapas-abrir')); await wait(100);
    check('2a. abre a tela dos Mapas', S.view === 'mapas' && !!q('#mp-abertura'));
    click(act('mapas-voltar')); await wait(100);
    check('2b. Voltar devolve ao Acervo com o foco no botão', S.view === 'home' && S.tab === 'acervo' && document.activeElement === act('mapas-abrir'));
    S.tab = 'paladar'; S.contaSec = 'paladar'; __t.render(); await wait(60); click(act('mapas-abrir')); await wait(100);
    click(act('mapas-voltar')); await wait(100);
    check('2c. Voltar devolve ao Paladar', S.view === 'home' && S.tab === 'paladar' && S.contaSec === 'paladar');
    var paladarHtml = q('#app').cloneNode(true);
    click(act('mapas-abrir')); await wait(120);

    // 3. Seções na ordem
    var ids = qa('#app section[id^="mp-"]').map(function (s) { return s.id; });
    check('3. as 8 seções na ordem', ids.join(',') === 'mp-abertura,mp-bitolas,mp-dims,mp-formatos,mp-falta,mp-prefs,mp-sabores,mp-ranking');

    // 4. Provados
    var m = (q('#mp-abertura').textContent.match(/Você provou (\d+) dos ([\d.]+)/) || []), d = __t.mapasDados();
    check('4. "Você provou N dos 1.437" bate com as contas e com o Catálogo de estudo', +m[1] === d.provadosCat && +m[1] === __t.estudoProvados() && m[2] === '1.437' && d.provadosCat === 2);

    // 5. Lista de áreas e barras
    var zonas = qa('#mp-bitolas [data-act="mapas-sel"]');
    check('5a. lista de áreas com botões de 44 px', zonas.length >= 8 && zonas.every(function (b) { return b.getBoundingClientRect().height >= 44; }));
    var r0 = __t.renderN(), bc = act('mapas-sel', 'pais:Cuba');
    click(bc); await wait(60);
    var det = bc && bc.nextElementSibling;
    check('5b. tocar abre a lista embaixo, sem render', !!det && !det.hidden && bc.getAttribute('aria-expanded') === 'true' && /provad/i.test(det.textContent) && __t.renderN() === r0);
    var bz = zonas[0]; click(bz); await wait(60);
    check('5c. abrir outra fecha a anterior', det.hidden && bc.getAttribute('aria-expanded') === 'false' && bz.getAttribute('aria-expanded') === 'true' && __t.renderN() === r0);
    click(bz); await wait(60);
    check('5d. tocar de novo fecha', bz.getAttribute('aria-expanded') === 'false' && bz.nextElementSibling.hidden && !S.mapas.sel);

    // 9. render() em segundo plano com a lista aberta
    click(act('mapas-sel', 'pais:Cuba')); await wait(60);
    __t.render(); await wait(60);
    var bc2 = act('mapas-sel', 'pais:Cuba');
    check('9. render em segundo plano mantém a lista aberta e o foco', !!bc2 && bc2.getAttribute('aria-expanded') === 'true' && !bc2.nextElementSibling.hidden && document.activeElement === bc2);

    // 6. Ver no Catálogo
    S.estudo = { q: 'behike', f: { forca: ['5'] }, ordem: 'forca', n: 40, ficha: null, dim: null, de: { tab: 'acervo', acvFilter: 'todos', scroll: 0 } };
    var yAntes = window.scrollY, vc = act('mapas-cat', 'pais:Cuba');
    click(vc); await wait(120);
    check('6a. abre o Catálogo com país e "Nunca provei", sem a busca de antes', S.view === 'catalogo' && JSON.stringify(S.estudo.f) === JSON.stringify({ pais: ['Cuba'], degust: ['nunca'] }) && S.estudo.q === '' && S.estudo.ordem === 'forca');
    click(act('estudo-voltar')); await wait(150);
    check('6b. o Voltar do Catálogo volta aos Mapas, com a busca e os filtros de antes e o foco', S.view === 'mapas' && S.estudo.q === 'behike' && JSON.stringify(S.estudo.f) === JSON.stringify({ forca: ['5'] }) &&
      document.activeElement === act('mapas-cat', 'pais:Cuba') && Math.abs(window.scrollY - yAntes) < 4);

    // 7. Painéis iguais aos do Paladar
    ['Ranking por nota média', 'Sabores e sua nota', 'Famílias de sabor mais marcadas', 'Força esperada × sentida'].forEach(function (t) {
      var a = painel(paladarHtml, t), b = painel(q('#app'), t);
      // 2.35.0: no Paladar o painel vem recolhido (<details>); o conteúdo é o mesmo.
      check('7. "' + t + '" igual no Paladar e nos Mapas', !!a && !!b && a.textContent === b.textContent);
    });
    check('7b. "Você recompraria" traz o charuto cuja última resposta é Sim', q('#mp-ranking').textContent.indexOf('Você recompraria') >= 0 && q('#mp-ranking').textContent.indexOf(A.name) >= 0);

    // 8. Pouca amostra
    S.sessions = SES.slice(0, 1); __t.render(); await wait(80);
    check('8. com 1 sessão com nota: mensagem do Paladar, pouca amostra e aviso', /a partir de 3 sessões com nota/.test(q('#mp-sabores').textContent) && /a partir de 3 sessões com nota/.test(q('#mp-ranking').textContent) &&
      /pouca amostra/i.test(q('#mp-prefs').textContent) && /amostra pequena/i.test(q('#mp-abertura').textContent));
    S.sessions = SES.slice(); __t.render(); await wait(80);

    // 10. Ilustrações
    var imgs = qa('#app img.mp-ill');
    check('10. 5 ilustrações com alt, tamanho e lazy', imgs.length === 5 && imgs.every(function (i) { return i.alt.length > 10 && +i.getAttribute('width') > 0 && +i.getAttribute('height') > 0 && i.loading === 'lazy' && /^img\/mapas-[a-z]+\.webp$/.test(i.getAttribute('src')); }));

    // 11. Largura e rótulos
    check('11a. sem rolagem horizontal', document.documentElement.scrollWidth <= window.innerWidth);
    var sw = qa('#mp-bitolas .mp-leg svg');
    check('11c. ícones da legenda com 12 px', sw.length >= 8 && sw.every(function (s) { return s.getBoundingClientRect().width <= 13; }));
    var svg = q('#mp-bitolas svg.rg-mapa'), esc_ = svg ? svg.getBoundingClientRect().width / 330 : 0;
    var tx = svg ? Array.prototype.slice.call(svg.querySelectorAll('text')) : [];
    check('11b. rótulos do mapa com pelo menos 10 px reais', tx.length > 5 && tx.every(function (t) { return parseFloat(getComputedStyle(t).fontSize) * esc_ >= 9.95; }));

    // 12. Cores nos dois temas
    ['dark', 'light'].forEach(function (tema) {
      document.documentElement.setAttribute('data-theme', tema);
      var host = q('#mp-bitolas'), bg = getComputedStyle(host).backgroundColor, ns = 'http://www.w3.org/2000/svg', sv = document.createElementNS(ns, 'svg'), ok = true, rel = [];
      ['mp-p mp-n1', 'mp-p mp-n2', 'mp-p mp-n3', 'mp-p mp-n4', 'mp-x', 'mp-e', 'mp-p mp-n0'].forEach(function (cl) {
        var c = document.createElementNS(ns, 'circle'); c.setAttribute('class', cl); sv.appendChild(c); });
      host.appendChild(sv);
      Array.prototype.slice.call(sv.childNodes).forEach(function (c) { var cs = getComputedStyle(c), cor = cs.fill !== 'none' ? cs.fill : cs.stroke, k = contraste(cor, bg); rel.push(c.getAttribute('class') + ' ' + k.toFixed(2)); if (k < 3) ok = false; });
      host.removeChild(sv);
      check('12. cores com contraste de pelo menos 3:1 no tema ' + tema + ' (' + rel.join('; ') + ')', ok);
    });
    if (bk.tema) document.documentElement.setAttribute('data-theme', bk.tema); else document.documentElement.removeAttribute('data-theme');

    // 13. Nada gravado
    check('13. nenhuma gravação no IndexedDB nem chave nova no localStorage', gravou === 0 && Object.keys(localStorage).sort().join('|') === lsAntes);
  } catch (e) {
    check('exceção: ' + e.message, false);
  } finally {
    if (proto) Object.keys(orig).forEach(function (k) { proto[k] = orig[k]; });
    if (bk.tema) document.documentElement.setAttribute('data-theme', bk.tema); else document.documentElement.removeAttribute('data-theme');
    S.cigars = bk.c; S.sessions = bk.s; S.tab = bk.tab; S.view = bk.view; S.contaSec = bk.sec; S.acvFilter = bk.acv; S.estudo = bk.estudo; S.mapas = bk.mapas;
    __t.render(); window.scrollTo(0, bk.y);
  }
  var falhas = R.filter(function (r) { return r.indexOf('FAIL') === 0; }).length;
  return { ok: !falhas, falhas: falhas, resultados: R };
})();
