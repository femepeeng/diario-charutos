/* Verificações de interface do painel "Medir o seu charuto" da Régua de bitola (2.25.0; desde a 2.26.0 sem o medidor na tela): a busca pelo
   nome da anilha e o botão "Medir com a câmera" (a câmera tem o ui-regua-camera.js). Rodam no navegador com o app aberto:
   eval(await (await fetch('/tests/ui-regua-medir.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Não grava no diário (state.tab, state.view e state.regua e a rolagem voltam no fim). A chave antiga
   diario-regua-pxmm, do medidor na tela, é apagada pelo app ao carregar. */
(async function () {
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function click(el) { if (el) el.click(); }
  function act(a, id) { return q('[data-act="' + a + '"]' + (id != null ? '[data-id="' + id + '"]' : '')); }
  function txt(s) { var e = q(s); return e ? e.textContent : ''; }
  function digita(inp, v) { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); }
  function alto44(b) { return !!b && b.getBoundingClientRect().height >= 44 - 0.5; }
  var S = window.__t && __t.state, KEY = 'diario-regua-pxmm';
  check('estado exposto para teste', !!S && !!__t.render && !!__t.rerender && !!__t.catalogItems);
  if (!S || !__t.render || !__t.catalogItems) return { ok: false, falhas: 1, resultados: R };
  var bk = { tab: S.tab, view: S.view, regua: S.regua, y: window.scrollY };
  try {
    S.regua = null; S.view = 'home'; S.tab = 'aprender'; __t.render(); await wait(120);
    click(act('regua-abrir', 'inicio')); await wait(150);
    check('a régua abriu', S.view === 'regua' && !!S.regua);
    var painel = q('#regua-medir');
    check('o painel "Medir o seu charuto" existe, depois dos controles', !!painel && /Medir o seu charuto/.test(painel.textContent) &&
      !!(q('#regua-len').compareDocumentPosition(painel) & Node.DOCUMENT_POSITION_FOLLOWING));

    // ---- Busca pelo nome da anilha ----
    var bu = q('#regua-busca');
    check('o campo de busca existe e é type=search', !!bu && bu.type === 'search');
    check('sem texto, a dica pede 2 letras', /pelo menos 2 letras/.test(txt('#regua-busca-res')));
    bu.focus(); digita(bu, 'c'); await wait(30);
    check('1 letra: continua a dica', /pelo menos 2 letras/.test(txt('#regua-busca-res')));
    digita(bu, 'zzqxw'); await wait(30);
    check('nome que não existe: "Nenhum charuto do catálogo"', /Nenhum charuto do catálogo/.test(txt('#regua-busca-res')));
    digita(bu, 'cohiba'); await wait(30);
    var bts = qa('#regua-busca-res [data-act="regua-busca-item"]');
    check('busca larga: até 6 resultados e a nota de quantos há', bts.length === 6 && /Mostrando 6 de \d+/.test(txt('#regua-busca-res')));
    check('o foco fica no campo, que é o mesmo elemento', document.activeElement === bu && q('#regua-busca') === bu);
    check('cada resultado tem 44 px e mostra "N mm · ring N"', bts.every(alto44) && bts.every(function (b) { return /\d+ mm · ring \d+/.test(b.textContent); }));

    var alvo = __t.catalogItems().filter(function (x) { return x.p && x.p.len >= 76 && x.p.len <= 241 && x.p.ring >= 26 && x.p.ring <= 70 && !x.fig; })[0];
    digita(bu, alvo.name); await wait(30);
    var bAlvo = q('#regua-busca-res [data-act="regua-busca-item"][data-id="' + CSS.escape(alvo.id) + '"]');
    check('o nome inteiro de um item traz o próprio item', !!bAlvo);
    S.regua.len = 200; S.regua.ring = 30; S.regua.forma = 'perfecto';
    click(bAlvo); await wait(60);
    check('o toque leva a bitola do catálogo à régua', S.regua.len === alvo.p.len && S.regua.ring === alvo.p.ring && S.regua.forma === 'parejo' && S.regua.real == null);
    check('a leitura e o controle mostram a medida nova', new RegExp(alvo.p.len + ' mm').test(txt('#regua-leit')) && q('#regua-len').value === String(alvo.p.len));
    check('a nota "Bitola do catálogo" mostra o nome', !q('#regua-fonte').hidden && txt('#regua-fonte').indexOf(alvo.name) >= 0 && /Bitola do catálogo/.test(txt('#regua-fonte')));
    click(act('regua-passo', 'len:1')); await wait(30);
    check('mexer no comprimento apaga a nota da origem', q('#regua-fonte').hidden === true);
    click(act('regua-passo', 'len:-1')); await wait(30);
    check('voltar à medida do item traz a nota de volta', q('#regua-fonte').hidden === false);

    var fig = __t.catalogItems().filter(function (x) { return x.p && x.fig && x.p.ring >= 26 && x.p.ring <= 70 && x.p.len >= 76 && x.p.len <= 241; })[0];
    if (fig) { digita(bu, fig.name); await wait(30); click(q('#regua-busca-res [data-act="regua-busca-item"][data-id="' + CSS.escape(fig.id) + '"]')); await wait(40);
      check('item figurado entra com a forma Pirâmide', S.regua.forma === 'piramide'); }
    var fora = __t.catalogItems().filter(function (x) { return x.p && (x.p.len > 241 || x.p.ring > 70 || x.p.len < 76 || x.p.ring < 26); })[0];
    if (fora) { digita(bu, fora.name); await wait(30); var bf = q('#regua-busca-res [data-act="regua-busca-item"][data-id="' + CSS.escape(fora.id) + '"]');
      click(bf); await wait(40);
      check('item fora dos limites: medida limitada com a nota da medida real', !!bf && !!S.regua.real && S.regua.real.len === fora.p.len && S.regua.real.ring === fora.p.ring && !!q('#regua-real')); }
    else check('pula: nenhum item fora dos limites no catálogo', true);

    digita(bu, 'cohiba'); bu.focus(); bu.setSelectionRange(2, 4); await wait(20);
    __t.rerender(); await wait(60);
    var bu2 = q('#regua-busca');
    check('depois do render(): o texto, o foco e a seleção voltam', !!bu2 && bu2.value === 'cohiba' && document.activeElement === bu2 && bu2.selectionStart === 2 && bu2.selectionEnd === 4);
    check('depois do render(): a lista continua', qa('#regua-busca-res [data-act="regua-busca-item"]').length === 6);

    // ---- Sem anilha: o medidor na tela saiu na 2.26.0; fica o botão da câmera ----
    check('sem medidor na tela: nada de calibração nem círculo', !q('#regua-cal') && !q('#regua-circ') && !act('regua-tela', 'abrir'));
    var bc = act('regua-cam', 'abrir');
    check('o botão "Medir com a câmera" existe e tem 44 px', !!bc && /Medir com a câmera/.test(bc.textContent) && alto44(bc));
    check('a chave antiga diario-regua-pxmm foi apagada', localStorage.getItem(KEY) === null);
    check('sem rolagem horizontal na página', document.documentElement.scrollWidth <= window.innerWidth + 1);
  } catch (e) {
    check('sem erro: ' + (e && e.message), false);
  } finally {
    S.tab = bk.tab; S.view = bk.view; S.regua = bk.regua; __t.render(); window.scrollTo(0, bk.y);
  }
  var f = R.filter(function (r) { return r.indexOf('FAIL') === 0; }).length;
  return { ok: f === 0, falhas: f, resultados: R };
})();
