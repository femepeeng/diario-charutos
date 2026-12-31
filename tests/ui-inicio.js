/* Verificações de interface da nova Início (2.13.0), rodadas no navegador com o app aberto.
   Uso no console (ou javascript_tool): eval(await (await fetch('/tests/ui-inicio.js?' + Date.now())).text())
   Devolve {ok, falhas, resultados}. Não grava nada: troca charutos e sessões só na memória (syncedAt = updatedAt)
   e os gravadores da sessão e do charuto por falsos (__t.setSessionSaver, __t.setCigarSaver). Tira o login do clube só na memória (cloud.user) e,
   nas verificações do Clube, usa um cliente Supabase falso e um clubApi falso, sem rede. No fim, restaura tudo. */
(async function () {
  var R = [], wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function check(nome, cond) { R.push((cond ? 'ok   ' : 'FAIL ') + nome); }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function click(el) { if (el) el.click(); }
  function tecla(el, k) { (el || document).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }
  function digitar(el, v) { if (!el) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
  function alto(el, min) { return !!el && el.getBoundingClientRect().height >= (min || 44) - 0.5; }
  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function folha() { return q('#inicio-folha [role="dialog"]'); }
  function linhas() { return qa('#inicio-folha [data-act="inicio-escolher"]').map(function (b) { return b.getAttribute('data-id'); }); }
  function topo(s) { var el = q(s); return el ? Math.round(el.getBoundingClientRect().top + scrollY) : -1; }
  function depois(a, b) { var x = q(a), y = q(b); return !!x && !!y && !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING); }
  // Cliente Supabase falso (o mesmo do ui-clube): qualquer cadeia de métodos termina em erro, sem rede.
  function fakeSb() {
    var res = { data: null, error: { message: 'cliente falso: chamada não esperada no teste' } }, px;
    px = new Proxy(function () {}, { get: function (t, p) {
      if (p === 'then') return function (ok, ko) { return Promise.resolve(res).then(ok, ko); };
      return function () { return px; };
    }, apply: function () { return px; } });
    return px;
  }
  // clubApi falso: devolve o mesmo "me" do teste; conversa e avisos vêm de opt (com atraso opcional, em ms). Registra as chamadas.
  function fakeApi(me, opt) {
    opt = opt || {};
    var calls = [], ok = function (d) { return Promise.resolve({ data: d, error: null }); };
    var tarde = function (d) { return new Promise(function (r) { setTimeout(function () { r({ data: JSON.parse(JSON.stringify(d)), error: null }); }, opt.atraso || 0); }); };
    function rec(n) { calls.push(n); }
    return { calls: calls, opt: opt,
      me: function () { rec('me'); return ok(JSON.parse(JSON.stringify(me()))); },
      thread: function () { rec('thread'); return tarde(opt.thread || []); }, avisos: function () { rec('avisos'); return tarde(opt.avisos || []); },
      members: function () { rec('members'); return ok([]); }, invites: function () { rec('invites'); return ok([]); },
      markRead: function () { rec('markRead'); return ok(null); }, markAvisosRead: function () { rec('markAvisosRead'); return ok(null); },
      // Fumando agora (2.18.0): lista, brindes e comentários vêm de opt; offline rejeita como sem internet; liveErr imita a fase 3 ausente.
      live: function () { rec('live'); if (opt.offline) return Promise.reject(new Error('Failed to fetch'));
        return opt.liveErr ? Promise.resolve({ data: null, error: opt.liveErr }) : ok(JSON.parse(JSON.stringify(opt.vivos || []))); },
      reacoes: function (uids) { rec('reacoes'); return ok((opt.reacoes || []).filter(function (x) { return uids.indexOf(x.session_uid) >= 0; })); },
      comentarios: function (uids) { rec('comentarios'); return ok((opt.comentarios || []).filter(function (x) { return uids.indexOf(x.session_uid) >= 0; })); },
      comentar: function (uid, body) { rec('comentar'); (opt.comentados = opt.comentados || []).push([uid, body]); return ok(null); },
      brindar: function (uid, on) { rec('brindar'); (opt.brindados = opt.brindados || []).push([uid, on]); return ok(null); },
      sessaoUid: function () { rec('sessaoUid'); return ok(opt.uid ? { uid: opt.uid } : null); } };
  }

  var S = __t.state, C = __t.cloud, up = Date.now(), nGrav = 0, gravAntes = null, cigAntes = null, novos = [], apiAntes = null, visDef = false, onDef = false;
  var lsPerfil = localStorage.getItem('clube-profile');
  var bk = { c: S.cigars, s: S.sessions, tab: S.tab, view: S.view, step: S.step, missao: S.proximaMissao, sec: S.contaSec, visto: S.msgVisto, acv: S.acvFilter, regua: S.regua };
  var bkC = { sb: C.sb, user: C.user, profile: C.profile, checked: C.profileChecked, me: C.me, missing: C.clubMissing, feed: C.feed, likes: C.likes,
    comments: C.comments, feedAt: C.feedAt, membros: C.membros, configured: C.configured, authMode: C.authMode, mismatch: C.ownerMismatch, club: C.club, feedError: C.feedError,
    liveMissing: C.liveMissing, vivos: C.vivos, vivosBrindes: C.vivosBrindes, vivosAt: C.vivosAt, meuVivo: C.meuVivo, tent: C.aoVivoTent };
  var lsVivo = localStorage.getItem('diario-aovivo');
  var CIG = [
    { id: 'ui-a', name: 'Partagás Serie D Nº 4', status: 'estoque', order: 2, origin: 'Cuba', strength: 4, vitola: '124 x 50', updatedAt: up, syncedAt: up },
    { id: 'ui-b', name: 'Bolívar Royal Corona', status: 'cesta', order: 1, origin: 'Cuba', strength: 4, updatedAt: up, syncedAt: up },
    { id: 'ui-c', name: 'Oliva Serie V Melanio', status: 'estoque', order: 3, origin: 'Nicarágua', strength: 4, updatedAt: up, syncedAt: up }];
  var hoje = new Date(), tresDias = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 3, 20, 0).toISOString();
  var TERCOS = function () { return [{ notes: [], intensity: 0, text: '' }, { notes: [], intensity: 0, text: '' }, { notes: [], intensity: 0, text: '' }]; };
  var FEITA = { id: 'ui-feita', cigarId: 'ui-c', cigarName: 'Oliva Serie V Melanio', status: 'concluida', visibility: 'private', rating: 7.5,
    createdAt: tresDias, endedAt: tresDias, thirds: [], timer: { acc: 0, running: false }, updatedAt: up, syncedAt: up };
  var VIVA = { id: 'ui-viva', cigarId: 'ui-a', cigarName: 'Partagás Serie D Nº 4', status: 'aberta', visibility: 'private', moment: 'Entardecer',
    createdAt: new Date(up - 65000).toISOString(), thirds: TERCOS(), timer: { acc: 0, running: true, resumedAt: up - 65000 }, updatedAt: up, syncedAt: up };
  var iso = function (min) { return new Date(up - min * 60000).toISOString(); };
  var FEED = [
    { uid: 'ui-p1', owner_id: 'UI-ANA', cigar_name: 'Partagás Serie D Nº 4', started_at: iso(1620), ended_at: iso(1560), rating: 9, profiles: { display_name: 'Ana' },
      thirds: [{ notes: ['Cedro', 'Cacau'] }, { notes: ['Pimenta-do-reino', 'Cedro'] }, { notes: ['Couro'] }] },
    { uid: 'ui-p2', owner_id: 'UI-BRU', cigar_name: 'Romeo y Julieta Short Churchill', started_at: iso(3000), ended_at: iso(2940), rating: 8, profiles: { display_name: 'Bruno' }, thirds: [] },
    { uid: 'ui-p3', owner_id: 'UI-CAR', cigar_name: 'Terceira degustação', started_at: iso(5000), ended_at: iso(4900), rating: 7, profiles: { display_name: 'Carla' }, thirds: [] }];
  var ME = null;
  function membro(me) {
    C.sb = fakeSb(); C.user = { id: 'UI-EU', email: 'ui-eu@teste.local' }; C.profile = { id: 'UI-EU', display_name: 'Eu Teste', is_admin: false };
    C.profileChecked = true; C.clubMissing = false; ME = me; C.me = JSON.parse(JSON.stringify(me)); C.feedAt = Date.now(); C.feedError = '';
    // Pausa a sincronização (canSync falso) enquanto o membro falso está montado: um sync perdido não mexe no navegador de teste.
    C.ownerMismatch = true;
  }
  try {
    C.user = null;  // sem login de verdade durante o teste: nenhum toque ou desenho chama o clube
    gravAntes = __t.setSessionSaver(function () { nGrav++; return Promise.resolve(true); });
    cigAntes = __t.setCigarSaver(function (c) { novos.push(c); S.cigars = S.cigars.filter(function (x) { return x.id !== c.id; }).concat([c]); return Promise.resolve(true); });
    S.cigars = CIG.slice(); S.sessions = []; S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(120);

    // ---- Folha "Iniciar sessão" (Task 2) ----
    var abrir = q('[data-act="inicio-abrir"]');
    click(abrir); await wait(80);
    check('Iniciar sessão abre a folha com o foco no título (o teclado não abre sozinho)',
      !!folha() && folha().getAttribute('aria-modal') === 'true' && document.activeElement === q('#if-t') && !!q('#inicio-busca') && !q('[data-act="inicio-aba"]'));
    var appEl = document.getElementById('app'), atras = q('#app button');
    if (atras) atras.focus();
    check('com a folha aberta, a tela de trás fica inerte (sem foco nem leitor de tela)', !!appEl && appEl.inert === true && !!atras && document.activeElement !== atras);
    check('os avisos rápidos aparecem por cima da folha', +getComputedStyle(q('#toast')).zIndex > +getComputedStyle(q('#inicio-folha .ifsheet')).zIndex);
    check('com a busca vazia, a lista traz só o estoque, na ordem do Acervo', linhas().join(',') === 'ui-a,ui-c');
    check('Começar fica desativado até escolher', !!q('[data-act="inicio-comecar"]') && q('[data-act="inicio-comecar"]').disabled);
    var bu = q('#inicio-busca'); if (bu) bu.focus();
    digitar(bu, 'partagas'); await wait(60);
    var grupos = qa('#inicio-lista .ifgrupo').map(function (g) { return g.getAttribute('aria-label'); });
    check('a busca ignora acento, mantém o foco e traz o estoque antes do catálogo (até 6, com o total)',
      linhas()[0] === 'ui-a' && document.activeElement === bu && grupos.join('|') === 'No seu estoque|No catálogo' &&
      qa('#inicio-lista [data-t="cat"]').length === 6 && /Mostrando 6 de \d+\. Escreva mais do nome\./.test(txt(q('#inicio-lista'))));
    digitar(bu, 'bolivar royal'); await wait(60);
    check('charuto do Acervo fora do estoque aparece em "No seu acervo", sem se repetir no catálogo',
      qa('#inicio-lista [data-t="acervo"]').length === 1 && linhas()[0] === 'ui-b' && !qa('#inicio-lista [data-t="cat"] b').some(function (b) { return txt(b) === 'Bolívar Royal Corona'; }));
    digitar(bu, 'x<b>"&\' y'); await wait(60);
    var nvE = q('#inicio-lista [data-t="novo"]');
    check('nome com sinais aparece como texto, não como código', !!nvE && !nvE.querySelector('b b') && txt(nvE.querySelector('b')) === '+ Adicionar “x<b>"&\' y”' && nvE.getAttribute('data-id') === 'x<b>"&\' y');
    digitar(bu, 'Robusto da'); await wait(60);
    click(q('#inicio-lista [data-t="novo"]')); await wait(60);
    digitar(q('#inicio-busca'), 'Robusto da casa'); await wait(60);
    var nvO = q('#inicio-lista [data-t="novo"]');
    check('o nome fora do catálogo libera Começar, e a escolha acompanha o texto', !!nvO && nvO.getAttribute('aria-pressed') === 'true' && S.inicioEscolha.id === 'Robusto da casa' && !q('[data-act="inicio-comecar"]').disabled);
    digitar(q('#inicio-busca'), '   '); await wait(60);
    check('apagar o texto desfaz a escolha do nome novo', q('[data-act="inicio-comecar"]').disabled && linhas().join(',') === 'ui-a,ui-c');
    click(q('[data-act="inicio-escolher"][data-id="ui-c"]')); await wait(60);
    digitar(q('#inicio-busca'), 'partagas'); await wait(60);
    check('o escolhido que saiu dos resultados continua marcado no topo',
      txt(q('#inicio-lista .ifgrupo .iflbl')) === 'Escolhido' && linhas()[0] === 'ui-c' && q('#inicio-lista [data-id="ui-c"]').getAttribute('aria-pressed') === 'true' && !q('[data-act="inicio-comecar"]').disabled);
    check('abrir, buscar e escolher não gravam nada', novos.length === 0 && nGrav === 0);
    check('alvos de 44 px na folha e 56 px em Começar',
      qa('#inicio-folha button').filter(function (b) { return b.offsetParent; }).every(function (b) { return alto(b); }) && alto(q('[data-act="inicio-comecar"]'), 56));
    tecla(document.activeElement, 'Escape'); await wait(60);
    check('Esc fecha e devolve o foco ao botão', !folha() && document.activeElement === q('[data-act="inicio-abrir"]'));
    check('fechada a folha, a tela de trás volta a responder', document.getElementById('app').inert === false);

    click(q('[data-act="inicio-abrir"]')); await wait(80);
    click(q('[data-act="inicio-escolher"][data-id="ui-c"]')); await wait(40);
    click(q('[data-act="inicio-momento"][data-v="Fim de noite"]')); await wait(40);
    click(q('[data-act="inicio-comecar"]')); await wait(150);
    var d = __t.sessao();
    check('Começar abre a sessão pelo gravador falso, com o charuto e o momento escolhidos',
      S.view === 'session' && !!d && d.cigarId === 'ui-c' && d.moment === 'Fim de noite' && nGrav >= 1 && !folha());
    __t.sessao(null); S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(80);

    // ---- 2.21.0: tipo de corte na folha ----
    var FIG = { id: 'ui-fig', name: 'Torpedo de teste', status: 'estoque', order: 4, origin: 'Cuba', strength: 3, vitola: '152 x 52', updatedAt: up, syncedAt: up };
    S.cigars = CIG.concat([FIG]); S.sessions = []; S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(80);
    function cortes() { return qa('#inicio-folha [data-act="inicio-corte"]'); }
    function marcado() { var m = cortes().filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }); return m.length ? m[0].getAttribute('data-v') : ''; }
    function dica() { return /Sugerido pela bitola/.test(txt(q('#inicio-folha .ifsheet'))); }
    click(q('[data-act="inicio-abrir"]')); await wait(80);
    var fsC = qa('#inicio-folha fieldset').filter(function (f) { var l = f.querySelector('legend'); return !!l && txt(l) === 'Corte'; })[0];
    check('a folha tem o fieldset "Corte" com 5 opções de 44 px, e sem marcação de início',
      !!fsC && cortes().length === 5 && cortes().every(function (b) { return alto(b); }) && marcado() === '' && !dica() &&
      cortes().map(function (b) { return txt(b); }).join('|') === 'Reto (guilhotina)|Diagonal|Em V|Furador (punch)|Outro' &&
      depois('#inicio-folha [data-act="inicio-momento"]', '#inicio-folha [data-act="inicio-corte"]'));
    click(q('[data-act="inicio-escolher"][data-id="ui-fig"]')); await wait(60);
    check('escolher um charuto figurado marca Diagonal e mostra "Sugerido pela bitola"', marcado() === 'Diagonal' && dica());
    click(q('[data-act="inicio-escolher"][data-id="ui-a"]')); await wait(60);
    check('escolher um parejo marca Reto', marcado() === 'Reto' && dica());
    click(q('#inicio-folha [data-act="inicio-corte"][data-v="Reto"]')); await wait(60);
    check('tocar na opção marcada desmarca (e some a dica)', marcado() === '' && !dica());
    click(q('#inicio-folha [data-act="inicio-corte"][data-v="Em V"]')); await wait(60);
    check('escolher outra opção troca a marca e some a dica', marcado() === 'Em V' && !dica());
    click(q('[data-act="inicio-escolher"][data-id="ui-a"]')); await wait(60);
    check('tocar de novo no charuto já escolhido mantém o corte marcado à mão (Em V)', marcado() === 'Em V' && !dica());
    click(q('[data-act="inicio-escolher"][data-id="ui-fig"]')); await wait(60);
    check('trocar para outro charuto volta à sugestão pela bitola (Diagonal)', marcado() === 'Diagonal' && dica());
    click(q('#inicio-folha [data-act="inicio-corte"][data-v="Em V"]')); await wait(60);
    digitar(q('#inicio-busca'), 'Robusto da casa'); await wait(40);
    click(q('#inicio-lista [data-t="novo"]')); await wait(60);
    check('o nome digitado vem sem corte marcado', marcado() === '' && !dica());
    digitar(q('#inicio-busca'), 'piramides'); await wait(60);
    var itF = qa('#inicio-lista [data-t="cat"]')[0]; click(itF); await wait(60);
    check('charuto do catálogo também traz o corte sugerido', !!itF && marcado() === 'Diagonal' && dica());
    digitar(q('#inicio-busca'), ''); await wait(60);
    click(q('[data-act="inicio-escolher"][data-id="ui-fig"]')); await wait(60);
    click(q('#inicio-folha [data-act="inicio-corte"][data-v="Furador"]')); await wait(60);
    nGrav = 0; click(q('[data-act="inicio-comecar"]')); await wait(150);
    var dC = __t.sessao();
    check('Começar sessão passa o corte escolhido (Furador) para a sessão, pelo gravador falso',
      S.view === 'session' && !!dC && dC.cigarId === 'ui-fig' && dC.cut === 'Furador' && nGrav >= 1);
    __t.sessao(null); S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(80);
    click(q('[data-act="inicio-abrir"]')); await wait(80);
    click(q('[data-act="inicio-escolher"][data-id="ui-fig"]')); await wait(40);
    click(q('[data-act="inicio-comecar"]')); await wait(150);
    check('sem mexer no corte, vai o sugerido pela bitola (Diagonal)', !!__t.sessao() && __t.sessao().cut === 'Diagonal');
    __t.sessao(null); S.cigars = CIG.slice(); S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(80);

    // Com sessão aberta o herói não tem "Iniciar sessão": o caso real é a sessão aberta chegar (de outro aparelho,
    // pela sincronização) com a folha já aberta.
    click(q('[data-act="inicio-abrir"]')); await wait(80);
    digitar(q('#inicio-busca'), 'Outro da casa'); await wait(40);
    click(q('#inicio-lista [data-t="novo"]')); await wait(40);
    S.sessions = [{ id: 'ui-aberta', cigarName: 'Sessão aberta', status: 'aberta', visibility: 'private', createdAt: new Date().toISOString(), thirds: [], timer: { acc: 0, running: false }, updatedAt: up, syncedAt: up }];
    __t.render(); await wait(60);
    var nAntes = nGrav, cAntes = novos.length;
    click(q('[data-act="inicio-comecar"]')); await wait(120);
    check('com sessão aberta, Começar avisa, não troca a sessão e não cria charuto',
      S.view === 'home' && nGrav === nAntes && novos.length === cAntes && /Termine ou retome a sessão em andamento primeiro/.test((q('#toast') || {}).textContent || ''));
    if (folha()) tecla(document, 'Escape');

    // ---- "+" e Adicionar charuto (2.40.0) ----
    S.cigars = CIG.slice(); S.sessions = []; novos = [];
    var onde = [];
    ['inicio', 'historico', 'acervo', 'paladar', 'cesta', 'aprender', 'conta', 'clube'].forEach(function (t) { S.tab = t; S.view = 'home'; __t.render(); if (q('.mais')) onde.push(t); });
    check('o "+" aparece em Hoje, nas partes do Diário e na Cesta, e não em Aprender, Perfil e Clube', onde.join(',') === 'inicio,historico,acervo,paladar,cesta');
    S.tab = 'inicio'; __t.render(); await wait(60);
    var ma = q('.mais'), rm = ma.getBoundingClientRect();
    check('o "+" tem 56 px, nome acessível e fica acima da barra', rm.width >= 56 && rm.height >= 56 && ma.getAttribute('aria-label') === 'Adicionar charuto' && rm.bottom <= q('nav.barra').getBoundingClientRect().top && rm.right <= innerWidth);
    S.tab = 'acervo'; __t.render(); await wait(60); scrollTo(0, document.documentElement.scrollHeight); await wait(60);
    var ubs = qa('#app button, #app input, #app label, #app .appfoot').filter(function (b) { return b.offsetParent && !b.closest('nav.barra') && !b.classList.contains('mais'); }), rm2 = q('.mais').getBoundingClientRect();
    check('no fim da página, o "+" não cobre nada', ubs.length > 0 && ubs.every(function (b) { var r = b.getBoundingClientRect(); return r.bottom <= rm2.top || r.top >= rm2.bottom || r.right <= rm2.left; }));
    scrollTo(0, 0);
    click(q('.mais')); await wait(80);
    check('o "+" abre Adicionar charuto com o cursor na busca, sem destinos antes da escolha', txt(q('#if-t')) === 'Adicionar charuto' && document.activeElement === q('#inicio-busca') && !q('#inicio-destinos button') && !q('[data-act="inicio-comecar"]'));
    digitar(q('#inicio-busca'), 'Java Express'); await wait(60);
    click(q('#inicio-lista [data-t="novo"]')); await wait(60);
    check('com a escolha aparecem Fumar agora, Pôr na cesta, Já tenho e Lista de desejos, com 44 px ou mais',
      qa('#inicio-destinos button').map(txt).join('|') === 'Fumar agora|Pôr na cesta|Já tenho|Lista de desejos' && qa('#inicio-destinos button').every(function (b) { return alto(b) && !b.disabled; }));
    click(q('[data-act="add-tenho"]')); await wait(100);
    check('Já tenho guarda no estoque, avisa, fecha a folha e devolve o foco ao "+"',
      novos.length === 1 && novos[0].name === 'Java Express' && novos[0].status === 'estoque' && !folha() && S.tab === 'acervo' && document.activeElement === q('.mais') && /No seu estoque: Java Express/.test(txt(q('#toast'))));
    click(q('.mais')); await wait(60);
    click(q('[data-act="inicio-escolher"][data-id="ui-a"]')); await wait(60);
    check('charuto que já está no estoque: o botão diz isso e fica desativado', q('[data-act="add-tenho"]').disabled && txt(q('[data-act="add-tenho"]')) === 'Já está no estoque');
    digitar(q('#inicio-busca'), 'Java Dois'); await wait(60);
    click(q('#inicio-lista [data-t="novo"]')); await wait(60);
    click(q('[data-act="add-fumar"]')); await wait(80);
    check('Fumar agora leva a Iniciar sessão com o charuto já escolhido, sem gravar', txt(q('#if-t')) === 'Iniciar sessão' && !q('[data-act="inicio-comecar"]').disabled && novos.length === 1);
    click(q('[data-act="inicio-comecar"]')); await wait(150);
    var dJ = __t.sessao();
    check('Começar cria o charuto no Arquivo e liga a sessão a ele', novos.length === 2 && novos[1].name === 'Java Dois' && novos[1].status === 'historico' && !!dJ && dJ.cigarId === novos[1].id && dJ.cigarName === 'Java Dois');
    __t.sessao(null); S.cigars = CIG.slice(); S.tab = 'inicio'; S.view = 'home';
    S.sessions = [{ id: 'ui-aberta2', cigarName: 'Sessão aberta', status: 'aberta', visibility: 'private', createdAt: new Date().toISOString(), thirds: [], timer: { acc: 0, running: false }, updatedAt: up, syncedAt: up }];
    __t.render(); await wait(60);
    click(q('.mais')); await wait(60); click(q('[data-act="inicio-escolher"][data-id="ui-a"]')); await wait(60);
    check('com sessão aberta, Fumar agora fica desativado e diz por quê', q('[data-act="add-fumar"]').disabled && /Termine a sessão em andamento para fumar outro\./.test(txt(q('#inicio-destinos'))));
    tecla(document.activeElement, 'Escape'); await wait(60);
    check('Esc fecha e devolve o foco ao "+"', !folha() && document.activeElement === q('.mais'));

    // ---- Folha com lista longa (revisão final): escolher não pula a rolagem, e Começar sessão fica à vista ----
    var MUITOS = [];
    for (var mi = 0; mi < 14; mi++) MUITOS.push({ id: 'ui-m' + mi, name: 'Charuto de teste ' + mi, status: 'estoque', order: mi, origin: 'Cuba', strength: 3, vitola: '124 x 50', updatedAt: up, syncedAt: up });
    S.cigars = MUITOS; S.sessions = []; S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(60);
    click(q('.heroi .acender')); await wait(80);
    var visivel = function (el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.height > 0 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5; };
    var sh = q('#inicio-folha .ifsheet'), comecaVisivel = visivel(q('[data-act="inicio-comecar"]'));
    if (sh) sh.scrollTop = 300; await wait(60);
    var alvo = q('[data-act="inicio-escolher"][data-id="ui-m6"]'), topoAlvo = alvo ? alvo.getBoundingClientRect().top : -1, st = sh ? sh.scrollTop : 0;
    click(alvo); await wait(80);
    var sh2 = q('#inicio-folha .ifsheet'), alvo2 = q('[data-act="inicio-escolher"][data-id="ui-m6"]');
    check('folha com lista longa: escolher não pula a rolagem, e Começar sessão fica sempre à vista',
      comecaVisivel && st > 0 && !!sh2 && Math.abs(sh2.scrollTop - st) <= 2 && !!alvo2 && Math.abs(alvo2.getBoundingClientRect().top - topoAlvo) <= 2 &&
      alvo2.getAttribute('aria-pressed') === 'true' && document.activeElement === alvo2 &&
      visivel(q('[data-act="inicio-comecar"]')) && !q('[data-act="inicio-comecar"]').disabled);
    tecla(document.activeElement, 'Escape'); await wait(60);

    // ---- Herói sem sessão (Task 3) ----
    S.cigars = CIG.slice(); S.sessions = [FEITA]; S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(100);
    var he = q('.heroi'), sug = q('.heroi .sug[data-act="inicio-abrir"]');
    check('herói sem sessão: Iniciar sessão com 56 px, sugestão e última sessão',
      !!he && /Pronto para acender\?/.test(txt(he)) && /Escolha o charuto e comece a sessão/.test(txt(he)) &&
      alto(q('.heroi .acender[data-act="inicio-abrir"]'), 56) && !!sug && sug.getAttribute('data-id') === 'ui-a' &&
      /Sugestão do seu estoque/.test(txt(sug)) && /Partagás Serie D Nº 4/.test(txt(sug)) && alto(sug) &&
      txt(q('.heroi .ultima')) === 'Última sessão: Oliva Serie V Melanio · nota 7,5 · há 3 dias');
    S.cigars = [CIG[1]]; __t.render(); await wait(60);
    check('a sugestão do herói só vem do estoque (a Cesta é lista de compra)', !!q('.heroi') && !q('.heroi .sug'));
    // 2.13.1: a Cesta sai do Acervo (fica só em Conta › Cesta), e a sugestão do Acervo também só vem do estoque.
    S.tab = 'acervo'; S.acvFilter = 'todos'; __t.render(); await wait(60);
    var semSugA = !q('#app .card.suggest');
    S.cigars = CIG.slice(); __t.render(); await wait(60);
    var sugA = q('#app .card.suggest [data-act="start"]');
    check('no Acervo, a sugestão também só vem do estoque', semSugA && !!sugA && ['ui-a', 'ui-c'].indexOf(sugA.getAttribute('data-id')) >= 0);
    check('o Acervo filtra por Todos, Estoque e Arquivo; a Cesta fica só em Conta › Cesta',
      qa('#app [data-act="acvfilter"]').map(function (b) { return b.getAttribute('data-id'); }).join(',') === 'todos,estoque,historico');
    S.tab = 'inicio'; __t.render(); await wait(60);
    S.cigars = CIG.slice(); __t.render(); await wait(60);
    click(q('.heroi .sug')); await wait(80);
    var esc1 = q('[data-act="inicio-escolher"][data-id="ui-a"]');
    check('tocar na sugestão abre a folha com o charuto escolhido',
      !!folha() && !!esc1 && esc1.getAttribute('aria-pressed') === 'true' &&
      !!q('[data-act="inicio-comecar"]') && !q('[data-act="inicio-comecar"]').disabled);
    tecla(document.activeElement, 'Escape'); await wait(60);
    check('fechar a folha aberta pela sugestão devolve o foco à sugestão', !folha() && document.activeElement === q('.heroi .sug'));

    // ---- Herói com sessão aberta ----
    S.sessions = [FEITA, VIVA]; __t.render(); await wait(80);
    var rel = q('#heroi-relogio'), heA = q('.heroi');
    check('herói com sessão aberta: relógio, Retomar e Encerrar, e sem o cartão de cima',
      !!rel && /^\d\d:\d\d:\d\d$/.test(txt(rel)) && /Sessão em andamento/.test(txt(heA)) && /Partagás Serie D Nº 4/.test(txt(heA)) && /Entardecer/.test(txt(heA)) &&
      !!q('.heroi [data-act="resume"][data-id="ui-viva"]') && /Retomar sessão/.test(txt(q('.heroi [data-act="resume"]'))) && alto(q('.heroi [data-act="resume"]')) &&
      !!q('.heroi [data-act="inicio-encerrar"]') && alto(q('.heroi [data-act="inicio-encerrar"]')) &&
      !q('#app .card.live') && !q('.heroi [data-act="inicio-abrir"]'));
    var topoIni = topo('.tabs');
    S.tab = 'acervo'; __t.render(); await wait(80);
    check('nas outras abas o cartão de sessão continua, abaixo das partes do Diário, e a barra não sai do lugar',
      !!q('#app .card.live') && depois('.minitabs[aria-label="Diário"]', '.card.live') && topoIni >= 0 && Math.round(q('nav.barra').getBoundingClientRect().bottom) === innerHeight);
    S.tab = 'inicio'; __t.render(); await wait(60);
    var t1 = txt(q('#heroi-relogio')); await wait(1250);
    var t2 = txt(q('#heroi-relogio')), corre = __t.inicioTick && __t.inicioTick();
    S.tab = 'acervo'; __t.render(); await wait(60);
    check('o relógio corre na Início e para fora dela', !!t1 && t1 !== t2 && corre === true && __t.inicioTick() === false);
    S.tab = 'inicio'; __t.render(); await wait(60);
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return 'hidden'; } }); visDef = true;
    document.dispatchEvent(new Event('visibilitychange')); await wait(30);
    var parado = __t.inicioTick() === false;
    delete document.visibilityState; visDef = false;
    document.dispatchEvent(new Event('visibilitychange')); await wait(30);
    check('com a página escondida o relógio para, e volta quando ela aparece', parado && __t.inicioTick() === true);
    S.sessions = [FEITA, Object.assign({}, VIVA, { timer: { acc: 125000, running: false } })]; __t.render(); await wait(60);
    var pu = q('.heroi .pulse');
    check('sessão pausada: o ponto para de pulsar e o herói diz que está pausada',
      !!pu && getComputedStyle(pu).animationName === 'none' && /pausada/.test(txt(q('.heroi'))) && txt(q('#heroi-relogio')) === '00:02:05' && __t.inicioTick() === false);
    S.sessions = [FEITA, VIVA]; __t.render(); await wait(60);
    click(q('.heroi [data-act="inicio-encerrar"]')); await wait(150);
    var de = __t.sessao();
    check('Encerrar entra na sessão no Fechamento', S.view === 'session' && !!de && de.id === 'ui-viva' && S.step === 3);
    click(q('.sbar [data-act="home"]')); await wait(120);
    check('o botão Início da sessão volta para a Início, com o herói da sessão', S.view === 'home' && S.tab === 'inicio' && !__t.sessao() && !!q('#heroi-relogio'));
    __t.sessao(null); S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(60);

    // ---- Diário vazio ----
    S.cigars = []; S.sessions = []; __t.render(); await wait(80);
    var bv = q('.heroi .gwelcome');
    var vazioOk = !!bv && /Seu diário está vazio\. Adicione o primeiro charuto ou importe um backup\./.test(txt(bv)) &&
      !!bv.querySelector('[data-act="novo-charuto"]') && !!bv.querySelector('#import-file') && qa('.gwelcome').length === 1;
    click(q('.heroi .acender')); await wait(80);
    var vaziaDica = txt(q('#inicio-lista')) === 'Escreva o nome que está na anilha.' && q('[data-act="inicio-comecar"]').disabled;
    tecla(document.activeElement, 'Escape'); await wait(60);
    click(q('.gwelcome [data-act="novo-charuto"]')); await wait(80);
    check('diário vazio: boas-vindas dentro do herói, a busca diz o que escrever e "Adicionar primeiro charuto" abre o "+"',
      vazioOk && vaziaDica && txt(q('#if-t')) === 'Adicionar charuto' && document.activeElement === q('#inicio-busca'));
    tecla(document.activeElement, 'Escape'); await wait(60);

    // ---- Seu diário ----
    S.proximaMissao = null; __t.render(); await wait(60);
    var m1 = S.proximaMissao; __t.render(); await wait(40);
    check('sem sessão concluída: "Missão da primeira sessão", sorteada uma vez',
      !!m1 && S.proximaMissao === m1 && /Missão da primeira sessão:/.test(txt(q('.diario'))));
    S.cigars = CIG.slice(); S.sessions = [FEITA]; S.proximaMissao = 'madeira'; __t.render(); await wait(80);
    var lr = 0; try { lr = (JSON.parse(localStorage.getItem('diario-licoes') || '[]') || []).length; } catch (e) {}
    var gl = (window.__t && __t.guiaLidos) ? __t.guiaLidos().length : 0; // 2.20.0: tópicos do Guia de bolso lidos também valem 5
    var xp = 10 + 5 * lr + 5 * gl, LV = [[0, 'Iniciante'], [40, 'Apreciador'], [120, 'Conhecedor'], [250, 'Aficionado'], [450, 'Mestre']], li = 0;
    for (var k = 0; k < LV.length; k++) if (xp >= LV[k][0]) li = k;
    var sd = q('.diario'), sdt = txt(sd), falta = LV[li + 1] ? 'Faltam ' + (LV[li + 1][0] - xp) + ' pontos.' : 'Nível máximo';
    check('Seu diário: barra, faltam N pontos, conquistas e missão',
      !!sd && !!sd.querySelector('.xpbar[role="img"]') && sdt.indexOf(falta) >= 0 && /\d+ de 16 conquistas/.test(sdt) &&
      /Missão da próxima sessão: Madeira e fumaça/.test(sdt) && !!sd.querySelector('[data-act="tab"][data-id="paladar"]') &&
      depois('.heroi', '.diario'));

    // ---- Régua de bitola (2.23.0; no Aprender desde a 2.34.0, depois das trilhas e das ferramentas) ----
    S.tab = 'inicio'; S.view = 'home'; S.regua = null; __t.render(); await wait(60);
    var semRegua = !q('.ireg') && !q('.ginicio');
    S.tab = 'aprender'; __t.render(); await wait(80);
    var rgI = q('.ireg'), segs = ['.ginicio', '.trilha', '.ireg'];
    check('Régua de bitola: sai da Hoje e fica no Aprender, depois das trilhas',
      semRegua && !!rgI && segs.every(function (s, i) { return i === 0 || depois(segs[i - 1], s); }));
    check('Régua de bitola: textos exatos e silhueta aria-hidden',
      !!rgI && txt(rgI.querySelector('h2')) === 'Régua de bitola' && /Formatos, medidas e composição/.test(txt(rgI.querySelector('.isec-h'))) &&
      /Mexa no comprimento e no ring e veja o formato mudar\./.test(txt(rgI)) && !!rgI.querySelector('.isec-h .ico svg') && !!rgI.querySelector('svg.rg-icone[aria-hidden="true"]'));
    check('Régua de bitola: a mini silhueta da Início tem escala própria (124 mm = 124 px)', !!rgI && Math.round(rgI.querySelector('svg.rg-icone').getBoundingClientRect().width) === 124 && document.documentElement.scrollWidth <= innerWidth);
    var brI = rgI && rgI.querySelector('[data-act="regua-abrir"][data-id="inicio"]');
    check('Régua de bitola: botão "Abrir a régua" de 44 px', !!brI && /Abrir a régua/.test(txt(brI)) && alto(brI));
    window.scrollTo(0, 60); await wait(50);
    click(brI); await wait(150);
    check('"Abrir a régua" abre em 124 x 50 parejo', S.view === 'regua' && S.regua.len === 124 && S.regua.ring === 50 && S.regua.forma === 'parejo');
    click(q('[data-act="regua-voltar"]')); await wait(150);
    check('o Voltar leva ao Aprender', S.view === 'home' && S.tab === 'aprender' && !!q('.ireg'));
    check('o Voltar devolve o foco ao botão "Abrir a régua"', !!q('.ireg [data-act="regua-abrir"]') && document.activeElement === q('.ireg [data-act="regua-abrir"]'));
    S.regua = null;

    // ---- Cartões da Hoje (2.34.0): só o que foi medido; não clica (abrir a lição grava a leitura) ----
    var lidasAntes = localStorage.getItem('diario-licoes'), sesAntes = S.sessions, upH = Date.now();
    var comNota = function (i, notas) { return { id: 'ui-hj' + i, cigarName: 'Teste ' + i, status: 'concluida', visibility: 'private', rating: 8,
      createdAt: new Date(upH - i * 86400000).toISOString(), endedAt: new Date(upH - i * 86400000).toISOString(), thirds: [{ notes: notas }, { notes: [] }, { notes: [] }], timer: { acc: 0, running: false }, updatedAt: upH, syncedAt: upH }; };
    try {
      localStorage.setItem('diario-licoes', '[]');
      S.sessions = [comNota(1, ['Cedro']), comNota(2, ['Cedro', 'Couro']), comNota(3, ['Cravo'])]; S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(80);
      var hc = qa('#app .hoje .hcard');
      check('Hoje: cartão da lição Treinando o paladar pela família mais marcada, com 44 px, depois do herói',
        hc.length >= 1 && hc.length <= 2 && /Treinando o paladar/.test(txt(hc[0])) && /Madeira e fumaça apareceram em 2 das suas 3 últimas sessões/.test(txt(hc[0])) &&
        hc[0].getAttribute('data-act') === 'aprender-licao' && hc[0].getAttribute('data-id') === 'paladar' && alto(hc[0]) && depois('.heroi', '.hoje'));
      S.sessions = [comNota(1, ['Cedro']), comNota(2, ['Couro'])]; __t.render(); await wait(60);
      check('Hoje: sem família repetida e sem pedido, nenhum cartão de lição', !qa('#app .hcard').some(function (b) { return /Treinando/.test(txt(b)); }));
    } finally { if (lidasAntes == null) localStorage.removeItem('diario-licoes'); else localStorage.setItem('diario-licoes', lidasAntes); S.sessions = sesAntes; __t.render(); await wait(40); }

    // ---- Rodapé com a versão (2.36.1): no fim de cada aba ele aparece inteiro acima da barra fixa ----
    var rodRuim = [];
    for (var ti = 0; ti < 3; ti++) { var tb = ['inicio', 'aprender', 'cesta'][ti]; S.tab = tb; S.view = 'home'; __t.render(); await wait(40);
      window.scrollTo(0, document.documentElement.scrollHeight); await wait(40);
      var rf = q('.appfoot'), rb = q('nav.barra').getBoundingClientRect();
      if (!rf || !/Versão \d+\.\d+\.\d+/.test(rf.textContent) || rf.getBoundingClientRect().bottom > rb.top + 0.5) rodRuim.push(tb); }
    window.scrollTo(0, 0);
    check('o rodapé com a versão aparece inteiro acima da barra no fim da página' + (rodRuim.length ? ' (falha: ' + rodRuim.join(', ') + ')' : ''), rodRuim.length === 0);

    // ---- Clube na Início ----
    var API = fakeApi(function () { return ME; });
    apiAntes = __t.setClubApi(API);
    C.club = { thread: [], avisos: [], members: [], invites: [], sec: 'inscritos', open: null, at: 0, sending: false, drafts: {} };
    membro({ is_admin: false, suspended: false, unread_msgs: 2, aviso: { id: 'av-ui', body: 'Encontro no sábado.', created_at: iso(30) } });
    C.membros = 8; C.feed = FEED.slice(); C.likes = { 'ui-p1': ['UI-EU', 'UI-BRU'] }; C.comments = { 'ui-p1': [{ id: 'c1', user_id: 'UI-BRU', body: 'Boa!' }] };
    S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(80);
    var cl = q('.iclube'), posts = cl ? cl.querySelectorAll('.ipost') : [];
    var msgs = cl && cl.querySelector('[data-act="inicio-msgs"]'), lk1 = posts[0] && posts[0].querySelector('[data-act="like"]');
    check('clube como membro: mensagens com selo, aviso, membros e 2 degustações com Brindar',
      !!cl && /8 membros/.test(txt(cl)) && !!msgs && /Mensagens/.test(txt(msgs)) && txt(msgs.querySelector('.bdg')) === '2' &&
      !!cl.querySelector('[data-act="inicio-avisos"]') && !!cl.querySelector('.aviso') && /Encontro no sábado\./.test(txt(cl.querySelector('.aviso'))) &&
      posts.length === 2 && Array.prototype.every.call(posts, function (p) { var l = p.querySelector('[data-act="like"]'), c = p.querySelector('[data-act="post"]');
        return !!l && /Brindar/.test(txt(l)) && !!c && /^Comentários/.test(txt(c)); }) &&
      !!lk1 && lk1.getAttribute('aria-pressed') === 'true' && /\b2\b/.test(txt(lk1)) && /Comentários 1/.test(txt(posts[0])) &&
      posts[0].querySelectorAll('.chip').length === 3 && !!cl.querySelector('[data-act="tab"][data-id="clube"]') && depois('.heroi', '.iclube'));
    check('alvos de 44 px no Clube', !!cl && Array.prototype.every.call(cl.querySelectorAll('button'), function (b) { return alto(b); }));
    check('com o membro falso montado, o app não sincroniza', __t.canSync() === false);
    var lk2 = q('.iclube [data-act="like"][data-id="ui-p2"]'); if (lk2) lk2.focus();
    click(lk2); await wait(150);
    check('depois de Brindar, o foco fica no mesmo botão', !!lk2 && document.activeElement === q('.iclube [data-act="like"][data-id="ui-p2"]'));
    var dsp = q('.iclube [data-act="avisook"]'); if (dsp) dsp.focus();
    click(dsp); await wait(80);
    check('Dispensar o aviso leva o foco para Avisos', !!dsp && !q('.iclube .aviso') && document.activeElement === q('.iclube [data-act="inicio-avisos"]'));
    click(msgs = q('.iclube [data-act="inicio-msgs"]')); await wait(150);
    check('Mensagens abre o Perfil', S.tab === 'conta' && !!q('#msgs'));
    S.tab = 'inicio'; S.view = 'home'; C.me = JSON.parse(JSON.stringify(ME)); __t.render(); await wait(60);
    API.opt.thread = [];
    for (var ti = 0; ti < 14; ti++) API.opt.thread.push({ id: 'm' + ti, member_id: 'UI-EU', author_id: ti % 2 ? 'UI-EU' : 'A', from_admin: !(ti % 2),
      body: 'Mensagem de teste número ' + ti + ', com texto bastante para ocupar uma linha inteira do celular.', created_at: iso(200 - ti) });
    API.opt.avisos = [1, 2, 3, 4].map(function (k) { return { id: 'a' + k, body: 'Aviso de teste ' + k, created_at: iso(300 + k), author_id: 'A' }; });
    API.opt.atraso = 30; C.club = { thread: [], avisos: [], members: [], invites: [], sec: 'inscritos', open: null, at: 0, sending: false, drafts: {} };
    click(q('.iclube [data-act="inicio-avisos"]')); await wait(350);
    var avr = q('#avisos') ? q('#avisos').getBoundingClientRect() : null;
    check('Avisos abre o Perfil e para nos avisos, depois de a conversa carregar',
      S.tab === 'conta' && !!avr && avr.top >= -2 && avr.top <= innerHeight * 0.5 && qa('#msgs .msg').length === 14);
    API.opt.thread = []; API.opt.avisos = []; API.opt.atraso = 0; window.scrollTo(0, 0);
    S.tab = 'inicio'; S.view = 'home'; C.me = JSON.parse(JSON.stringify(ME)); C.feed = FEED.slice(); __t.render(); await wait(60);
    click(q('.iclube [data-act="post"][data-id="ui-p1"]')); await wait(80);
    var volta1 = txt(q('[data-act="backclube"]')); click(q('[data-act="backclube"]')); await wait(80);
    var deIni = S.view === 'home' && S.tab === 'inicio';
    S.tab = 'clube'; __t.render(); await wait(60);
    click(q('#app [data-act="post"][data-id="ui-p1"]')); await wait(80);
    var volta2 = txt(q('[data-act="backclube"]')); click(q('[data-act="backclube"]')); await wait(80);
    check('a degustação aberta pela Início volta para a Início; aberta pelo Clube, volta para o Clube',
      deIni && /Voltar à Início/.test(volta1) && S.view === 'home' && S.tab === 'clube' && /Voltar ao clube/.test(volta2));
    S.tab = 'inicio'; C.feed = []; C.feedError = 'Sem internet. Mostrando o último feed carregado.';
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: function () { return false; } }); onDef = true;
    __t.render(); await wait(60);
    var semNet = txt(q('.iclube'));
    delete navigator.onLine; onDef = false; C.feedError = 'Falha de teste'; __t.render(); await wait(60);
    var falhou = q('.iclube'), tenta = falhou && falhou.querySelector('[data-act="refreshfeed"]');
    check('feed que não carregou: a Início avisa a falha, e não diz que não há degustações',
      /Sem internet/.test(semNet) && !/Nenhuma degustação/.test(semNet) && /Não foi possível carregar as degustações/.test(txt(falhou)) && !!tenta && alto(tenta));
    C.feedError = '';
    C.clubMissing = true; C.me = null; C.feed = FEED.slice(); __t.render(); await wait(60);
    check('sem o SQL do clube (fase 2): sem os atalhos Mensagens e Avisos, que não levariam a lugar nenhum',
      !!q('.iclube') && !q('[data-act="inicio-msgs"]') && !q('[data-act="inicio-avisos"]') && q('.iclube').querySelectorAll('.ipost').length === 2);
    C.clubMissing = false;
    S.tab = 'inicio'; S.view = 'home'; C.me = JSON.parse(JSON.stringify(ME)); C.feed = []; C.membros = null; __t.render(); await wait(60);
    cl = q('.iclube');
    check('membro sem feed e sem contagem: mensagem de vazio e sem linha de membros',
      !!cl && /Nenhuma degustação compartilhada ainda\./.test(txt(cl)) && !/membro/.test(txt(cl.querySelector('.isec-h'))) && !cl.querySelector('.ipost'));
    // Membro deste aparelho (perfil guardado) ainda sem confirmação: ao abrir o app, ou sem internet com o login vencido.
    localStorage.setItem('clube-profile', JSON.stringify({ id: 'UI-EU', display_name: 'Eu Teste', is_admin: false }));
    C.user = null; C.profile = { id: 'UI-EU', display_name: 'Eu Teste', is_admin: false }; C.me = null; C.profileChecked = false; __t.render(); await wait(60);
    var conectando = !q('.iconvite') && !!q('.iclube') && /Conectando ao clube/.test(txt(q('.iclube')));
    C.profile = null; C.profileChecked = true;
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: function () { return false; } }); onDef = true;
    __t.render(); await wait(60);
    var semRede = !q('.iconvite') && !!q('.iclube') && /Sem conexão com o clube/.test(txt(q('.iclube')));
    delete navigator.onLine; onDef = false; localStorage.removeItem('clube-profile');
    check('membro deste aparelho ainda sem confirmação (abrindo o app ou sem internet): sem o convite', conectando && semRede);
    C.user = null; C.profile = null; C.me = null; __t.render(); await wait(60);
    var cv = q('.iconvite');
    check('sem login: cartão de convite com Entrar com convite',
      !!cv && !q('.iclube') && /Clube do Diário/.test(txt(cv)) && /Grupo fechado, por convite, para maiores de 18 anos/.test(txt(cv)) &&
      cv.querySelectorAll('li').length === 3 && /Compartilhe suas degustações com os amigos/.test(txt(cv)) && /Veja quem está fumando agora/.test(txt(cv)) &&
      /Brinde, comente e troque mensagens/.test(txt(cv)) && /Entrar com convite/.test(txt(cv.querySelector('[data-act="inicio-clube"][data-v="criar"]'))) &&
      /Já tenho conta/.test(txt(cv.querySelector('[data-act="inicio-clube"][data-v="entrar"]'))) &&
      Array.prototype.every.call(cv.querySelectorAll('button'), function (b) { return alto(b); }));
    click(q('.iconvite [data-v="criar"]')); await wait(120);
    var criar = S.tab === 'conta' && C.authMode === 'criar' && !!q('#au-code');
    S.tab = 'inicio'; __t.render(); await wait(60);
    click(q('.iconvite [data-v="entrar"]')); await wait(120);
    check('Entrar com convite e Já tenho conta abrem o Perfil, em Criar conta e em Entrar', criar && S.tab === 'conta' && C.authMode === 'entrar' && !q('#au-code'));
    S.tab = 'inicio'; membro({ is_admin: false, suspended: true, unread_msgs: 0, aviso: null }); C.feed = FEED.slice(); C.membros = 8; __t.render(); await wait(60);
    cl = q('.iclube');
    check('suspenso: a linha de suspensão',
      !!cl && /Sua participação no clube está suspensa\. O diário deste celular continua funcionando\./.test(txt(cl)) &&
      !cl.querySelector('.ipost') && !cl.querySelector('[data-act="inicio-msgs"]'));
    C.configured = false; __t.render(); await wait(60);
    check('clube não configurado: sem a seção', !q('.iclube') && !q('.iconvite'));
    C.configured = bkC.configured;

    // ---- Brindar (Task 5): textos e ícone em todas as telas do clube, com o clube falso ----
    var CURT = /curtir|curtid/i, CORACAO = 'M12 20s-7-4.4-7-10';
    var semCurtir = function () { var t = document.body.textContent, al = qa('[aria-label]').map(function (e) { return e.getAttribute('aria-label'); }).join(' | ');
      return !CURT.test(t) && !CURT.test(al) && document.body.innerHTML.indexOf(CORACAO) < 0; };
    var rotuloBrinde = function (b) { return !!b && /Brindar/.test(txt(b)) && /^Brindar \(\d+\)$/.test(b.getAttribute('aria-label') || ''); };
    membro({ is_admin: false, suspended: false, unread_msgs: 0, aviso: null });
    C.membros = 8; C.feed = FEED.slice(); C.likes = { 'ui-p1': ['UI-EU'] }; C.comments = {};
    S.cigars = CIG.slice(); S.sessions = [FEITA]; S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(60);
    var brIni = qa('.iclube [data-act="like"]'), telas = [semCurtir()];
    S.tab = 'clube'; __t.render(); await wait(60);
    var brFeed = qa('#app .card [data-act="like"]'); telas.push(semCurtir());
    check('no feed e na Início, o botão diz Brindar, o rótulo acessível é sempre "Brindar (N)" e o estado fica no aria-pressed',
      brIni.length === 2 && brIni.every(rotuloBrinde) && brFeed.length === 3 && brFeed.every(rotuloBrinde) &&
      brFeed[0].getAttribute('aria-pressed') === 'true' && brFeed[1].getAttribute('aria-pressed') === 'false' && brIni[0].getAttribute('aria-pressed') === 'true');
    click(q('#app [data-act="post"][data-id="ui-p1"]')); await wait(80);
    var brPost = q('#app [data-act="like"]'); telas.push(semCurtir() && !!brPost);
    check('na degustação aberta, o botão também diz Brindar, com o estado no aria-pressed', !!brPost && /^Brindar/.test(txt(brPost)) && brPost.getAttribute('aria-pressed') === 'true');
    S.view = 'home'; S.tab = 'conta'; __t.render(); await wait(60); telas.push(semCurtir() && /Sair ou excluir/.test(txt(q('#app'))));
    var dSess = Object.assign({}, VIVA, { id: 'ui-fecha', visibility: 'club', thirds: TERCOS() });
    __t.sessao(dSess); S.step = 3; __t.render(); await wait(80); telas.push(semCurtir() && /Compartilhar no clube/.test(txt(q('#app'))));
    __t.sessao(null);
    C.user = null; C.profile = null; C.me = null; C.authMode = 'criar'; S.tab = 'conta'; S.view = 'home'; __t.render(); await wait(60);
    telas.push(semCurtir() && /Regras do clube/.test(txt(q('#app'))));
    check('nenhum "curtir" ou "curtida" sobra no app (Início, Clube, degustação, Perfil, Fechamento e Termos)', telas.length === 6 && telas.every(Boolean));
    C.authMode = bkC.authMode; S.tab = 'inicio';

    // ---- Bebida na sessão: lista maior, em grupos, e "Outra" com campo para digitar ----
    __t.sessao(Object.assign({}, VIVA, { id: 'ui-beb', drink: '', thirds: TERCOS() })); await wait(80);
    var sel = q('#s-drink'), ops = sel ? Array.prototype.map.call(sel.querySelectorAll('option'), function (o) { return o.value; }) : [];
    check('bebida: lista maior, em grupos, com as de antes e "Outra (digitar)"',
      !!sel && sel.querySelectorAll('optgroup').length >= 3 && ops.length >= 21 && alto(sel) &&
      ['Café', 'Água de coco', 'Caipirinha', 'Whisky', 'Rum', 'Cachaça envelhecida', 'Água'].every(function (b) { return ops.indexOf(b) >= 0; }) &&
      ops.indexOf('__outra') >= 0 && !!q('#drink-outra-wrap') && q('#drink-outra-wrap').hidden);
    var escolher = function (v) { var s2 = q('#s-drink'); if (s2) { s2.value = v; s2.dispatchEvent(new Event('change', { bubbles: true })); } };
    escolher('Rum'); await wait(40);
    var okRum = !!__t.sessao() && __t.sessao().drink === 'Rum';
    escolher('__outra'); await wait(40);
    var inpB = q('#s-drink-outra'), abriu = !!inpB && !q('#drink-outra-wrap').hidden && document.activeElement === inpB && __t.sessao().drink === '';
    digitar(inpB, '  Jerez  '); await wait(40);
    var digitou = !!__t.sessao() && __t.sessao().drink === 'Jerez';
    __t.render(); await wait(60);
    var mantem = !!q('#s-drink') && q('#s-drink').value === '__outra' && q('#s-drink-outra').value === 'Jerez' && !q('#drink-outra-wrap').hidden;
    check('bebida: escolher na lista, ou "Outra" e digitar; o redesenho mantém o que foi digitado', okRum && abriu && digitou && mantem);
    escolher('Café'); await wait(40);
    check('bebida: voltar para a lista esconde e limpa o campo', !!__t.sessao() && __t.sessao().drink === 'Café' && q('#drink-outra-wrap').hidden && q('#s-drink-outra').value === '');
    escolher('__outra'); await wait(40); __t.render(); await wait(60);
    check('bebida: "Outra" escolhida e ainda sem texto continua aberta depois do redesenho', !!q('#s-drink') && q('#s-drink').value === '__outra' && !q('#drink-outra-wrap').hidden);
    __t.sessao(null); S.tab = 'inicio'; S.view = 'home';
    var feitaB = function (id, drink) { return Object.assign({}, FEITA, { id: id, drink: drink }); };
    S.sessions = [feitaB('ui-h1', 'Whisky'), feitaB('ui-h2', 'whisky '), feitaB('ui-h3', 'Jerez')]; S.tab = 'paladar'; __t.render(); await wait(60);
    var harm = qa('.badge2').filter(function (b) { return /Harmonizador/.test(b.textContent); })[0];
    check('Harmonizador conta a bebida digitada, sem repetir por maiúscula ou espaço', !!harm && /2\/4/.test(txt(harm)));

    // ---- Resumo do diário no Acervo: grade de 2 × 2, sem carrossel ----
    S.cigars = CIG.slice(); S.sessions = [FEITA]; S.tab = 'acervo'; S.acvFilter = 'todos'; __t.render(); await wait(60);
    // 2.35.0: no Acervo a lista vem primeiro; o resumo fica depois dela, num <details> fechado com resumo de 44 px.
    var rdet = q('details.resumo-det');
    check('Acervo: o resumo vem depois da lista, recolhido em "Resumo do diário" de 44 px', !!rdet && !rdet.open && depois('#app .list', 'details.resumo-det') &&
      /Resumo do diário/.test(txt(rdet.querySelector('summary'))) && alto(rdet.querySelector('summary')));
    if (rdet) rdet.open = true;
    await wait(30); __t.render(); await wait(30);
    check('o Resumo aberto continua aberto depois de um render() (revisão 2.35)', !!q('details.resumo-det') && q('details.resumo-det').open === true);
    // Revisão 2.35: trocar de aba pela barra começa no topo; tocar na aba já aberta não mexe na rolagem.
    S.tab = 'aprender'; __t.render(); await wait(40); window.scrollTo(0, 1500); var yAp = window.scrollY;
    click(q('nav.barra [data-act="tab"][data-id="acervo"], nav.barra [data-hub]')); await wait(60);
    var yNovo = window.scrollY; window.scrollTo(0, 200); var y2 = window.scrollY;
    click(q('nav.barra [data-hub]')); await wait(60);
    check('trocar de aba pela barra começa no topo; a mesma aba não rola', yAp > 0 && yNovo === 0 && window.scrollY === y2);
    S.tab = 'acervo'; __t.render(); await wait(40); var rd2 = q('details.resumo-det'); if (rd2) rd2.open = true;
    var rs = q('.stats.resumo'), cards = rs ? Array.prototype.slice.call(rs.querySelectorAll('.stat')) : [];
    var parte = function (i, c) { return cards[i] ? txt(cards[i].querySelector(c)) : ''; };
    check('resumo do Acervo: 4 cartões (sessões, nota média, favorito e estoque), cada um com um detalhe',
      cards.length === 4 &&
      parte(0, '.rl') === 'Sessões' && parte(0, '.rv') === '1' && parte(0, '.rd') === 'última há 3 dias' &&
      parte(1, '.rl') === 'Nota média' && parte(1, '.rv') === '7,5' && parte(1, '.rd') === '1 com nota' &&
      parte(2, '.rl') === 'Favorito' && parte(2, '.rv') === 'Oliva Serie V Melanio' && parte(2, '.rd') === 'nota 7,5' &&
      parte(3, '.rl') === 'Em estoque' && parte(3, '.rv') === '2' && parte(3, '.rd') === '2 origens');
    var b0 = cards[0] && cards[0].getBoundingClientRect(), b1 = cards[1] && cards[1].getBoundingClientRect(), b2 = cards[2] && cards[2].getBoundingClientRect(), b3 = cards[3] && cards[3].getBoundingClientRect();
    check('resumo em grade de 2 colunas, sem carrossel', !!b3 && Math.round(b0.top) === Math.round(b1.top) && b1.left > b0.left && b2.top >= b0.bottom - 1 &&
      Math.round(b2.top) === Math.round(b3.top) && rs.scrollWidth <= rs.clientWidth && ['auto', 'scroll'].indexOf(getComputedStyle(rs).overflowX) < 0 &&
      document.documentElement.scrollWidth <= innerWidth);
    S.tab = 'historico'; __t.render(); await wait(60);
    check('o mesmo resumo aparece no Histórico', !!q('.stats.resumo') && q('.stats.resumo').querySelectorAll('.stat').length === 4);
    S.tab = 'inicio'; __t.render(); await wait(60);

    // ---- Fumando agora (2.18.0): chave na folha e faixa na sessão ----
    // "Registros de outra conta" (ownerMismatch) esconde a chave; aqui a sincronização fica pausada pela falta de internet simulada.
    localStorage.removeItem('diario-aovivo');
    membro({ is_admin: false, suspended: false, unread_msgs: 0, aviso: null });
    var semRede = function () { C.ownerMismatch = false; Object.defineProperty(navigator, 'onLine', { configurable: true, get: function () { return false; } }); onDef = true; };
    semRede();
    C.liveMissing = false; C.vivos = []; C.vivosBrindes = {}; C.vivosAt = Date.now(); C.meuVivo = null; C.aoVivoTent = null;
    API.opt.vivos = []; API.opt.reacoes = []; API.opt.comentarios = []; API.opt.uid = null;
    S.cigars = CIG.slice(); S.sessions = [FEITA]; S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(80);
    click(q('[data-act="inicio-abrir"]')); await wait(80);
    var chave = q('#inicio-folha [data-act="inicio-aovivo"]');
    check('a chave "Aparecer em Fumando agora" aparece para membro, desligada da primeira vez, com o que o clube vê',
      !!chave && chave.getAttribute('role') === 'switch' && chave.getAttribute('aria-checked') === 'false' && alto(chave) &&
      /Aparecer em Fumando agora/.test(txt(chave)) && /O clube vê só o charuto, o seu nome e há quanto tempo você começou/.test(txt(chave)));
    click(chave); await wait(60);
    chave = q('#inicio-folha [data-act="inicio-aovivo"]');
    check('a chave liga, guarda a escolha e mantém o foco', !!chave && chave.getAttribute('aria-checked') === 'true' &&
      localStorage.getItem('diario-aovivo') === '1' && document.activeElement === chave);
    tecla(document, 'Escape'); await wait(60);
    click(q('[data-act="inicio-abrir"]')); await wait(80);
    check('reaberta, a folha traz a chave como ficou', !!q('#inicio-folha [data-act="inicio-aovivo"][aria-checked="true"]'));
    click(q('[data-act="inicio-escolher"][data-id="ui-c"]')); await wait(40);
    var gravadas = [], saverFalso = __t.setSessionSaver(function (dd) { gravadas.push(JSON.parse(JSON.stringify(dd))); nGrav++; return Promise.resolve(true); });
    click(q('[data-act="inicio-comecar"]')); await wait(150);
    var dv = __t.sessao();
    check('com a chave ligada, a sessão começa com live', S.view === 'session' && !!dv && dv.live === true && gravadas.length >= 1 && gravadas[0].live === true);
    var fx = q('#aovivo'), parar = fx && fx.querySelector('[data-act="aovivo-parar"]');
    check('a faixa da sessão diz "Aparecendo em Fumando agora", com Parar de aparecer', !!fx && /Aparecendo em Fumando agora/.test(txt(fx)) && !!parar && alto(parar));
    API.opt.uid = null; C.aoVivoTent = null; C.meuVivo = null; API.calls.length = 0; __t.aoVivoTick(); await wait(120);
    check('sessão que ainda não chegou ao clube: procura o uid e não busca brindes', API.calls.indexOf('sessaoUid') >= 0 && API.calls.indexOf('reacoes') < 0);
    check('com a sincronização pausada, o app não sincroniza', __t.canSync() === false);
    C.meuVivo.semUid = 4; C.aoVivoTent.rec = Date.now() - 16000; API.calls.length = 0; __t.aoVivoTick(); await wait(80);
    check('depois de 4 buscas sem uid, a próxima espera o intervalo normal', API.calls.length === 0);
    C.meuVivo.semUid = 0;
    API.opt.uid = 'ui-uid-viva';
    API.opt.reacoes = [{ session_uid: 'ui-uid-viva', user_id: 'UI-ANA', created_at: iso(2), profiles: { display_name: 'Ana' } }];
    API.opt.comentarios = [{ id: 'ui-k1', session_uid: 'ui-uid-viva', user_id: 'UI-BRU', body: 'Boa fumada!', created_at: iso(1), profiles: { display_name: 'Bruno' } }];
    C.aoVivoTent.rec = Date.now() - 16000; API.calls.length = 0; __t.aoVivoTick(); await wait(150);
    fx = q('#aovivo');
    check('sem o uid, tenta de novo em 15 s; achado, os brindes e comentários recebidos aparecem na faixa',
      API.calls.indexOf('sessaoUid') >= 0 && /Ana brindou/.test(txt(fx)) && /Bruno: Boa fumada!/.test(txt(fx)));
    API.calls.length = 0; __t.aoVivoTick(); await wait(60);
    check('antes de 90 s, a sessão não consulta de novo', API.calls.length === 0);
    C.aoVivoTent = null;
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return 'hidden'; } }); visDef = true;
    API.calls.length = 0; __t.aoVivoTick(); await wait(60);
    check('nenhuma consulta com a página escondida', API.calls.length === 0);
    delete document.visibilityState; visDef = false;
    var nG = gravadas.length;
    click(q('#aovivo [data-act="aovivo-parar"]')); await wait(150);
    fx = q('#aovivo');
    check('Parar de aparecer desliga live, grava e oferece Aparecer em Fumando agora', __t.sessao().live === false && gravadas.length > nG &&
      gravadas[gravadas.length - 1].live === false && !!fx && !!fx.querySelector('[data-act="aovivo-ligar"]') && document.activeElement === fx.querySelector('[data-act="aovivo-ligar"]'));
    click(q('#aovivo [data-act="aovivo-ligar"]')); await wait(150);
    check('Aparecer em Fumando agora liga de novo', __t.sessao().live === true && !!q('#aovivo [data-act="aovivo-parar"]'));
    __t.sessao(null); __t.setSessionSaver(saverFalso); S.sessions = [FEITA]; S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(60);
    C.liveMissing = true; click(q('[data-act="inicio-abrir"]')); await wait(60);
    check('com a fase 3 ausente, a chave some', !!folha() && !q('#inicio-folha [data-act="inicio-aovivo"]'));
    tecla(document, 'Escape'); await wait(40); C.liveMissing = false;
    var userAntes = C.user; C.user = null; click(q('[data-act="inicio-abrir"]')); await wait(60);
    check('sem login, a chave some', !!folha() && !q('#inicio-folha [data-act="inicio-aovivo"]'));
    tecla(document, 'Escape'); await wait(40); C.user = userAntes;
    C.ownerMismatch = true; click(q('[data-act="inicio-abrir"]')); await wait(60);
    check('com a sincronização pausada (registros de outra conta), a chave some', !!folha() && !q('#inicio-folha [data-act="inicio-aovivo"]'));
    tecla(document, 'Escape'); await wait(40); C.ownerMismatch = false;

    // ---- Fumando agora na Início (2.18.0) ----
    membro({ is_admin: false, suspended: false, unread_msgs: 0, aviso: null });
    semRede();
    C.liveMissing = false; C.meuVivo = null; C.aoVivoTent = { vivos: Date.now(), rec: Date.now() }; // sem consulta automática no meio do teste
    C.vivos = [
      { uid: 'ui-v1', owner_id: 'UI-ANA', display_name: 'Ana', cigar_name: 'Montecristo Nº 4', started_at: iso(25), live_at: iso(1) },
      { uid: 'ui-v2', owner_id: 'UI-BRU', display_name: 'Bruno', cigar_name: 'Partagás Serie D Nº 4', started_at: iso(5), live_at: iso(2) }];
    C.vivosBrindes = { 'ui-v1': ['UI-BRU'] }; C.vivosAt = Date.now(); API.opt.brindados = []; API.opt.comentados = [];
    S.cigars = CIG.slice(); S.sessions = [FEITA]; S.tab = 'inicio'; S.view = 'home'; __t.render(); await wait(80);
    var sv = q('.ivivos'), vc = sv ? sv.querySelectorAll('.vcard') : [];
    check('Fumando agora fica entre o herói e o Clube e lista as sessões com nome, charuto e há N min',
      !!sv && depois('.heroi', '.ivivos') && depois('.ivivos', '.iclube') && vc.length === 2 && /Bruno/.test(txt(vc[0])) &&
      /Partagás Serie D Nº 4/.test(txt(vc[0])) && /há 5 min/.test(txt(vc[0])) && /Ana/.test(txt(vc[1])) && /há 25 min/.test(txt(vc[1])));
    var bv = q('.ivivos [data-act="vivo-brindar"][data-id="ui-v1"]');
    check('Brindar mostra a contagem, com o rótulo "Brindar (N)"', !!bv && bv.getAttribute('aria-pressed') === 'false' && bv.getAttribute('aria-label') === 'Brindar (1)');
    API.calls.length = 0; if (bv) bv.focus(); click(bv); await wait(100);
    bv = q('.ivivos [data-act="vivo-brindar"][data-id="ui-v1"]');
    check('Brindar marca, conta, manda pelo clubApi e mantém o foco', !!bv && bv.getAttribute('aria-pressed') === 'true' && bv.getAttribute('aria-label') === 'Brindar (2)' &&
      JSON.stringify(API.opt.brindados.slice(-1)) === JSON.stringify([['ui-v1', true]]) && document.activeElement === bv);
    click(bv); await wait(100); bv = q('.ivivos [data-act="vivo-brindar"][data-id="ui-v1"]');
    check('Brindar de novo desfaz', !!bv && bv.getAttribute('aria-pressed') === 'false' && bv.getAttribute('aria-label') === 'Brindar (1)' &&
      JSON.stringify(API.opt.brindados.slice(-1)) === JSON.stringify([['ui-v1', false]]));
    click(q('.ivivos [data-act="vivo-comentar"][data-id="ui-v2"]')); await wait(80);
    var cin = q('#vivo-c');
    check('Comentar abre um campo de 1 linha, com até 140 letras e o foco nele', !!cin && cin.tagName === 'INPUT' && cin.maxLength === 140 && document.activeElement === cin);
    digitar(cin, 'Boa escolha!'); __t.rerender(); await wait(100);
    cin = q('#vivo-c');
    check('o texto do comentário sobrevive ao redesenho', !!cin && cin.value === 'Boa escolha!' && document.activeElement === cin);
    click(q('.ivivos [data-act="vivo-enviar"]')); await wait(120);
    check('Comentar envia pelo clubApi e fecha o campo', JSON.stringify(API.opt.comentados.slice(-1)) === JSON.stringify([['ui-v2', 'Boa escolha!']]) && !q('#vivo-c') &&
      document.activeElement === q('.ivivos [data-act="vivo-comentar"][data-id="ui-v2"]'));
    S.sessions = [FEITA, Object.assign({}, VIVA, { live: true })];
    C.meuVivo = { localId: 'ui-viva', uid: 'ui-uid-viva', brindes: [{ nome: 'Ana', em: iso(1) }], comentarios: [{ nome: 'Bruno', body: 'Saúde!', em: iso(0.5) }], at: Date.now() };
    __t.render(); await wait(80);
    vc = qa('.ivivos .vcard');
    check('a sua sessão ao vivo aparece primeiro, como Você, com os brindes recebidos e sem botões',
      vc.length === 3 && /Você/.test(txt(vc[0])) && !vc[0].querySelector('button') && /1 brinde/.test(txt(vc[0])));
    var hr = q('.heroi');
    check('o herói ao vivo mostra o selo e os recebidos', !!hr && /Aparecendo em Fumando agora/.test(txt(hr)) && /Bruno: Saúde!/.test(txt(hr)) && /Ana brindou/.test(txt(hr)));
    check('alvos de 44 px em Fumando agora', qa('.ivivos button').length > 0 && qa('.ivivos button').every(function (b) { return alto(b); }));
    C.vivos = C.vivos.concat([{ uid: 'ui-v3', owner_id: 'UI-CAR', display_name: 'Maria Aparecida dos Santos Sobrenome Comprido', cigar_name: 'Arturo Fuente Opus X Perfecxion Nº 2 Edição Especial de Aniversário', started_at: iso(130), live_at: iso(3) }]);
    __t.render(); await wait(80);
    check('Fumando agora sem rolagem horizontal da página a ' + innerWidth + ' px', document.documentElement.scrollWidth <= innerWidth && /há 2 h 10 min/.test(txt(q('.ivivos'))));
    S.sessions = [FEITA]; C.vivos = []; C.vivosBrindes = {}; __t.render(); await wait(60);
    check('sem ninguém: a mensagem de vazio', /Ninguém do clube está fumando agora/.test(txt(q('.ivivos'))));
    C.vivos = [{ uid: 'ui-v1', owner_id: 'UI-ANA', display_name: 'Ana', cigar_name: 'Montecristo Nº 4', started_at: iso(25), live_at: iso(1) }];
    C.vivosBrindes = {}; __t.render(); await wait(40);
    C.aoVivoTent = null; API.opt.offline = true; API.calls.length = 0; __t.aoVivoTick(); await wait(150);
    check('sem internet: sem erro, com o último resultado', API.calls.indexOf('live') >= 0 && qa('.ivivos .vcard').length === 1 && !/erro/i.test(txt(q('.ivivos'))));
    API.opt.offline = false;
    API.opt.liveErr = { code: 'PGRST202', message: 'Could not find the function public.club_live without parameters' };
    C.aoVivoTent = null; __t.aoVivoTick(); await wait(150);
    check('fase 3 ausente: a seção some e o resto da Início continua', C.liveMissing === true && !q('.ivivos') && !!q('.heroi') && !!q('.iclube'));
    API.opt.liveErr = null; C.liveMissing = false; C.vivos = []; C.meuVivo = null;
    delete navigator.onLine; onDef = false; C.ownerMismatch = true;

    // ---- Largura ----
    membro({ is_admin: false, suspended: false, unread_msgs: 12, aviso: { id: 'av-ui2', body: 'Aviso com uma palavra longuíssima: Supercalifragilisticexpialidocious-e-mais-um-pouco.', created_at: iso(5) } });
    C.membros = 128; C.feed = FEED.slice(); C.feed[0] = Object.assign({}, FEED[0], { cigar_name: 'Arturo Fuente Opus X Perfecxion Nº 2 Edição Especial de Aniversário', profiles: { display_name: 'Maria Aparecida dos Santos Sobrenome Comprido' } });
    S.sessions = [FEITA, Object.assign({}, VIVA, { cigarName: 'Arturo Fuente Opus X Perfecxion Nº 2 Edição Especial de Aniversário' })]; S.tab = 'inicio'; __t.render(); await wait(100);
    check('Início sem rolagem horizontal a ' + innerWidth + ' px', document.documentElement.scrollWidth <= innerWidth);
  } catch (e) {
    check('sem exceção no teste: ' + e.message, false);
  } finally {
    if (visDef) { try { delete document.visibilityState; } catch (e) {} }
    if (onDef) { try { delete navigator.onLine; } catch (e) {} }
    if (lsPerfil == null) localStorage.removeItem('clube-profile'); else localStorage.setItem('clube-profile', lsPerfil);
    if (lsVivo == null) localStorage.removeItem('diario-aovivo'); else localStorage.setItem('diario-aovivo', lsVivo);
    C.liveMissing = bkC.liveMissing; C.vivos = bkC.vivos; C.vivosBrindes = bkC.vivosBrindes; C.vivosAt = bkC.vivosAt; C.meuVivo = bkC.meuVivo; C.aoVivoTent = bkC.tent;
    if (folha()) tecla(document, 'Escape');
    if (__t.sessao && __t.sessao()) __t.sessao(null);
    if (gravAntes && __t.setSessionSaver) __t.setSessionSaver(gravAntes);
    if (cigAntes) __t.setCigarSaver(cigAntes);
    if (apiAntes && __t.setClubApi) __t.setClubApi(apiAntes);
    C.sb = bkC.sb; C.user = bkC.user; C.profile = bkC.profile; C.profileChecked = bkC.checked; C.me = bkC.me; C.clubMissing = bkC.missing;
    C.feed = bkC.feed; C.likes = bkC.likes; C.comments = bkC.comments; C.feedAt = bkC.feedAt; C.membros = bkC.membros; C.configured = bkC.configured;
    C.authMode = bkC.authMode; C.ownerMismatch = bkC.mismatch; C.club = bkC.club; C.feedError = bkC.feedError;
    S.regua = bk.regua; S.cigars = bk.c; S.sessions = bk.s; S.tab = bk.tab; S.view = bk.view; S.step = bk.step; S.proximaMissao = bk.missao; S.contaSec = bk.sec; S.msgVisto = bk.visto; S.acvFilter = bk.acv;
    var t = q('#toast'); if (t) t.hidden = true;
    __t.render(); await wait(80);
  }
  var falhas = R.filter(function (s) { return s.indexOf('FAIL') === 0; }).length;
  return { ok: falhas === 0, falhas: falhas, resultados: R };
})();
