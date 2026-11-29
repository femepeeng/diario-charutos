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
  async function irInicio() { click(qa('[role=tab]').filter(function (b) { return b.innerText.trim() === 'Início'; })[0]); await wait(150); }

  // ---- Tarefa 1 ----
  check('abas: Início,Acervo,Conta',
    qa('[role=tab]').map(function (b) { return b.innerText.trim(); }).join(',') === 'Início,Acervo,Conta');
  check('aba aberta ao carregar é Início', (q('[role=tab][aria-selected=true]') || {}).innerText === 'Início');
  await irInicio();
  check('a Início mostra os 13 tópicos do guia (2.16.0)', qa('.gcard').length === 13 && /13 tópicos/.test((q('.ginicio .isec-h') || {}).textContent || ''));
  check('primeiro cartão é a Dica do dia', !!q('.gcard') && q('.gcard').textContent.indexOf('Dica do dia') >= 0);
  check('primeiro cartão é o tópico do dia', !!q('.gcard') && q('.gcard').getAttribute('data-id') === String(window.__t && __t.guideOfDay(new Date())));
  var gc = qa('.gcard');
  check('a dica do dia vem primeiro e em destaque', gc.length === 13 && gc[0].classList.contains('today') && qa('.gcard.today').length === 1 &&
    gc[0].getBoundingClientRect().width > gc[1].getBoundingClientRect().width * 1.5);
  check('3 cartões têm o selo Ferramenta', qa('.gcard').filter(function (c) { return c.textContent.indexOf('Ferramenta') >= 0; }).length === 3);
  var box = function (i) { return gc[i].getBoundingClientRect(); };
  check('a grade tem 2 colunas', gc.length === 13 && Math.round(box(1).top) === Math.round(box(2).top) && box(2).left > box(1).left && box(2).right <= innerWidth &&
    box(3).top > box(1).bottom - 1 && Math.round(box(3).top) === Math.round(box(4).top) && gc.slice(1).every(function (c) { return c.getBoundingClientRect().height >= 150 - 0.5; }));
  check('cada cartão tem a sua ilustração', gc.length === 13 && gc.every(function (c) { var s = c.querySelector('svg.ill'); return !!s && s.getAttribute('aria-hidden') === 'true'; }) &&
    gc[0].querySelector('svg.ill').getBoundingClientRect().width === 76 && gc[1].querySelector('svg.ill').getBoundingClientRect().width === 44);
  check('sem carrossel nem pontos', !q('.gcar') && !q('.gdots'));
  check('página sem rolagem horizontal', document.documentElement.scrollWidth <= innerWidth);
  check('cartões com alvo de toque >= 44px', qa('.gcard').every(function (c) { return c.getBoundingClientRect().height >= 44; }));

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
  check('Voltar retorna à aba Início', (q('[role=tab][aria-selected=true]') || {}).innerText === 'Início' && qa('.gcard').length === 13);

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
    check('boas-vindas vêm antes do guia', !!bw && !!q('.ginicio') && !!(bw.compareDocumentPosition(q('.ginicio')) & Node.DOCUMENT_POSITION_FOLLOWING));
    check('boas-vindas têm Importar backup', !!q('.gwelcome #import-file'));
    check('boas-vindas têm Adicionar primeiro charuto', !!q('.gwelcome [data-act="novo-charuto"]'));
    check('botões das boas-vindas com 44px', qa('.gwelcome .btn').length >= 2 && qa('.gwelcome .btn').every(function (b) { return b.getBoundingClientRect().height >= 44; }));
    check('Início com boas-vindas sem rolagem horizontal', document.documentElement.scrollWidth <= innerWidth);
    click(q('.gwelcome [data-act="novo-charuto"]')); await wait(150);
    check('Adicionar primeiro charuto abre o Acervo com o formulário', (q('[role=tab][aria-selected=true]') || {}).innerText === 'Acervo' && !!q('#addForm'));
    check('foco vai para o nome do charuto', document.activeElement === q('#nc-name'));
    S.cigars = [{ id: 'teste-ui', name: 'Teste', status: 'estoque', strength: 2, updatedAt: 1, syncedAt: 1 }]; S.tab = 'inicio'; S.addOpen = false; __t.render(); await wait(120);
    check('diário com charuto: sem boas-vindas', !q('.gwelcome') && qa('.gcard').length === 13);
    S.cigars = []; S.sessions = [{ id: 'teste-ui', cigarName: 'Teste', status: 'concluida', visibility: 'private', thirds: [], updatedAt: 1, syncedAt: 1 }]; __t.render(); await wait(120);
    check('só com sessões no Histórico: sem boas-vindas', !q('.gwelcome'));
    S.cigars = bk.c; S.sessions = bk.s; S.tab = bk.tab; S.addOpen = bk.add; __t.render(); await wait(120);
  }

  // ---- Navegação da Conta (2.11.0 e 2.11.1) ----
  // Histórico, Paladar, Cesta e Perfil são sub-abas da Conta. O teste tira o login só na memória (cloud.user):
  // assim vale a regra sem mensagem nova e nenhum toque chama o clube. Charutos e sessões falsos ficam só na
  // memória (syncedAt = updatedAt). A faixa de backup é ligada pelas chaves diario-dirty e diario-last-backup do
  // localStorage. No fim restaura tudo, inclusive a última sub-aba (contaSec) e as duas chaves.
  // Três verificações dependem do clube configurado (config.js preenchido); sem ele, entram como "pula".
  if (S && __t.render) {
    var C = __t.cloud || null, comClube = !!(C && C.configured);
    var nb = { c: S.cigars, s: S.sessions, tab: S.tab, sec: S.contaSec, hist: S.histMode, view: S.view, user: C ? C.user : null,
      dirty: localStorage.getItem('diario-dirty'), lastBk: localStorage.getItem('diario-last-backup') };
    var CT = '.minitabs[aria-label="Conta"]';
    var hub = function () { return q('.tabs [data-act="tab"][data-hub]'); };
    var hubOn = function () { var b = hub(); return !!b && b.getAttribute('aria-selected') === 'true'; };
    var subSel = function () { var b = q(CT + ' [role=tab][aria-selected="true"]'); return b ? b.getAttribute('data-id') : ''; };
    var sub = async function (id) { click(q(CT + ' [data-act="tab"][data-id="' + id + '"]')); await wait(150); };
    var appText = function () { return document.getElementById('app').textContent; };
    var pula = function (nome) { R.push('pula ' + nome + ' (clube desativado)'); };
    var setLS = function (k, v) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); };
    var topo = function (s) { var el = q(s); return el ? Math.round(el.getBoundingClientRect().top + scrollY) : -1; };
    var depois = function (a, b) { var x = q(a), y = q(b); return !!x && !!y && !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING); };
    try {
      if (C) C.user = null;
      S.cigars = [{ id: 'ui-nav-c', name: 'Teste Nav', status: 'estoque', strength: 3, updatedAt: 1, syncedAt: 1 }];
      S.sessions = [{ id: 'ui-nav-s', cigarId: 'ui-nav-c', cigarName: 'Teste Nav', status: 'concluida', visibility: 'private', rating: 8, strength: 3,
        thirds: [{}, {}, {}], createdAt: '2026-11-20T20:00:00Z', endedAt: '2026-11-20T21:00:00Z', updatedAt: 1, syncedAt: 1 }];
      S.contaSec = undefined; S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(120);
      var barra = q('.tabs');
      check('barra cabe inteira', !!barra && barra.scrollWidth <= barra.clientWidth);
      check('botões da barra com 44 px', qa('.tabs [role=tab]').length === 3 && qa('.tabs [role=tab]').every(function (b) { return b.getBoundingClientRect().height >= 44; }));
      check('a barra se chama Seções para o leitor de tela', !!barra && barra.getAttribute('aria-label') === 'Seções');
      if (comClube) check('fora do clube, a linha de estado aponta para Conta › Perfil', /Entre no clube em Conta › Perfil para sincronizar\./.test((q('header.top .mode') || {}).textContent || ''));
      else pula('fora do clube, a linha de estado aponta para Conta › Perfil');
      click(hub()); await wait(150);
      check('Conta abre o Histórico na primeira vez', S.tab === 'historico' && subSel() === 'historico' && hubOn());
      var subs = qa(CT + ' [role=tab]');
      check('Conta tem as sub-abas Histórico, Paladar, Cesta e Perfil', subs.map(function (b) { return b.innerText.trim(); }).join(',') === 'Histórico,Paladar,Cesta,Perfil');
      check('sub-abas com 44 px', subs.length === 4 && subs.every(function (b) { return b.getBoundingClientRect().height >= 44; }));
      check('as sub-abas cortam o rótulo com reticências quando ele não cabe', subs.length === 4 && subs.every(function (b) { var cs = getComputedStyle(b); return cs.textOverflow === 'ellipsis' && cs.overflowX === 'hidden'; }));
      // A reticência é só da fileira da Conta: com 12 em Estoque e 12 no Arquivo, os filtros do Acervo mostram
      // rótulo e contagem inteiros, dentro da borda (a largura do texto cabe no botão, sem contar a borda).
      var umC = S.cigars, muitos = [];
      for (var mi = 0; mi < 24; mi++) muitos.push({ id: 'ui-nav-m' + mi, name: 'Teste ' + mi, status: mi < 12 ? 'estoque' : '', strength: 3, updatedAt: 1, syncedAt: 1 });
      S.cigars = muitos; S.tab = 'acervo'; __t.render(); await wait(100);
      var inteiro = function (b) { var rg = document.createRange(); rg.selectNodeContents(b); return getComputedStyle(b).textOverflow !== 'ellipsis' && rg.getBoundingClientRect().width <= b.clientWidth; };
      var filtros = qa('.minitabs[aria-label="Filtrar acervo"] button');
      check('os filtros do Acervo mostram rótulo e contagem inteiros, sem reticências', filtros.length === 3 && filtros.every(inteiro));
      S.cigars = umC;
      // Barra parada (2.11.1): com o resumo do diário (há sessão com nota) e a faixa de backup ligada, a barra
      // e as sub-abas da Conta ficam no mesmo lugar em todas as abas.
      setLS('diario-dirty', '2'); setLS('diario-last-backup', '1');
      var tops = [], subTops = [], ids = ['inicio', 'acervo', 'historico', 'paladar', 'cesta', 'conta'];
      for (var ti = 0; ti < ids.length; ti++) { S.tab = ids[ti]; __t.render(); await wait(100); tops.push(topo('.tabs')); if (ti >= 2) subTops.push(topo(CT)); }
      check('a barra fica no mesmo lugar em Início, Acervo e nas quatro sub-abas', tops.length === 6 && tops.every(function (t) { return t >= 0 && t === tops[0]; }));
      check('as sub-abas da Conta ficam no mesmo lugar nas quatro', subTops.length === 4 && subTops.every(function (t) { return t >= 0 && t === subTops[0]; }));
      S.tab = 'acervo'; __t.render(); await wait(100);
      var noAcervo = depois('.tabs', '.banner') && depois('.tabs', '.stats');
      S.tab = 'historico'; __t.render(); await wait(100);
      check('o resumo e a faixa de backup vêm abaixo das abas', noAcervo && depois(CT, '.banner') && depois(CT, '.stats'));
      S.tab = 'acervo'; __t.render(); await wait(100);
      var fb = q('.banner [data-act="tab"][data-id="conta"]'); click(fb); await wait(150);
      check('Fazer backup abre o Perfil com a Conta marcada', !!fb && S.tab === 'conta' && subSel() === 'conta' && hubOn());
      setLS('diario-dirty', nb.dirty); setLS('diario-last-backup', nb.lastBk);
      S.tab = 'historico'; __t.render(); await wait(100);
      var marcada = true, ordem = ['paladar', 'cesta', 'conta', 'historico'];
      for (var oi = 0; oi < ordem.length; oi++) { await sub(ordem[oi]); marcada = marcada && S.tab === ordem[oi] && subSel() === ordem[oi] && hubOn(); }
      check('a aba Conta fica marcada em todas as sub-abas', marcada);
      await sub('paladar'); await irInicio(); click(hub()); await wait(150);
      check('Conta lembra a última sub-aba', S.tab === 'paladar' && subSel() === 'paladar');
      await sub('cesta'); await irInicio(); click(q('header.top .lvl')); await wait(150);
      check('nível do cabeçalho abre Conta › Paladar', S.tab === 'paladar' && subSel() === 'paladar' && hubOn());
      S.tab = 'historico'; __t.render(); await wait(120); await irInicio(); click(hub()); await wait(150);
      check('sub-aba aberta por atalho, sem toque na sub-aba, também vira a última', S.tab === 'historico' && subSel() === 'historico');
      click(act('histmode', 'lado')); await wait(150);
      var filas = qa(CT + ' [role=tab], .minitabs[aria-label="Histórico"] [role=tab]');
      check('Histórico › Lado a lado sem rolagem horizontal, com 44 px nas duas fileiras', S.histMode === 'lado' && filas.length === 6 &&
        filas.every(function (b) { return b.getBoundingClientRect().height >= 44; }) && document.documentElement.scrollWidth <= innerWidth);
      check('Lado a lado vazio aponta o catálogo em Conta › Cesta', /veja o catálogo em Conta › Cesta\./.test(appText()));
      S.tab = 'clube'; __t.render(); await wait(120);
      if (comClube) {
        check('fora do clube, o Clube aponta para Conta › Perfil', /Se já tem conta, entre em Conta › Perfil\./.test(appText()));
        click(q('.empty [data-act="tab"][data-id="conta"]')); await wait(150);
        check('Ir para Conta abre o Perfil com a Conta marcada', S.tab === 'conta' && subSel() === 'conta' && hubOn());
      } else { pula('fora do clube, o Clube aponta para Conta › Perfil'); pula('Ir para Conta abre o Perfil com a Conta marcada'); }
    } catch (e) {
      check('sem exceção na navegação da Conta: ' + e.message, false);
    } finally {
      if (C) C.user = nb.user;
      setLS('diario-dirty', nb.dirty); setLS('diario-last-backup', nb.lastBk);
      S.cigars = nb.c; S.sessions = nb.s; S.tab = nb.tab; S.contaSec = nb.sec; S.histMode = nb.hist; S.view = nb.view; __t.render(); await wait(120);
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
      localStorage.removeItem(LK); S2.view = 'home'; S2.tab = 'inicio'; __t.render(); await wait(120);
      check('sem leitura: 13 cartões com "5 pts" e nenhum "Lido"', cards().length === 13 &&
        cards().every(function (c) { return /5 pts/.test(c.textContent) && !temLido(c); }));
      check('sem leitura: o cabeçalho diz "13 tópicos para antes e durante a sessão"', /13 tópicos para antes e durante a sessão/.test(cab()));
      var xp0 = __t.journey().xp;
      click(cardDe(2)); await wait(150); click(q('[data-act="home"]')); await wait(150);
      check('abrir o tópico 2 pelo cartão marca "Lido" no cartão 2 e o cabeçalho diz "13 tópicos · 1 lido"',
        temLido(cardDe(2)) && !/5 pts/.test(cardDe(2).textContent) && /13 tópicos · 1 lido\b/.test(cab()) &&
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
      var hoje = __t.guideOfDay(new Date());
      click(cardDe(hoje)); await wait(150); click(q('[data-act="home"]')); await wait(150);
      check('a Dica do dia leva o selo quando lida', temLido(q('.gcard.today')));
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
