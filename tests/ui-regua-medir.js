/* Verificações de interface do painel "Medir o seu charuto" da Régua de bitola (2.25.0): a busca pelo nome da anilha e o medidor de ring na tela,
   com a calibração pelo cartão. Rodam no navegador com o app aberto:
   eval(await (await fetch('/tests/ui-regua-medir.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Não grava no diário. A calibração grava em localStorage diario-regua-pxmm, então a chave é guardada no começo
   e devolvida no fim (state.tab, state.view e state.regua e a rolagem também voltam). */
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
  var bk = { tab: S.tab, view: S.view, regua: S.regua, px: localStorage.getItem(KEY), y: window.scrollY };
  try {
    S.regua = null; S.view = 'home'; S.tab = 'inicio'; __t.render(); await wait(120);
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

    // ---- Medidor de ring na tela: calibração ----
    localStorage.removeItem(KEY);
    var ab = act('regua-tela', 'abrir');
    check('o botão "Medir o ring na tela" existe e tem 44 px', !!ab && /Medir o ring na tela/.test(ab.textContent) && alto44(ab));
    click(ab); await wait(60);
    var cal = q('#regua-cal'), cart = q('#regua-cal-cartao');
    check('sem calibração salva, abre a calibração', S.regua.tela === 'calib' && !!cal && !!cart && !q('#regua-circ'));
    check('a calibração fala do cartão de tamanho padrão', /cartão/.test(txt('#regua-tela')) && /53,98/.test(txt('#regua-tela')));
    check('o texto fala só de cartão de banco (sem identidade)', /cartão de banco/.test(txt('#regua-tela')) && !/identidade/i.test(txt('#regua-tela')));
    check('o texto manda alinhar a borda da direita', /borda da direita/.test(txt('#regua-tela')));
    var vw = document.documentElement.clientWidth, mx = Math.min(485, vw - 12);
    check('o deslizante vai de 135 até a largura da tela menos 12 px (no máximo 485), passo 1', cal.min === '135' && cal.max === String(mx) && cal.step === '1');
    digita(cal, '300'); await wait(30);
    var rc = cart.getBoundingClientRect();
    check('o deslizante muda o cartão: 300 px de largura e só a faixa de cima (25 mm de altura na escala)', Math.abs(rc.width - 300) <= 0.6 && Math.abs(rc.height - 300 * 25 / 53.98) <= 0.8);
    check('o cartão começa a 6 px da borda esquerda da tela e cabe nela', Math.abs(rc.left - 6) <= 0.6 && rc.right <= vw);
    check('o foco fica no deslizante', document.activeElement === cal && q('#regua-cal') === cal);
    click(act('regua-cal', '1')); await wait(30);
    check('o + soma 1 px', Math.abs(q('#regua-cal-cartao').getBoundingClientRect().width - 301) <= 0.6 && q('#regua-cal').value === '301');
    click(act('regua-cal', '-1')); click(act('regua-cal', '-1')); await wait(30);
    check('o − tira 1 px de cada vez', q('#regua-cal').value === '299');
    check('o texto mostra px por mm', /5,54 px por mm/.test(txt('#regua-cal-t')));
    check('os botões da calibração têm 44 px', ['regua-cal:-1', 'regua-cal:1', 'regua-tela:salvar', 'regua-tela:cancelar'].every(function (k) { var p = k.split(':'); return alto44(act(p[0], p[1])); }));
    click(act('regua-tela', 'cancelar')); await wait(40);
    check('Cancelar não grava e fecha', localStorage.getItem(KEY) === null && S.regua.tela == null && !!act('regua-tela', 'abrir'));

    click(act('regua-tela', 'abrir')); await wait(40);
    digita(q('#regua-cal'), '324'); __t.rerender(); await wait(60);
    check('depois do render() na calibração: a largura escolhida continua', q('#regua-cal') && q('#regua-cal').value === '324');
    click(act('regua-tela', 'salvar')); await wait(60);
    var px = +localStorage.getItem(KEY);
    check('Salvar grava px/mm = largura ÷ 53,98', Math.abs(px - 324 / 53.98) < 0.0001);

    // ---- Medidor ----
    var circ = q('#regua-circ');
    check('depois de salvar, abre o medidor', S.regua.tela === 'medir' && !!circ);
    var esp = Math.round(S.regua.ring * 25.4 / 64 * px * 10) / 10;
    check('o círculo tem o diâmetro do ring em tamanho real', Math.abs(circ.getBoundingClientRect().width - esp) <= 0.6 && Math.abs(circ.getBoundingClientRect().height - esp) <= 0.6);
    check('o texto diz o ring e o diâmetro', new RegExp('Ring ' + S.regua.ring + ' = ').test(txt('#regua-circ-t')));
    var r0 = S.regua.ring;
    click(act('regua-tela-passo', '1')); await wait(30);
    var esp2 = Math.round((r0 + 1) * 25.4 / 64 * px * 10) / 10;
    check('o + do medidor soma 1 ring na régua e no círculo', S.regua.ring === r0 + 1 && q('#regua-ring').value === String(r0 + 1) && Math.abs(q('#regua-circ').getBoundingClientRect().width - esp2) <= 0.6);
    click(act('regua-tela-passo', '-1')); await wait(30);
    check('o − do medidor tira 1 ring', S.regua.ring === r0);
    digita(q('#regua-ring'), '60'); await wait(30);
    check('o deslizante do ring de cima também muda o círculo', /Ring 60 = /.test(txt('#regua-circ-t')));
    check('os botões do medidor têm 44 px', ['regua-tela-passo:-1', 'regua-tela-passo:1', 'regua-tela:pronto', 'regua-tela:recalibrar'].every(function (k) { var p = k.split(':'); return alto44(act(p[0], p[1])); }));
    var caixa = q('#regua-circ').parentNode.getBoundingClientRect().height;
    digita(q('#regua-ring'), '26'); await wait(30);
    check('a caixa do círculo não muda de altura com o ring', Math.abs(q('#regua-circ').parentNode.getBoundingClientRect().height - caixa) <= 0.5);
    act('regua-tela-passo', '1').focus(); __t.rerender(); await wait(60);
    check('depois do render() no medidor: o círculo e o foco no + voltam', !!q('#regua-circ') && document.activeElement === act('regua-tela-passo', '1'));
    click(act('regua-tela', 'recalibrar')); await wait(40);
    check('Recalibrar abre a calibração com a largura salva', S.regua.tela === 'calib' && q('#regua-cal').value === '324');
    click(act('regua-tela', 'cancelar')); await wait(40);
    check('Cancelar a recalibração volta ao medidor e mantém o valor', S.regua.tela === 'medir' && Math.abs(+localStorage.getItem(KEY) - px) < 0.0001);
    click(act('regua-tela', 'pronto')); await wait(60);
    check('Pronto fecha o medidor', S.regua.tela == null && !q('#regua-circ') && !!act('regua-tela', 'abrir'));
    click(act('regua-tela', 'abrir')); await wait(40);
    check('com calibração salva, abrir vai direto ao medidor', S.regua.tela === 'medir' && !!q('#regua-circ'));
    localStorage.setItem(KEY, 'abc'); click(act('regua-tela', 'pronto')); await wait(30); click(act('regua-tela', 'abrir')); await wait(40);
    check('valor salvo inválido conta como sem calibração', S.regua.tela === 'calib');
    localStorage.setItem(KEY, '12'); click(act('regua-tela', 'cancelar')); await wait(30); click(act('regua-tela', 'abrir')); await wait(40);
    check('valor salvo fora da faixa (12 px/mm) conta como sem calibração', S.regua.tela === 'calib');
    check('sem rolagem horizontal na página', document.documentElement.scrollWidth <= window.innerWidth + 1);
  } catch (e) {
    check('sem erro: ' + (e && e.message), false);
  } finally {
    if (bk.px === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, bk.px);
    S.tab = bk.tab; S.view = bk.view; S.regua = bk.regua; __t.render(); window.scrollTo(0, bk.y);
  }
  var f = R.filter(function (r) { return r.indexOf('FAIL') === 0; }).length;
  return { ok: f === 0, falhas: f, resultados: R };
})();
