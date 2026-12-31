/* Verificações de interface da Minha cesta (2.42.0): pôr de cada tela, loja e totais, tirar, folha do pedido, Pedidos enviados, desejos, número na barra,
   marca antiga do Acervo, navegador sem o motor, 44 px, sem rolagem horizontal, e a mesma lista em dois aparelhos com um banco de mentira na memória.
   Uso no console (ou javascript_tool): eval(await (await fetch('/tests/ui-minha-cesta.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Nada vai para o IndexedDB nem para a nuvem; no fim voltam state, as listas e as chaves do localStorage. */
(async function () {
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function act(a, id) { return q('[data-act="' + a + '"]' + (id != null ? '[data-id="' + CSS.escape(id) + '"]' : '')); }
  function click(el) { if (!el) return; if (el.focus) el.focus(); el.click(); }
  function muda(sel, v) { var el = q(sel); if (!el) return; el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }
  function txt(s) { return ((typeof s === 'string' ? q(s) : s) || {}).textContent || ''; }
  function rec(o) { return Object.assign({ updatedAt: 1, syncedAt: 1 }, o); }
  function lsj(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function nomes(l) { return l.map(function (d) { return d.nome || d.id; }).join('|'); }
  var S = window.__t && __t.state;
  if (!S || !__t.minhaCesta || !__t.syncListas) return { ok: false, falhas: 1, resultados: ['FAIL ganchos de teste'] };
  var cst = __t.cesta(), CH = ['diario-desejos', 'diario-cesta', 'diario-cesta-tour', 'diario-minha-cesta', 'diario-listas'];
  var bk = { c: S.cigars, s: S.sessions, tab: S.tab, view: S.view, tour: S.tour, ped: S.pedOpen, dob: S.dobras, conf: S.confirm, est: S.estudo, acv: S.acvFilter, modo: __t.cestaModo(), y: scrollY, env: cst.enviados.slice(),
    des: __t.desejos(), mc: __t.minhaCesta(), li: __t.listas(), Tour: window.Tour, share: Object.getOwnPropertyDescriptor(navigator, 'share'), clip: Object.getOwnPropertyDescriptor(navigator, 'clipboard'), open: window.open,
    ls: CH.map(function (k) { return [k, localStorage.getItem(k)]; }) };
  var proto = window.IDBObjectStore && IDBObjectStore.prototype, gravou = 0, orig = {}, stI = Storage.prototype.setItem;
  if (proto) ['put', 'add', 'delete', 'clear'].forEach(function (k) { orig[k] = proto[k]; proto[k] = function () { gravou++; return orig[k].apply(this, arguments); }; });
  function zera() { CH.forEach(function (k) { localStorage.removeItem(k); }); __t.minhaCesta([]); __t.desejos([]); __t.listas({}); cst.enviados = []; S.tour = null; S.dobras = {}; S.confirm = ''; }
  function abre() { S.view = 'home'; S.tab = 'cesta'; __t.render(); }
  function grupo(l) { return q('#minha-cesta .mc-g[data-loja="' + CSS.escape(l) + '"]'); }
  var copiado = '';
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: function (t) { copiado = t; return Promise.resolve(); } } });
  try {
    __t.cestaModo('tour'); zera();
    S.cigars = [rec({ id: 'mc-a1', name: 'Bolívar Belicosos Finos', status: 'estoque', vitola: '140 x 52' }), rec({ id: 'mc-a2', name: 'Charuto Do Tio', status: 'historico' })]; S.sessions = [];
    abre(); await wait(30);

    // ---- vazia ----
    check('1. vazia: diz o que fazer, "Sugerir cesta" vem aberta, o Sommelier fechado e a barra sem número',
      /Sua cesta está vazia\. Ponha um charuto pelo \+ ou veja uma sugestão\./.test(txt('#minha-cesta')) && q('[data-dobra="sugerir"]').open && !q('[data-dobra="sommelier"]').open && !q('.bnum') && !q('#enviados'));

    // ---- lojas: escolhe pelos dados do app, sem escrever nome de loja no teste ----
    var b = Tour.montaBase(Object.assign({}, TOUR_DADOS.abas, { Cestas: [] }), [], TOUR_DADOS.lojas), por = {};
    b.cands.forEach(function (c) { if (c.preco.pix > 0) (por[c.chave] = por[c.chave] || {})[c.loja] = c; });
    var cat = {}; __t.catalogItems().forEach(function (i) { cat[i.id] = i; });
    var duas = Object.keys(por).filter(function (k) { var l = Object.keys(por[k]); return cat[k] && l.length === 2 && l.indexOf('C2Go') >= 0 && por[k][l[0]].preco.pix !== por[k][l[1]].preco.pix; })[0];
    var soC2 = Object.keys(por).filter(function (k) { return cat[k] && Object.keys(por[k]).join() === 'C2Go' && cat[k].name.length < 26 && cat[k].name !== 'Bolívar Belicosos Finos'; });
    var soOn = Object.keys(por).filter(function (k) { var l = Object.keys(por[k]); return cat[k] && l.length === 1 && l[0] !== 'C2Go' && /^https:/.test(por[k][l[0]].url); })[0], onL = Object.keys(por[soOn])[0];

    // ---- "+" na aba Cesta e fora dela ----
    click(act('novo-charuto')); await wait(60);
    function busca(v) { var i = q('#inicio-busca'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }
    busca('Java Express'); await wait(60); click(q('#inicio-lista [data-t="novo"]')); await wait(60);
    var bts = qa('#inicio-destinos button');
    check('2. "+" na aba Cesta: "Pôr na cesta" é o principal; Fumar agora, Já tenho e Lista de desejos seguem lá, com 44 px',
      txt(bts[0]) === 'Pôr na cesta' && bts[0].classList.contains('acender') && bts.slice(1).map(txt).join('|') === 'Fumar agora|Já tenho|Lista de desejos' && bts.every(function (x) { return x.getBoundingClientRect().height >= 44; }));
    click(act('add-cesta')); await wait(60);
    check('3. o charuto entra em "Sem loja", o número aparece na barra e o foco volta ao botão; nenhum charuto é criado no Acervo',
      nomes(__t.minhaCesta()) === 'Java Express' && /Java Express/.test(txt(grupo(''))) && /Nenhuma das 5 lojas vende/.test(txt(grupo(''))) && txt('.bnum') === '1' && document.activeElement === act('novo-charuto') && S.cigars.length === 2);
    S.tab = 'inicio'; __t.render(); click(q('.mais')); await wait(60); busca('Java Express'); await wait(60); click(q('#inicio-lista [data-t="novo"]')); await wait(60); bts = qa('#inicio-destinos button');
    check('4. "+" fora da aba Cesta: o principal segue "Fumar agora", e o charuto que já está na cesta oferece "Tirar da cesta"', /Fumar agora/.test(txt(bts[0])) && bts[0].classList.contains('acender') && txt(act('add-cesta')) === 'Tirar da cesta');
    click(act('add-cesta')); await wait(60); check('5. e tira', __t.minhaCesta().length === 0 && !q('#inicio-folha .ifsheet'));

    // ---- Catálogo ----
    S.view = 'catalogo'; S.estudo = null; __t.render(); await wait(60);
    async function ficha(nome) { var i = q('#estudo-q'); i.value = nome; i.dispatchEvent(new Event('input', { bubbles: true })); await wait(250); var id = Object.keys(cat).filter(function (k) { return cat[k].name === nome; })[0]; if (act('estudo-ficha', id).getAttribute('aria-expanded') !== 'true') click(act('estudo-ficha', id)); await wait(120); return id; }
    var idD = await ficha(cat[duas].name), rot0 = txt(act('catcesta', idD)); click(act('catcesta', idD)); await wait(60);
    check('6. Catálogo: "Pôr na cesta" põe, vira "Tirar da cesta", mantém a ficha aberta e o foco', rot0 === 'Pôr na cesta' && txt(act('catcesta', idD)) === 'Tirar da cesta' && document.activeElement === act('catcesta', idD) && nomes(__t.minhaCesta()) === cat[duas].name);
    var idB = await ficha('Bolívar Belicosos Finos');
    check('7. Catálogo: charuto que já está no Acervo tem os dois botões', txt(act('catcesta', idB)) === 'Pôr na cesta' && !!act('estudo-acervo'));
    click(act('catcesta', idB)); await wait(60);

    // ---- Acervo ----
    S.view = 'home'; S.tab = 'acervo'; S.acvFilter = 'todos'; __t.render(); await wait(30);
    function flag(id) { return q('#app .list [data-act="flag"][data-field="cesta"][data-id="' + id + '"]') || q('[data-act="flag"][data-field="cesta"][data-id="' + id + '"]'); }
    var p1 = flag('mc-a1').getAttribute('aria-pressed'), p2 = flag('mc-a2').getAttribute('aria-pressed'); click(flag('mc-a2')); await wait(30);
    check('8. Acervo: o botão Cesta mostra e muda a Minha cesta, sem gravar no charuto', p1 === 'true' && p2 === 'false' && flag('mc-a2').getAttribute('aria-pressed') === 'true' && __t.minhaCesta().length === 3 && S.cigars[1].status === 'historico' && gravou === 0);

    // ---- a aba com os três ----
    abre(); await wait(30);
    var ls2 = Object.keys(por[duas]), outra = ls2.filter(function (l) { return l !== 'C2Go'; })[0], barata = por[duas].C2Go.preco.pix < por[duas][outra].preco.pix ? 'C2Go' : outra, cara = barata === 'C2Go' ? outra : 'C2Go';
    var kD = __t.normName ? __t.normName(cat[duas].name) : null, sel = q('#minha-cesta select[data-tour^="mc-loja:"]');
    check('9. o charuto de duas lojas fica na mais barata e tem o campo Loja com os preços', !!sel && sel.value === barata && sel.options.length === 2 && qa('#minha-cesta select option').every(function (o) { return /R\$ \d/.test(o.textContent); }) && txt(grupo(barata)).indexOf(cat[duas].name) >= 0);
    check('10. o que está no estoque entra com o selo; o que nenhuma loja vende fica em Sem loja', /no estoque/.test(txt('#minha-cesta')) && /Charuto Do Tio/.test(txt(grupo(''))));
    var ds = sel.getAttribute('data-tour'); sel.focus(); sel.value = cara; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait(30);
    check('11. trocar a loja muda o charuto de grupo, fica guardado e mantém o foco', txt(grupo(cara)).indexOf(cat[duas].name) >= 0 && lsj('diario-minha-cesta').some(function (d) { return d.loja === cara; }) && document.activeElement.getAttribute('data-tour') === ds);
    check('12. nada de preço nem endereço no que é guardado', !/R\$|http|preco|pix/i.test(localStorage.getItem('diario-minha-cesta') + localStorage.getItem('diario-listas')));
    var tira = qa('[data-act="mc-tira"]'), n0 = tira.length; click(tira[0]); await wait(30);
    check('13. o x tira com um toque, e o foco vai para o próximo x', __t.minhaCesta().length === n0 - 1 && document.activeElement.getAttribute('data-act') === 'mc-tira' && txt('.bnum') === String(n0 - 1));

    // ---- 5 charutos da C2Go: o botão de enviar aparece sem rolar ----
    zera(); __t.minhaCesta(soC2.slice(0, 5).map(function (k) { return { nome: cat[k].name, bitola: cat[k].bitola || '', loja: '', em: '' }; })); abre(); scrollTo(0, 0); await wait(50);
    var bE = act('mc-conferir', 'C2Go'), fundo = bE.getBoundingClientRect().bottom, topoBarra = q('nav.tabs.barra').getBoundingClientRect().top;
    check('14. com 5 charutos de uma loja, "Conferir e enviar" aparece sem rolar (fim em ' + Math.round(fundo) + ' px; a barra começa em ' + Math.round(topoBarra) + ' px; tela de ' + innerWidth + ' x ' + innerHeight + ')', innerHeight < 844 || innerWidth < 390 || fundo <= topoBarra);
    var soma = soC2.slice(0, 5).reduce(function (s, k) { return s + por[k].C2Go.preco.pix; }, 0);
    check('15. o total no Pix confere', txt('#minha-cesta .mc-tot').replace(/\./g, '').indexOf(soma.toFixed(2).replace('.', ',')) >= 0);

    // ---- folha do pedido ----
    __t.minhaCesta(__t.minhaCesta().concat([{ nome: cat[soOn].name, bitola: '', loja: '', em: '' }, { nome: 'Java Express', bitola: '', loja: '', em: '' }])); __t.desejos([{ nome: cat[soC2[0]].name, bitola: '', linha: '', em: '' }, { nome: 'Java Express', bitola: '', linha: '', em: '' }]); __t.render(); await wait(30);
    click(act('mc-conferir', 'C2Go')); await wait(60);
    var ta = q('#mc-texto'), t0 = ta.value;
    check('16. C2Go: a folha tem o texto só dos charutos dela, sem preço, Pix e Cartão, Enviar e Copiar', /^Olá!/.test(t0) && t0.split('\n').filter(function (l) { return /^1 /.test(l); }).length === 5 && /Pagamento: Pix/.test(t0) && !/R\$/.test(t0) && !/Java Express/.test(t0) &&
      act('mc-pag', 'pix').getAttribute('aria-pressed') === 'true' && !!act('mc-enviar') && !!act('mc-copiar') && !act('mc-ja') && document.activeElement === q('#if-t'));
    ta.value = t0 + '\nEntregar à tarde.'; ta.dispatchEvent(new Event('input', { bubbles: true })); click(act('mc-pag', 'cartao')); await wait(30);
    check('17. trocar para Cartão muda só a linha do pagamento e mantém o que foi escrito', /Pagamento: cartão/.test(q('#mc-texto').value) && /Entregar à tarde\.$/.test(q('#mc-texto').value) && act('mc-pag', 'cartao').getAttribute('aria-pressed') === 'true');
    var altos = qa('#inicio-folha button').filter(function (x) { return x.getBoundingClientRect().height < 44; }).length;
    __t.render(); await wait(30);
    check('18. a folha tem alvos de 44 px e sobrevive ao redesenho da tela', !altos && /Entregar à tarde/.test(q('#mc-texto').value));
    Object.defineProperty(navigator, 'share', { configurable: true, value: function () { return Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })); } });
    click(act('mc-enviar')); await wait(60);
    check('19. cancelar o compartilhamento não muda nada', __t.minhaCesta().length === 7 && !cst.enviados.length && !!q('#mc-texto'));
    var levou = ''; Object.defineProperty(navigator, 'share', { configurable: true, value: function (o) { levou = o.text; return Promise.resolve(); } });
    click(act('mc-enviar')); await wait(80);
    var ped = cst.enviados[0];
    check('20. enviado: vai para Pedidos enviados com o texto editado, e só os 5 da C2Go saem da cesta', /Entregar à tarde/.test(levou) && cst.enviados.length === 1 && ped.loja === 'C2Go' && ped.itens.length === 5 && ped.texto === levou && nomes(__t.minhaCesta()) === cat[soOn].name + '|Java Express' && !q('#inicio-folha .ifsheet') && !!q('#enviados') && document.activeElement === q('#mc-t'));
    check('21. o pedido guardado não tem preço nem endereço, e o favorito pedido sai da lista de desejos', !/preco|R\$|http/.test(JSON.stringify(ped)) && nomes(__t.desejos()) === 'Java Express');
    click(act('peddescartar', ped.id)); await wait(30); var avisoD = txt('#enviados .alert'); click(act('pedconfirm', ped.id)); await wait(30);
    check('22. Descartar devolve os 5 à cesta, na mesma loja', /voltam para a sua cesta/.test(avisoD) && !cst.enviados.length && __t.minhaCesta().length === 7 && __t.minhaCesta().filter(function (d) { return d.loja === 'C2Go'; }).length === 5);

    // ---- loja on-line e sem loja ----
    var gO = grupo(onL);
    check('23. loja on-line: "Ver no site" em cada charuto, total único e a data dos preços', !!gO && !!gO.querySelector('a[target="_blank"][rel~="noopener"][href^="https://"]') && /preços de \d\d\/\d\d/.test(txt(gO)) && !/cartão/.test(txt(gO)));
    click(act('mc-conferir', onL)); await wait(50); click(act('mc-copiar')); await wait(50);
    check('24. on-line: Copiar lista copia e não tira nada; sem WhatsApp nem pagamento', /^Lista de compra \(/.test(copiado) && !/Pagamento/.test(copiado) && __t.minhaCesta().length === 7 && !!q('#mc-texto') && !act('mc-enviar') && !act('mc-pag'));
    click(act('mc-ja')); await wait(50);
    check('25. "Já comprei" leva só aquela loja para Pedidos enviados', cst.enviados.length === 1 && cst.enviados[0].itens.length === 1 && __t.minhaCesta().length === 6);
    click(act('mc-conferir', '')); await wait(50); var tS = q('#mc-texto').value; click(act('mc-ja')); await wait(50);
    check('26. sem loja: a lista tem só os nomes e "Já comprei" também guarda', tS === 'Lista de compra:\n1 Java Express' && cst.enviados.length === 2 && cst.enviados[1].itens[0].name === 'Java Express' && __t.minhaCesta().length === 5);
    click(act('mc-conferir', 'C2Go')); await wait(50); click(act('mc-copiar')); await wait(60);
    check('27. C2Go: Copiar já guarda em Pedidos enviados', /^Olá!/.test(copiado) && cst.enviados.length === 3 && !__t.minhaCesta().length);
    // cópia que falha
    zera(); __t.minhaCesta([{ nome: cat[soC2[0]].name, bitola: '', loja: '', em: '' }]); abre(); navigator.clipboard.writeText = function () { return Promise.reject(new Error('x')); };
    click(act('mc-conferir', 'C2Go')); await wait(50); click(act('mc-copiar')); await wait(60);
    check('28. se a cópia falha, o texto fica selecionado e aparece "Já enviei"; nada sai da cesta', document.activeElement === q('#mc-texto') && q('#mc-texto').selectionEnd === q('#mc-texto').value.length && txt(act('mc-ja')) === 'Já enviei' && __t.minhaCesta().length === 1);
    // aparelho que não guarda
    Storage.prototype.setItem = function (k) { if (k === 'diario-cesta') throw new Error('cheio'); return stI.apply(this, arguments); };
    click(act('mc-ja')); await wait(50); Storage.prototype.setItem = stI;
    check('29. se o aparelho não guarda o pedido, a cesta fica como estava e o app avisa', __t.minhaCesta().length === 1 && !cst.enviados.length && /não foi guardado neste aparelho/.test(txt('#toast')));

    // ---- desejos ----
    zera(); __t.desejos([{ nome: cat[duas].name, bitola: '', linha: '', em: '' }, { nome: 'Java Express', bitola: '', linha: '', em: '' }]); S.dobras = { desejos: true, sugerir: false }; abre(); await wait(30);
    var ld = qa('#tour-desejos .mc-d');
    check('30. desejos: título com o número, o menor preço com a loja, e o que ninguém vende', /Da sua lista de desejos \(2\)/.test(txt('[data-dobra="desejos"] h2')) && ld.length === 2 && /R\$/.test(txt(ld[0])) && txt(ld[0]).indexOf(barata) >= 0 && /nenhuma das 5 lojas vende/.test(txt(ld[1])));
    click(ld[1].querySelector('button')); await wait(30);
    check('31. "Pôr na cesta" vale também para o que nenhuma loja vende, vira "Tirar da cesta" e mantém o foco; o desejo continua na lista', nomes(__t.minhaCesta()) === 'Java Express' && txt(document.activeElement) === 'Tirar da cesta' && __t.desejos().length === 2 && q('[data-dobra="desejos"]').open && !q('[data-dobra="sugerir"]').open);

    // ---- 44 px e largura, com tudo aberto ----
    __t.minhaCesta([{ nome: cat[duas].name, bitola: '', loja: '', em: '' }, { nome: cat[soOn].name, bitola: '', loja: '', em: '' }, { nome: 'Charuto De Nome Muito Comprido Que Não Cabe Em Uma Linha Só Da Tela Do Celular Gran Reserva', bitola: '', loja: '', em: '' }]);
    S.dobras = { desejos: true, sugerir: true, sommelier: true }; __t.render(); await wait(60);
    var baixos = qa('#minha-cesta button, #minha-cesta select, #minha-cesta a, #tour-desejos button, .dobra > summary').filter(function (e) { var r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(function (e) { return e.getAttribute('data-act') || e.tagName; });
    check('32. alvos de 44 px (baixos: ' + baixos.join() + ') e sem rolagem horizontal (' + innerWidth + ' px)', !baixos.length && document.documentElement.scrollWidth <= innerWidth);

    // ---- marca antiga do Acervo ----
    zera(); S.cigars = [rec({ id: 'mc-b1', name: 'Marcado Um', status: 'cesta' }), rec({ id: 'mc-b2', name: 'Marcado Dois', status: 'cesta,estoque' })];
    __t.cestaEntrada(); var e1 = nomes(__t.minhaCesta()); abre(); click(act('mc-tira', 'marcado um')); await wait(30); __t.cestaEntrada();
    check('33. os marcados com Cesta no Acervo entram uma vez; o que você tira não volta; o charuto não muda', e1 === 'Marcado Um|Marcado Dois' && nomes(__t.minhaCesta()) === 'Marcado Dois' && S.cigars[0].status === 'cesta' && gravou === 0);
    S.tab = 'acervo'; S.acvFilter = 'historico'; __t.render(); await wait(30);
    check('34. charuto só com a marca antiga aparece no Arquivo', /Marcado Um/.test(txt('#app .list')) && !/Marcado Dois/.test(txt('#app .list')));

    // ---- a cesta continua depois de recarregar ----
    zera(); S.cigars = []; abre(); __t.minhaCesta([]); click(act('novo-charuto')); await wait(50); busca('Java Express'); await wait(50); click(q('#inicio-lista [data-t="novo"]')); await wait(50); click(act('add-cesta')); await wait(50);
    check('35. a cesta fica guardada no aparelho', nomes(lsj('diario-minha-cesta') || []) === 'Java Express' && !!lsj('diario-listas')['cesta|java express']);

    // ---- dois aparelhos ----
    var banco = {}, falha = null, pedidos = 0;
    function vira(v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reverse().reduce(function (o, k) { o[k] = vira(v[k]); return o; }, {}) : Array.isArray(v) ? v.map(vira) : v; }
    var sb = { from: function (t) { if (t !== 'list_items') throw new Error('tabela ' + t); pedidos++;
      var f = { dono: null, select: function () { return f; }, eq: function (c, v) { f.dono = v; return f; }, order: function () { return f; }, limit: function () { return Promise.resolve(falha ? { error: falha } : { data: Object.keys(banco).map(function (k) { return vira(JSON.parse(banco[k])); }).filter(function (r) { return r.owner_id === f.dono; }) }); },
        upsert: function (rs) { rs.forEach(function (r) { banco[r.owner_id + '|' + r.list + '|' + r.item_key] = JSON.stringify(r); }); return Promise.resolve({}); } }; return f; } };
    function guarda() { return { mc: __t.minhaCesta(), de: __t.desejos(), en: cst.enviados, li: __t.listas(), ls: CH.map(function (k) { return [k, localStorage.getItem(k)]; }) }; }
    function poe(a) { __t.minhaCesta(a.mc); __t.desejos(a.de); cst.enviados = a.en; __t.listas(a.li); a.ls.forEach(function (p) { if (p[1] == null) localStorage.removeItem(p[0]); else localStorage.setItem(p[0], p[1]); }); }
    zera(); var cel = guarda(), pc = guarda();
    poe(cel); __t.minhaCesta([]); S.tab = 'cesta'; __t.render();
    for (var k of [soC2[0], soOn]) { S.dobras = { desejos: true }; __t.desejos([{ nome: cat[k].name, bitola: '', linha: '', em: '' }]); __t.render(); click(act('mc-desejo')); }
    await __t.syncListas(sb, 'u1'); cel = guarda();
    poe(pc); await __t.syncListas(sb, 'u1'); __t.render(); await wait(20);
    check('36. o que entra na cesta do celular aparece no computador', nomes(__t.minhaCesta()) === cat[soC2[0]].name + '|' + cat[soOn].name && nomes(lsj('diario-minha-cesta')) === nomes(__t.minhaCesta()) && txt('.bnum') === '2');
    copiado = ''; navigator.clipboard.writeText = function (t) { copiado = t; return Promise.resolve(); };
    click(act('mc-conferir', 'C2Go')); await wait(40); click(act('mc-copiar')); await wait(60); await __t.syncListas(sb, 'u1'); pc = guarda();
    poe(cel); await __t.syncListas(sb, 'u1'); __t.render(); await wait(20);
    check('37. pedido feito no computador: no celular o charuto sai da cesta e o pedido aparece em Pedidos enviados', nomes(__t.minhaCesta()) === cat[soOn].name && cst.enviados.length === 1 && cst.enviados[0].itens[0].name === cat[soC2[0]].name && !!q('#enviados'));
    click(act('mc-tira')); await wait(20); await __t.syncListas(sb, 'u1'); cel = guarda(); poe(pc); await __t.syncListas(sb, 'u1');
    check('38. tirar no celular tira no computador', !__t.minhaCesta().length);
    pc = guarda(); var antes = JSON.stringify(banco); await __t.syncListas(sb, 'u1'); poe(cel); await __t.syncListas(sb, 'u1');
    check('39. sem mudança, nada é gravado de novo no banco, mesmo com as chaves em outra ordem', JSON.stringify(banco) === antes);
    check('40. nada de preço nem endereço no banco', Object.keys(banco).length > 2 && !/preco|R\$|http|pix"/i.test(antes));
    var naN = JSON.stringify(banco); zera(); await __t.syncListas(sb, 'u1');
    check('41. aparelho novo, vazio, recebe tudo e não apaga nada na nuvem', cst.enviados.length === 1 && JSON.stringify(banco) === naN);
    zera(); __t.minhaCesta([{ nome: 'De Outra Conta', bitola: '', loja: '', em: '' }]); await __t.syncListas(sb, 'u2');
    check('42. a conta de outra pessoa não vê nem recebe as listas', !cst.enviados.length);
    zera(); falha = { code: 'PGRST205', message: 'x' }; var n1 = pedidos, erro = null; try { await __t.syncListas(sb, 'u1'); await __t.syncListas(sb, 'u1'); } catch (e) { erro = e; }
    check('43. banco sem a tabela: segue só no aparelho, sem erro, e não insiste', !erro && pedidos === n1 + 1);

    // ---- sem o motor ----
    zera(); __t.minhaCesta([{ nome: 'Cohiba Robusto', bitola: '', loja: 'C2Go', em: '' }]); window.Tour = undefined; S.tour = null; abre(); await wait(30);
    check('44. sem o motor, a cesta aparece sem preço e a lista funciona', /Cohiba Robusto/.test(txt('#minha-cesta')) && /Este navegador não mostra lojas nem preços/.test(txt('#minha-cesta')) && !!act('mc-conferir', ''));
    window.Tour = bk.Tour;
    __t.cestaModo('classica'); check('45. a Cesta clássica não muda: sem Minha cesta e sem número na barra', !q('#minha-cesta') && !!q('#cesta') && !q('.bnum')); __t.cestaModo('tour');
    check('46. nenhuma gravação no IndexedDB', gravou === 0);
  } catch (e) {
    check('exceção: ' + e.message + ' ' + String(e.stack).split('\n')[1], false);
  } finally {
    Storage.prototype.setItem = stI; if (proto) Object.keys(orig).forEach(function (k) { proto[k] = orig[k]; });
    window.Tour = bk.Tour; window.open = bk.open; if (__t.cloud) __t.cloud.listasMissing = false;
    ['share', 'clip'].forEach(function (k) { var n = k === 'clip' ? 'clipboard' : k; if (bk[k]) Object.defineProperty(navigator, n, bk[k]); else delete navigator[n]; });
    if (S.inicioFolha) { var fx = q('#inicio-folha .ifx'); if (fx) fx.click(); }
    __t.minhaCesta(bk.mc); __t.desejos(bk.des); __t.listas(bk.li); cst.enviados = bk.env;
    bk.ls.forEach(function (p) { if (p[1] == null) localStorage.removeItem(p[0]); else localStorage.setItem(p[0], p[1]); });
    __t.cestaModo(bk.modo); S.cigars = bk.c; S.sessions = bk.s; S.tab = bk.tab; S.view = bk.view; S.tour = bk.tour; S.pedOpen = bk.ped; S.dobras = bk.dob; S.confirm = bk.conf; S.estudo = bk.est; S.acvFilter = bk.acv; S.pedido = null;
    __t.render(); window.scrollTo(0, bk.y);
  }
  var falhas = R.filter(function (r) { return r.indexOf('FAIL') === 0; }).length;
  return { ok: !falhas, falhas: falhas, resultados: R };
})();
