/* Verificações de interface da Régua de bitola (2.23.0): entrada pela Escola e pelo Catálogo de estudo, controles, Quadro dos tamanhos, mapa,
   lista "No catálogo", Voltar e redesenho no meio do uso, rodadas no navegador com o app aberto.
   Uso no console (ou javascript_tool): eval(await (await fetch('/tests/ui-regua.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Não grava nada: o estado da régua fica só na memória. Abrir a lição "Vitolas e bitola"
   grava a leitura em diario-licoes (o app marca a lição como lida), então a chave é guardada no começo e devolvida no fim
   (state.tab, state.view, state.contaSec, state.acvFilter, state.estudo, state.regua e a rolagem também voltam). */
(async function () {
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function click(el) { if (el) el.click(); }
  function act(a, id) { return q('[data-act="' + a + '"]' + (id != null ? '[data-id="' + id + '"]' : '')); }
  function txt(s) { var e = q(s); return e ? e.textContent : ''; }
  function digita(inp, v) { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); }
  var S = window.__t && __t.state;
  check('estado exposto para teste', !!S && !!__t.render && !!__t.rerender && !!__t.catalogItems);
  if (!S || !__t.render || !__t.catalogItems) return { ok: false, falhas: 1, resultados: R };
  var bk = { c: S.cigars, ss: S.sessions, cs: S.contaSec, tab: S.tab, view: S.view, acv: S.acvFilter, estudo: S.estudo, regua: S.regua, lic: localStorage.getItem('diario-licoes'), y: window.scrollY };
  try {
    S.estudo = null; S.regua = null; S.view = 'home'; S.tab = 'aprender';
    __t.render(); await wait(150);

    // ---- Escola ----
    var lic = q('details[data-lesson="vitolas"]');
    check('a lição "Vitolas e bitola" existe', !!lic && /Vitolas e bitola/.test(lic.textContent));
    var bE = lic && lic.querySelector('[data-act="regua-abrir"][data-id="escola"]');
    check('a lição tem o botão "Abrir a régua de bitola"', !!bE && /Abrir a régua de bitola/.test(bE.textContent));
    if (lic) { lic.open = true; await wait(120); }
    check('o botão da lição tem 44 px', !!bE && bE.getBoundingClientRect().height >= 44 - 0.5);
    window.scrollTo(0, 120); await wait(60);
    var yEsc = window.scrollY;
    click(bE); await wait(150);
    check('abre a régua em 124 mm, ring 50, parejo', S.view === 'regua' && !!S.regua && S.regua.len === 124 && S.regua.ring === 50 && S.regua.forma === 'parejo' && S.regua.real == null);
    var leit = txt('#regua-leit');
    check('a leitura mostra 124 mm, 4 7/8", ring 50, 19,8 mm e Robusto', /124 mm/.test(leit) && leit.indexOf('4 7/8"') >= 0 && /ring 50/.test(leit) && /19,8 mm/.test(leit) && /Robusto/.test(leit));
    check('as seções existem: silhueta, leitura, corte, mapa e catálogo', ['#regua-sil svg', '#regua-leit', '#regua-corte svg', '#regua-mapa svg', '#regua-perto'].every(function (s) { return !!q(s); }));
    check('as contas e a nota de fonte estão na tela', /ring = diâmetro em mm ÷ 0,397/.test(q('#app').textContent) && /Medidas das vitolas de galera: Habanos S\.A\. e tabela de nomes de fábrica\. Toro e Gordo são medidas comuns de mercado\./.test(q('#app').textContent) &&
      /As faixas são uma simplificação do app: cada fabricante dá o nome que quer\./.test(q('#app').textContent));
    check('o rótulo do comprimento aparece já ao abrir: 124 mm · 4 7/8"', txt('#regua-len-t') === '124 mm · 4 7/8"' && q('#regua-len').getAttribute('aria-valuetext') === '124 milímetros');
    check('o rótulo do ring aparece já ao abrir: 50 · 19,8 mm', txt('#regua-ring-t') === '50 · 19,8 mm' && q('#regua-ring').getAttribute('aria-valuetext') === 'ring 50');
    // Voltar para a Escola
    click(act('regua-voltar')); await wait(150);
    var lic2 = q('details[data-lesson="vitolas"]');
    check('o Voltar da Escola leva ao Aprender com a lição aberta', S.view === 'home' && S.tab === 'aprender' && !!lic2 && lic2.open === true);
    check('o Voltar da Escola devolve a rolagem', Math.abs(window.scrollY - yEsc) <= 40);
    click(lic2.querySelector('[data-act="regua-abrir"]')); await wait(150);
    check('reabrir pela Escola volta ao Robusto', S.view === 'regua' && S.regua.len === 124 && S.regua.ring === 50);

    // ---- Controles ----
    var len = q('#regua-len'), ring = q('#regua-ring');
    check('os controles têm os limites 76 a 241 e 26 a 70, passo 1', !!len && !!ring && len.min === '76' && len.max === '241' && len.step === '1' && ring.min === '26' && ring.max === '70' && ring.step === '1');
    len.focus(); digita(len, '152'); await wait(40);
    check('#regua-len em 152 dá o formato Toro', /Toro/.test(txt('#regua-leit')) && /152 mm/.test(txt('#regua-leit')) && S.regua.len === 152);
    check('o foco fica no controle e ele é o mesmo elemento', document.activeElement === len && q('#regua-len') === len);
    var silA = q('#regua-sil').innerHTML;
    var pas = ['len:1', 'len:-1', 'ring:1', 'ring:-1'];
    check('os 4 botões de passo têm 44 px', pas.every(function (p) { var b = act('regua-passo', p); return !!b && b.getBoundingClientRect().height >= 44 - 0.5 && b.getBoundingClientRect().width >= 44 - 0.5; }));
    click(act('regua-passo', 'len:1')); check('+ do comprimento soma 1', S.regua.len === 153 && q('#regua-len').value === '153');
    click(act('regua-passo', 'len:-1')); click(act('regua-passo', 'len:-1')); check('− do comprimento tira 1 de cada vez', S.regua.len === 151 && q('#regua-len').value === '151');
    click(act('regua-passo', 'ring:1')); check('+ do ring soma 1', S.regua.ring === 51 && q('#regua-ring').value === '51' && /ring 51/.test(txt('#regua-leit')));
    click(act('regua-passo', 'ring:-1')); click(act('regua-passo', 'ring:-1')); check('− do ring tira 1', S.regua.ring === 49);
    S.regua.len = 76; S.regua.ring = 26; __t.render(); await wait(60);
    click(act('regua-passo', 'len:-1')); click(act('regua-passo', 'ring:-1'));
    check('os botões respeitam o mínimo (76 mm e ring 26)', S.regua.len === 76 && S.regua.ring === 26);
    S.regua.len = 152; S.regua.ring = 50; __t.render(); await wait(60);

    // ---- Forma ----
    var fp = act('regua-forma'), chipsF = qa('.rg-chips [data-act="regua-forma"]');
    check('há 4 chips de forma, com aria-pressed e só o Parejo marcado', chipsF.length === 4 && chipsF.every(function (c) { return c.hasAttribute('aria-pressed'); }) &&
      qa('.rg-chips [data-act="regua-forma"][aria-pressed="true"]').length === 1 && q('.rg-chips [data-act="regua-forma"][data-v="parejo"]').getAttribute('aria-pressed') === 'true');
    var silP = q('#regua-sil').innerHTML, fmtP = /Toro/.test(txt('#regua-leit'));
    click(q('[data-act="regua-forma"][data-v="piramide"]')); await wait(40);
    check('Pirâmide marca o chip, muda a silhueta e não muda o formato', q('[data-act="regua-forma"][data-v="piramide"]').getAttribute('aria-pressed') === 'true' && q('[data-act="regua-forma"][data-v="parejo"]').getAttribute('aria-pressed') === 'false' &&
      q('#regua-sil').innerHTML !== silP && fmtP && /Toro/.test(txt('#regua-leit')) && S.regua.forma === 'piramide');
    check('a nota explica a forma escolhida', /Pirâmide afina desde o meio/.test(txt('#regua-forma-nota')));
    click(q('[data-act="regua-forma"][data-v="parejo"]'));

    // ---- Quadro dos tamanhos (2.24.0, versão pôster: fileira em pé, cores de capa e formatos) ----
    var cs = qa('[data-act="regua-vitola"]');
    var fil = q('#regua-vitolas'), sec = fil && fil.closest('section');
    check('a seção chama "Quadro dos tamanhos" e tem a frase de apoio', !!sec && /Quadro dos tamanhos/.test(sec.querySelector('h2').textContent) && !/Vitolas clássicas/.test(q('#app').textContent) &&
      sec.textContent.indexOf('Na mesma escala, do mais curto ao mais longo. Toque num charuto para levá-lo à régua.') >= 0);
    var ordem = ['Robusto', 'Petit Corona', 'Campana', 'Corona', 'Coronas Gordas', 'Laguito Nº 2', 'Toro', 'Gordo', 'Pirâmide', 'Cervantes', 'Churchill', 'Lancero', 'Double Corona'];
    var lens = [124, 129, 140, 142, 143, 152, 152, 152, 156, 165, 178, 192, 194];
    var REGUA_V = [['Robusto', '', 124, 50], ['Petit Corona', '', 129, 42], ['Campana', '', 140, 52], ['Corona', '', 142, 42], ['Coronas Gordas', '', 143, 46], ['Laguito Nº 2', '', 152, 38], ['Toro', '', 152, 50], ['Gordo', '', 152, 60], ['Pirâmide', '', 156, 52], ['Cervantes', '', 165, 42], ['Churchill', '', 178, 47], ['Lancero', '', 192, 38], ['Double Corona', '', 194, 49]];
    function nomeDe(c) { var e = c.querySelector('.rg-vit-rot'); return e ? e.textContent.split(' · ')[0] : ''; }
    check('há 13 charutos em botões, na ordem crescente de comprimento (empate pelo ring)', cs.length === 13 && cs.every(function (c, i) { return c.tagName === 'BUTTON' && c.hasAttribute('aria-pressed') && c.hasAttribute('data-i') && nomeDe(c) === ordem[i]; }));
    function cartao(n) { return cs.filter(function (c) { return nomeDe(c) === n; })[0]; }
    check('cada botão tem aria-label "<nome>, <len> x <ring>"', cartao('Churchill').getAttribute('aria-label') === 'Churchill, 178 x 47' && cartao('Laguito Nº 2').getAttribute('aria-label') === 'Laguito Nº 2, 152 x 38' && cartao('Pirâmide').getAttribute('aria-label') === 'Pirâmide, 156 x 52');
    var svs = cs.map(function (c) { return c.querySelector('svg.rg-icone'); });
    check('os 13 charutos estão em pé: mais altos que largos, na ordem do comprimento', svs.every(function (s, i) { var r = s && s.getBoundingClientRect(); return !!r && r.height > r.width * 3 && Math.abs(r.height - lens[i]) <= 1; }));
    var bases = svs.map(function (s) { return Math.round(s.getBoundingClientRect().bottom); });
    check('o pé de todos fica na mesma linha de base', bases.every(function (b) { return Math.abs(b - bases[0]) <= 1; }));
    var hR = cartao('Robusto').querySelector('svg').getBoundingClientRect().height, hL = cartao('Lancero').querySelector('svg').getBoundingClientRect().height;
    check('mesma escala: altura do Lancero ÷ a do Robusto = 192 ÷ 124 (1 px)', hR > 100 && Math.abs(hL - hR * 192 / 124) <= 1);
    var okRot = cs.every(function (c, i) { var rt = c.querySelector('.rg-vit-rot'), rg = c.querySelector('.rg-vit-ring'), v = REGUA_V[i]; if (!rt || !rg) return false;
      var wm = getComputedStyle(rt).writingMode, rr = rg.getBoundingClientRect(), rs = c.querySelector('svg').getBoundingClientRect();
      return rt.textContent === v[0] + ' · ' + v[2] + ' mm' && /vertical/.test(wm) && rg.textContent === 'ring ' + v[3] && rr.top >= rs.bottom - 0.5; });
    check('cada um tem o rótulo vertical "nome · N mm" e "ring N" embaixo do pé', okRot);
    function pathDe(c) { return c.querySelector('svg path').getAttribute('d'); }
    var rob = cartao('Robusto');
    check('a Pirâmide e a Campana desenham a forma afinada (curva Q, sem a cabeça redonda C do parejo)', /Q/.test(pathDe(cartao('Pirâmide'))) && !/C/.test(pathDe(cartao('Pirâmide'))) && /Q/.test(pathDe(cartao('Campana'))) && !/C/.test(pathDe(cartao('Campana'))) && /C/.test(pathDe(rob)) && !/Q/.test(pathDe(rob)));
    check('a cabeça fica em cima: o svg está girado (pé embaixo)', /rotate\(-90\)/.test(rob.querySelector('svg').innerHTML));
    check('os desenhos do quadro não emitem id', qa('#regua-vitolas [id]').length === 0 && qa('#regua-formas [id]').length === 0);
    check('a fileira é uma região rolável com aria-label e foco por teclado', !!fil && fil.getAttribute('aria-label') === 'Quadro dos tamanhos, deslize para ver todos' && fil.getAttribute('tabindex') === '0' && getComputedStyle(fil).overflowX === 'auto');
    var cabe = fil.scrollWidth <= fil.clientWidth + 1, dica = q('#regua-dica');
    check('a fileira desliza dentro do painel (mais larga que o painel a ' + innerWidth + ' px) e a página não rola na horizontal', (innerWidth > 480 || !cabe) && fil.getBoundingClientRect().right <= innerWidth + 0.5 && document.documentElement.scrollWidth <= innerWidth);
    check('a dica "deslize →" aparece enquanto há mais à direita', !!dica && /deslize →/.test(dica.textContent) && (cabe ? dica.hidden : !dica.hidden));
    if (!cabe) {
      fil.scrollLeft = fil.scrollWidth; fil.dispatchEvent(new Event('scroll')); await wait(120); // com o painel oculto o navegador não dispara o scroll sozinho
      check('no fim da fileira a dica some', dica.hidden === true);
      fil.scrollLeft = 0; fil.dispatchEvent(new Event('scroll')); await wait(120);
      check('de volta ao começo a dica volta', dica.hidden === false);
    }
    check('os botões têm pelo menos 44 px de largura e de altura', cs.every(function (c) { var r = c.getBoundingClientRect(); return r.width >= 44 - 0.5 && r.height >= 44 - 0.5; }));
    var ch = cartao('Churchill');
    fil.scrollLeft = 0; window.scrollTo(0, document.documentElement.scrollHeight); await wait(120);
    ch.scrollIntoView({ inline: 'center', block: 'nearest' }); await wait(60);
    ch.focus(); click(ch); await wait(900);
    var sil = q('#regua-sil').getBoundingClientRect();
    check('tocar em Churchill leva a 178 x 47 e marca só esse charuto', S.regua.len === 178 && S.regua.ring === 47 && S.regua.forma === 'parejo' && q('#regua-len').value === '178' && q('#regua-ring').value === '47' &&
      qa('[data-act="regua-vitola"][aria-pressed="true"]').length === 1 && ch.getAttribute('aria-pressed') === 'true');
    check('o foco fica no charuto tocado (a rolagem só leva a silhueta à vista)', document.activeElement === ch);
    check('a silhueta do topo fica visível depois do toque', sil.bottom > 0 && sil.top < innerHeight && sil.height > 30);
    check('o charuto marcado ganha destaque em --ember sem esconder a anilha', getComputedStyle(ch).borderTopColor !== getComputedStyle(cartao('Corona')).borderTopColor && !!ch.querySelector('svg rect'));
    click(act('regua-passo', 'len:1')); await wait(20);
    check('mexer na medida desmarca o charuto', qa('[data-act="regua-vitola"][aria-pressed="true"]').length === 0);
    click(cartao('Pirâmide')); await wait(300);
    check('o charuto Pirâmide leva a 156 x 52 com a cabeça de pirâmide', S.regua.len === 156 && S.regua.ring === 52 && S.regua.forma === 'piramide' && q('.rg-chips [data-act="regua-forma"][data-v="piramide"]').getAttribute('aria-pressed') === 'true');
    click(cartao('Campana')); await wait(300);
    check('o charuto Campana leva a 140 x 52 com a cabeça de belicoso', S.regua.len === 140 && S.regua.ring === 52 && S.regua.forma === 'belicoso');
    click(cartao('Robusto')); await wait(300);
    // B. cores de capa
    var capas = qa('#regua-capas li');
    var nomesCapa = ['Double Claro (Candela)', 'Claro (Connecticut)', 'Colorado Claro', 'Colorado', 'Colorado Maduro', 'Maduro', 'Oscuro'];
    check('7 faixas de cor de capa com os nomes, da mais clara para a mais escura', capas.length === 7 && capas.every(function (li, i) { return li.textContent.trim() === nomesCapa[i]; }));
    function lum(rgb) { var m = rgb.match(/\d+/g).map(Number); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; }
    var lums = capas.map(function (li) { return lum(getComputedStyle(li.querySelector('.rg-capa-faixa')).backgroundColor); });
    check('as faixas vão escurecendo (do Claro ao Oscuro; a Candela é a única esverdeada) e não são botões', lums.every(function (v, i) { return i < 2 || v < lums[i - 1]; }) && getComputedStyle(capas[0].querySelector('.rg-capa-faixa')).backgroundColor !== getComputedStyle(capas[1].querySelector('.rg-capa-faixa')).backgroundColor && qa('#regua-capas button').length === 0 && qa('#regua-capas [tabindex]').length === 0);
    check('a nota das capas está na tela', sec.textContent.indexOf('Tons aproximados. A cor vem da folha e da fermentação; cor escura não quer dizer mais força.') >= 0);
    // C. formatos
    var fms = qa('#regua-formas [data-act="regua-forma"]');
    var nomesF = ['Parejo', 'Belicoso', 'Pirâmide (Torpedo)', 'Perfecto'], vF = ['parejo', 'belicoso', 'piramide', 'perfecto'];
    check('4 formatos de cabeça, com o nome, desenhados com o ícone do app', fms.length === 4 && fms.every(function (b, i) { return b.textContent.trim() === nomesF[i] && b.getAttribute('data-v') === vF[i] && !!b.querySelector('svg.rg-icone') && b.hasAttribute('aria-pressed'); }));
    check('os formatos têm 44 px e só o da forma atual vem marcado', fms.every(function (b) { return b.getBoundingClientRect().height >= 44 - 0.5 && b.getBoundingClientRect().width >= 44 - 0.5; }) && fms.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }).length === 1 && fms[0].getAttribute('aria-pressed') === 'true');
    click(fms[1]); await wait(60);
    check('tocar em Belicoso muda a forma da régua e marca também o chip de forma', S.regua.forma === 'belicoso' && q('#regua-formas [data-v="belicoso"]').getAttribute('aria-pressed') === 'true' && q('#regua-formas [data-v="parejo"]').getAttribute('aria-pressed') === 'false' && q('.rg-chips [data-act="regua-forma"][data-v="belicoso"]').getAttribute('aria-pressed') === 'true');
    click(q('#regua-formas [data-v="piramide"]')); await wait(60);
    check('Pirâmide (Torpedo) e Perfecto também mudam a forma', S.regua.forma === 'piramide');
    click(q('#regua-formas [data-v="perfecto"]')); await wait(60);
    check('Perfecto muda a forma', S.regua.forma === 'perfecto' && /Perfecto afina nas duas pontas/.test(txt('#regua-forma-nota')));
    click(q('#regua-formas [data-v="parejo"]')); await wait(60);
    var tpeq = [];
    qa('#regua-vitolas .rg-vit-rot, #regua-vitolas .rg-vit-ring, #regua-capas li, #regua-formas button, #regua-dica').forEach(function (e) { var fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 10) tpeq.push(e.textContent + ' ' + fs); });
    check('textos do quadro com pelo menos 10 px reais' + (tpeq.length ? ' (' + tpeq.join(', ') + ')' : ''), tpeq.length === 0);
    check('a página não rola na horizontal e os formatos e as capas cabem no painel', document.documentElement.scrollWidth <= innerWidth && qa('#regua-capas, #regua-formas').every(function (e) { var r = e.getBoundingClientRect(), p = sec.getBoundingClientRect(); return r.right <= p.right + 0.5 && e.scrollWidth <= e.clientWidth + 0.5; }));
    check('a nota de fonte vem no fim do quadro', /Medidas das vitolas de galera/.test(sec.lastElementChild.textContent));

    // ---- Mapa ----
    var zs = qa('#regua-mapa rect.zona'), zl = zs[4], svg = q('#regua-mapa svg');
    function clientDe(x, y) { var p = svg.createSVGPoint(); p.x = x; p.y = y; var c = p.matrixTransform(svg.getScreenCTM()); return { x: c.x, y: c.y }; }
    function toca(c) { svg.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: c.x, clientY: c.y })); }
    var rc = zl.getBoundingClientRect();
    toca({ x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 }); await wait(40);
    check('um clique no centro da área Lonsdale dá o formato Lonsdale', /Lonsdale/.test(txt('#regua-leit')) && S.regua.len >= 156 && S.regua.ring >= 39 && S.regua.ring <= 44);
    var ant = S.regua.len + 'x' + S.regua.ring;
    toca(clientDe(2, 2)); toca(clientDe(10, 100)); toca(clientDe(150, 230)); await wait(30);
    check('um clique fora da área (eixos e margens) é ignorado', S.regua.len + 'x' + S.regua.ring === ant);
    check('o mapa mostra o ponto da medida atual', !!q('#regua-mapa circle'));
    var zc = svg.querySelectorAll('rect.zona'), cores = {};
    check('as zonas vizinhas têm fundos diferentes (--z1, --z2 definidos)', getComputedStyle(document.documentElement).getPropertyValue('--z1').trim() !== '' && getComputedStyle(document.documentElement).getPropertyValue('--z2').trim() !== '' &&
      getComputedStyle(document.documentElement).getPropertyValue('--z1').trim() !== getComputedStyle(document.documentElement).getPropertyValue('--z2').trim());
    click(qa('[data-act="regua-vitola"]').filter(function (c) { return /^Robusto/.test(c.textContent.trim()); })[0]); await wait(40);

    // ---- No catálogo ----
    var cat = __t.catalogItems(), com = cat.filter(function (i) { return i.p; });
    var esp = com.filter(function (i) { return Math.abs(i.p.len - 124) <= 3 && Math.abs(i.p.ring - 50) <= 1; }).length;
    var rp = txt('#regua-perto'), ls5 = qa('#regua-perto [data-act="regua-cat"]');
    check('"No catálogo" diz a contagem a até 3 mm e 1 ring', (esp === 0 ? /Nenhum charuto do catálogo tem esta bitola\. Os mais próximos:/.test(rp) : rp.indexOf((esp === 1 ? '1 charuto do catálogo tem' : esp + ' charutos do catálogo têm')) >= 0));
    check('"No catálogo" mostra 5 linhas de 44 px com nome e bitola', ls5.length === 5 && ls5.every(function (b) { return b.getBoundingClientRect().height >= 44 - 0.5; }) && ls5.every(function (b) { return b.textContent.trim().length > 6; }));
    check('cada linha mostra a medida do item nas unidades da régua (mm · ring), vinda de item.p', ls5.every(function (b) { var it = cat.filter(function (i) { return i.id === b.getAttribute('data-id'); })[0]; return !!it && b.querySelector('span:last-child').textContent === it.p.len + ' mm · ring ' + it.p.ring; }));
    var idC = ls5[0].getAttribute('data-id'), itC = cat.filter(function (i) { return i.id === idC; })[0];
    click(ls5[0]); await wait(200);
    check('tocar numa linha abre o Catálogo de estudo com a ficha dela', S.view === 'catalogo' && !!S.estudo && S.estudo.ficha === idC && !!q('#estudo-lista .efc') && !!itC && txt('#estudo-lista .erow h3').indexOf(itC.name) >= 0);
    var deAntes = JSON.stringify(S.estudo.de);
    click(act('estudo-voltar')); await wait(150);
    check('o Voltar do Catálogo volta para a régua com a mesma medida', S.view === 'regua' && S.regua.len === 124 && S.regua.ring === 50 && !!q('#regua-len') && q('#regua-len').value === '124');
    check('o retorno não mexe no "de" do Catálogo nem nos filtros do estudo', JSON.stringify(S.estudo.de) === deAntes && S.estudo.q === '' && !S.estudo.ficha);

    // ---- Marcador de retorno velho: sair da ficha por outro caminho ----
    var idX = act('regua-cat') && qa('#regua-perto [data-act="regua-cat"]')[0].getAttribute('data-id'), itX = cat.filter(function (i) { return i.id === idX; })[0];
    S.cigars = [{ id: 'ui-rg1', name: itX.name, origin: '', vitola: '', strength: 3, status: 'estoque', updatedAt: 1, syncedAt: 1 }];
    S.estudo = null; click(qa('#regua-perto [data-act="regua-cat"]')[0]); await wait(200);
    check('(preparo) a ficha da lista abre com o marcador de retorno', S.view === 'catalogo' && !!S.estudo.reguaVolta && S.estudo.q === itX.name);
    click(act('estudo-acervo', idX)); await wait(200);
    check('"Ver no Acervo" limpa o marcador e restaura a busca e os filtros de antes', S.view === 'home' && S.tab === 'acervo' && !S.estudo.reguaVolta && S.estudo.q === '' && !S.estudo.ficha);
    click(act('estudo-abrir')); await wait(150);
    check('reabrir o Catálogo abre limpo e o Voltar leva ao Acervo, não à régua antiga', S.view === 'catalogo' && q('#estudo-q').value === '');
    click(act('estudo-voltar')); await wait(150);
    check('o Voltar do Catálogo reaberto vai ao Acervo', S.view === 'home' && S.tab === 'acervo');
    S.regua = { len: 124, ring: 50, forma: 'parejo', de: null, real: null }; S.view = 'regua'; __t.render(); await wait(100);
    S.estudo = null; click(qa('#regua-perto [data-act="regua-cat"]')[0]); await wait(200);
    S.view = 'home'; S.tab = 'acervo'; __t.render(); await wait(100); click(act('estudo-abrir')); await wait(150);
    check('"Catálogo" aberto pelo Acervo descarta o marcador velho e restaura a busca', S.view === 'catalogo' && !S.estudo.reguaVolta && q('#estudo-q').value === '');
    click(act('estudo-voltar')); await wait(150);
    check('e o Voltar vai ao Acervo', S.view === 'home' && S.tab === 'acervo');
    S.cigars = bk.c;

    // ---- Catálogo de estudo: Ver na régua ----
    S.view = 'home'; S.tab = 'acervo'; S.acvFilter = 'todos'; S.regua = null; __t.render(); await wait(100);
    click(act('estudo-abrir')); await wait(150);
    var iA = com.filter(function (i) { return !i.fig && i.p.len >= 76 && i.p.len <= 241 && i.p.ring >= 26 && i.p.ring <= 70; })[0],
      iF = com.filter(function (i) { return i.fig && i.p.len >= 76 && i.p.len <= 241 && i.p.ring >= 26 && i.p.ring <= 70; })[0];
    S.estudo.q = iA.name; S.estudo.ficha = iA.id; __t.render(); await wait(150);
    var br = act('regua-item', iA.id);
    check('a ficha do item tem "Ver na régua" (44 px)', !!br && /Ver na régua/.test(br.textContent) && br.getBoundingClientRect().height >= 44 - 0.5);
    S.estudo.dim = null; window.scrollTo(0, 0);
    click(br); await wait(150);
    check('"Ver na régua" abre a régua com a bitola do item', S.view === 'regua' && S.regua.len === iA.p.len && S.regua.ring === iA.p.ring && S.regua.forma === 'parejo' && S.regua.real == null && !q('#regua-real'));
    click(act('regua-voltar')); await wait(150);
    check('o Voltar volta à ficha do mesmo item no Catálogo', S.view === 'catalogo' && S.estudo.ficha === iA.id && !!q('#estudo-lista .efc'));
    if (iF) {
      S.estudo.q = iF.name; S.estudo.ficha = iF.id; __t.render(); await wait(120);
      click(act('regua-item', iF.id)); await wait(150);
      check('um item figurado abre com a cabeça de Pirâmide', S.view === 'regua' && S.regua.forma === 'piramide');
      click(act('regua-voltar')); await wait(150);
    } else check('um item figurado abre com a cabeça de Pirâmide (pula: nenhum no catálogo)', true);
    // item fora dos limites (Puritos de 70 x 18)
    var iO = com.filter(function (i) { return i.p.len < 76 || i.p.len > 241 || i.p.ring < 26 || i.p.ring > 70; })[0];
    if (iO) {
      S.estudo.q = iO.name; S.estudo.ficha = iO.id; __t.render(); await wait(120);
      click(act('regua-item', iO.id)); await wait(150);
      var lim = { len: Math.min(Math.max(iO.p.len, 76), 241), ring: Math.min(Math.max(iO.p.ring, 26), 70) };
      check('fora dos limites, o valor é limitado e a nota diz a medida real', S.view === 'regua' && S.regua.len === lim.len && S.regua.ring === lim.ring && !!S.regua.real && S.regua.real.len === iO.p.len && S.regua.real.ring === iO.p.ring &&
        txt('#regua-real').indexOf(iO.p.len + ' mm') >= 0 && txt('#regua-real').indexOf('ring ' + iO.p.ring) >= 0);
      click(act('regua-passo', 'len:1')); await wait(30);
      check('mexer na medida tira a nota da medida real', !q('#regua-real') && S.regua.real == null);
      click(act('regua-voltar')); await wait(150);
    } else check('fora dos limites, o valor é limitado (pula: nenhum item fora dos limites)', true);
    click(act('estudo-voltar')); await wait(150);
    check('o Voltar do Catálogo, sem retorno da régua, vai ao Acervo', S.view === 'home' && S.tab === 'acervo');

    // ---- Acervo: ícone do tipo de charuto (charutos falsos só na memória) ----
    var nrm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
    var iCat = com.filter(function (i) { return i.p.len >= 76 && i.p.len <= 241 && i.p.ring >= 26 && i.p.ring <= 70 && !i.fig && !/robusto|churchill|toro|corona|lancero|panetela/.test(nrm(i.name)) &&
      com.filter(function (j) { return nrm(j.name) === nrm(i.name); }).length === 1 && cat.filter(function (j) { return nrm(j.name) === nrm(i.name); }).length === 1; })[0];
    var tU = Date.now();
    function fk(id, name, vit) { return { id: id, name: name, origin: '', vitola: vit, strength: 3, status: 'estoque', order: 1, updatedAt: tU, syncedAt: tU }; }
    S.cigars = [fk('ui-ac1', 'Charuto Teste Um', '124 x 50'), fk('ui-ac2', iCat ? iCat.name : 'Sem item', ''), fk('ui-ac3', 'Meu Churchill', ''), fk('ui-ac4', 'Sem pista', ''), fk('ui-ac5', 'Charuto Longo', '241 x 50')];
    S.view = 'home'; S.tab = 'acervo'; S.acvFilter = 'estoque'; S.regua = null; __t.render(); await wait(150);
    function bAcv(id) { return q('[data-act="regua-acv"][data-id="' + id + '"]'); }
    var b1 = bAcv('ui-ac1');
    check('"124 x 50": botão com o rótulo "Ver na régua: Robusto, 124 x 50"', !!b1 && b1.getAttribute('aria-label') === 'Ver na régua: Robusto, 124 x 50' && /Robusto · 124 x 50/.test(b1.textContent) && !/medida típica/.test(b1.textContent));
    var s1 = b1 && b1.querySelector('svg.rg-icone');
    check('o ícone de 124 x 50 tem 62 px de largura (200 mm = 100 px), aria-hidden', !!s1 && Math.round(s1.getBoundingClientRect().width) === 62 && s1.getAttribute('aria-hidden') === 'true');
    check('o botão do ícone tem 44 px de altura', !!b1 && b1.getBoundingClientRect().height >= 44 - 0.5);
    if (iCat) {
      var b2 = bAcv('ui-ac2');
      check('sem vitola e com o nome de um item do catálogo, usa a bitola do item', !!b2 && new RegExp(iCat.p.len + ' x ' + iCat.p.ring).test(b2.getAttribute('aria-label')) && !/medida típica/.test(b2.textContent) &&
        Math.round(b2.querySelector('svg').getBoundingClientRect().width) === Math.round(iCat.p.len * 100 / 200));
    } else check('sem vitola e com o nome de um item do catálogo, usa a bitola do item (pula: nenhum item único)', true);
    var b3 = bAcv('ui-ac3');
    check('"Meu Churchill" sem vitola e sem item mostra "medida típica" e 178 x 47', !!b3 && /medida típica/.test(b3.textContent) && b3.getAttribute('aria-label') === 'Ver na régua: Churchill, 178 x 47');
    check('"Sem pista" fica sem ícone', !bAcv('ui-ac4'));
    var b5 = bAcv('ui-ac5');
    check('"241 x 50": ícone de ~121 px sem rolagem horizontal', !!b5 && Math.round(b5.querySelector('svg').getBoundingClientRect().width) === 121 && document.documentElement.scrollWidth <= innerWidth &&
      qa('#app .card').every(function (e) { return e.scrollWidth <= e.clientWidth + 0.5; }));
    var sp1 = b1.querySelector('span'), r1s = s1.getBoundingClientRect(), r1t = sp1.getBoundingClientRect();
    check('o ícone fica empilhado sobre o texto, alinhados à esquerda', r1s.bottom <= r1t.top + 0.5 && Math.abs(r1s.left - r1t.left) <= 1);
    check('o ícone não emite id nenhum', qa('[data-act="regua-acv"] [id]').length === 0);
    var ids = qa('[data-act="regua-acv"] svg defs linearGradient').map(function (g) { return g.id; });
    check('os ícones não repetem ids de gradiente', ids.length === new Set(ids).size);
    var idsAll = qa('#app [id]').map(function (e) { return e.id; });
    check('nenhum id duplicado na tela do Acervo', idsAll.length === new Set(idsAll).size);
    window.scrollTo(0, 80); await wait(60);
    var yAcv = window.scrollY;
    click(bAcv('ui-ac3')); await wait(150);
    check('tocar no ícone abre a régua com a medida e a forma', S.view === 'regua' && S.regua.len === 178 && S.regua.ring === 47 && S.regua.forma === 'parejo' && S.regua.real == null &&
      S.regua.de && S.regua.de.tab === 'acervo' && S.regua.de.acvFilter === 'estoque');
    click(act('regua-voltar')); await wait(150);
    check('o Voltar devolve ao Acervo no mesmo filtro e na mesma rolagem', S.view === 'home' && S.tab === 'acervo' && S.acvFilter === 'estoque' && Math.abs(window.scrollY - yAcv) <= 40 && !!bAcv('ui-ac3'));
    check('o Voltar do Acervo devolve o foco ao ícone do mesmo charuto', !!bAcv('ui-ac3') && document.activeElement === bAcv('ui-ac3'));
    S.cigars = [fk('ui-ac6', 'Charuto Gigante', '260 x 50')]; S.acvFilter = 'todos'; __t.render(); await wait(100);
    click(bAcv('ui-ac6')); await wait(150);
    check('medida fora dos limites abre limitada, com a nota da medida real', S.view === 'regua' && S.regua.len === 241 && S.regua.ring === 50 && !!S.regua.real && S.regua.real.len === 260 && S.regua.real.ring === 50 && !!q('#regua-real'));
    var okReal = !!S.regua.real && txt('#regua-real').indexOf('260 mm') >= 0;
    click(act('regua-passo', 'len:1')); await wait(30);
    check('o + no limite (241) não muda a medida e mantém a nota da medida real', okReal && S.regua.len === 241 && !!S.regua.real && !!q('#regua-real') && txt('#regua-real').indexOf('260 mm') >= 0);
    click(act('regua-passo', 'ring:1')); await wait(30);
    check('um passo que muda a medida tira a nota', S.regua.ring === 51 && S.regua.real == null && !q('#regua-real'));
    click(act('regua-voltar')); await wait(120);
    S.cigars = [fk('ui-ac7', 'Pirâmide Teste', '156 x 52')]; __t.render(); await wait(100);
    click(bAcv('ui-ac7')); await wait(120);
    check('figurado abre com a cabeça de Pirâmide', S.regua.forma === 'piramide');
    click(act('regua-voltar')); await wait(120);
    S.cigars = bk.c;

    // ---- Cartão do Acervo com foto da anilha e nota (só na memória), o pior caso de largura ----
    var PH = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    __t.photoURL['ui-ph1'] = PH;
    S.cigars = [fk('ui-ac8', 'Double Corona Extraordinariamente Longa Reserva', '194 x 49'), fk('ui-ac9', 'Churchill', '241 x 50')];
    S.sessions = [{ id: 'ui-s8', cigarId: 'ui-ac8', cigarName: 'x', status: 'concluida', createdAt: tU, endedAt: tU, rating: 8.5, bandId: 'ui-ph1', thirds: [], updatedAt: tU, syncedAt: tU },
      { id: 'ui-s9', cigarId: 'ui-ac9', cigarName: 'x', status: 'concluida', createdAt: tU, endedAt: tU, rating: 9, bandId: 'ui-ph1', thirds: [], updatedAt: tU, syncedAt: tU }];
    S.view = 'home'; S.tab = 'acervo'; S.acvFilter = 'todos'; __t.render(); await wait(200);
    ['ui-ac8', 'ui-ac9'].forEach(function (id) {
      var bb = bAcv(id), cd = bb && bb.closest('.card'), spn = bb && bb.querySelector('span'), sv = bb && bb.querySelector('svg');
      check('cartão ' + id + ' com foto e nota: a foto e a nota estão no cartão', !!cd && !!cd.querySelector('img.band') && !!cd.querySelector('.score'));
      check('cartão ' + id + ': sem rolagem horizontal no cartão e na página', !!cd && cd.scrollWidth <= cd.clientWidth + 0.5 && document.documentElement.scrollWidth <= innerWidth);
      var quebrou = false;
      if (spn) {
        var tn = spn.firstChild, ws = (tn ? tn.textContent : '').split(/(\s+)/), pos = 0;
        ws.forEach(function (w) { if (w.trim()) { var rg = document.createRange(); rg.setStart(tn, pos); rg.setEnd(tn, pos + w.length); var tops = {}; Array.prototype.forEach.call(rg.getClientRects(), function (r) { tops[Math.round(r.top)] = 1; }); if (Object.keys(tops).length > 1) quebrou = true; } pos += w.length; });
      }
      check('cartão ' + id + ': nenhuma palavra do texto do ícone é quebrada', !!spn && !quebrou);
      check('cartão ' + id + ': o ícone e o texto cabem no cartão', !!sv && !!cd && sv.getBoundingClientRect().right <= cd.getBoundingClientRect().right + 0.5 && spn.getBoundingClientRect().right <= cd.getBoundingClientRect().right + 0.5);
    });
    delete __t.photoURL['ui-ph1']; S.cigars = bk.c; S.sessions = bk.ss;

    // ---- render() no meio do uso ----
    S.regua = null; S.view = 'home'; S.tab = 'aprender'; __t.render(); await wait(100);
    var l3 = q('details[data-lesson="vitolas"]'); l3.open = true; await wait(80);
    click(l3.querySelector('[data-act="regua-abrir"]')); await wait(150);
    var rg = q('#regua-ring'); rg.focus(); digita(rg, '56'); await wait(40);
    __t.rerender(); await wait(120);
    check('render() com #regua-ring focado em 56 mantém o valor e o foco', S.view === 'regua' && S.regua.ring === 56 && q('#regua-ring').value === '56' && document.activeElement === q('#regua-ring') && /ring 56/.test(txt('#regua-leit')));
    check('depois do rerender() o rótulo do ring segue (56 · 22,2 ou 22,3 mm) e o aria-valuetext também', /^56 · 22,[23] mm$/.test(txt('#regua-ring-t')) && q('#regua-ring').getAttribute('aria-valuetext') === 'ring 56');
    check('depois do rerender() o rótulo do comprimento segue (178 mm) e o aria-valuetext também', /^\d+ mm · /.test(txt('#regua-len-t')) && q('#regua-len').getAttribute('aria-valuetext') === S.regua.len + ' milímetros');
    var ln = q('#regua-len'); ln.focus(); digita(ln, '170'); __t.render(); await wait(60);
    check('render() com #regua-len focado em 170 mantém o valor e o foco', q('#regua-len').value === '170' && document.activeElement === q('#regua-len') && S.regua.len === 170);
    check('e o rótulo do comprimento mostra 170 mm depois do render()', /^170 mm · 6 3\/4"$/.test(txt('#regua-len-t')) && q('#regua-len').getAttribute('aria-valuetext') === '170 milímetros');
    var passo = act('regua-passo', 'ring:1'); passo.focus(); __t.render(); await wait(60);
    check('render() com um botão de passo focado devolve o foco ao mesmo botão', document.activeElement && document.activeElement.getAttribute('data-act') === 'regua-passo' && document.activeElement.getAttribute('data-id') === 'ring:1');
    // Um render() em segundo plano (sincronização, volta da rede) devolve a rolagem da fileira do quadro e o foco ao botão de forma certo:
    // o chip dos controles e o botão de Formatos do quadro têm o mesmo data-act e data-v.
    var fl0 = q('#regua-vitolas');
    if (fl0 && fl0.scrollWidth > fl0.clientWidth + 1) {
      fl0.scrollLeft = Math.round((fl0.scrollWidth - fl0.clientWidth) / 2); fl0.dispatchEvent(new Event('scroll')); await wait(60);
      var slMeio = fl0.scrollLeft;
      __t.render(); await wait(60);
      var fl1 = q('#regua-vitolas');
      check('render() com a fileira do quadro rolada até o meio devolve a rolagem (' + slMeio + ' px) e a dica', fl1 !== fl0 && slMeio > 0 && Math.abs(fl1.scrollLeft - slMeio) <= 1 && q('#regua-dica').hidden === false);
      fl1.scrollLeft = fl1.scrollWidth; fl1.dispatchEvent(new Event('scroll')); await wait(60);
      __t.render(); await wait(60);
      var fl2 = q('#regua-vitolas');
      check('render() com a fileira no fim mantém o fim e refaz a dica, escondida', fl2 !== fl1 && fl2.scrollLeft + fl2.clientWidth >= fl2.scrollWidth - 1 && q('#regua-dica').hidden === true);
      fl2.focus(); __t.render(); await wait(60);
      check('render() com o foco na fileira devolve o foco a ela', q('#regua-vitolas') !== fl2 && document.activeElement === q('#regua-vitolas'));
      q('#regua-vitolas').scrollLeft = 0; q('#regua-vitolas').dispatchEvent(new Event('scroll')); await wait(30);
    } else check('render() devolve a rolagem da fileira (pula: a fileira cabe no painel a ' + innerWidth + ' px)', true);
    var fmQ = q('#regua-formas [data-act="regua-forma"][data-v="belicoso"]'); fmQ.focus(); __t.render(); await wait(60);
    var fa = document.activeElement;
    check('render() com o foco num botão de Formatos do quadro devolve o foco a ele, e não ao chip dos controles', !!fa && fa !== fmQ && fa.getAttribute('data-v') === 'belicoso' && !!fa.closest('#regua-formas'));
    var chQ = q('.rg-chips [data-act="regua-forma"][data-v="perfecto"]'); chQ.focus(); __t.render(); await wait(60);
    fa = document.activeElement;
    check('render() com o foco num chip de forma dos controles devolve o foco ao chip, e não ao quadro', !!fa && fa !== chQ && fa.getAttribute('data-v') === 'perfecto' && !!fa.closest('.rg-chips'));

    // ---- Tamanhos e largura ----
    var bs = qa('#app button');
    check('todos os botões e chips têm pelo menos 44 px de altura', bs.length > 20 && bs.every(function (b) { return b.getBoundingClientRect().height >= 44 - 0.5; }));
    check('os controles deslizantes têm 44 px', q('#regua-len').getBoundingClientRect().height >= 44 - 0.5 && q('#regua-ring').getBoundingClientRect().height >= 44 - 0.5);
    check('sem rolagem horizontal a ' + innerWidth + ' px', document.documentElement.scrollWidth <= innerWidth && qa('#app svg, #app .rg-panel').filter(function (e) { return !e.closest('#regua-vitolas'); }).every(function (e) { return e.getBoundingClientRect().right <= innerWidth + 0.5; }));
    check('nada em SVG sai da largura do mapa e da silhueta', qa('#regua-sil svg, #regua-mapa svg, #regua-corte svg').every(function (s) { var r = s.getBoundingClientRect(); return r.width > 200 && r.right <= innerWidth + 0.5; }));
    ['#regua-sil', '#regua-corte', '#regua-mapa'].forEach(function (id) { var sv0 = q(id + ' svg'), vb = sv0.viewBox.baseVal, fora = qa(id + ' svg text').filter(function (t) { var b = t.getBBox(); return b.x < -0.01 || b.y < -0.01 || b.x + b.width > vb.width + 0.01 || b.y + b.height > vb.height + 0.01; }).map(function (t) { return t.textContent; });
      check('nenhum texto de ' + id + ' é cortado pelo quadro do SVG' + (fora.length ? ' (' + fora.join(', ') + ')' : ''), fora.length === 0); });
    ['#regua-sil', '#regua-corte', '#regua-mapa'].forEach(function (id) { var sv = q(id + ' svg'), ts = qa(id + ' svg text'), a = sv.getScreenCTM().a;
      var menor = Math.min.apply(null, ts.map(function (t) { return parseFloat(getComputedStyle(t).fontSize) * a; }));
      check('rótulos de ' + id + ' com pelo menos 10 px reais (fonte x escala do SVG; menor: ' + menor.toFixed(2) + ')', ts.length > 3 && menor >= 10); });
  } catch (e) {
    check('sem exceção no teste: ' + e.message, false);
  } finally {
    if (S.estudo) S.estudo.dim = null;
    S.cigars = bk.c; S.sessions = bk.ss; if (__t.photoURL) delete __t.photoURL['ui-ph1']; S.estudo = bk.estudo; S.regua = bk.regua; S.contaSec = bk.cs; S.tab = bk.tab; S.view = bk.view; S.acvFilter = bk.acv;
    if (bk.lic === null) localStorage.removeItem('diario-licoes'); else localStorage.setItem('diario-licoes', bk.lic);
    __t.render(); await wait(80);
    var fl = document.getElementById('estudo-folha'), ap = document.getElementById('app');
    if (fl) fl.innerHTML = ''; if (ap) ap.inert = false; document.body.style.overflow = '';
    window.scrollTo(0, bk.y);
  }
  var falhas = R.filter(function (s) { return s.indexOf('FAIL') === 0; }).length;
  return { ok: falhas === 0, falhas: falhas, resultados: R };
})();
