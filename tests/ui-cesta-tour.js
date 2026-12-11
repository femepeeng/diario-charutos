/* Verificações de interface da Cesta do Tour (2.29.0): campos, modo clássico, diário falso, sugestão, Trocar, loja on-line, "Já comprei",
   render em segundo plano, navegador sem o motor, 44 px, 360 px e nenhuma gravação no IndexedDB. Rodadas no navegador com o app aberto.
   Uso no console (ou javascript_tool): eval(await (await fetch('/tests/ui-cesta-tour.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Charutos e sessões falsos ficam só na memória (syncedAt = updatedAt); no fim voltam state, o modo,
   window.Tour, cesta.enviados e as chaves diario-cesta e diario-cesta-tour. */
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
    env: cst.enviados.slice(), des: __t.desejos ? __t.desejos() : null, lsD: localStorage.getItem('diario-desejos'), lsC: localStorage.getItem('diario-cesta'), lsT: localStorage.getItem('diario-cesta-tour'), Tour: window.Tour };
  var proto = window.IDBObjectStore && IDBObjectStore.prototype, gravou = 0, orig = {};
  if (proto) ['put', 'add', 'delete', 'clear'].forEach(function (k) { orig[k] = proto[k]; proto[k] = function () { gravou++; return orig[k].apply(this, arguments); }; });
  function rec(o) { return Object.assign({ updatedAt: 1, syncedAt: 1 }, o); }
  try {
    localStorage.removeItem('diario-cesta-tour'); S.tour = null; __t.cestaModo('tour');
    S.cigars = [rec({ id: 'ui-t1', name: 'Cohiba Robusto', status: '' }), rec({ id: 'ui-t2', name: 'Bolívar Belicosos Finos', status: 'estoque', strength: 4 })];
    S.sessions = [rec({ id: 'ui-ts1', cigarId: 'ui-t1', cigarName: 'Cohiba Robusto', status: 'concluida', rating: 8, thirds: [{ notes: [] }, { notes: [] }, { notes: [] }], createdAt: '2026-12-01T20:00:00Z', endedAt: '2026-12-01T21:00:00Z' })];
    S.view = 'home'; S.tab = 'cesta'; S.contaSec = 'cesta'; __t.render(); await wait(50);

    // 2. Campos
    var h2 = q('#tour h2');
    check('2. a aba mostra "Montar a cesta" com quantidade, valor, loja, pagamento e as 3 origens',
      !!h2 && h2.textContent === 'Montar a cesta' && !!q('[data-tour="n"]') && !!q('[data-tour="orc"]') && !!q('[data-tour="loja"]') && !!q('[data-tour="pag"]') && qa('[data-tour="cat"]').length === 3);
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
    var ta = q('#tour-pedido'); ta.value = 'texto teste'; ta.dispatchEvent(new Event('input', { bubbles: true }));
    var opAntes = (q('#tour-opcao') || {}).textContent; __t.render(); await wait(30);
    check('8. render em segundo plano mantém a opção, os trocados e o texto editado',
      (q('#tour-opcao') || {}).textContent === opAntes && !!q('#tour-fora') && q('#tour-pedido').value === 'texto teste');
    click(act('tour-devolver')); for (i = 0; i < 200 && (S.tour.carregando || !S.tour.res); i++) await wait(50);
    check('9. "Devolver todos" esvazia os trocados', !q('#tour-fora') && cards().length === 5);
    // 10. novo é texto
    var novos = qa('#tour-res .novo');
    check('10. o "novo" vem escrito (' + novos.length + ')', novos.length > 0 && novos.every(function (x) { return /novo/.test(x.textContent); }));
    // 11. Pedido C2Go
    check('11. na C2Go: Enviar pelo WhatsApp e Copiar; sem Já comprei', !!act('tour-enviar') && !!act('tour-copiar') && !act('tour-ja'));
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
    check('15. loja on-line (' + opt + '): "Ver no site" e "Já comprei", sem WhatsApp',
      cards().length > 0 && !!q('#tour-res a[target="_blank"][rel~="noopener"]') && !!act('tour-ja') && !act('tour-enviar') && /^Lista de compra/.test(q('#tour-pedido').value));
    // 16. Já comprei
    var antes = cst.enviados.length; click(act('tour-ja')); await wait(30);
    var ult = cst.enviados[cst.enviados.length - 1], js = JSON.stringify(ult && ult.itens);
    check('16. "Já comprei" grava em Pedidos enviados, sem preço nem endereço nos itens',
      cst.enviados.length === antes + 1 && ult.itens.length > 0 && !/preco|R\$|http/.test(js) && !!q('#enviados'));
    muda('[data-tour="loja"]', 'C2Go');
    // 17. 44 px e 360 px
    await sugerir();
    var alvos = qa('#tour button, #tour select, #tour input, #tour summary, #tour label.check, #tour-res button, #tour-res a.btn, #tour-pedido-p button')
      .filter(function (e) { return e.offsetParent && e.type !== 'checkbox'; });
    var baixos = alvos.filter(function (e) { return e.getBoundingClientRect().height < 44; }).map(function (e) { return e.getAttribute('data-act') || e.getAttribute('data-tour') || e.tagName; });
    check('17. alvos de 44 px (' + alvos.length + '; baixos: ' + baixos.slice(0, 5).join(',') + ')', alvos.length > 10 && !baixos.length);
    check('18. sem rolagem horizontal (' + innerWidth + ' px)', document.documentElement.scrollWidth <= innerWidth);
    // 23-29. Sugestão do Sommelier
    muda('[data-tour="loja"]', 'C2Go'); muda('[data-tour="pag"]', 'pix'); await wait(30);
    var pans = qa('#app .panel');
    check('23. o último painel da Cesta é a Sugestão do Sommelier', pans.length && pans[pans.length - 1].id === 'tour-sommelier');
    var sc = qa('#tour-sommelier .somc'), tot = parseFloat(((q('#som-total') || {}).textContent || '').replace(/[^\d,]/g, '').replace(',', '.'));
    check('24. de 3 a 5 charutos, total entre R$ 300 e R$ 500 (' + sc.length + ', ' + tot + ')', sc.length >= 3 && sc.length <= 5 && tot >= 300 && tot <= 500);
    check('25. cada charuto diz o preço e "Por que:"', sc.length && sc.every(function (c) { return /Por que:/.test(c.textContent) && /R\$\s?\d/.test(c.textContent); }));
    check('26. com 1 sessão com nota, o aviso do pouco histórico aparece', /Com menos de 3 sessões com nota, o sommelier usa só raridade, preço, força e formato\./.test((q('#tour-sommelier') || {}).textContent || ''));
    var somN = sc.map(function (c) { return c.querySelector('h3').textContent; }), bu = act('som-usar'); if (bu) bu.focus(); __t.render(); await wait(30);
    var somN2 = qa('#tour-sommelier .somc h3').map(function (h) { return h.textContent; });
    check('27. render() em segundo plano mantém a sugestão e o foco no botão', somN.length && somN.join('|') === somN2.join('|') && document.activeElement && document.activeElement.getAttribute('data-act') === 'som-usar');
    check('28. "Usar esta sugestão" tem 44 px e a tela segue sem rolagem horizontal', !!act('som-usar') && act('som-usar').getBoundingClientRect().height >= 44 && document.documentElement.scrollWidth <= window.innerWidth);
    click(act('som-usar')); await wait(30);
    var resN = cards().map(function (c) { return c.querySelector('h3').textContent; });
    check('29. "Usar esta sugestão" leva os mesmos charutos à Sugestão e ao pedido', somN.length && resN.join('|') === somN.join('|') && /Sommelier/.test((q('#tour-res h2') || {}).textContent || '') && !!q('#tour-pedido') && q('#tour-pedido').value.length > 20);
    check('29b. a sugestão do sommelier em uso não tem "Trocar"', !q('#tour-res [data-act="tour-trocar"]'));
    // 29-36. Busca da cesta (2.31.0): adicionar, substituir e tirar um charuto na cesta da tela
    S.tour.op.loja = 'C2Go'; S.tour.op.orc = 600; S.tour.op.n = 5; await sugerir();
    var c0 = S.tour.res.cestas[S.tour.idx], n0 = c0.itens.length, bq = q('#tour-bq');
    check('29. a Sugestão tem a busca, na loja da cesta', !!bq && /Busca em C2Go/.test(q('#tour-busca').textContent));
    function digita(v) { var b = q('#tour-bq'); b.focus(); b.value = v; b.dispatchEvent(new Event('input', { bubbles: true })); }
    digita('cohiba robusto'); var rs = qa('#tour-bres .tourb');
    check('30. a busca acha até 6, com o selo "já provado" no que você provou, e o foco fica no campo', rs.length > 0 && rs.length <= 6 &&
      rs.some(function (r) { return /já provado/.test(r.textContent); }) && document.activeElement === q('#tour-bq'));
    __t.render(); await wait(20);
    check('31. render() em segundo plano mantém o texto, o foco e os resultados', q('#tour-bq').value === 'cohiba robusto' && document.activeElement && document.activeElement.id === 'tour-bq' && qa('#tour-bres .tourb').length === rs.length);
    var bp = qa('#tour-bres [data-act="tour-bpor"]')[0], chA = bp && bp.getAttribute('data-id'); click(bp); await wait(30);
    var c1 = S.tour.res.cestas[S.tour.idx], soma = function (c) { return c.itens.reduce(function (s, x) { return s + x.preco.pix; }, 0); };
    check('32. Adicionar põe o charuto como mais um, refaz o total e o pedido, e o título diz "editada"', c1.itens.length === n0 + 1 && c1.itens.some(function (x) { return x.chave === chA; }) &&
      Math.abs(c1.total - soma(c1)) < 0.01 && /editada/.test(q('#tour-res h2').textContent) && q('#tour-pedido').value.toUpperCase().indexOf(c1.itens[n0].nome.toUpperCase()) >= 0 && q('#tour-bq').value === '');
    var alvo = c1.itens[0]; click(act('tour-subst', alvo.chave)); await wait(30);
    check('33. Substituir leva o foco à busca com "Substituir <nome> por"', document.activeElement && document.activeElement.id === 'tour-bq' && q('#tour-busca label').textContent.indexOf('Substituir ' + alvo.nome) === 0);
    digita('montecristo'); var bp2 = qa('#tour-bres [data-act="tour-bpor"]')[0], chB = bp2 && bp2.getAttribute('data-id'); click(bp2); await wait(30);
    var c2 = S.tour.res.cestas[S.tour.idx];
    check('34. "Pôr no lugar" troca só aquele charuto, na mesma posição', c2.itens.length === c1.itens.length && c2.itens[0].chave === chB &&
      c2.itens.slice(1).map(function (x) { return x.chave; }).join() === c1.itens.slice(1).map(function (x) { return x.chave; }).join() && Math.abs(c2.total - soma(c2)) < 0.01);
    click(act('tour-tirar', chB)); await wait(30);
    check('35. Tirar tira só aquele charuto', S.tour.res.cestas[S.tour.idx].itens.length === c2.itens.length - 1 && !S.tour.res.cestas[S.tour.idx].itens.some(function (x) { return x.chave === chB; }));
    var orcP = S.tour.res.p.orc; S.tour.res.p.orc = 1; __t.render(); var passa = !!q('#tour-passa'); S.tour.res.p.orc = orcP; __t.render();
    var bts = qa('#tour-res [data-act="tour-subst"],#tour-res [data-act="tour-tirar"]'); digita('cohiba');
    bts = bts.concat(qa('#tour-bres [data-act="tour-bpor"]'));
    check('36. passar do valor avisa; Substituir, Tirar e Adicionar têm 44 px; sem rolagem horizontal', passa && bts.length > 2 &&
      bts.every(function (b) { return b.getBoundingClientRect().height >= 44; }) && document.documentElement.scrollWidth <= window.innerWidth);
    digita('');
    // 37-39. Lista de desejos (2.38.0): os favoritos na Sugestão, com preço e "Pôr na cesta"; saem da lista quando o pedido é gravado
    var cD = S.tour.res.cestas[S.tour.idx], dentroD = {}; cD.itens.forEach(function (x) { dentroD[x.chave] = 1; });
    var fav = S.tour.base.cands.filter(function (c) { return c.loja === 'C2Go' && c.preco.pix > 0 && !dentroD[c.chave]; })[0];
    __t.desejos([{ nome: fav.nome, bitola: '', linha: '', em: '' }, { nome: 'Charuto Inexistente Xyz', bitola: '', linha: '', em: '' }]); __t.render(); await wait(20);
    var pd = qa('#tour-desejos .tourd'), bpd = q('#tour-desejos [data-act="tour-bpor"]');
    check('37. a Sugestão mostra "Da sua lista de desejos" com o preço e "Pôr na cesta" (44 px), e o que a loja não vende', pd.length === 2 && !!bpd && bpd.getBoundingClientRect().height >= 44 &&
      /R\$/.test(pd[0].textContent) && /não vendido em C2Go/.test(pd[1].textContent) && document.documentElement.scrollWidth <= window.innerWidth);
    var nD = cD.itens.length; click(bpd); await wait(30);
    var cD2 = S.tour.res.cestas[S.tour.idx];
    check('38. "Pôr na cesta" põe o favorito na cesta e o painel diz "Na cesta"', cD2.itens.length === nD + 1 && cD2.itens.some(function (x) { return x.chave === fav.chave; }) &&
      /Na cesta/.test(qa('#tour-desejos .tourd')[0].textContent) && q('#tour-pedido').value.toUpperCase().indexOf(fav.nome.toUpperCase()) >= 0);
    var envD = cst.enviados.slice(), pedD = S.pedOpen; S.tour.jaEnviei = true; __t.render(); click(act('tour-ja')); await wait(30);
    check('39. gravado o pedido, o favorito pedido sai da lista e o outro fica', __t.desejos().length === 1 && __t.desejos()[0].nome === 'Charuto Inexistente Xyz');
    __t.desejos([]); cst.enviados = envD; S.pedOpen = pedD; __t.render();
    // 21. Filtro guardado que a loja não mostra deixa de valer
    S.tour.op.filtros = { marca: ['Marca Que Nao Existe'] }; __t.render();
    check('21. filtro que a loja não mostra sai das escolhas e do resumo', !Object.keys(S.tour.op.filtros).length && /nenhum ativo/.test(q('#tour-filtros summary').textContent));
    // 22. Charutos marcados com Cesta no Acervo aparecem na aba
    S.cigars = S.cigars.concat([rec({ id: 'ui-t3', name: 'Charuto Marcado Xyz', status: 'cesta' })]); __t.render();
    check('22. os marcados com Cesta no Acervo aparecem na Cesta do Tour', /Charuto Marcado Xyz/.test((q('#tour-marcados') || {}).textContent || ''));
    // 19. Sem o motor
    window.Tour = undefined; S.tour = null; __t.render();
    check('19. sem o motor, a Cesta diz que o navegador não roda e mantém Pedidos enviados', /Este navegador não roda a sugestão da cesta/.test(q('#tour').textContent) && !!q('#enviados'));
    window.Tour = bk.Tour;
    check('20. nenhuma gravação no IndexedDB', gravou === 0);
  } catch (e) {
    check('exceção: ' + e.message, false);
  } finally {
    if (proto) Object.keys(orig).forEach(function (k) { proto[k] = orig[k]; });
    window.Tour = bk.Tour; cst.enviados = bk.env; S.pedOpen = bk.ped;
    if (__t.desejos && bk.des) __t.desejos(bk.des); if (bk.lsD == null) localStorage.removeItem('diario-desejos'); else localStorage.setItem('diario-desejos', bk.lsD);
    if (bk.lsC == null) localStorage.removeItem('diario-cesta'); else localStorage.setItem('diario-cesta', bk.lsC);
    if (bk.lsT == null) localStorage.removeItem('diario-cesta-tour'); else localStorage.setItem('diario-cesta-tour', bk.lsT);
    __t.cestaModo(bk.modo);
    S.cigars = bk.c; S.sessions = bk.s; S.tab = bk.tab; S.view = bk.view; S.contaSec = bk.sec; S.tour = bk.tour;
    __t.render(); window.scrollTo(0, bk.y);
  }
  var falhas = R.filter(function (r) { return r.indexOf('FAIL') === 0; }).length;
  return { ok: !falhas, falhas: falhas, resultados: R };
})();
