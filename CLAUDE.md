# Diário de Degustação: contexto do projeto

PWA para registrar sessões de degustação de charutos por terço, com cronômetro, foto da anilha, notas de sabor, análise de paladar, gamificação e, opcionalmente, um clube fechado (Supabase).

- **Dono:** Felipe (usuário GitHub `femepeeng`). Responde em português do Brasil.
- **Produção:** https://femepeeng.github.io/diario-charutos/ (GitHub Pages, branch `main`, raiz).
- **Versão atual:** 2.16.0 (28/11/2026), com o Guia de bolso enriquecido. A 2.15.0 consolidou duas versões que não chegaram a ser publicadas (2.13.1 e 2.14.0). Constantes `APP_VERSION` e `APP_BUILD` no topo do script de `index.html`, exibidas no rodapé da home.
- **Repositório local:** `C:\Users\femep\Documents\ClaudeDesing\repo-diario` (clone de `femepeeng/diario-charutos`). O Claude faz commit e `git push` direto para a `main`, com o OK do Felipe; o GitHub Pages publica em 1 a 2 minutos.

## Arquivos

| Arquivo | Papel |
|---|---|
| `index.html` | App inteiro: HTML, CSS e JS em um arquivo, sem build e sem framework |
| `sw.js` | Service worker. Página e `config.js` vêm da rede primeiro; o resto vem do cache primeiro. Cache `diario-v2`. Mudou um asset em cache? Suba a versão do cache |
| `config.js` | `window.CLUBE_CONFIG = {url, key}` do Supabase. **Vazio = clube desativado** (o app funciona só como diário local) |
| `supabase.js` | Bundle UMD de `@supabase/supabase-js@2.117.2`, vendorizado para funcionar offline |
| `manifest.webmanifest`, `icon-*.png` | Instalação como app |
| `supabase/supabase-clube.sql` | Fase 1: esquema, RLS e funções do clube. **A pasta `supabase/` não vai para o GitHub** (repo público; o SQL gera o código de fundador de uso único). Está no `.gitignore` |
| `supabase/supabase-clube-fase2.sql` | Fase 2 (app 2.9.0): administração, mensagens, avisos e suspensão. Aplique depois da fase 1; se rodar a fase 1 de novo, rode a fase 2 logo em seguida (a fase 1 recria funções e permissões na versão anterior). **Publique o SQL antes do app**; o app tolera a ordem inversa e esconde os painéis novos |
| `supabase/tests/fase2.test.mjs` | 31 casos das regras de acesso num Postgres embutido (PGlite 0.3.0, instalado em `supabase/node_modules` com `npm install`), com stubs de `auth`, `storage` e do privilégio padrão do Supabase |

## Arquitetura

- **Offline-first.** IndexedDB `diario-degustacao` (versão 2), com os stores `cigars`, `sessions`, `photos` (blobs) e `tombstones`. O celular é a fonte da verdade; a nuvem é cópia e vitrine do clube.
- **Render.** Função `render()` com `innerHTML` a partir de `state`. Eventos são delegados por `data-act` (click), `data-input` (input) e `data-change`/ids (change). Na tela de sessão, a edição fica em `draft` e é salva com debounce (`scheduleSave` → `flush` → `put`).
- **Sincronização** (`sync()`, só se `config.js` estiver preenchido e o usuário for membro): sobe fotos ainda não enviadas, aplica tombstones, faz upsert por `(owner_id, local_id)`, puxa os registros próprios e mescla por `client_updated_at` (last-writer-wins). A chave localStorage `clube-owner` impede misturar diários de contas diferentes no mesmo aparelho.
- **Clube:** login por e-mail e senha (o SMTP padrão do Supabase só envia para a equipe do projeto, por isso "Confirm email" fica desligado), convite por código (`join_club`, `create_invite`), feed de sessões com `visibility='club'` e `status='concluida'`, brindes (tabela `reactions`, `cloud.likes`; até a 2.12 eram "curtidas"), comentários e `delete_my_account` (LGPD). As regras de acesso foram testadas em Postgres (36 casos).
- **Administração do clube (fase 2):** `club_me()` devolve o estado de quem chama (administrador, suspenso, mensagens não lidas, aviso não lido mais recente) e registra o último acesso a cada 10 min. Conversa por inscrito em `messages` (escrita só por `send_message`), avisos em `announcements`, funções `admin_*` que checam `is_admin()`. Membros só leem `id, display_name, is_admin, created_at` dos perfis; o resto sai pelas funções. Suspenso deixa de ser membro (`is_member()`), perde feed e sincronização, e as sessões dele somem do feed, mas a conversa continua. **O dono sempre lê e apaga os próprios registros** (políticas `cigars_owner_read`/`_delete` e `sessions_owner_read`/`_delete`): se a nuvem devolver lista vazia ao dono, a `mergeRemote` apaga do celular tudo o que já tinha subido. Pelo mesmo motivo, `canSync()` só libera com o estado do clube confirmado nesta sessão (`cloud.me` ou `cloud.clubMissing`). No app, a camada `clubApi` faz as chamadas e `refreshClub()` atualiza ao abrir, ao voltar para o app (no máximo 1x/min) e ao abrir o Perfil.
- **Backup:** exporta e importa JSON `{app:'diario-degustacao', version:1, cigars, sessions, photos:[{id, dataUrl}]}`.

