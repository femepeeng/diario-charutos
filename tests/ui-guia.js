/* Verificações de interface do Guia de bolso, rodadas no navegador com o app aberto.
   Uso no console (ou javascript_tool): eval(await (await fetch('/tests/ui-guia.js')).text())
   Devolve {ok, falhas, resultados}. Não altera dados: só navega entre telas. */
(async function () {
  /* As mensagens vistas (state.msgVisto) mudam ao passar pelas abas: guarda no começo e devolve no fim. */
  var vistoAntes = window.__t ? __t.state.msgVisto : undefined;
  /* 2.20.0: abrir um tópico grava em diario-guia-lidos; o valor do começo volta no fim. */
  var guiaLidosAntes = localStorage.getItem('diario-guia-lidos'), S2 = window.__t && __t.state;
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function click(el) { if (el) el.click(); }
  async function irInicio() { click(q('nav.barra [data-act="tab"][data-id="aprender"]')); await wait(150); } // 2.34.0: o Guia fica nas trilhas do Aprender

  // ---- Tarefa 1 ----
  check('abas: Hoje,Diário,Cesta,Catálogo,Aprender',
    qa('nav.barra [role=tab]').map(function (b) { return b.innerText.trim(); }).join(',') === 'Hoje,Diário,Cesta,Catálogo,Aprender');
  check('aba aberta ao carregar é Hoje', (q('nav.barra [role=tab][aria-selected=true]') || {}).innerText === 'Hoje');
  await irInicio();
  // 2.34.0: os 13 tópicos ficam nas 3 trilhas do Aprender, em cartões de 2 colunas, com o Continue de onde parou no topo.
  var gc = qa('.trilha .gcard');
  check('o Aprender mostra os 13 tópicos do guia nas 3 trilhas', gc.length === 13 && qa('.trilha').length === 3 && /de 21 lidos/.test((q('.ginicio .isec-h') || {}).textContent || ''));
  check('o Continue de onde parou vem antes das trilhas, com botão de 44 px', !!q('.acont') && !!(q('.acont').compareDocumentPosition(q('.trilha')) & Node.DOCUMENT_POSITION_FOLLOWING) &&
    q('.acont .btn').getBoundingClientRect().height >= 44);
  check('3 cartões têm o selo Ferramenta', gc.filter(function (c) { return c.textContent.indexOf('Ferramenta') >= 0; }).length === 3);
  var gd = qa('.trilha')[1].querySelectorAll('.gcard'), box = function (i) { return gd[i].getBoundingClientRect(); };
  check('a grade da trilha tem 2 colunas', gd.length === 8 && Math.round(box(0).top) === Math.round(box(1).top) && box(1).left > box(0).left && box(1).right <= innerWidth &&
    box(2).top > box(0).bottom - 1 && Array.prototype.every.call(gd, function (c) { return c.getBoundingClientRect().height >= 150 - 0.5; }));
  check('cada cartão tem a sua ilustração de 44 px', gc.every(function (c) { var sv = c.querySelector('svg.ill'); return !!sv && sv.getAttribute('aria-hidden') === 'true' && sv.getBoundingClientRect().width === 44; }));
  check('as 8 lições da Escola estão nas trilhas', qa('.trilha details.lesson').length === 8);
  check('página sem rolagem horizontal', document.documentElement.scrollWidth <= innerWidth);
  check('cartões com alvo de toque >= 44px', gc.every(function (c) { return c.getBoundingClientRect().height >= 44; }));

  // ---- Tarefa 2 ----
  function titulo() { var h = q('h1'); return h ? h.textContent.trim() : ''; }
  function act(a, id) { return q('[data-act="' + a + '"]' + (id != null ? '[data-id="' + id + '"]' : '')); }
  click(q('.gcard[data-id="2"]')); await wait(120);
  check('cartão Corte abre o tópico Corte', titulo() === 'Corte');
  check('o detalhe mostra a ilustração de 72 px', !!q('.gdhead svg.ill') && q('.gdhead svg.ill').getBoundingClientRect().width === 72);
  check('tópico Corte tem 10 botões de vitola', qa('[data-act="corte"]').length === 10);
  click(qa('[data-act="corte"]').filter(function (b) { return b.textContent.trim() === 'Torpedo'; })[0]); await wait(120);
  check('Torpedo mostra corte diagonal', /diagonal/.test((q('#corte-out') || {}).textContent || ''));
  click(qa('[data-act="corte"]').filter(function (b) { return b.textContent.trim() === 'Robusto'; })[0]); await wait(120);
  check('Robusto mostra corte reto', /corte reto/.test((q('#corte-out') || {}).textContent || ''));
  check('vitola escolhida fica marcada', (qa('[data-act="corte"][aria-pressed="true"]')[0] || {}).textContent === 'Robusto');
  click(act('guia-nav', '1')); await wait(120);
  check('Próximo vai de Corte para Acendimento', titulo() === 'Acendimento');
  click(act('guia-nav', '-1')); await wait(120); click(act('guia-nav', '-1')); await wait(120);
  check('Anterior volta até Viagem e praia', titulo() === 'Viagem e praia');
  click(act('guia-nav', '-1')); await wait(120); click(act('guia-nav', '-1')); await wait(120);
  check('Anterior em Conservação dá a volta para o último tópico, Ritual e atenção plena', titulo() === 'Ritual e atenção plena');
  click(act('guia-nav', '1')); await wait(120);
  check('Próximo em Ritual e atenção plena dá a volta para Conservação', titulo() === 'Conservação');
  var u = q('[data-gin="umid"]'), t = q('[data-gin="temp"]');
  check('Conservação tem campos de umidade e temperatura decimais', !!u && !!t && u.getAttribute('inputmode') === 'decimal' && t.getAttribute('inputmode') === 'decimal');
  check('sem valores, o resultado pede os dois números', /umidade e a temperatura/i.test((q('#umid-out') || {}).textContent || ''));
  if (u && t) {
    u.focus(); u.value = '67'; u.dispatchEvent(new Event('input', { bubbles: true }));
    t.value = '17'; t.dispatchEvent(new Event('input', { bubbles: true })); await wait(60);
    check('67% e 17 °C dá Ideal', /Ideal/.test((q('#umid-out') || {}).textContent || ''));
    check('campo continua o mesmo elemento após digitar (sem re-render)', q('[data-gin="temp"]') === t);
    t.value = '25'; t.dispatchEvent(new Event('input', { bubbles: true })); await wait(60);
    check('25 °C dá Risco com besouro', /Risco/.test(q('#umid-out').textContent) && /besouro/.test(q('#umid-out').textContent));
    check('resultado tem aria-live', q('#umid-out').getAttribute('aria-live') === 'polite');
  }
  check('botões de navegação com 44px', qa('[data-act="guia-nav"],[data-act="home"]').every(function (b) { return b.getBoundingClientRect().height >= 44; }));
  check('página do tópico sem rolagem horizontal', document.documentElement.scrollWidth <= innerWidth);
  click(act('home')); await wait(150);
  check('Voltar retorna à aba Aprender', (q('nav.barra [role=tab][aria-selected=true]') || {}).innerText === 'Aprender' && qa('.gcard').length === 13);

  // ---- Tarefa 3 ----
  var rit = window.__t && __t.ritmo;
  check('ritmo exposto para teste', !!rit);
  click(q('.gcard[data-id="4"]')); await wait(150);
  check('cartão Ritmo abre Ritmo e cinza', titulo() === 'Ritmo e cinza');
  check('3 botões de intervalo (30, 45, 60 s)', qa('[data-act="ritmo-per"]').map(function (b) { return b.getAttribute('data-id'); }).join(',') === '30,45,60');
  check('anel e número presentes', !!q('#ritmo-ring') && !!q('#ritmo-num'));
  click(act('ritmo-per', '30')); await wait(80);
  check('30 s fica marcado e o número mostra 30', (q('[data-act="ritmo-per"][aria-pressed="true"]') || {}).getAttribute && q('[data-act="ritmo-per"][aria-pressed="true"]').getAttribute('data-id') === '30' && q('#ritmo-num').textContent === '30');
  click(act('ritmo-toggle')); await wait(1250);
  var n1 = parseInt((q('#ritmo-num') || {}).textContent, 10);
  check('após ~1,2 s o número mostra 29 ou 28', n1 === 29 || n1 === 28);
  check('botão vira Parar', /Parar/.test((act('ritmo-toggle') || {}).textContent || ''));
  var timerAntes = rit && rit.timer;
  if (window.__t && __t.render) __t.render();
  await wait(1100);
  var n2 = parseInt((q('#ritmo-num') || {}).textContent, 10);
  check('depois de um render o número continua descendo', n2 < n1);
  check('render não cria um segundo intervalo', !!rit && rit.timer === timerAntes && rit.timer != null);
  check('anel avançou (dashoffset > 0)', parseFloat((q('#ritmo-ring') || { getAttribute: function () { return '0'; } }).getAttribute('stroke-dashoffset')) > 0);
  check('controles do marcador com 44px', qa('[data-act="ritmo-per"],[data-act="ritmo-toggle"]').every(function (b) { return b.getBoundingClientRect().height >= 44; }));
  click(act('guia-nav', '1')); await wait(150);
  check('trocar de tópico para o marcador', !!rit && rit.on === false && rit.timer === null);
  click(act('guia-nav', '-1')); await wait(150);
  click(act('ritmo-toggle')); await wait(300);
  click(act('home')); await wait(150);
  check('Voltar para o marcador', !!rit && rit.on === false && rit.timer === null);

  // ---- 2.16.0: tópico novo, com seções no detalhe ----
  await irInicio();
  click(q('.gcard[data-id="7"]')); await wait(150);
  check('o tópico novo Envelhecimento abre com seções, lista e a ilustração de 72 px',
    titulo() === 'Envelhecimento' && qa('.gdtext h3').length >= 1 && qa('.gdtext li').length >= 3 && !!q('.gdhead svg.ill') &&
    q('.gdhead svg.ill').getBoundingClientRect().width === 72 && document.documentElement.scrollWidth <= innerWidth);
  // O título do detalhe não pode quebrar no meio da palavra: a palavra mais longa de cada título cabe na largura do h1.
  var h1 = q('.gdhead h1'), gdh = q('.gdhead'), cabe = !!h1 && !!gdh;
  var livre = cabe ? gdh.clientWidth - q('.gdhead svg.ill').getBoundingClientRect().width - (parseFloat(getComputedStyle(gdh).columnGap) || 0) : 0;
  ['Envelhecimento', 'climatização', 'Conservação', 'Acendimento', 'Degustação', 'produtoras'].forEach(function (w) {
    if (!cabe) return; var cs = getComputedStyle(h1), sp = document.createElement('span');
    sp.style.font = cs.font; sp.style.letterSpacing = cs.letterSpacing; sp.style.whiteSpace = 'nowrap'; sp.style.position = 'absolute'; sp.textContent = w;
    document.body.appendChild(sp); if (sp.getBoundingClientRect().width > livre + 0.5) cabe = false; sp.remove(); });
  check('o título do detalhe não quebra no meio da palavra (cabe a palavra mais longa)', cabe);
  click(act('home')); await wait(150);

  // ---- Revisão final ----
  await irInicio();
  click(q('.gcard[data-id="0"]')); await wait(150);
  var ui = q('[data-gin="umid"]');
  if (ui) {
    ui.focus(); ui.value = '6'; ui.dispatchEvent(new Event('input', { bubbles: true }));
    if (window.__t && __t.rerender) __t.rerender(); await wait(150);
    check('rerender da nuvem não tira o foco do umidor', document.activeElement === ui && q('[data-gin="umid"]') === ui);
    ui.value = ''; ui.dispatchEvent(new Event('input', { bubbles: true })); ui.blur();
  }
  click(act('home')); await wait(120);
  click(q('.gcard[data-id="4"]')); await wait(150);
  var origWL = Object.getOwnPropertyDescriptor(navigator, 'wakeLock'), pedidos = 0, soltos = 0;
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: function () { pedidos++; return Promise.resolve({ release: function () { soltos++; return Promise.resolve(); } }); } } });
  click(act('ritmo-toggle')); await wait(80);
  check('Iniciar o marcador pede para manter a tela acesa', pedidos === 1);
  click(act('ritmo-toggle')); await wait(80);
  check('Parar o marcador libera a tela', soltos === 1);
  if (origWL) Object.defineProperty(navigator, 'wakeLock', origWL); else delete navigator.wakeLock;
  click(act('home')); await wait(120);

  // ---- Boas-vindas com o diário vazio (2.7.1) ----
  // Troca state.cigars/state.sessions só na memória para simular os dois casos; nada é gravado.
  // Os registros falsos levam syncedAt = updatedAt: para isDirty() eles já estão sincronizados,
  // então uma sincronização que rode no meio do teste não os envia ao clube.
  var S = window.__t && __t.state;
  check('estado exposto para teste', !!S);
  if (S && __t.render) {
    var bk = { c: S.cigars, s: S.sessions, tab: S.tab, add: S.addOpen };
    S.cigars = []; S.sessions = []; S.tab = 'inicio'; S.addOpen = false; __t.render(); await wait(120);
    var bw = q('.gwelcome');
    check('diário vazio: Início mostra as boas-vindas', !!bw);
    check('a Hoje não traz mais o Guia (fica no Aprender)', !!bw && !q('.ginicio') && !q('.gcard'));
    check('boas-vindas têm Importar backup', !!q('.gwelcome #import-file'));
    check('boas-vindas têm Adicionar primeiro charuto', !!q('.gwelcome [data-act="novo-charuto"]'));
    check('botões das boas-vindas com 44px', qa('.gwelcome .btn').length >= 2 && qa('.gwelcome .btn').every(function (b) { return b.getBoundingClientRect().height >= 44; }));
    check('Início com boas-vindas sem rolagem horizontal', document.documentElement.scrollWidth <= innerWidth);
    click(q('.gwelcome [data-act="novo-charuto"]')); await wait(150);
    check('Adicionar primeiro charuto abre a folha Adicionar charuto, com o foco na busca', (q('#if-t') || {}).textContent === 'Adicionar charuto' && document.activeElement === q('#inicio-busca'));
    click(q('#inicio-folha .ifx')); await wait(100);
    check('fechar a folha devolve o foco a Adicionar primeiro charuto', !q('#inicio-folha .ifsheet') && document.activeElement === q('.gwelcome [data-act="novo-charuto"]'));
    S.cigars = [{ id: 'teste-ui', name: 'Teste', status: 'estoque', strength: 2, updatedAt: 1, syncedAt: 1 }]; S.tab = 'inicio'; S.addOpen = false; __t.render(); await wait(120);
    check('diário com charuto: sem boas-vindas', !q('.gwelcome'));
    S.cigars = []; S.sessions = [{ id: 'teste-ui', cigarName: 'Teste', status: 'concluida', visibility: 'private', thirds: [], updatedAt: 1, syncedAt: 1 }]; __t.render(); await wait(120);
    check('só com sessões no Histórico: sem boas-vindas', !q('.gwelcome'));
    S.cigars = bk.c; S.sessions = bk.s; S.tab = bk.tab; S.addOpen = bk.add; __t.render(); await wait(120);
  }

  // ---- Navegação da Conta (2.11.0 e 2.11.1) ----
  // ---- Navegação (2.33.0): barra de baixo com Hoje, Diário, Cesta, Catálogo e Aprender; Perfil e Clube no cabeçalho ----
  // O Diário reúne Sessões (historico), Acervo e Paladar. O teste tira o login só na memória (cloud.user), para nenhum toque
  // chamar o clube. Charutos e sessões falsos ficam só na memória (syncedAt = updatedAt). A faixa de backup é ligada pelas
  // chaves diario-dirty e diario-last-backup. No fim restaura tudo, inclusive state.diarioSec e as duas chaves.
  if (S && __t.render) {
    var C = __t.cloud || null, comClube = !!(C && C.configured);
    var nb = { c: S.cigars, s: S.sessions, tab: S.tab, sec: S.contaSec, dsec: S.diarioSec, hist: S.histMode, view: S.view, estudo: S.estudo, user: C ? C.user : null,
      dirty: localStorage.getItem('diario-dirty'), lastBk: localStorage.getItem('diario-last-backup') };
    var DT = '.minitabs[aria-label="Diário"]', BAR = 'nav.barra';
    var aba = function (id) { return q(BAR + ' [data-act="tab"][data-id="' + id + '"]'); };
    var marcada = function () { var b = q(BAR + ' [role=tab][aria-selected="true"]'); return b ? b.getAttribute('data-id') : ''; };
    var subSel = function () { var b = q(DT + ' [role=tab][aria-selected="true"]'); return b ? b.getAttribute('data-id') : ''; };
    var sub = async function (id) { click(q(DT + ' [data-act="tab"][data-id="' + id + '"]')); await wait(150); };
    var appText = function () { return document.getElementById('app').textContent; };
    var pula = function (nome) { R.push('pula ' + nome + ' (clube desativado)'); };
    var setLS = function (k, v) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); };
    var topo = function (s) { var el = q(s); return el ? Math.round(el.getBoundingClientRect().top) : -1; };
    try {
      if (C) C.user = null;
      S.cigars = [{ id: 'ui-nav-c', name: 'Teste Nav', status: 'estoque', strength: 3, updatedAt: 1, syncedAt: 1 }];
      S.sessions = [{ id: 'ui-nav-s', cigarId: 'ui-nav-c', cigarName: 'Teste Nav', status: 'concluida', visibility: 'private', rating: 8, strength: 3,
        thirds: [{}, {}, {}], createdAt: '2026-11-20T20:00:00Z', endedAt: '2026-11-20T21:00:00Z', updatedAt: 1, syncedAt: 1 }];
      S.diarioSec = undefined; S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(120);
      var barra = q(BAR), bts = qa(BAR + ' [role=tab]');
      check('barra embaixo com Hoje, Diário, Cesta, Catálogo e Aprender', bts.map(function (b) { return b.innerText.trim(); }).join(',') === 'Hoje,Diário,Cesta,Catálogo,Aprender');
      check('barra cabe inteira e fica presa ao pé da tela', !!barra && barra.scrollWidth <= barra.clientWidth && getComputedStyle(barra).position === 'fixed' &&
        Math.abs(barra.getBoundingClientRect().bottom - innerHeight) <= 1);
      check('botões da barra com 44 px ou mais', bts.length === 5 && bts.every(function (b) { var r = b.getBoundingClientRect(); return r.height >= 44 && r.width >= 44; }));
      check('a barra se chama Seções para o leitor de tela e marca Hoje', !!barra && barra.getAttribute('aria-label') === 'Seções' && marcada() === 'inicio');
      check('cabeçalho de uma linha com Tema, Clube (se houver) e Perfil de 44 px', qa('header.top .topbtns button').every(function (b) { return b.getBoundingClientRect().height >= 44; }) &&
        !!q('header.top [data-act="tab"][data-id="conta"].perfil') && !q('header.top .mode'));
      if (comClube) check('fora do clube, a linha de estado no Perfil aponta para o Perfil', (S.tab = 'conta', __t.render(), /Entre no clube pelo Perfil para sincronizar\./.test((q('#app .mode') || {}).textContent || '')));
      else pula('fora do clube, a linha de estado no Perfil aponta para o Perfil');
      S.tab = 'inicio'; __t.render(); await wait(60);
      click(aba('diario')); await wait(150);
      check('Diário abre Sessões na primeira vez', S.tab === 'historico' && subSel() === 'historico' && marcada() === 'diario');
      var subs = qa(DT + ' [role=tab]');
      check('Diário tem as partes Sessões, Acervo e Paladar, com 44 px', subs.map(function (b) { return b.innerText.trim(); }).join(',') === 'Sessões,Acervo,Paladar' &&
        subs.every(function (b) { return b.getBoundingClientRect().height >= 44; }));
      var umC = S.cigars, muitos = [];
      for (var mi = 0; mi < 24; mi++) muitos.push({ id: 'ui-nav-m' + mi, name: 'Teste ' + mi, status: mi < 12 ? 'estoque' : '', strength: 3, updatedAt: 1, syncedAt: 1 });
      S.cigars = muitos; await sub('acervo');
      var inteiro = function (b) { var rg = document.createRange(); rg.selectNodeContents(b); return getComputedStyle(b).textOverflow !== 'ellipsis' && rg.getBoundingClientRect().width <= b.clientWidth; };
      var filtros = qa('.minitabs[aria-label="Filtrar acervo"] button');
      check('os filtros do Acervo mostram rótulo e contagem inteiros, sem reticências', filtros.length === 3 && filtros.every(inteiro));
      S.cigars = umC;
      setLS('diario-dirty', '2'); setLS('diario-last-backup', '1');
      var tops = [], ids = ['inicio', 'acervo', 'historico', 'paladar', 'cesta', 'aprender', 'conta'];
      for (var ti = 0; ti < ids.length; ti++) { S.tab = ids[ti]; __t.render(); await wait(80); tops.push(topo(BAR)); }
      check('a barra fica no mesmo lugar em todas as abas, no Perfil e no Clube', tops.every(function (t) { return t > 0 && t === tops[0]; }));
      S.tab = 'acervo'; __t.render(); await wait(100);
      var fb = q('.banner [data-act="tab"][data-id="conta"]'); click(fb); await wait(150);
      check('Fazer backup abre o Perfil, sem aba da barra marcada', !!fb && S.tab === 'conta' && marcada() === '' && q('header.top .perfil').getAttribute('aria-current') === 'page');
      setLS('diario-dirty', nb.dirty); setLS('diario-last-backup', nb.lastBk);
      S.tab = 'historico'; __t.render(); await wait(100);
      var ok = true, ordem = ['acervo', 'paladar', 'historico'];
      for (var oi = 0; oi < ordem.length; oi++) { await sub(ordem[oi]); ok = ok && S.tab === ordem[oi] && subSel() === ordem[oi] && marcada() === 'diario'; }
      check('a aba Diário fica marcada nas três partes', ok);
      await sub('paladar'); click(aba('inicio')); await wait(120); click(aba('diario')); await wait(150);
      check('Diário lembra a última parte', S.tab === 'paladar' && subSel() === 'paladar');
      click(aba('inicio')); await wait(120); click(q('header.top .lvl')); await wait(150);
      check('nível do cabeçalho abre Diário › Paladar', S.tab === 'paladar' && subSel() === 'paladar' && marcada() === 'diario');
      click(aba('cesta')); await wait(150);
      check('Cesta é aba própria', S.tab === 'cesta' && marcada() === 'cesta' && !q(DT));
      click(aba('aprender')); await wait(150);
      check('Aprender reúne as trilhas, os Mapas, o Catálogo e a Régua', S.tab === 'aprender' && marcada() === 'aprender' && qa('#app .trilha').length === 3 &&
        !!q('#app [data-act="mapas-abrir"]') && !!q('#app .ireg') && !!q('#app .estudo-btn[data-id="catalogo"]'));
      click(aba('catalogo')); await wait(150);
      check('Catálogo abre pela barra, sem Voltar e com a aba marcada', S.view === 'catalogo' && !q('#app [data-act="estudo-voltar"]') && marcada() === 'catalogo');
      click(aba('inicio')); await wait(150);
      check('do Catálogo, a barra volta para Hoje', S.view === 'home' && S.tab === 'inicio' && marcada() === 'inicio');
      S.tab = 'historico'; __t.render(); await wait(100);
      click(act('histmode', 'lado')); await wait(150);
      var filas = qa(DT + ' [role=tab], .minitabs[aria-label="Histórico"] [role=tab]');
      check('Sessões › Lado a lado sem rolagem horizontal, com 44 px nas duas fileiras', S.histMode === 'lado' && filas.length === 5 &&
        filas.every(function (b) { return b.getBoundingClientRect().height >= 44; }) && document.documentElement.scrollWidth <= innerWidth);
      check('Lado a lado vazio aponta a aba Catálogo', /veja a aba Catálogo\./.test(appText()));
      S.tab = 'clube'; __t.render(); await wait(120);
      if (comClube) {
        check('fora do clube, o Clube aponta para o Perfil', /Se já tem conta, entre pelo Perfil\./.test(appText()) && marcada() === '');
        click(q('.empty [data-act="tab"][data-id="conta"]')); await wait(150);
        check('o botão do Clube abre o Perfil', S.tab === 'conta');
      } else { pula('fora do clube, o Clube aponta para o Perfil'); pula('o botão do Clube abre o Perfil'); }
    } catch (e) {
      check('sem exceção na navegação: ' + e.message, false);
    } finally {
      if (C) C.user = nb.user;
      setLS('diario-dirty', nb.dirty); setLS('diario-last-backup', nb.lastBk);
      S.cigars = nb.c; S.sessions = nb.s; S.tab = nb.tab; S.contaSec = nb.sec; S.diarioSec = nb.dsec; S.histMode = nb.hist; S.view = nb.view; S.estudo = nb.estudo; __t.render(); await wait(120);
    }
  }

  // ---- 2.20.0: selo de lido e pontos ----
  // Abrir tópicos grava em diario-guia-lidos (os blocos acima também abrem): guarda o valor do começo e devolve no fim.
  if (S2 && __t.journey && __t.guiaLidos) {
    var LK = 'diario-guia-lidos', tabAntes = S2.tab, viewAntes = S2.view;
    var cards = function () { return qa('.gcard'); };
    var cardDe = function (i) { return q('.gcard[data-id="' + i + '"]'); };
    var temLido = function (el) { return !!el && !!el.querySelector('.gtag.lido') && /Lido/.test(el.textContent); };
    var cab = function () { return ((q('.ginicio .isec-h') || {}).textContent || ''); };
    var chaveDe = function (i) { return __t.guiaChave(__t.GUIDE[i][0]); };
    try {
      localStorage.removeItem(LK); S2.view = 'home'; S2.tab = 'aprender'; __t.render(); await wait(120);
      check('sem leitura: 13 cartões com "5 pts" e nenhum "Lido"', cards().length === 13 &&
        cards().every(function (c) { return /5 pts/.test(c.textContent) && !temLido(c); }));
      var lic0 = qa('.trilha details.lesson summary').filter(function (sm) { return /\blida$/.test(sm.textContent.trim()); }).length;
      check('sem leitura de tópico: o cabeçalho conta só as lições', new RegExp('(^|\\D)' + lic0 + ' de 21 lidos').test(cab()));
      var xp0 = __t.journey().xp;
      click(cardDe(2)); await wait(150); click(q('[data-act="home"]')); await wait(150);
      check('abrir o tópico 2 pelo cartão marca "Lido" no cartão 2 e o cabeçalho soma 1',
        temLido(cardDe(2)) && !/5 pts/.test(cardDe(2).textContent) && new RegExp('(^|\\D)' + (lic0 + 1) + ' de 21 lidos').test(cab()) &&
        cards().filter(temLido).length === 1);
      var xp1 = __t.journey().xp;
      check('ler um tópico soma 5 pontos', xp1 - xp0 === 5);
      click(cardDe(2)); await wait(150); click(q('[data-act="home"]')); await wait(150);
      check('abrir de novo o tópico 2 não soma pontos', __t.journey().xp === xp1 && __t.guiaLidos().length === 1);
      click(cardDe(2)); await wait(150); click(q('[data-act="guia-nav"][data-id="1"]')); await wait(150);
      check('Próximo no detalhe marca o tópico seguinte', __t.guiaLidos().indexOf(chaveDe(3)) >= 0);
      S2.guiaIdx = 0; S2.view = 'guia'; __t.render(); await wait(100);
      click(q('[data-act="guia-nav"][data-id="-1"]')); await wait(150);
      check('Anterior no tópico 0 dá a volta e marca o 12', __t.guiaLidos().indexOf(chaveDe(12)) >= 0);
      click(q('[data-act="home"]')); await wait(150);
      check('o Continue de onde parou não aponta tópico já lido', !q('.acont [data-act="guia"][data-id="2"]') && !q('.acont [data-act="guia"][data-id="3"]'));
      check('2 colunas a 360–390 px sem rolagem horizontal, com selos', document.documentElement.scrollWidth <= innerWidth &&
        cards().every(function (c) { return c.getBoundingClientRect().height >= 44; }));
      localStorage.setItem(LK, 'x{'); __t.render(); await wait(100);
      check('valor inválido na chave conta como 0 lidos, sem exceção', cards().length === 13 && cards().filter(temLido).length === 0 && __t.guiaLidos().length === 0);
      localStorage.setItem(LK, JSON.stringify(['inexistente', chaveDe(5)])); __t.render(); await wait(100);
      check('chave de tópico que não existe é ignorada', __t.guiaLidos().length === 1 && temLido(cardDe(5)));
      S2.tab = 'paladar'; __t.render(); await wait(120);
      check('a ajuda de pontos cita o Guia de bolso', /Tópico do Guia de bolso lido: 5\./.test(document.getElementById('app').textContent));
      var lb = __t.journey().badges.filter(function (b) { return b.id === 'leitor'; })[0];
      check('a conquista Leitor de bolso existe, com meta 13', !!lb && lb.goal === 13 && lb.name === 'Leitor de bolso');
    } catch (e) {
      check('sem exceção no selo de lido: ' + e.message, false);
    } finally {
      S2.tab = tabAntes; S2.view = viewAntes; __t.render(); await wait(80);
    }
  } else check('ganchos __t.journey e __t.guiaLidos', false);
  if (guiaLidosAntes == null) localStorage.removeItem('diario-guia-lidos'); else localStorage.setItem('diario-guia-lidos', guiaLidosAntes);

  if (window.__t) __t.state.msgVisto = vistoAntes;
  var falhas = R.filter(function (s) { return s.indexOf('FAIL') === 0; }).length;
  return { ok: falhas === 0, falhas: falhas, resultados: R };
})();
