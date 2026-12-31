/* Verificações do aviso de atualização (2.42.1), rodadas no navegador com o app aberto.
   Uso: eval(await (await fetch('/tests/ui-novidades.js?' + Date.now())).text())
   Não grava nada no banco local: troca charutos e sessões só na memória e devolve a marca do aviso no fim. */
(async function () {
  var R = [], S = __t.state, up = Date.now(), K = 'diario-novidades';
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function check(n, c) { R.push((c ? 'ok   ' : 'FAIL ') + n); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function antes(a, b) { var x = q(a), y = q(b); return !!x && !!y && !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING); }
  var T = function () { return { notes: [], intensity: 0, text: '' }; };
  var VIVA = { id: 'ui-nov', cigarName: 'Charuto de teste', status: 'aberta', visibility: 'private', createdAt: new Date(up).toISOString(), thirds: [T(), T(), T()],
    timer: { acc: 0, running: false }, updatedAt: up, syncedAt: up };
  var bk = { c: S.cigars, s: S.sessions, tab: S.tab, view: S.view, ls: localStorage.getItem(K), vista: __t.novidades() };
  // Chaves do app fora do caminho, para imitar um aparelho novo; voltam no finally.
  var guardadas = {};
  try {
    S.sessions = []; S.cigars = []; S.tab = 'inicio'; S.view = 'home';
    __t.novidades(null); __t.render(); await wait(60);
    var c = q('#novidades'), v = (q('.appfoot').textContent.match(/\d+\.\d+\.\d+/) || [])[0];
    check('quem ainda não viu encontra o cartão no topo da Hoje, antes do herói', !!c && antes('#novidades', '.heroi'));
    check('o cartão tem título, de 1 a 4 linhas por versão e um botão só', !!c && /^Novidades da versão \d/.test(c.querySelector('h2').textContent) &&
      qa('#novidades ul').every(function (u) { return u.children.length >= 1 && u.children.length <= 4; }) && qa('#novidades button').length === 1);
    check('sem rolagem horizontal a ' + innerWidth + ' px', document.documentElement.scrollWidth <= innerWidth);
    var ok = q('#novidades [data-act="nov-ok"]');
    check('"Entendi" tem pelo menos 44 px', ok.getBoundingClientRect().height >= 43.5);
    check('"Entendi" aparece sem rolar a ' + innerWidth + ' x ' + innerHeight, ok.getBoundingClientRect().bottom <= q('nav.barra').getBoundingClientRect().top);
    S.tab = 'cesta'; __t.render(); await wait(40);
    check('fora da Hoje o cartão não aparece', !q('#novidades'));
    S.tab = 'inicio'; __t.render(); await wait(40);
    check('sem tocar em "Entendi", ele continua lá na volta', !!q('#novidades'));

    S.sessions = [VIVA]; __t.render(); await wait(60);
    check('com sessão aberta, o cartão fica abaixo dela', antes('.heroi.ativa', '#novidades'));
    S.sessions = []; __t.render(); await wait(40);

    q('#novidades [data-act="nov-ok"]').click(); await wait(60);
    check('"Entendi" fecha o cartão, grava a versão vista e mantém o foco na página', !q('#novidades') && localStorage.getItem(K) === v && document.activeElement !== document.body);
    __t.render(); await wait(40);
    check('depois de "Entendi", ele não volta', !q('#novidades'));

    S.tab = 'cesta'; __t.render(); await wait(40);
    var rod = q('.appfoot [data-act="nov-ver"]');
    check('a versão no rodapé é um botão de 44 px', !!rod && rod.getBoundingClientRect().height >= 43.5);
    rod.click(); await wait(80);
    check('tocar na versão abre a Hoje com as novidades, no topo e com o foco nelas', S.tab === 'inicio' && !!q('#novidades') && document.activeElement === q('#novidades') && q('#novidades').getBoundingClientRect().top >= 0);
    q('#novidades [data-act="nov-ok"]').click(); await wait(40);
    check('e "Entendi" fecha de novo', !q('#novidades'));

    Object.keys(localStorage).forEach(function (k) { if (/^(diario|clube)-/.test(k)) { guardadas[k] = localStorage.getItem(k); localStorage.removeItem(k); } });
    __t.novidades(null); __t.novidadesEntrada(); __t.render(); await wait(40);
    check('aparelho novo, sem nada do app: nenhum aviso, e a versão fica como vista', !q('#novidades') && localStorage.getItem(K) === v);
    localStorage.removeItem(K); localStorage.setItem('diario-tema', 'claro');
    __t.novidades(null); __t.novidadesEntrada(); __t.render(); await wait(40);
    check('aparelho que já usava o app: o aviso aparece', !!q('#novidades') && localStorage.getItem(K) === null);
    localStorage.removeItem('diario-tema'); S.cigars = [{ id: 'ui-n', name: 'Teste', status: 'estoque', updatedAt: up, syncedAt: up }];
    __t.novidades(null); __t.novidadesEntrada(); __t.render(); await wait(40);
    check('com charuto no Acervo e sem nenhuma chave, o aviso também aparece', !!q('#novidades'));
  } catch (e) { check('sem exceção no teste: ' + e.message, false); }
  finally {
    localStorage.removeItem('diario-tema');
    Object.keys(guardadas).forEach(function (k) { localStorage.setItem(k, guardadas[k]); });
    if (bk.ls == null) localStorage.removeItem(K); else localStorage.setItem(K, bk.ls);
    __t.novidades(bk.vista); S.cigars = bk.c; S.sessions = bk.s; S.tab = bk.tab; S.view = bk.view; __t.render(); await wait(40);
  }
  var falhas = R.filter(function (s) { return s.indexOf('FAIL') === 0; }).length;
  return { ok: falhas === 0, falhas: falhas, resultados: R };
})();