## Modelo de dados (local)

- **cigar:** `id, name, origin, vitola, strength(1-5), status, expected, pairing, wrapper, order, bandId, updatedAt, syncedAt`
  - `status` é uma lista separada por vírgula com `cesta` e/ou `estoque`. Vazio = `historico`, exibido como **Arquivo**.
  - `wrapper` é uma chave de `WRAPPERS` (connecticut, habano, corojo, camaroes, sumatra, maduro, natural, cubana, matafina).
- **session:** `id, cigarId, cigarName, status('aberta'|'concluida'), visibility('club'|'private'), createdAt, endedAt, moment, drink, thirds[3]{notes[], intensity, text}, strength, burn, draw, feel, rating(0-10, passo 0,5), rebuy, comment, timer{acc, running, resumedAt}, durationMin, bandId, mission, updatedAt, syncedAt`
  - `mission` e o progresso de lições (`localStorage diario-licoes`) não sobem para a nuvem.
- **cesta** (`localStorage diario-cesta`, lido por `cestaLoad` e gravado por `cestaPersist`): `{v:1, size(3-8), seg('todos'|'c'|'f'|'n'), fora[], enviados[]}`.
  - `fora` guarda as trocas (nomes normalizados, até 200).
  - `enviados` guarda até 20 pedidos `{id, em, seg, itens[{key, name, bitola, origin, strength, wrapper, cigarId, veio}], texto}`. Cada item guarda os dados do charuto, e não o id do catálogo (`linha-índice`), que muda quando o catálogo é atualizado.
  - Fica só no aparelho: fora do backup e do clube. Valor ausente ou inválido volta ao padrão (tamanho 5, Todos). Apagar os registros do aparelho (troca de conta, `wipeLocalForAccount`) também a zera.

## Funcionalidades por área

