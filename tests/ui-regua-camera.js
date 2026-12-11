/* Verificações de interface do gabarito pela câmera da Régua de bitola (2.26.0). Rodam no navegador com o app aberto:
   eval(await (await fetch('/tests/ui-regua-camera.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. A câmera é falsa: um canvas de 1080 x 1920 (captureStream) com um cartão de 856 px (10 px/mm) e um
   charuto; getUserMedia e enumerateDevices são trocados e devolvidos no fim. Não grava nada (state.tab, state.view e state.regua voltam). */
(async function () {
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function act(a, id) { return q('[data-act="' + a + '"]' + (id != null ? '[data-id="' + id + '"]' : '')); }
  function click(el) { if (el) el.click(); }
  function alto44(b) { var r = b && b.getBoundingClientRect(); return !!r && r.height >= 43.5 && r.width >= 43.5; }
  function txt(s) { var e = q(s); return e ? e.textContent : ''; }
  var S = window.__t && __t.state;
  check('estado e ganchos expostos', !!S && !!__t.reguaCamStream && !!__t.reguaCamPara && !!__t.reguaCamDesenha);
  if (!S || !__t.reguaCamStream) return { ok: false, falhas: 1, resultados: R };
  var md = navigator.mediaDevices, bk = { tab: S.tab, view: S.view, regua: S.regua, y: window.scrollY,
    gum: md && md.getUserMedia, enu: md && md.enumerateDevices, md: navigator.mediaDevices };
  var cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
  function pinta() { var x = cv.getContext('2d'); x.fillStyle = '#444'; x.fillRect(0, 0, cv.width, cv.height);
    x.fillStyle = '#ddd'; x.fillRect(112, 1100, 856, 539.8); x.fillStyle = '#7a4a2a'; x.fillRect(100, 600, 900, 213); }
  pinta(); var tim = setInterval(pinta, 100), chamadas = [];
  function gumFalso(c) { chamadas.push(c); return Promise.resolve(cv.captureStream(10)); }
  function enuFalso() { return Promise.resolve([{ kind: 'videoinput', deviceId: 'a', label: 'camera2 0, facing back' },
    { kind: 'videoinput', deviceId: 'b', label: 'camera2 2, facing back' }, { kind: 'audioinput', deviceId: 'm', label: 'mic' }]); }
  md.getUserMedia = gumFalso; md.enumerateDevices = enuFalso;
  async function abre() { click(act('regua-cam', 'abrir')); await wait(150);
    for (var i = 0; i < 20 && cam() && !cam().vw && !cam().erro; i++) await wait(100); await wait(50); }
  function cam() { return S.regua && S.regua.cam; }
  try {
    S.regua = null; S.view = 'home'; S.tab = 'aprender'; __t.render(); await wait(100);
    click(act('regua-abrir', 'inicio')); await wait(150);
    S.regua.ring = 50; S.regua.len = 124; __t.rerender(); await wait(60);
    await abre();
    var L = q('#regua-cam');
    check('abrir: camada visível, #app inerte, passo comprimento', !!L && !L.hidden && L.innerHTML.length > 0 && document.getElementById('app').inert === true && cam() && cam().passo === 'len');
    check('abrir: getUserMedia pediu a câmera traseira', !!chamadas[0] && chamadas[0].video && chamadas[0].video.facingMode === 'environment' && chamadas[0].video.zoom === true);
    check('abrir: troca para a traseira principal (camera2 0)', chamadas.some(function (c) { return c.video && c.video.deviceId && c.video.deviceId.exact === 'a'; }));
    check('o vídeo tem as medidas do quadro', cam().vw === 1080 && cam().vh === 1920);
    check('Fechar tem 44 px', alto44(act('regua-cam', 'fechar')));
    check('sem número antes de mexer no cartão (aviso em texto comum)', !/\d+ mm/.test(txt('#regua-cam-leit')) && /cartão/.test(txt('#regua-cam-leit')) && q('#regua-cam-leit').classList.contains('dica'));
    if (window.innerWidth <= 400 && window.innerHeight >= 740) check('celular de 740 px de altura: a camada cabe sem rolar', L.scrollHeight <= L.clientHeight + 1);
    click(act('regua-cam', 'cartao+')); await wait(40);
    check('cartão+ marca o cartão como ajustado e a leitura mostra mm', cam().mexeu === true && /\d+ mm/.test(txt('#regua-cam-leit')) && !q('#regua-cam-leit').classList.contains('dica'));
    var c = cam(), p0 = __t.reguaCamPara(c.cartao.x, c.cartao.y), rc = q('[data-cam-drag="cartao"]').getBoundingClientRect();
    check('o canto do cartão na tela casa com a conversão do vídeo', Math.abs(p0.left - rc.left) <= 1 && Math.abs(p0.top - rc.top) <= 1);
    click(act('regua-cam', 'congelar')); await wait(60);
    var cn = q('#regua-cam-canvas');
    check('Congelar: aparece o quadro parado na resolução do vídeo', cam().ao === false && !!cn && !cn.hidden && cn.width === 1080 && q('#regua-cam-video').hidden);
    click(act('regua-cam', 'ampliar')); await wait(60);
    c = cam(); p0 = __t.reguaCamPara(c.cartao.x, c.cartao.y); rc = q('[data-cam-drag="cartao"]').getBoundingClientRect();
    check('Ampliar 2×: o cartão continua sobre o mesmo ponto do quadro', c.amp === 2 && Math.abs(p0.left - rc.left) <= 1.5 && Math.abs(p0.top - rc.top) <= 1.5);
    click(act('regua-cam', 'congelar')); await wait(60);
    check('Voltar ao vivo: vídeo de volta e ampliação desfeita', cam().ao === true && !q('#regua-cam-video').hidden && cam().amp === 1);
    click(act('regua-cam', 'ampliar')); await wait(60);
    check('Ampliar ao vivo congela e amplia 2×', cam().ao === false && cam().amp === 2 && !q('#regua-cam-canvas').hidden);
    click(act('regua-cam', 'congelar')); await wait(60);
    q('#regua-cam-leit').textContent = 'X'; var evo = new Event('deviceorientation'); evo.beta = 1; evo.gamma = -1; window.dispatchEvent(evo); await wait(60);
    check('nível: só o indicador muda, sem redesenhar a leitura', !q('#regua-cam-nivel').hidden && q('#regua-cam-nivel').classList.contains('ok') && txt('#regua-cam-leit') === 'X');
    __t.reguaCamDesenha();
    c = cam(); c.cartao.w = 428; c.barra.x1 = 100; c.barra.x2 = 100 + 776.71; __t.reguaCamDesenha(); await wait(30);
    check('cartão de 428 px e barra de 776,71 px com ring 50 na régua: 150 mm', /150 mm/.test(txt('#regua-cam-leit')));
    click(act('regua-cam', 'len+')); await wait(30);
    check('len+ soma 1 mm', /151 mm/.test(txt('#regua-cam-leit')));
    click(act('regua-cam', 'len-')); await wait(30);
    click(act('regua-cam', 'proximo')); await wait(200);
    check('Próximo: passo do ring, cartão a ajustar de novo, aviso falado', cam().passo === 'ring' && cam().mexeu === false && /ring/i.test(txt('#regua-cam-aviso')));
    check('a medida do comprimento ficou guardada', !!cam().lenMed);
    click(act('regua-cam', 'cartao+')); await wait(30);
    c = cam(); c.cartao.w = 856; c.linhas.gap = 213.09; __t.reguaCamDesenha(); await wait(30);
    check('linhas de 213 px com cartão de 856: Ring 50', /Ring 50\b/.test(txt('#regua-cam-leit')));
    var gap0 = cam().linhas.gap; click(act('regua-cam', 'ring+')); await wait(30);
    check('ring+ abre as linhas e a leitura diz Ring 51', cam().linhas.gap > gap0 && /Ring 51\b/.test(txt('#regua-cam-leit')));
    check('todos os botões da camada têm 44 px', qa('#regua-cam button').every(alto44));
    check('sem rolagem horizontal na camada', L.scrollWidth <= L.clientWidth + 1 && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    var st = __t.reguaCamStream();
    __t.rerender(); await wait(60);
    check('render() em segundo plano: a camada e o stream continuam', qa('#regua-cam').length === 1 && q('#regua-cam').innerHTML.length > 0 && __t.reguaCamStream() === st && !!cam());
    click(act('regua-cam', 'usar')); await wait(120);
    check('Usar na régua: 150 mm e ring 51 na régua', S.regua.len === 150 && S.regua.ring === 51);
    check('Usar na régua: nota "Medida pela câmera … (estimativa)"', /Medida pela câmera/.test(txt('#regua-fonte')) && /estimativa/.test(txt('#regua-fonte')) && !q('#regua-fonte').hidden);
    check('Usar na régua: camada fechada, câmera desligada e foco no botão', !cam() && q('#regua-cam').hidden && st.getTracks().every(function (t) { return t.readyState === 'ended'; }) &&
      document.activeElement === act('regua-cam', 'abrir') && document.getElementById('app').inert === false);

    S.regua.len = 140; S.regua.ring = 48; __t.rerender(); await wait(40);
    await abre(); click(act('regua-cam', 'pular')); await wait(150);
    click(act('regua-cam', 'cartao+')); await wait(30);
    c = cam(); c.cartao.w = 856; c.linhas.gap = 213.09; __t.reguaCamDesenha(); click(act('regua-cam', 'usar')); await wait(120);
    check('Pular o comprimento: só o ring muda', S.regua.len === 140 && S.regua.ring === 50);
    check('Pular: a nota fala só do ring medido', /Ring medido pela câmera: 50/.test(txt('#regua-fonte')) && !/140/.test(txt('#regua-fonte')));

    S.regua.len = 124; S.regua.ring = 44; __t.rerender(); await wait(40);
    await abre(); click(act('regua-cam', 'cartao+')); await wait(30);
    c = cam(); c.cartao.w = 428; c.barra.x1 = 100; c.barra.x2 = 100 + 776.71; __t.reguaCamDesenha();
    click(act('regua-cam', 'proximo')); await wait(150); click(act('regua-cam', 'cartao+')); await wait(30);
    c = cam(); c.cartao.w = 856; c.linhas.gap = 213.09; __t.reguaCamDesenha();
    click(act('regua-cam', 'voltar')); await wait(150);
    check('Voltar ao comprimento: mostra o comprimento já medido', cam().passo === 'len' && /Comprimento medido: 150 mm/.test(txt('#regua-cam-leit')));
    click(act('regua-cam', 'proximo')); await wait(150);
    check('de volta ao ring: o ring medido continua guardado', /Ring medido: 50/.test(txt('#regua-cam-leit')));
    click(act('regua-cam', 'usar')); await wait(120);
    check('Voltar e Próximo sem medir de novo: a régua leva 150 mm e ring 50', S.regua.len === 150 && S.regua.ring === 50);

    await abre(); st = __t.reguaCamStream();
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return 'hidden'; } });
    document.dispatchEvent(new Event('visibilitychange')); await wait(40);
    delete document.visibilityState;
    check('página oculta: câmera desligada e camada fechada', !cam() && st.getTracks().every(function (t) { return t.readyState === 'ended'; }));

    await abre(); st = __t.reguaCamStream(); S.view = 'home'; S.tab = 'aprender'; __t.render(); await wait(60);
    check('sair da Régua com a camada aberta: câmera desligada', st.getTracks().every(function (t) { return t.readyState === 'ended'; }) && q('#regua-cam').hidden);
    click(act('regua-abrir', 'inicio')); await wait(150);

    await abre(); cam().mexeu = true; cv.width = 1920; cv.height = 1080; pinta(); await wait(700);
    check('vídeo mudou de proporção: gabarito volta ao padrão', cam().vw === 1920 && cam().vh === 1080 && cam().mexeu === false);
    click(act('regua-cam', 'proximo')); await wait(150); var kk = cam().cartao;
    check('paisagem: o cartão do passo do ring cabe no quadro', kk.y >= 0 && kk.y + kk.w * 53.98 / 85.6 <= cam().vh && kk.x >= 0 && kk.x + kk.w <= cam().vw);
    click(act('regua-cam', 'fechar')); await wait(60); cv.width = 1080; cv.height = 1920;

    var emitidos = [], vivos = function () { return emitidos.filter(function (st) { return st.getTracks().some(function (t) { return t.readyState === 'live'; }); }).length; };
    md.getUserMedia = function (cn) { chamadas.push(cn); if (vivos()) { var e = new Error('ocupada'); e.name = 'NotReadableError'; return Promise.reject(e); }
      var st2 = cv.captureStream(10); emitidos.push(st2); return Promise.resolve(st2); };
    await abre(); await wait(400);
    check('Android que não abre duas câmeras: troca para a principal sem erro', !cam().erro && cam().lente === 'a' && vivos() === 1);
    click(act('regua-cam', 'lente')); await wait(600);
    check('Trocar lente: a outra traseira, sem erro e com uma câmera só', !cam().erro && cam().lente === 'b' && vivos() === 1);
    var gumOk = md.getUserMedia; md.getUserMedia = function (cn) { if (cn.video.deviceId) { chamadas.push(cn); var e = new Error('x'); e.name = 'OverconstrainedError'; return Promise.reject(e); } return gumOk(cn); };
    click(act('regua-cam', 'lente')); await wait(600);
    check('troca que falha: volta à traseira padrão, sem erro', !cam().erro && vivos() === 1 && !!chamadas[chamadas.length - 1].video.facingMode);
    click(act('regua-cam', 'fechar')); await wait(40);
    check('fechar: nenhuma câmera ligada', vivos() === 0);

    md.getUserMedia = function () { var e = new Error('negado'); e.name = 'NotAllowedError'; return Promise.reject(e); };
    await abre();
    check('permissão negada: mensagem, sem número, Fechar funciona', /permissão/.test(txt('#regua-cam')) && !/\d+ mm/.test(txt('#regua-cam')) && (click(act('regua-cam', 'fechar')), !cam()));
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, get: function () { return undefined; } });
    await abre();
    check('sem câmera no navegador: mensagem', /Sem câmera/.test(txt('#regua-cam')));
    click(act('regua-cam', 'fechar')); await wait(40);
  } catch (e) {
    check('sem erro: ' + (e && e.message), false);
  } finally {
    clearInterval(tim);
    try { delete navigator.mediaDevices; } catch (e) {}
    if (navigator.mediaDevices !== bk.md) Object.defineProperty(navigator, 'mediaDevices', { configurable: true, get: function () { return bk.md; } });
    if (bk.md) { bk.md.getUserMedia = bk.gum; bk.md.enumerateDevices = bk.enu; delete bk.md.getUserMedia; delete bk.md.enumerateDevices; }
    try { delete document.visibilityState; } catch (e) {}
    var fx = act('regua-cam', 'fechar'); if (fx) fx.click();
    S.tab = bk.tab; S.view = bk.view; S.regua = bk.regua; __t.render(); window.scrollTo(0, bk.y);
  }
  var f = R.filter(function (r) { return r.indexOf('FAIL') === 0; }).length;
  return { ok: f === 0, falhas: f, resultados: R };
})();
