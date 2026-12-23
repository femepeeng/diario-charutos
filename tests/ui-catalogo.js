/* Verificações de interface do Catálogo de estudo (Acervo › Catálogo): entrada, busca, lista e Voltar, rodadas no navegador com o app aberto.
   Uso no console (ou javascript_tool): eval(await (await fetch('/tests/ui-catalogo.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Não grava nada: troca charutos e sessões só na memória e restaura no fim
   (S.cigars, S.sessions, S.tab, S.view, S.acvFilter, S.estudo). Os registros falsos levam syncedAt = updatedAt,
   então uma sincronização no meio do teste não os envia ao clube. */
(async function () {
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function click(el) { if (el) el.click(); }
  function act(a, id) { return q('[data-act="' + a + '"]' + (id != null ? '[data-id="' + id + '"]' : '')); }
  function titles() { return qa('#estudo-lista .erow h3').map(function (h) { return h.textContent; }); }
  function digita(inp, v) { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); }
  var S = window.__t && __t.state;
  check('estado exposto para teste', !!S && !!__t.render && !!__t.catalogItems);
  if (!S || !__t.render || !__t.catalogItems) return { ok: false, falhas: 1, resultados: R };
  var bk = { c: S.cigars, s: S.sessions, tab: S.tab, view: S.view, acv: S.acvFilter, estudo: S.estudo };
  var bkDes = __t.desejos ? __t.desejos() : null, bkDesLs = localStorage.getItem('diario-desejos'); if (__t.desejos) __t.desejos([]);
  var T = { updatedAt: 1, syncedAt: 1 };
  function rec(o) { return Object.assign({}, T, o); }
  /* 2.29.0: este teste confere a Cesta clássica (CESTA_MODO), devolvida no finally */
  var modoCesta = window.__t && __t.cestaModo ? __t.cestaModo() : null; if (modoCesta) __t.cestaModo('classica');
  try {
    var cat = __t.catalogItems();
    var provado = cat.filter(function (i) { return /^Cohiba Behike/.test(i.name); })[0];
    var estoque = cat.filter(function (i) { return /^Montecristo/.test(i.name) && i.name !== (provado || {}).name; })[0];
    S.cigars = [rec({ id: 'ui-e1', name: provado ? provado.name : 'X', origin: 'Cuba', vitola: provado ? provado.bitola : '', strength: 4, status: 'estoque' }),
      rec({ id: 'ui-e2', name: estoque ? estoque.name : 'Y', origin: 'Cuba', vitola: estoque ? estoque.bitola : '', strength: 3, status: '' })];
    S.sessions = [rec({ id: 'ui-es1', cigarId: 'ui-e1', cigarName: S.cigars[0].name, status: 'concluida', visibility: 'private', rating: 8.5, strength: 4, createdAt: '2026-11-01T20:00:00Z', thirds: [{}, {}, {}] })];
    S.estudo = null; S.view = 'home'; S.tab = 'acervo'; S.acvFilter = 'estoque';
    __t.render(); await wait(120);

    // ---- Entrada no Acervo ----
    var bt = act('estudo-abrir');
    var nCat = cat.length, txt = nCat.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    check('o Acervo tem o botão Catálogo depois da lista (texto e 44 px; 2.35.0)', !!bt && bt.textContent.indexOf('Catálogo · estude ' + txt + ' charutos') >= 0 && bt.getBoundingClientRect().height >= 44 &&
      !!q('#app .list') && (q('#app .list').compareDocumentPosition(bt) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0);
    S.cigars = []; S.sessions = []; __t.render(); await wait(80);
    var btV = act('estudo-abrir');
    check('o botão também aparece com o Acervo vazio', !!btV && !q('.minitabs[aria-label="Filtrar acervo"]') && btV.getBoundingClientRect().height >= 44);
    S.cigars = [rec({ id: 'ui-e1', name: provado ? provado.name : 'X', origin: 'Cuba', vitola: provado ? provado.bitola : '', strength: 4, status: 'estoque' }),
      rec({ id: 'ui-e2', name: estoque ? estoque.name : 'Y', origin: 'Cuba', vitola: estoque ? estoque.bitola : '', strength: 3, status: '' })];
    S.sessions = [rec({ id: 'ui-es1', cigarId: 'ui-e1', cigarName: S.cigars[0].name, status: 'concluida', visibility: 'private', rating: 8.5, strength: 4, createdAt: '2026-11-01T20:00:00Z', thirds: [{}, {}, {}] })];
    __t.render(); await wait(80);

    // ---- Abrir ----
    click(act('estudo-abrir')); await wait(150);
    check('abrir mostra a busca, a ordem e 40 linhas', S.view === 'catalogo' && !!q('#estudo-q') && !!q('select#estudo-ordem') && !!q('#estudo-lista') && qa('#estudo-lista .erow').length === 40);
    check('a busca e a ordem têm 44 px', q('#estudo-q').getBoundingClientRect().height >= 44 && q('#estudo-ordem').getBoundingClientRect().height >= 44);
    check('o Voltar tem 44 px', act('estudo-voltar').getBoundingClientRect().height >= 44);

    // ---- Busca ----
    var inp = q('#estudo-q');
    inp.focus();
    digita(inp, 'b'); await wait(10); digita(inp, 'be'); await wait(10); digita(inp, 'behike'); await wait(300);
    var ts = titles();
    check('digitar "behike" mostra só os Behike', ts.length > 0 && ts.every(function (t) { return /behike/i.test(t); }));
    check('a busca não perde o foco nem o cursor', document.activeElement === inp && q('#estudo-q') === inp && inp.selectionStart === 6 && inp.value === 'behike');
    check('a contagem diz quantos charutos', new RegExp('^' + ts.length + ' charutos? para').test((q('#estudo-lista .catcount') || {}).textContent || ''));

    // ---- Linha ----
    var linha = qa('#estudo-lista .erow').filter(function (c) { return provado && c.querySelector('h3').textContent === provado.name; })[0];
    var meta = linha ? linha.querySelector('.meta').textContent : '';
    check('linha mostra país · formato · bitola', !!linha && /^Cuba/.test(meta) && (!provado.fmt || meta.indexOf(provado.fmt) >= 0) && (!provado.bitola || meta.indexOf(provado.bitola) >= 0) && meta.split(' · ').length >= 2);
    check('linha mostra os selos do diário (estoque e provado com a nota)', !!linha && /Em estoque/.test(linha.textContent) && /Provado 8,5/.test(linha.textContent));
    var fab = qa('#estudo-lista .erow .fdots:not(.varejo)')[0], vj = null;
    check('força de fabricante: pontos cheios e a palavra "fabricante"', !fab || /fabricante/.test(fab.parentNode.textContent) && fab.querySelectorAll('i.on').length >= 1);
    // Mostra as linhas com força de varejo (pontos vazados) e com raridade, buscando dentro do catálogo inteiro.
    digita(inp, ''); await wait(250);
    var iVar = cat.filter(function (i) { return !i.strength && i.forcaVarejo; })[0];
    if (iVar) {
      digita(inp, iVar.name); await wait(250);
      var lv = qa('#estudo-lista .erow').filter(function (c) { return c.querySelector('h3').textContent === iVar.name; })[0];
      vj = lv && lv.querySelector('.fdots.varejo');
      check('força de varejo: pontos vazados e a palavra "varejo"', !!vj && /varejo/.test(lv.textContent) && vj.getAttribute('aria-label').indexOf('varejo') >= 0 &&
        getComputedStyle(vj.querySelector('i.on')).backgroundColor === 'rgba(0, 0, 0, 0)');
    } else check('força de varejo: pontos vazados e a palavra "varejo" (pula: nenhum item só com varejo)', true);
    var iRar = cat.filter(function (i) { return /edi[cç][aã]o limitada|limited|lcdh|anivers/i.test(i.lineLabel + ' ' + i.name); })[0];
    if (iRar) {
      digita(inp, iRar.name); await wait(250);
      var lr = qa('#estudo-lista .erow').filter(function (c) { return c.querySelector('h3').textContent === iRar.name; })[0];
      check('linha mostra o selo de raridade', !!lr && /Edição limitada|Exclusivo|Comemorativo|Safra/.test(lr.textContent));
    } else check('linha mostra o selo de raridade (pula)', true);
    check('nenhum preço ou loja na tela', !/R\$|\d+,\d{2}\b|WhatsApp/i.test((q('#estudo-lista') || {}).textContent || 'x'));
    digita(inp, 'xyz-nada'); await wait(250);
    check('busca sem resultado mostra o aviso', /Nenhum charuto com essa combinação/.test((q('#estudo-lista') || {}).textContent || ''));
    digita(inp, ''); await wait(250);
    check('busca vazia volta às 40 linhas', qa('#estudo-lista .erow').length === 40);

    // ---- Mostrar mais ----
    click(act('estudo-mais')); await wait(120);
    check('Mostrar mais acrescenta 40', qa('#estudo-lista .erow').length === 80);
    check('Mostrar mais tem 44 px', !act('estudo-mais') || act('estudo-mais').getBoundingClientRect().height >= 44);

    // ---- Ordem por força ----
    var sel = q('#estudo-ordem');
    sel.value = 'forca'; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait(120);
    check('trocar a ordem volta às 40 linhas', qa('#estudo-lista .erow').length === 40);
    var todos = __t.catalogItems().filter(function (i) { return i.strength || i.forcaVarejo; });
    var forcas = qa('#estudo-lista .erow').map(function (c) { var f = c.querySelector('.fdots'); return f ? +(f.getAttribute('aria-label').match(/Força (\d)/) || [0, 0])[1] : null; });
    var ok1 = true, vistoNull = false; forcas.forEach(function (f, i) { if (f == null) vistoNull = true; else if (vistoNull || (i && forcas[i - 1] != null && f < forcas[i - 1])) ok1 = false; });
    check('ordem por força é crescente', ok1 && forcas.length === 40 && forcas[0] === 1);
    // Os sem força vão para o fim: com todos os itens à mostra, os 'sem força' ficam depois dos que têm.
    var nSem = __t.catalogItems().filter(function (i) { return !i.strength && !i.forcaVarejo; }).length, nCom = todos.length;
    for (var g = 0; g < 40 && act('estudo-mais'); g++) click(act('estudo-mais'));
    await wait(150);
    var todasLinhas = qa('#estudo-lista .erow'), semForca = todasLinhas.map(function (c) { return !c.querySelector('.fdots'); });
    var primeiroSem = semForca.indexOf(true), ultimoCom = semForca.lastIndexOf(false);
    check('ordem por força deixa os sem força no fim (' + nSem + ' sem força, ' + nCom + ' com)', todasLinhas.length === nSem + nCom && (nSem === 0 || (primeiroSem === nCom && ultimoCom === nCom - 1)));
    sel.value = 'nome'; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait(120);
    var nm = titles();
    check('ordem por nome é alfabética (ao menos a 1ª linha antes da 40ª)', nm.length === 40 && nm[0].localeCompare(nm[39], 'pt-BR') <= 0);

    // ---- Voltar e entrar de novo ----
    digita(q('#estudo-q'), 'behike'); await wait(250);
    sel = q('#estudo-ordem'); sel.value = 'ring'; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait(100);
    var antes = titles().join('|');
    click(act('estudo-voltar')); await wait(150);
    check('Voltar leva ao Acervo no mesmo filtro', S.view === 'home' && S.tab === 'acervo' && S.acvFilter === 'estoque' && !!q('[data-act="estudo-abrir"]') &&
      q('.minitabs[aria-label="Filtrar acervo"] [aria-selected="true"]').getAttribute('data-id') === 'estoque');
    click(act('estudo-abrir')); await wait(150);
    check('entrar de novo devolve a busca, a ordem e a lista', q('#estudo-q').value === 'behike' && q('#estudo-ordem').value === 'ring' && titles().join('|') === antes);

    // ---- Largura ----
    check('sem rolagem horizontal a ' + innerWidth + ' px', document.documentElement.scrollWidth <= innerWidth);
    var maior = qa('#estudo-lista .erow').concat(qa('.estudo-top')).every(function (e) { return e.getBoundingClientRect().right <= innerWidth + 0.5; });
    check('linhas e busca cabem na tela', maior);
    click(act('estudo-voltar')); await wait(100);
    S.cigars = []; S.sessions = []; __t.render(); await wait(80);
    check('Acervo vazio: o botão leva ao Catálogo', (click(act('estudo-abrir')), await wait(120), S.view === 'catalogo' && qa('#estudo-lista .erow').length > 0 && q('#estudo-q').value === 'behike'));
    check('sem rolagem horizontal com o Acervo vazio', document.documentElement.scrollWidth <= innerWidth);

    // ================= Task 4: folha de filtros, chips e resultado vazio =================
    S.cigars = [rec({ id: 'ui-e1', name: provado ? provado.name : 'X', origin: 'Cuba', vitola: provado ? provado.bitola : '', strength: 4, status: 'estoque' })];
    S.sessions = []; S.estudo = null; S.view = 'catalogo'; __t.render(); await wait(120);
    function milhar(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
    function dimBtn(id) { return q('#estudo-filtros [data-act="estudo-dim"][data-id="' + id + '"]'); }
    function opc(dim, v) { return q('#estudo-folha [data-act="estudo-opcao"][data-dim="' + dim + '"][data-v="' + v + '"]'); }
    function opcs() { return qa('#estudo-folha [data-act="estudo-opcao"]'); }
    function ver() { return q('#estudo-folha .acender'); }
    function fv(i) { return i.strength || i.forcaVarejo || 0; }
    function cont(f) { return cat.filter(f).length; }
    function nOf(el) { return +(el.getAttribute('aria-label').match(/, (\d+) charutos?$/) || [0, -1])[1]; }
    var nCuba = cont(function (i) { return i.country === 'Cuba'; });
    var pc = {}; cat.forEach(function (i) { if (i.country && i.country !== 'Cuba') pc[i.country] = (pc[i.country] || 0) + 1; });
    var outro = Object.keys(pc).sort(function (a, b) { return pc[b] - pc[a]; })[0];
    var nOutro = pc[outro], nSemPais = cont(function (i) { return !i.country; });

    // ---- Folha de País ----
    check('a tela tem os botões de dimensão, rolando na horizontal', !!dimBtn('pais') && !!dimBtn('forca') && !!dimBtn('marca') && !!q('#estudo-filtros .estudo-dims'));
    click(dimBtn('pais')); await wait(120);
    var fo = q('#estudo-folha .ifsheet');
    check('a folha de País mostra a explicação e as opções com a contagem, e "sem referência"', !!fo && fo.getAttribute('role') === 'dialog' &&
      /País onde o charuto é feito/.test(fo.textContent) && !!opc('pais', 'Cuba') && nOf(opc('pais', 'Cuba')) === nCuba && /^Cuba, /.test(opc('pais', 'Cuba').getAttribute('aria-label')) &&
      !!opc('pais', '') && /^Sem referência, /.test(opc('pais', '').getAttribute('aria-label')) && nOf(opc('pais', '')) === nSemPais &&
      opc('pais', 'Cuba').getAttribute('role') === 'checkbox' && opc('pais', 'Cuba').getAttribute('aria-checked') === 'false');
    check('a folha tem "Ver N charutos" com o total', !!ver() && ver().textContent.indexOf('Ver ' + milhar(cat.length) + ' charutos') >= 0);

    // ---- Marcar Cuba ----
    click(opc('pais', 'Cuba')); await wait(100);
    check('marcar Cuba marca a opção e atualiza o "Ver N charutos"', opc('pais', 'Cuba').getAttribute('aria-checked') === 'true' && ver().textContent.indexOf('Ver ' + milhar(nCuba) + ' charutos') >= 0 && !!q('#estudo-folha .ifsheet'));
    click(ver()); await wait(100);
    check('"Ver N charutos" fecha a folha', !q('#estudo-folha .ifsheet'));
    check('o botão da dimensão mostra 1 marcada', /1/.test(dimBtn('pais').textContent) && dimBtn('pais').getAttribute('aria-label').indexOf('1 marcada') >= 0);
    click(dimBtn('forca')); await wait(120);
    var okF = [1, 2, 3, 4, 5].every(function (k) { var o = opc('forca', k); return o && nOf(o) === cont(function (i) { return i.country === 'Cuba' && fv(i) === k; }); });
    check('marcar Cuba atualiza as contagens de Força e o "Ver N charutos"', okF && ver().textContent.indexOf('Ver ' + milhar(nCuba) + ' charutos') >= 0 &&
      nOf(opc('forca', 5)) !== cont(function (i) { return fv(i) === 5; }));
    check('a folha de Força tem o aviso de varejo, sem nome de loja', q('#estudo-folha .ifsheet').textContent.indexOf('Força de varejo: classificação de uma loja, aproximada; a de fabricante ou crítica vale primeiro.') >= 0 &&
      !/mercado|tabacaria|\.com|www/i.test(q('#estudo-folha .ifsheet').textContent));
    click(opc('forca', 5)); await wait(100);
    check('força aceita vários valores seguidos (faixa 4 a 5)', (click(opc('forca', 4)), await wait(80), opc('forca', 4).getAttribute('aria-checked') === 'true' && opc('forca', 5).getAttribute('aria-checked') === 'true' &&
      ver().textContent.indexOf('Ver ' + milhar(cont(function (i) { return i.country === 'Cuba' && fv(i) >= 4; })) + ' charutos') >= 0));
    click(opc('forca', 4)); await wait(60);
    click(act('estudo-dim-limpar')); await wait(80);
    check('"Limpar" da folha tira só os filtros da dimensão', !(S.estudo.f.forca || []).length && S.estudo.f.pais.length === 1 && opc('forca', 5).getAttribute('aria-checked') === 'false');
    click(act('estudo-folha-fechar')); await wait(100);

    // ---- Opção com 0 ----
    click(dimBtn('origem')); await wait(120);
    var of0 = opc('origem', 'f'), on0 = opc('origem', 'n');
    check('opção com 0 fica desativada e visível', !!of0 && of0.disabled && nOf(of0) === 0 && of0.getBoundingClientRect().height > 0 && !!on0 && on0.disabled && !opc('origem', 'c').disabled);
    click(act('estudo-folha-fechar')); await wait(100);

    // ---- Soma e cruzamento ----
    click(dimBtn('pais')); await wait(120);
    click(opc('pais', outro)); await wait(100);
    check('Cuba ou ' + outro + ' soma', ver().textContent.indexOf('Ver ' + milhar(nCuba + nOutro) + ' charutos') >= 0);
    click(ver()); await wait(100);
    click(dimBtn('forca')); await wait(120); click(opc('forca', 5)); await wait(100);
    var nCruz = cont(function (i) { return (i.country === 'Cuba' || i.country === outro) && fv(i) === 5; });
    check('com Força 5, cruza', ver().textContent.indexOf('Ver ' + milhar(nCruz) + ' charutos') >= 0 && nCruz < nCuba + nOutro);
    click(ver()); await wait(100);
    check('a lista atrás reflete o filtro (contagem)', new RegExp('^' + milhar(nCruz) + ' charutos?').test((q('#estudo-lista .catcount') || {}).textContent || ''));

    // ---- Chips ----
    var tiras = function () { return qa('#estudo-filtros [data-act="estudo-tira"]'); };
    check('cada valor marcado vira um chip com ×', tiras().length === 3 && tiras().every(function (b) { return /×/.test(b.textContent) && b.getBoundingClientRect().height >= 44; }) && !!act('estudo-limpar'));
    click(q('#estudo-filtros [data-act="estudo-tira"][data-dim="pais"][data-v="' + outro + '"]')); await wait(100);
    check('chips com × tiram o filtro; Limpar tira todos', tiras().length === 2 && S.estudo.f.pais.indexOf(outro) < 0 &&
      (click(act('estudo-limpar')), await wait(100), tiras().length === 0 && !act('estudo-limpar') && new RegExp('^' + milhar(cat.length) + ' charutos').test(q('#estudo-lista .catcount').textContent)));

    // ---- Inert, Esc e foco ----
    var bP = dimBtn('pais'); bP.focus(); click(bP); await wait(120);
    check('com a folha aberta, a tela de trás fica inert', q('#app').inert === true && document.body.style.overflow === 'hidden');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(100);
    check('Esc fecha e o foco volta ao botão', !q('#estudo-folha .ifsheet') && q('#app').inert === false && document.activeElement === dimBtn('pais') && document.body.style.overflow === '');
    click(dimBtn('pais')); await wait(100); click(q('#estudo-folha .ifscrim')); await wait(100);
    check('tocar fora da folha fecha', !q('#estudo-folha .ifsheet') && q('#app').inert === false);

    // ---- Busca de Marca ----
    click(dimBtn('marca')); await wait(120);
    var nMarcas = opcs().length, dq = q('#estudo-dq');
    check('a folha de Marca tem uma busca', !!dq && nMarcas > 50 && dq.getBoundingClientRect().height >= 44);
    dq.focus(); digita(dq, 'cohiba'); await wait(100);
    check('a busca de Marca filtra as opções e mantém o foco', opcs().length >= 1 && opcs().length < nMarcas && opcs().every(function (o) { return /cohiba/i.test(o.getAttribute('aria-label')); }) && document.activeElement === q('#estudo-dq'));
    click(act('estudo-folha-fechar')); await wait(100);

    // ---- Resultado vazio ----
    S.estudo.f = { pais: ['Cuba'], origem: ['n'] }; __t.render(); await wait(120);
    var nSemPaisN = cont(function (i) { return i.seg === 'n'; });
    var vz = q('#estudo-lista .empty');
    check('combinação sem resultado mostra "Nenhum charuto com essa combinação" e quantos voltam sem cada filtro, com um toque para tirá-lo',
      !!vz && /Nenhum charuto com essa combinação/.test(vz.textContent) &&
      !!q('#estudo-lista [data-act="estudo-tira"][data-dim="pais"][data-v="Cuba"]') && q('#estudo-lista [data-act="estudo-tira"][data-dim="pais"][data-v="Cuba"]').textContent.indexOf(milhar(nSemPaisN) + ' charutos') >= 0 &&
      q('#estudo-lista [data-act="estudo-tira"][data-dim="origem"]').textContent.indexOf(milhar(nCuba) + ' charutos') >= 0 &&
      qa('#estudo-lista [data-act="estudo-tira"]').every(function (b) { return b.getBoundingClientRect().height >= 44; }));
    click(q('#estudo-lista [data-act="estudo-tira"][data-dim="origem"]')); await wait(100);
    check('tirar pela sugestão devolve a lista', !(S.estudo.f.origem || []).length && qa('#estudo-lista .erow').length > 0 && !q('#estudo-lista .empty'));
    click(act('estudo-limpar')); await wait(80);

    // ---- 44 px e largura ----
    click(dimBtn('forca')); await wait(120);
    var peq = opcs().concat(qa('#estudo-folha button')).filter(function (b) { return b.getBoundingClientRect().height < 44; });
    check('opções e botões com 44 px' + (peq.length ? ' (menores: ' + peq.length + ')' : ''), opcs().length >= 5 && peq.length === 0 && qa('#estudo-filtros button').every(function (b) { return b.getBoundingClientRect().height >= 44; }));
    check('sem rolagem horizontal com a folha aberta, a ' + innerWidth + ' px', document.documentElement.scrollWidth <= innerWidth && q('#estudo-folha .ifsheet').getBoundingClientRect().right <= innerWidth + 0.5);
    click(act('estudo-folha-fechar')); await wait(100);
    check('sem rolagem horizontal com 3 filtros e chips', (S.estudo.f = { pais: ['Cuba', outro], forca: ['5'] }, __t.render(), await wait(120), document.documentElement.scrollWidth <= innerWidth));

    // ================= Task 5: ficha didática, "Ver só esta linha", Adicionar / Ver no Acervo =================
    S.cigars = [rec({ id: 'ui-e1', name: provado ? provado.name : 'X', origin: 'Cuba', vitola: provado ? provado.bitola : '', strength: 4, status: 'estoque' })];
    S.sessions = [rec({ id: 'ui-es1', cigarId: 'ui-e1', cigarName: S.cigars[0].name, status: 'concluida', visibility: 'private', rating: 8.5, strength: 4, createdAt: '2026-11-01T20:00:00Z', thirds: [{}, {}, {}] })];
    S.estudo = null; S.view = 'catalogo'; __t.render(); await wait(120);
    var AVISO = 'Força de varejo: classificação de uma loja, aproximada; a de fabricante ou crítica vale primeiro.';
    var comTerroir = function (i) { return /cuba|nicar|domin|hondur|brasil|eua|estados unidos/i.test(i.country || ''); };
    var reRar = /edi[cç][aã]o limitada|limited|lcdh|anivers/i;
    var iFull = cat.filter(function (i) { return i.p && i.strength && i.wrapper && comTerroir(i) && reRar.test(i.lineLabel + ' ' + i.name); })[0] ||
      cat.filter(function (i) { return i.p && i.strength && i.wrapper && comTerroir(i); })[0];
    var iRarFull = iFull && reRar.test(iFull.lineLabel + ' ' + iFull.name);
    var iDois = cat.filter(function (i) { return i.strength && i.forcaVarejo && i.p; })[0];
    var iSoVar = cat.filter(function (i) { return !i.strength && i.forcaVarejo && i.p; })[0];
    var iSemB = cat.filter(function (i) { return !i.p; })[0];
    var iNovo = cat.filter(function (i) { return i.strength && i.p && i.name !== (provado || {}).name && i.id !== (iFull || {}).id; })[0];
    function linhaDe(it) { return q('#estudo-lista [data-rid="' + it.id + '"]'); }
    async function abreFicha(it) { digita(q('#estudo-q'), it.name); await wait(250); if (!linhaDe(it)) return null; click(act('estudo-ficha', it.id)); await wait(100); return linhaDe(it); }

    var rF = iFull && await abreFicha(iFull), fch = rF && rF.querySelector('.ficha'), tF = fch ? fch.textContent : '';
    check('tocar numa linha abre a ficha no lugar, com formato e duração, ring, capa, terroir, força com a fonte, raridade com o motivo e corte',
      !!fch && act('estudo-ficha', iFull.id).getAttribute('aria-expanded') === 'true' && tF.indexOf(iFull.fmt) >= 0 && /Duração típica/.test(tF) && /\d+ a \d+ min/.test(tF) &&
      /Bitola (fina|média|grossa)/.test(tF) && /Capa/.test(tF) && /Vuelta Abajo|Estelí|Cibao|Copán|Bahia|Connecticut/.test(tF) &&
      /Força/.test(tF) && /fabricante/.test(tF) && /Raridade/.test(tF) && (!iRarFull || (/pelo nome/.test(tF) && /vem do nome, não de tiragem conhecida/.test(tF))) && /Parejo|Figurado/.test(tF) && /Linha/.test(tF));
    check('a ficha abre dentro da lista, sem trocar de tela', S.view === 'catalogo' && !!fch && !!fch.closest('#estudo-lista') && qa('#estudo-lista .ficha').length === 1);
    var bF = act('estudo-ficha', iFull.id);
    check('o toque na linha tem 44 px e o rótulo diz o nome do charuto', bF.getBoundingClientRect().height >= 44 && bF.textContent.indexOf(iFull.name) >= 0);
    click(bF); await wait(80);
    check('tocar de novo fecha a ficha (aria-expanded false) e o foco continua na linha', !linhaDe(iFull).querySelector('.ficha') && act('estudo-ficha', iFull.id).getAttribute('aria-expanded') === 'false' && document.activeElement === act('estudo-ficha', iFull.id));
    click(act('estudo-ficha', iFull.id)); await wait(80);
    check('item só com força de fabricante não traz o aviso de varejo', !!iFull.forcaVarejo || linhaDe(iFull).querySelector('.ficha').textContent.indexOf(AVISO) < 0);

    if (iDois) {
      var r2 = await abreFicha(iDois), t2 = r2 ? r2.querySelector('.efc').textContent : '';
      check('item com força de fabricante e de varejo mostra as duas', /fabricante/.test(t2) && /varejo/.test(t2) && t2.indexOf(AVISO) >= 0);
    } else check('item com força de fabricante e de varejo mostra as duas (pula: nenhum item com as duas)', true);
    if (iSoVar) {
      var r3 = await abreFicha(iSoVar), t3 = r3 ? r3.querySelector('.efc').textContent : '';
      check('item só com força de varejo mostra o aviso "' + AVISO + '"', t3.indexOf(AVISO) >= 0 && /varejo/.test(t3) && !/fabricante/.test(t3.split(AVISO).join('')) && !/mercado|tabacaria|\.com|www/i.test(t3));
    } else check('item só com força de varejo mostra o aviso (pula)', true);
    if (iSemB) {
      var r4 = await abreFicha(iSemB), t4 = r4 ? r4.querySelector('.ficha').textContent : '';
      check('item sem bitola diz o que falta, sem inventar', /não traz a bitola/.test(t4) && !/Duração típica/.test(t4) && !/\d+ mm, ring/.test(t4) && !/Informe a bitola|em Editar/.test(t4));
    } else check('item sem bitola diz o que falta (pula)', true);

    // ---- Lista de desejos (2.38.0, no lugar de "Ver só esta linha") ----
    var itL = iFull, rL = await abreFicha(itL), bL = rL && rL.querySelector('[data-act="estudo-desejo"]');
    check('a ficha tem "Lista de desejos" (44 px, desligado) e não tem mais "Ver só esta linha"', !!bL && bL.getBoundingClientRect().height >= 44 && /Lista de desejos/.test(bL.textContent) &&
      bL.getAttribute('aria-pressed') === 'false' && !q('[data-act="estudo-linha"]') && !/Ver só esta linha/.test(rL.textContent));
    click(bL); await wait(150);
    var bL2 = q('#estudo-lista [data-act="estudo-desejo"][data-id="' + itL.id + '"]'), rL2 = q('#estudo-lista [data-rid="' + itL.id + '"]');
    check('o toque marca: aria-pressed, foco no botão, selo "Desejo" na linha e a lista guardada no aparelho pelo nome',
      !!bL2 && bL2.getAttribute('aria-pressed') === 'true' && document.activeElement === bL2 && !!rL2 && /Desejo/.test(rL2.querySelector('.tags') ? rL2.querySelector('.tags').textContent : '') &&
      __t.desejos().length === 1 && __t.desejos()[0].nome === itL.name && (localStorage.getItem('diario-desejos') || '').indexOf(itL.name) >= 0 && !/"id"/.test(localStorage.getItem('diario-desejos')));
    var bDim = q('#estudo-filtros [data-act="estudo-dim"][data-id="desejo"]');
    S.estudo.f = { desejo: ['sim'] }; S.estudo.q = ''; S.estudo.ficha = itL.id; __t.render(); await wait(150);
    check('o filtro "Lista de desejos" existe e mostra só os favoritos', !!bDim && /Lista de desejos/.test(bDim.textContent) && /^1 charuto/.test(q('#estudo-lista .catcount').textContent) && titles()[0] === itL.name);
    click(q('#estudo-lista [data-act="estudo-desejo"]')); await wait(150);
    check('o segundo toque tira da lista (e do filtro) e apaga a chave', __t.desejos().length === 0 && !q('#estudo-lista .erow') && localStorage.getItem('diario-desejos') === null);
    S.estudo.f = {}; S.estudo.ficha = null; S.estudo.q = ''; __t.render(); await wait(120);
    S.estudo.f = {}; S.estudo.linha = null; S.estudo.ficha = null; S.estudo.q = ''; __t.render(); await wait(120);

    // ---- Adicionar à cesta / Ver no Acervo (sem clicar em Adicionar: grava) ----
    var rA = await abreFicha(iNovo), btA = rA && rA.querySelector('[data-act="catcesta"]');
    check('"Adicionar à cesta" aparece, e "Ver no Acervo" no lugar quando o charuto já está lá; sem clicar em Adicionar, porque grava',
      !!btA && btA.getAttribute('data-id') === iNovo.id && btA.getBoundingClientRect().height >= 44 && !rA.querySelector('[data-act="estudo-acervo"]'));
    var bAd = rA && rA.querySelector('.efa .btn');
    check('"Adicionar" é o botão principal da ficha (44 px)', !!bAd && bAd.getAttribute('data-act') === 'add-abrir' && bAd.classList.contains('primary') && rA.querySelectorAll('.efa .primary').length === 1 && bAd.getBoundingClientRect().height >= 44);
    var semMais = !!act('estudo-voltar') && !q('.mais'), deEra = S.estudo.de; S.estudo.de = { barra: true }; __t.render(); await wait(120);
    check('o "+" aparece no Catálogo aberto pela barra, e não no que tem Voltar', semMais && !!q('.mais') && !act('estudo-voltar'));
    S.estudo.de = deEra; __t.render(); await wait(120);
    click(act('add-abrir', iNovo.id)); await wait(150);
    var esA = q('#inicio-lista [aria-pressed="true"]');
    check('"Adicionar" abre a folha com o charuto da ficha já escolhido, sem gravar', !!esA && esA.querySelector('b').textContent === iNovo.name && !!q('#inicio-destinos [data-act="add-fumar"]') && !S.cigars.some(function (c) { return c.name === iNovo.name; }));
    click(q('[data-act="add-desejo"]')); await wait(150);
    check('"Lista de desejos" na folha marca o charuto na ficha e devolve o foco a "Adicionar"', __t.desejos().length === 1 && __t.desejos()[0].nome === iNovo.name && !q('#inicio-folha .ifsheet') &&
      (q('#estudo-lista [data-act="estudo-desejo"][data-id="' + iNovo.id + '"]') || { getAttribute: function () {} }).getAttribute('aria-pressed') === 'true' && (document.activeElement.getAttribute('data-act') === 'add-abrir'));
    click(act('add-abrir', iNovo.id)); await wait(150);
    var tirar = q('[data-act="add-desejo"]').textContent; click(q('[data-act="add-desejo"]')); await wait(150);
    check('charuto que já está nos desejos: a folha oferece "Tirar dos desejos" e tira', tirar === 'Tirar dos desejos' && __t.desejos().length === 0);
    var desejoNovo = async function () { click(act('add-abrir', iNovo.id)); await wait(120); var b = q('#inicio-busca'); b.value = 'Java Express'; b.dispatchEvent(new Event('input', { bubbles: true })); await wait(60);
      click(q('#inicio-lista [data-t="novo"]')); await wait(60); var t = q('[data-act="add-desejo"]').textContent; click(q('[data-act="add-desejo"]')); await wait(120); return t + ':' + __t.desejos().map(function (d) { return d.nome; }).join(); };
    var dn1 = await desejoNovo(), dn2 = await desejoNovo();
    check('nome fora do catálogo entra na Lista de desejos e dá para tirar', dn1 === 'Lista de desejos:Java Express' && dn2 === 'Tirar dos desejos:');
    var rP = await abreFicha(provado), btV = rP && rP.querySelector('[data-act="estudo-acervo"]');
    check('charuto já no Acervo: "Ver no Acervo" no lugar de "Adicionar à cesta"', !!btV && !rP.querySelector('[data-act="catcesta"]') && btV.getBoundingClientRect().height >= 44);
    click(btV); await wait(150);
    check('"Ver no Acervo" leva à aba Acervo, em Todos, com o charuto na tela', S.view === 'home' && S.tab === 'acervo' && S.acvFilter === 'todos' && qa('.card h3').some(function (h) { return h.textContent === provado.name; }));
    check('o charuto é a sugestão do momento, e o foco vai para o cartão dele na lista do Acervo, não para o da sugestão',
      !!q('.suggest [data-act="start"][data-id="ui-e1"]') && !!document.activeElement && document.activeElement.tagName === 'H3' && !!document.activeElement.closest('#app .list') && !document.activeElement.closest('.suggest') && document.activeElement.textContent === provado.name);
    S.view = 'catalogo'; S.estudo.ficha = null; __t.render(); await wait(120);

    // ---- Charuto entra no Acervo com a ficha aberta ----
    await abreFicha(iNovo);
    click(dimBtn('acervo')); await wait(120);
    var fora0 = nOf(opc('acervo', 'fora')), acv0 = nOf(opc('acervo', 'acervo'));
    click(act('estudo-folha-fechar')); await wait(100);
    S.cigars = S.cigars.concat([rec({ id: 'ui-e3', name: iNovo.name, origin: iNovo.country, vitola: iNovo.bitola, strength: iNovo.strength, status: 'cesta' })]);
    __t.rerender(); await wait(200);
    var rN = linhaDe(iNovo);
    click(dimBtn('acervo')); await wait(120);
    var fora1 = nOf(opc('acervo', 'fora')), acv1 = nOf(opc('acervo', 'acervo'));
    click(act('estudo-folha-fechar')); await wait(100);
    check('um charuto que entra no Acervo com a ficha aberta (S.cigars trocado e __t.rerender()) muda a dimensão Acervo e o selo, e a ficha continua aberta',
      !!rN && !!rN.querySelector('.ficha') && act('estudo-ficha', iNovo.id).getAttribute('aria-expanded') === 'true' && !!rN.querySelector('[data-act="estudo-acervo"]') && !rN.querySelector('[data-act="catcesta"]') &&
      /No acervo/.test(rN.textContent) && fora1 === fora0 - 1 && acv1 === acv0 + 1);

    // ---- Mostrar mais devolve o foco ----
    S.estudo.ficha = null; digita(q('#estudo-q'), ''); await wait(250);
    click(act('estudo-mais')); await wait(120);
    check('depois de "Mostrar mais", o foco vai para a primeira linha nova', !!document.activeElement && document.activeElement.getAttribute('data-act') === 'estudo-ficha' && !!document.activeElement.closest('#estudo-lista') &&
      qa('#estudo-lista .erow').indexOf(document.activeElement.closest('.erow')) === 40);
    S.estudo.q = iFull.name; S.estudo.ficha = iFull.id; S.estudo.n = 40; __t.render(); await wait(120);
    check('o rodapé da lista diz de onde vem cada força, sem "Força de referência"', q('#estudo-lista').parentNode.textContent.indexOf('Força: de fabricante ou crítica, aproximada por linha (pontos cheios); sem ela, de varejo, por item (pontos vazados).') >= 0 && q('#app').textContent.indexOf('Força de referência') < 0);
    check('sem rolagem horizontal com a ficha aberta, a ' + innerWidth + ' px', !!q('#estudo-lista .ficha') && document.documentElement.scrollWidth <= innerWidth && qa('#estudo-lista .ficha, #estudo-lista .erow').every(function (e) { return e.getBoundingClientRect().right <= innerWidth + 0.5; }));
  } catch (e) {
    check('sem exceção no teste: ' + e.message, false);
  } finally {
    if (__t.desejos && bkDes) __t.desejos(bkDes); if (bkDesLs === null) localStorage.removeItem('diario-desejos'); else localStorage.setItem('diario-desejos', bkDesLs); /* 2.38.0 */
    if (window.__t && __t.cestaModo) __t.cestaModo(modoCesta); /* 2.29.0: volta ao modo da Cesta de antes */
    S.estudo && (S.estudo.dim = null); // fecha a folha antes de restaurar
    S.cigars = bk.c; S.sessions = bk.s; S.tab = bk.tab; S.view = bk.view; S.acvFilter = bk.acv; S.estudo = bk.estudo;
    __t.render(); await wait(80);
    var fl = document.getElementById('estudo-folha'), ap = document.getElementById('app');
    if (fl) fl.innerHTML = ''; if (ap) ap.inert = false; document.body.style.overflow = '';
  }
  var falhas = R.filter(function (s) { return s.indexOf('FAIL') === 0; }).length;
  return { ok: falhas === 0, falhas: falhas, resultados: R };
})();