- **Navegação** (2.11.0): a barra tem Início, Acervo e Conta e cabe inteira a 360 px. A Conta tem as sub-abas Histórico, Paladar, Cesta e Perfil, para todos, com ou sem login no clube.
  - Tocar em Conta abre o Perfil quando chegou mensagem desde a última vez que o Perfil foi desenhado (`msgNaoVista()`: não lidas acima de `state.msgVisto`, só na memória). `viewHome` grava o visto ao desenhar o Perfil.
    - Quando as não lidas caem com o Perfil fechado (lidas em outro aparelho, saída da conta), o visto volta a 0 (2.12.1). O celular não sabe se chegou mensagem nova junto com a queda, então as que sobraram contam como não vistas. Custo aceito: depois de ler só parte das conversas em outro aparelho, a Conta abre uma vez a mais em Mensagens.
    - Para o administrador, o desvio abre o painel já em Mensagens.
    - O ponto na Conta e no Perfil continua aceso enquanto houver mensagem não lida (`novaMsg()`). Na sub-aba, ele fica no canto do botão, fora do alcance da reticência.
  - Sem mensagem nova, a Conta abre a última sub-aba usada nesta sessão do app (`state.contaSec`, só na memória) ou, na primeira vez, o Histórico.
  - A faixa "Há registros novos sem backup" (numa linha só, 2.13.0) e o resumo do diário (no Acervo e no Histórico) ficam abaixo das abas, para a barra e as sub-abas não mudarem de lugar. Pelo mesmo motivo, o cartão "Sessão em andamento" também fica abaixo das abas; ele não aparece na Início, onde o herói faz esse papel (2.13.0). A barra tem `aria-label="Seções"`; as sub-abas cortam o rótulo com reticências quando o texto do sistema está grande.
  - Os valores de `state.tab` não mudaram (`historico`, `paladar`, `cesta` e `conta`, que é o Perfil). O botão da Conta na barra leva `data-hub` e fica marcado em qualquer sub-aba (`CONTA_SECS`, `isContaSec`). Os atalhos que apontam para uma sub-aba abrem direto nela: o nível do cabeçalho abre o Paladar, e "Fazer backup", "Ir para Conta" e o aviso do Início abrem o Perfil.
  - `viewHome` grava `state.contaSec` sempre que desenha uma sub-aba da Conta, inclusive quando o código muda `state.tab` direto (por exemplo, ao apagar uma sessão).
- **Resumo do diário** (topo do Acervo e do Histórico, 2.15.0): 4 cartões em grade de 2 × 2, sem carrossel (`resumoHtml`, com os números de `resumoDiario`, no `@pure:inicio`): sessões e quando foi a última, nota média e quantas têm nota, favorito (maior nota; no empate, a mais recente) com a nota, e charutos em estoque com o número de origens. A linha do Paladar continua com os 3 cartões de antes.
- **Acervo:** filtros Todos/Estoque/Arquivo (a Cesta, que é lista de compra, saiu dos filtros na 2.15.0 e fica só em Conta › Cesta), botões Cesta e Estoque nos cartões, editar e remover charuto, ficha do charuto (formato pela bitola, capa, terroir, corte) e sugestão da próxima degustação, só entre os charutos em Estoque (`suggestion()`, a mesma do herói da Início).
- **Sessão:** começa por `iniciarSessao(c, {moment})` (folha da Início e "Iniciar sessão" do Acervo), que avisa se já há sessão aberta, cria a sessão com `newSession`, grava pelo `sessionSaver` e entra nela. O botão "Início" da barra da sessão volta para a Início (`leaveSession`; até a 2.12 ia para o Acervo). Cronômetro, momento (pré-preenchido com o da última sessão), bebida (2.15.0: um select com 21 opções em 3 grupos, `BEBIDAS`, e "Outra (digitar)", que abre um campo de até 60 letras; o valor continua em `drink`, e um valor fora da lista aparece no campo), foto da anilha (câmera ou galeria), notas por terço na roda de sabores, missão de aroma, dicas do guia por terço e fechamento com força, queima, tiragem, bem-estar (alerta de mal-estar), nota, recompraria, impressão e visibilidade.
  - **Encerrar** (`finishSaved`, 2.12.1): "Sessão salva no diário" e o anúncio de nível ou conquista só aparecem depois que a gravação confirma. Se falhar, fica o aviso de falha, sem nada por cima.
  - **Roda de sabores** (2.12.0): 80 opções em 11 famílias, no bloco `@pure:sabores`.
    - `FAMILIES` guarda as famílias com os nomes das notas. `NOTA_INFO` guarda, por nome, o que a nota lembra, os sinônimos da busca, a opção geral da família e o tipo (aroma, gosto ou sensação). Boca reúne os 5 gostos e 4 sensações.
    - A base é a roda Cigar Advisor/Famous Smoke, na versão em português do Blog Charutos Online, juntada aos 28 sabores de antes e a 17 termos comuns.
    - A roda fechada mostra as famílias; tocar numa abre a família na roda inteira (`rodaSvg`).
    - Embaixo, o cartão ensina com "Lembra" e "Para treinar" (`rodaCartao`). Seguem os chips do terço (`rodaChips`) e a busca pelo nome, que ignora acento e acha os nomes da imagem, como chumbo e caju (`buscaSabores`).
    - Os 28 nomes de antes não mudaram. Quatro trocaram de família: Doce foi para Boca, Feno para Plantas, Tostado para Tostados e Floral para Flores. A missão da família antiga continua aceitando cada um (`LEGACY_MISSAO`, em `missionHit`).
    - A missão é sorteada entre as 10 famílias de aroma (`MISSION_FAMS`). O botão "Abrir na roda" abre a família e rola até a roda, a única rolagem automática da tela.
    - O anel fino de fora também abre a família ao toque. Chips, resultados da busca e "Abrir na roda" têm 44 px.
    - O estado da roda fica só na memória (`state.rodaFam`, `rodaFoco` e `saborQ`) e é zerado ao entrar na sessão e ao trocar de terço (`rodaReset`).
    - O redesenho da sessão devolve o foco ao campo de busca ou ao mesmo botão da roda, do cartão, dos chips ou da busca (`rodaFocoAntes`/`rodaFocoDepois`).
    - `rodaFit` encolhe o rótulo que não cabe na fatia. Ele roda de novo quando uma fonte termina de carregar depois do redesenho (2.12.1).
    - O toque acha a nota pelo texto (`notaIdx`). Assim, uma nota que não é texto, vinda de um backup editado à mão, também sai pelo chip.
    - Ao tirar o último chip, o foco vai para a roda, nunca para a busca, que abriria o teclado. "Abrir na roda" com o foco passa o foco para a primeira nota.
