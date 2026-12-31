/* Verificações de interface de "Sugerir cesta" e "Sugestão do Sommelier" (2.29.0; na 2.42.0 a edição e o pedido passaram para a Minha cesta, ui-minha-cesta.js):
   campos, modo clássico, diário falso, sugestão, Trocar, loja on-line, render em segundo plano, navegador sem o motor, 44 px, 360 px e nenhuma gravação no IndexedDB. Rodadas no navegador com o app aberto.
   Uso no console (ou javascript_tool): eval(await (await fetch('/tests/ui-cesta-tour.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Charutos e sessões falsos ficam só na memória (syncedAt = updatedAt); no fim voltam state, o modo,
   window.Tour, a Minha cesta, cesta.enviados e as chaves do localStorage. */
(async function () {
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function act(a, id) { return q('[data-act="' + a + '"]' + (id != null ? '[data-id="' + CSS.escape(id) + '"]' : '')); }
  function click(el) { if (!el) return; if (el.focus) el.focus(); el.click(); }
  function muda(sel, v) { var el = q(sel); if (!el) return; el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }
  async function sugerir() { click(act('tour-sugerir')); for (var i = 0; i < 200; i++) { await wait(50); var t = S.tour; if (t && !t.carregando && t.res) return; } }
  function cards() { return qa('#tour-res .tourc'); }
  var S = window.__t && __t.state;
  check('1. estado e ganchos expostos para teste', !!S && !!__t.render && !!__t.cestaModo && !!__t.cesta);
  if (!S || !__t.cestaModo) return { ok: false, falhas: 1, resultados: R };
  var cst = __t.cesta(), bk = { c: S.cigars, s: S.sessions, tab: S.tab, view: S.view, sec: S.contaSec, tour: S.tour, ped: S.pedOpen, modo: __t.cestaModo(), y: window.scrollY,
    env: cst.enviados.slice(), des: __t.desejos ? __t.desejos() : null, Tour: window.Tour, mc: __t.minhaCesta(), li: __t.listas(), dob: S.dobras,
    ls: ['diario-desejos', 'diario-cesta', 'diario-cesta-tour', 'diario-minha-cesta', 'diario-listas'].map(function (k) { return [k, localStorage.getItem(k)]; }) };
  var proto = window.IDBObjectStore && IDBObjectStore.prototype, gravou = 0, orig = {};
  if (proto) ['put', 'add', 'delete', 'clear'].forEach(function (k) { orig[k] = proto[k]; proto[k] = function () { gravou++; return orig[k].apply(this, arguments); }; });
  function rec(o) { return Object.assign({ updatedAt: 1, syncedAt: 1 }, o); }
  try {
    localStorage.removeItem('diario-cesta-tour'); S.tour = null; __t.cestaModo('tour');
    S.cigars = [rec({ id: 'ui-t1', name: 'Cohiba Robusto', status: '' }), rec({ id: 'ui-t2', name: 'Bolívar Belicosos Finos', status: 'estoque', strength: 4 })];
    S.sessions = [rec({ id: 'ui-ts1', cigarId: 'ui-t1', cigarName: 'Cohiba Robusto', status: 'concluida', rating: 8, thirds: [{ notes: [] }, { notes: [] }, { notes: [] }], createdAt: '2026-12-01T20:00:00Z', endedAt: '2026-12-01T21:00:00Z' })];
    S.view = 'home'; S.tab = 'cesta'; S.contaSec = 'cesta'; __t.minhaCesta([]); __t.desejos([]); cst.enviados = []; S.dobras = { sugerir: true, sommelier: true }; __t.render(); await wait(50);

    // 2. Campos
    var h2 = q('[data-dobra="sugerir"] h2');
    check('2. a aba mostra "Sugerir cesta" com quantidade, valor, loja, pagamento e as 3 origens',
      !!h2 && h2.textContent === 'Sugerir cesta' && !!q('[data-tour="n"]') && !!q('[data-tour="orc"]') && !!q('[data-tour="loja"]') && !!q('[data-tour="pag"]') && qa('[data-tour="cat"]').length === 3);
    // 3. Modo clássico
    __t.cestaModo('classica'); var cl = !!q('#cesta') && !q('#tour'); __t.cestaModo('tour');
    check('3. CESTA_MODO clássico mostra a Cesta antiga, e o tour volta', cl && !!q('#tour') && !q('#cesta'));
    // 4. Diário
    var st = (q('#tour-status') || {}).textContent || '';
    check('4. o cabeçalho conta o provado e o Estoque do diário (' + st.slice(0, 90) + ')', /1 provado e 1 em estoque ficam de fora/.test(st));
    // 5. Sugerir
    await sugerir();
    var cs = cards();
    check('5. sugerir com o padrão dá 5 charutos, cada um com preço', cs.length === 5 && cs.every(function (c) { return /R\$\s?\d/.test(c.textContent); }));
    var nomes = cs.map(function (c) { return c.querySelector('h3').textContent; }).join('|');
    check('5b. o provado e o do Estoque não aparecem', !/Cohiba Robusto\b|Bolívar Belicosos Finos/.test(nomes));
    // 6. Navegação
    var n = S.tour.res.cestas.length, prox = act('tour-nav', '1');
    if (n > 1) { click(prox); await wait(30); }
    check('6. › troca a opção (' + n + ' opções)', n < 2 || /Opção 2 de/.test(q('#tour-res').textContent));
    // 7. Trocar
    var tr = q('#tour-res [data-act="tour-trocar"]'), ch = tr && tr.getAttribute('data-id');
    click(tr); for (var i = 0; i < 200 && (S.tour.carregando || !S.tour.res); i++) await wait(50);
    var semEle = cards().every(function (c) { return !c.querySelector('[data-act="tour-trocar"][data-id="' + CSS.escape(ch) + '"]'); });
    check('7. Trocar tira o charuto e ele aparece em "Tirados desta busca"', !!ch && semEle && !!q('#tour-fora'));
    // 12 (Review Focus 5). render em segundo plano mantém opção, trocados e texto
    if (S.tour.res.cestas.length > 1) { click(act('tour-nav', '1')); await wait(30); }
    var opAntes = (q('#tour-opcao') || {}).textContent; __t.render(); await wait(30);
    check('8. render em segundo plano mantém a opção e os trocados',
      (q('#tour-opcao') || {}).textContent === opAntes && !!q('#tour-fora'));
    click(act('tour-devolver')); for (i = 0; i < 200 && (S.tour.carregando || !S.tour.res); i++) await wait(50);
    check('9. "Devolver todos" esvazia os trocados', !q('#tour-fora') && cards().length === 5);
    // 10. novo é texto
    var novos = qa('#tour-res .novo');
    check('10. o "novo" vem escrito (' + novos.length + ')', novos.length > 0 && novos.every(function (x) { return /novo/.test(x.textContent); }));
    // 11. Pôr na cesta: o botão põe e tira, mantém o foco e fica na loja da sugestão
    var x0 = S.tour.res.cestas[S.tour.idx].itens[0]; click(act('tour-por', x0.chave)); await wait(30);
    var mc1 = __t.minhaCesta(), bt1 = act('tour-por', x0.chave);
    check('11. "Pôr na cesta" põe o charuto na loja da sugestão, vira "Tirar da cesta" e mantém o foco', mc1.length === 1 && mc1[0].loja === 'C2Go' && !/preco|R\$/.test(JSON.stringify(mc1)) && bt1.textContent === 'Tirar da cesta' && document.activeElement === bt1);
    click(bt1); await wait(30);
    check('11b. o segundo toque tira; não há edição nem texto do pedido na Sugestão', __t.minhaCesta().length === 0 && act('tour-por', x0.chave).textContent === 'Pôr na cesta' && !act('tour-subst') && !act('tour-tirar') && !q('#tour-pedido') && !q('#tour-bq'));
    // 12. Valor baixo
    muda('[data-tour="orc"]', '1'); await sugerir();
    check('12. com valor 1 aparece a mensagem do motor, sem cartões', cards().length === 0 && /mínimo|possíveis/.test(q('#tour-res').textContent));
    muda('[data-tour="orc"]', '600');
    // 13. Grava escolhas
    muda('[data-tour="n"]', '7');
    var gr = JSON.parse(localStorage.getItem('diario-cesta-tour') || '{}');
    check('13. mudar a quantidade grava diario-cesta-tour', gr.n === 7);
    muda('[data-tour="n"]', '5');
    // 14. Chave corrompida e loja inexistente
    localStorage.setItem('diario-cesta-tour', 'xx'); S.tour = null; __t.render();
    var ok14 = q('[data-tour="n"]').value === '5';
    localStorage.setItem('diario-cesta-tour', '{"loja":"Loja que fechou","n":4}'); S.tour = null; __t.render();
    check('14. chave corrompida abre com o padrão; loja inexistente vira C2Go', ok14 && q('[data-tour="loja"]').value === 'C2Go' && q('[data-tour="n"]').value === '4');
    muda('[data-tour="n"]', '5');
    // 15. Loja on-line
    var opt = qa('[data-tour="loja"] option').map(function (o) { return o.value; }).filter(function (v) { return v !== 'C2Go' && v !== '*'; })[0];
    muda('[data-tour="loja"]', opt); await sugerir();
    check('15. loja on-line (' + opt + '): "Ver no site"', cards().length > 0 && !!q('#tour-res a[target="_blank"][rel~="noopener"]'));
    // 16. Pôr todos
    var nT = cards().length; click(act('tour-por-todos')); await wait(30);
    check('16. "Pôr todos na cesta" põe os ' + nT + ' na loja da sugestão, leva ao topo da Minha cesta e a Sugestão diz que já estão lá',
      __t.minhaCesta().length === nT && __t.minhaCesta().every(function (d) { return d.loja === opt; }) && document.activeElement === q('#mc-t') && !act('tour-por-todos') && /Todos estão na sua cesta/.test(q('#tour-res').textContent));
    var naC = __t.minhaCesta().map(function (d) { return d.nome; }); await sugerir();
    check('16b. a sugestão seguinte deixa de fora o que está na cesta', cards().length > 0 && cards().every(function (c) { return c.querySelector('[data-act="tour-por"]').textContent === 'Pôr na cesta'; }) && naC.length === nT);
    __t.minhaCesta([]); muda('[data-tour="loja"]', 'C2Go');
    // 17. 44 px e 360 px
    await sugerir();
    var alvos = qa('#tour button, #tour select, #tour input, #tour summary, #tour label.check, #tour-res button, #tour-res a.btn')
      .filter(function (e) { return e.offsetParent && e.type !== 'checkbox'; });
    var baixos = alvos.filter(function (e) { return e.getBoundingClientRect().height < 44; }).map(function (e) { return e.getAttribute('data-act') || e.getAttribute('data-tour') || e.tagName; });
    check('17. alvos de 44 px (' + alvos.length + '; baixos: ' + baixos.slice(0, 5).join(',') + ')', alvos.length > 10 && !baixos.length);
    check('18. sem rolagem horizontal (' + innerWidth + ' px)', document.documentElement.scrollWidth <= innerWidth);
    // 23-29. Sugestão do Sommelier
    muda('[data-tour="loja"]', 'C2Go'); muda('[data-tour="pag"]', 'pix'); await wait(30);
    var pans = qa('#app .panel');
    check('23. o último painel da Cesta é a Sugestão do Sommelier', pans.length && pans[pans.length - 1].getAttribute('data-dobra') === 'sommelier' && !!q('#tour-sommelier'));
    var sc = qa('#tour-sommelier .somc'), tot = parseFloat(((q('#som-total') || {}).textContent || '').replace(/[^\d,]/g, '').replace(',', '.'));
    check('24. de 3 a 5 charutos, total entre R$ 300 e R$ 500 (' + sc.length + ', ' + tot + ')', sc.length >= 3 && sc.length <= 5 && tot >= 300 && tot <= 500);
    check('25. cada charuto diz o preço e "Por que:"', sc.length && sc.every(function (c) { return /Por que:/.test(c.textContent) && /R\$\s?\d/.test(c.textContent); }));
    check('26. com 1 sessão com nota, o aviso do pouco histórico aparece', /Com menos de 3 sessões com nota, o sommelier usa só raridade, preço, força e formato\./.test((q('#tour-sommelier') || {}).textContent || ''));
    var somN = sc.map(function (c) { return c.querySelector('h3').textContent; }), bu = act('som-por'); if (bu) bu.focus(); __t.render(); await wait(30);
    var somN2 = qa('#tour-sommelier .somc h3').map(function (h) { return h.textContent; });
    check('27. render() em segundo plano mantém a sugestão e o foco no botão', somN.length && somN.join('|') === somN2.join('|') && document.activeElement && document.activeElement.getAttribute('data-act') === 'som-por');
    check('28. "Pôr todos na cesta" do Sommelier tem 44 px e a tela segue sem rolagem horizontal', !!act('som-por') && act('som-por').getBoundingClientRect().height >= 44 && document.documentElement.scrollWidth <= window.innerWidth);
    click(act('som-por')); await wait(30);
    var mcS = __t.minhaCesta(), somDep = qa('#tour-sommelier .somc h3').map(function (h) { return h.textContent; });
    check('29. "Pôr todos na cesta" leva os ' + somN.length + ' à Minha cesta, e o Sommelier passa a sugerir outros', somN.length && mcS.length === somN.length && mcS.every(function (d) { return d.loja === 'C2Go'; }) && !somDep.some(function (n) { return somN.indexOf(n) >= 0; }));
    __t.minhaCesta([]); __t.render();
    // 21. Filtro guardado que a loja não mostra deixa de valer
    S.tour.op.filtros = { marca: ['Marca Que Nao Existe'] }; __t.render();
    check('21. filtro que a loja não mostra sai das escolhas e do resumo', !Object.keys(S.tour.op.filtros).length && /nenhum ativo/.test(q('#tour-filtros summary').textContent));
    // 19. Sem o motor
    window.Tour = undefined; S.tour = null; __t.render();
    check('19. sem o motor, a Cesta diz que o navegador não roda e mantém a Minha cesta', /Este navegador não roda a sugestão da cesta/.test(q('#tour').textContent) && !!q('#minha-cesta'));
    window.Tour = bk.Tour;
    check('20. nenhuma gravação no IndexedDB', gravou === 0);
  } catch (e) {
    check('exceção: ' + e.message, false);
  } finally {
    if (proto) Object.keys(orig).forEach(function (k) { proto[k] = orig[k]; });
    window.Tour = bk.Tour; cst.enviados = bk.env; S.pedOpen = bk.ped;
    __t.desejos(bk.des); __t.minhaCesta(bk.mc); __t.listas(bk.li); S.dobras = bk.dob;
    bk.ls.forEach(function (p) { if (p[1] == null) localStorage.removeItem(p[0]); else localStorage.setItem(p[0], p[1]); });
    __t.cestaModo(bk.modo);
    S.cigars = bk.c; S.sessions = bk.s; S.tab = bk.tab; S.view = bk.view; S.contaSec = bk.sec; S.tour = bk.tour;
    __t.render(); window.scrollTo(0, bk.y);
  }
  var falhas = R.filter(function (r) { return r.indexOf('FAIL') === 0; }).length;
  return { ok: !falhas, falhas: falhas, resultados: R };
})();