- **Histórico** (Conta › Histórico): duas sub-abas.
  - **Sessões:** detalhe, edição com troca de charuto e de duração, ajustar a força no Acervo e adicionar charuto avulso ao Acervo.
  - **Lado a lado** (era a aba Comparar até a 2.9.0): duas sessões em tabela e, embaixo, os 3 charutos do catálogo mais parecidos com o da nota maior (`similarTo`).
- **Paladar** (Conta › Paladar): jornada (níveis Iniciante → Mestre, 15 conquistas calculadas do diário; na Harmonizador, bebidas iguais com maiúscula ou espaço diferentes contam uma vez), análise (força × nota, sabores acima e abaixo da média, ranking, força esperada × sentida, hábitos) e Escola do charuto (8 lições).
- **Início** (aba de abertura, redesenhada na 2.13.0): herói, Clube, Guia de bolso e Seu diário, nessa ordem. As funções puras ficam no bloco `@pure:inicio`.
  - **Herói** (`heroiHtml`): sem sessão, "Iniciar sessão" (56 px) abre a folha de baixo "Iniciar sessão" (`abrirFolha`, desenhada em `#inicio-folha`, fora do `#app`), com as abas Estoque, Acervo (busca sem acento) e Avulso, o momento e "Começar sessão". Embaixo do botão, a sugestão do Estoque (`suggestion()`, só do Estoque: a Cesta é lista de compra), que abre a folha com o charuto escolhido, e a última sessão (`ultimaSessaoTexto`). Com o diário vazio, a linha "Seu diário está vazio…" com Adicionar e Importar fica dentro do herói, e a folha abre no Avulso.
    - Com sessão aberta, o herói vira o cartão dela: relógio hh:mm:ss (`relogioTexto`), que só corre com a Início na tela, a página visível e o cronômetro correndo (`inicioTick`, intervalo de 1 s); com o cronômetro pausado, o ponto para de pulsar e o sobretítulo diz "· pausada". "Retomar sessão" e "Encerrar", que entra direto no Fechamento (`state.step=3`).
  - **Folha "Iniciar sessão":** escolher um charuto ou um momento redesenha a folha sem mexer na rolagem, e "Começar sessão" fica preso ao pé dela quando a lista é longa (`.ifacao`, sticky). Com a folha aberta, o `#app` fica `inert` (sem foco nem leitor de tela atrás dela), e os avisos rápidos (`#toast`, z-index 50) aparecem por cima. Tocar de novo na aba ativa não apaga a escolha. O momento desmarcado na folha fica vazio na sessão; sem a folha (Acervo), vale o último momento.
  - **Clube** (`clubeInicioHtml`, só com `cloud.configured`): membro deste aparelho (perfil guardado em `clube-profile`) ainda sem confirmação vê "Conectando ao clube…" ao abrir o app, ou "Sem conexão com o clube…" sem internet com o login vencido, e nunca o convite. Sem login, o cartão de convite, com "Entrar com convite" (Perfil em Criar conta) e "Já tenho conta" (Perfil em Entrar). Suspenso, uma linha. Membro: número de membros (`cloud.membros`, contagem de `profiles` feita com o feed e guardada no cache `clube-feed`), Mensagens com o selo das não lidas, Avisos (os dois abrem o Perfil e rolam até a conversa ou os avisos depois de eles chegarem do clube, por `state.rolarPara`, consumido no fim do `render()`; somem sem a fase 2 do SQL), o aviso não lido com Ver e Dispensar (que leva o foco para Avisos), e as 2 últimas degustações com Brindar e Comentários. Feed vazio que não carregou mostra a falha ("Não foi possível carregar…" com "Tentar de novo", ou "Sem internet…"), e não "Nenhuma degustação". A Início recarrega o feed quando ele tem mais de 5 min, com a página visível, e tenta de novo no máximo a cada 5 min (`inicioFeed`); ao voltar a internet, recarrega na hora.
  - **Guia de bolso** (`guiaInicioHtml`): 13 tópicos desde a 2.16.0 (os 7 de antes, enriquecidos, e Envelhecimento, Umidor e climatização, Tiragem travada, Regiões produtoras, Degustação passo a passo e Ritual e atenção plena), todos tirados de *O Guia Definitivo do Charuto*, com texto próprio. A Dica do dia (dia do ano mod 13) fica em destaque e os outros 12 tópicos vão em grade de 2 colunas, cada um com sua ilustração (`GUIDE_ILLS`, no `@pure:guia`, com o tamanho dado pelo CSS: 76, 44 e 72 px no detalhe). O detalhe de cada tópico tem seções (h3 e listas, título de 28 px). Regiões produtoras monta a lista a partir de `TERROIR`, o mesmo texto da ficha do Acervo, que agora fica no `@pure:guia`. Fora do guia, de propósito: técnicas que levam a fumaça aos pulmões, laser e indução, o "ângulo de fumada" (mapa da língua) e números contraditórios do livro. Três ferramentas no detalhe do tópico: Conservação (`humidorStatus`; 65–70% ideal, 70–75% faixa de reidratação, acima de 75% mofo, 24 °C ou mais risco do besouro), Corte (`cutTipOf` por vitola) e Ritmo (marcador de baforada de 30, 45 ou 60 s).
  - **Seu diário** (`diarioInicioHtml`): nível e pontos que faltam (`nivelProgresso(journey())`), conquistas e a missão da próxima sessão (`state.proximaMissao`, sorteada uma vez por abertura do app; a `newSession` usa e limpa). Sem sessão concluída, a linha diz "Missão da primeira sessão".
- **Cesta** (Conta › Cesta; entrou na 2.10.0 no lugar da aba Comparar): monta um pedido de 3 a 8 charutos para o Felipe mandar à loja pelo WhatsApp. O app só escreve a lista, sem preço, loja nem link.
  - **Montagem** (`cestaPlan`, pura):
    - Primeiro entram os charutos do Acervo com Cesta.
    - Depois, até ⌊N/3⌋ de **Repor**: provados cuja resposta mais recente de "Recompraria" é Sim, fora o que está em Estoque. O Repor de sessão avulsa (sem Acervo e sem catálogo) leva ao pedido a força sentida na sessão mais recente que a registrou e, quando a marca é conhecida, a origem e a capa que `cigarAttrs` deduz dela; sem marca conhecida, ficam vazias.
    - O resto são **Novos** do catálogo, pela afinidade (`curate`). De preferência sem repetir linha e com no máximo 2 da mesma marca; se faltar candidato no filtro (Nacionais têm só 3 linhas), a cesta repete linha e depois marca.
    - O filtro de origem (Todos/Cubanos/Fora de Cuba/Nacionais) vale para a cesta e para o Catálogo.
    - "Trocar" passa a vaga ao próximo candidato; "Desfazer trocas" esvazia a lista de trocas.
    - Charuto do Acervo sem origem conhecida só entra no filtro Todos.
  - **Pedido:** o texto (`pedidoTexto`) sai em "Olá! Gostaria de fazer um pedido:", com uma linha "1 Nome (bitola)" por charuto, usando o nome e a bitola do catálogo.
    - "Enviar pedido (WhatsApp…)" usa `navigator.share` e só aparece quando ele existe.
    - "Copiar" usa `navigator.clipboard`. Quando falha, seleciona o texto (a seleção sobrevive ao redesenho), não guarda o pedido e mostra "Já enviei", que o guarda enquanto a cesta mostrar o mesmo texto (`state.cestaCopia`).
    - Os dois guardam o **pedido enviado**, apagam as trocas e remontam a cesta sem os nomes enviados, para o pedido da loja seguinte.
  - **Pedidos enviados:** um bloco por pedido, cada charuto com "Chegou".
    - "Guardar no estoque" (`chegadaPlan`, pura) usa os dados do envio: tira Cesta e põe Estoque no que já está no Acervo, cria o que falta e deixa na Cesta o que não chegou.
    - O pedido só sai depois que todas as gravações confirmam (`put` devolve `true` ou `false`). Se uma falha, o estado volta ao que está gravado (`loadAll`; se nem a leitura funcionar, ao que era antes do toque), o pedido fica e o aviso pede para tentar de novo. Um toque por vez (`state.pedGuardando`): enquanto grava, o botão daquele pedido mostra "Guardando…" e fica desativado.
    - Há também "Reenviar" (se o compartilhamento falhar, copia o texto e avisa) e "Descartar", com confirmação. Cada "Chegou" diz o nome do charuto ao leitor de tela.
  - **Catálogo** (ex-Para provar): catálogo de referência (`CAT_LINES`/`CAT_ITEMS`, 475 charutos), ordenado pelo perfil de paladar (`tasteProfile` → `curate`), com busca e "Adicionar à cesta" (cria o charuto no Acervo com status `cesta`, que entra na cesta montada).
    - O que já foi provado sai da lista, mas aparece na busca com a nota.
    - Com menos de 3 sessões com nota, a ordem segue a força de referência, de suave a média.
    - Os selos "Na cesta" e "Pedido enviado" marcam o que já está na montagem ou a caminho.
    - O perfil e os selos são calculados uma vez por desenho da aba (`cestaPerfil`, `cestaSelos`; `cestaPlan` aceita o perfil pronto em `opt.P`). A busca e o "Mostrar mais" os reaproveitam, sem remontar a cesta a cada tecla.
  - **Reforço do Acervo** (2.10.0): charutos com Cesta ou Estoque ainda sem nota reforçam de leve a marca, a linha, a origem, a capa e o formato deles (`ACV_W`, teto de 0,6 por item). O motivo aparece como "Parecido com o que você tem no Acervo: …".
- **Clube:** feed, brindes e comentários. Fora da barra de abas: abre pela coroa no cabeçalho ou por "Ver tudo" na Início. Brindar usa o ícone de duas taças (`CHEERS_ICON`); o botão diz "Brindar", o rótulo acessível é sempre "Brindar (N)" e o estado fica só no `aria-pressed` (o nome não muda com o estado, WCAG 2.5.3). A degustação aberta (`post`) volta para onde foi aberta (Início, Clube ou a sessão no Histórico), na mesma rolagem (`state.postDe`). Depois de um redesenho, o foco volta ao botão que o tinha (mesmo `data-act` e `data-id`, na mesma posição entre os iguais).
- **Perfil** (Conta › Perfil; até a 2.10.0 era o conteúdo da aba Conta): login, backup e atalho para o guia.
  - **Inscrito:** painel Mensagens (conversa com a administração e avisos). Aviso não lido vira cartão na seção Clube da Início (2.13.0); mensagem não lida acende um ponto na aba Conta e na sub-aba Perfil.
  - **Administrador:** painel Administração com Inscritos (suspender/reativar, tornar/tirar administrador, com confirmação), Mensagens (caixa de entrada por inscrito), Avisos e Convites (gerar link, usos, desativar).

### Catálogo da curadoria

- Vem das listas de compra que o Felipe consulta (cubanos, fora de Cuba e nacionais, de 19/11/2026). Entram **só nome, bitola e origem**: preço, loja, código e contato ficam de fora (Lei 9.294/1996, art. 3-A). Caixas, latas, petacas e amostradores viram um item só, ou saem quando não são charutos (purera, umidor).
- `CAT_LINES`: `[marca, linha, país, capa, força, segmento]`. A força é uma referência aproximada por linha, de classificações públicas de fabricantes e da crítica. Sem consenso seguro, fica `null`, e o mesmo vale para país e capa (vazios). Não preencha por palpite.
- `CAT_ITEMS`: `[nome, bitola, força do item, capa do item ('-' = nenhuma)]`. Bitola vazia onde a lista não traz o dado ou traz um valor incoerente.
- Para atualizar com uma lista nova: acrescente linhas e itens, rode `node tests/curadoria.test.js` (ele barra preço, loja e códigos) e `node tests/cesta.test.js`, e suba a versão. Os ids de item (`linha-índice`) mudam quando se insere um item no meio da lista; por isso os pedidos enviados guardam os dados de cada charuto, e não o id.

## Regras e restrições

- **Deploy:** por `git push` a partir do repositório local (acima). Se o Felipe estiver só no celular, ele também pode subir arquivos pela interface web do GitHub.
- **Toda entrega atualiza `APP_VERSION`/`APP_BUILD`** (MAIOR.MENOR.CORREÇÃO: correção = último número, recurso = do meio, estrutura = primeiro).
- **Mudanças de dados sempre compatíveis com registros existentes.** Os dados ficam no IndexedDB dos usuários; nunca quebre a leitura de backups antigos. Campo novo de cigar ou session que deva sincronizar exige coluna no SQL (`alter table ... add column if not exists`) e mapeamento em `cigarRow`/`rowToCigar` ou `sessionRow`/`rowToSession`.
- **Nunca** coloque a chave `secret`/`service_role` no app ou no repositório. A publishable/anon é pública por natureza.
- **Conteúdo:** sem preços, lojas ou links de compra no app (Lei 9.294/1996, art. 3-A, restringe propaganda de fumígenos por meio eletrônico). Nada que ensine a tragar. Informação técnica deve ser conservadora; onde não há consenso, o texto diz isso.
- **UI:** mobile-first (testar em 360 a 390 px, sem rolagem horizontal), tema escuro por padrão com tema claro via tokens CSS, fontes Bricolage Grotesque, IBM Plex Sans e IBM Plex Mono, alvos de toque de pelo menos 44 px, sem emoji como ícone.
- **Testes:**
  - **Funções puras:** `node tests/guia.test.js`, `node tests/curadoria.test.js`, `node tests/clube.test.js`, `node tests/cesta.test.js`, `node tests/sabores.test.js` e `node tests/inicio.test.js` testam o que fica entre os marcadores `/* @pure:guia */`, `/* @pure:curadoria */`, `/* @pure:clube */`, `/* @pure:cesta */`, `/* @pure:sabores */` e `/* @pure:inicio */` (fecham com `/* @end:... */`). O teste da Cesta carrega a curadoria junto, o da roda carrega o `/* @pure:base */` (o `esc`), e o da Início carrega a base e a roda (o `normSabor`).
  - **Funções que gravam:** `node tests/app.test.js` roda `put`, `pedGuardar`, `enviadosHtml`, `wipeLocalForAccount`, `flush`, `finishSaved` e `iniciarSessao` (extraídas de `index.html` pelo nome, casando as chaves) num `vm` com o armazenamento trocado por dublês: gravação pendente, que falha, dois toques, "Guardando…", aviso do fim da sessão e troca de conta.
  - **SQL:** `node supabase/tests/fase2.test.mjs` testa o SQL do clube no PGlite.
  - **Interface:** `tests/ui-guia.js`, `tests/ui-curadoria.js`, `tests/ui-clube.js`, `tests/ui-cesta.js`, `tests/ui-sabores.js` e `tests/ui-inicio.js` rodam no navegador com o app aberto: `eval(await (await fetch('/tests/ui-guia.js?' + Date.now())).text())`. O `?` evita a cópia do service worker.
    - Eles não gravam nada: trocam charutos e sessões só na memória, com `syncedAt = updatedAt` para nunca subirem ao clube, e restauram no fim, inclusive `state.tab` e `state.contaSec`.
    - O `ui-guia.js` também confere a navegação da Conta. Nessa seção ele tira o login só na memória (`cloud.user`), para valer a regra sem mensagem nova e nenhum toque chamar o clube, e liga a faixa de backup pelas chaves `diario-dirty` e `diario-last-backup` (restauradas no fim). Guarda `state.msgVisto` no começo e devolve no fim. Com `config.js` vazio, as três verificações que dependem do clube entram como "pula".
    - O `ui-clube.js` também troca o cliente Supabase e o `clubApi` por versões falsas em memória (ganchos `__t.cloud`, `__t.setClubApi`, `__t.refreshClub`, `__t.canSync`) e restaura `state.msgVisto`. Ele e o `ui-inicio.js` ligam `cloud.ownerMismatch` enquanto o membro falso está montado: o `canSync()` fica falso, e um sync perdido não mexe no navegador de teste.
    - O `ui-inicio.js` confere a folha "Iniciar sessão", o herói nos três estados, o relógio (gancho `__t.inicioTick()`, que só lê se ele está correndo, inclusive com a página escondida), o Clube como membro, sem login, suspenso e sem configuração, o Seu diário, Brindar em todas as telas do clube e a largura. Ele tira o login só na memória, troca o gravador da sessão por um falso e, no Clube, usa um cliente Supabase e um `clubApi` falsos, sem rede.
    - O `ui-guia.js` confere a grade do Guia de bolso: 13 cartões, a dica do dia em destaque, 2 colunas, as ilustrações de 76, 44 e 72 px, um tópico novo com seções e o título do detalhe sem quebrar palavra (28 px).
    - O `ui-sabores.js` abre uma sessão falsa só na memória (`__t.sessao`) e troca o gravador da sessão por um falso (`__t.setSessionSaver`). Assim, marcar notas na roda não grava no IndexedDB. Ele também confere a lição "Treinando o paladar" sem abri-la, porque abrir grava a leitura.
    - O `ui-cesta.js` e o `ui-curadoria.js` guardam e restauram o estado da Cesta (gancho `__t.cesta` e `localStorage diario-cesta`), mesmo quando uma verificação quebra no meio (`try/finally`). O `ui-cesta.js` também troca `navigator.share` e `navigator.clipboard` por versões falsas e clica em "Já enviei", que só grava na Cesta.
  - **À mão:** os botões "Adicionar à cesta" e "Guardar no estoque" gravam no diário; confira-os num navegador sem login no clube e apague depois os charutos de teste. No navegador embutido do app desktop, a área de transferência real falha, e o "Copiar" cai na seleção do texto. Python não roda nesta máquina; sirva a pasta com Node (preview `diario` no `.claude/launch.json` da pasta ClaudeDesing). Teste em 360 e 390 px, nos temas claro e escuro.
- **Privacidade:** backups JSON contêm dados pessoais e fotos; não versionar (`*.json` está no `.gitignore`). O `migracao-diario.json` foi removido na 2.6.1 (ainda existe no histórico do Git).

## Pendências conhecidas

1. Recuperação de senha depende de SMTP próprio (por exemplo Brevo ou Resend); hoje o administrador apaga o usuário e reconvida.
2. Erros HTTP 400 no console com o clube logado, provavelmente downloads de fotos de anilha ausentes no Storage: investigar.
3. Home em formato de blog: artigos tirados do guia. A lista de "charutos para provar" já existe, no Catálogo de Conta › Cesta (2.10.0).
4. Catálogo da curadoria: 272 dos 475 itens estão sem força de referência e 96 sem país. Preencher só com fonte verificável (site do fabricante ou review publicada), nunca por palpite.
5. Clube: mensagens chegam quando o app abre (sem tempo real nem notificação push; push exigiria servidor e, no iPhone, app instalado).
6. Ideias em aberto: quantidade em estoque com baixa automática ao encerrar sessão, perfil do membro no clube com conquistas, quiz do guia valendo pontos, canal beta com IndexedDB separado.
