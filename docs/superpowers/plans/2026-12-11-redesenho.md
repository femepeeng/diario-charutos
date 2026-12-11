# Redesenho do Diário (2.32.0 a 2.36.0): plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganizar o app em 5 abas embaixo (Hoje, Diário, Cesta, Catálogo, Aprender) com identidade em madeira, em 5 versões publicáveis.

**Architecture:** Tudo no `index.html` (sem build). A identidade é CSS (tokens, textura SVG em data URI, folheado em gradiente). A navegação reaproveita os valores de `state.tab` de hoje e acrescenta `aprender` e `catalogo`; Perfil (`conta`) e Clube (`clube`) saem da barra e vão para ícones do cabeçalho. As funções puras novas entram no `@pure:inicio`.

**Tech Stack:** HTML, CSS e JS puro; testes Node `vm` (`tests/*.test.js`) e de interface no navegador (`tests/ui-*.js`, preview `diario`, porta 8765).

**Spec:** `docs/superpowers/specs/2026-12-11-redesenho-design.md`

## Global Constraints

- Sem SQL, sem mudança de dados, backup, clube ou chaves de localStorage; pontos, selos de lido e conquistas iguais.
- Alvos de 44 px; 360 e 390 px sem rolagem horizontal; temas claro e escuro.
- Texto sobre textura com contraste de 4,5:1 ou mais (medido no navegador).
- Escuro: fundo `#1C110A`, cedro `#7A4222` a `#4E2814`, latão `#C9A45C` com texto `#1C110A`, creme `#F4E7D2`, secundário `#C2AE94`. Claro: fundo perto de `#F3E4CC`, texto `#2B1A10`.
- Títulos em Fraunces; corpo IBM Plex Sans; números IBM Plex Mono. Sem emoji, sem imagens novas.
- Nunca editar à mão os três `<script id="tour-…">`. Commit com `git add` arquivo por arquivo; `tests/_antigo-*.js` fora.
- Cada versão atualiza `APP_VERSION`/`APP_BUILD` (conferir `date`), CLAUDE.md e os testes que dependem dela.

## Review Focus

- Atalhos antigos que apontam para `state.tab` (nível do cabeçalho, "Fazer backup", aviso da Início, "Ver tudo" do clube, apagar sessão): todos precisam cair numa aba que a barra marca.
- Telas com Voltar (sessão, Régua, Mapas, Catálogo vindo da ficha, guia, post do clube): a barra não aparece e o Voltar devolve o lugar de antes.
- Mensagem nova do clube sem a aba Conta: o ponto tem que aparecer no ícone do Perfil, e o admin continua chegando em Mensagens.
- Textura no tema claro e em `prefers-reduced-transparency`/impressão: o texto continua legível.
- Rolagem do conteúdo atrás da barra fixa: o fim da página não pode ficar escondido sob a barra nem sob a área segura do iPhone.

---

### Task 1: 2.32.0, identidade em madeira

**Files:** Modify `index.html` (link de fontes, `:root`, tema claro, `body`, `.card`, `.panel`, `.btn.primary`, herói, `<meta theme-color>`, script do `<head>`, `temaTroca`); `tests/ui-tema.js` (cores da barra do sistema); CLAUDE.md.

**Interfaces:** Produces as classes `.cedro` (cartão de destaque) e `.lat` (filete de latão), e os tokens `--wood-grain` (imagem do veio) e `--veneer` (gradiente do folheado), usados pelas tasks 2 a 5.

- [ ] Step 1: `ui-tema.js` passa a esperar `theme-color` `#1C110A` (escuro) e `#F3E4CC` (claro); rodar e ver falhar.
- [ ] Step 2: Fonte Fraunces (opsz 9..144, 600 e 700) no lugar da Bricolage; `--f-display:'Fraunces', Georgia, serif`; h1 e h2 em 700.
- [ ] Step 3: Tokens escuros e claros da Global Constraints; `--ember` vira o latão (o acento de todo o app), `--ember-ink` o texto do botão.
- [ ] Step 4: `body` com `background-image: var(--wood-grain)` fixo (SVG `feTurbulence` `baseFrequency="0.0035 0.11"`, `numOctaves="3"`, `seed="11"`, em data URI, um por tema); `.card` e `.panel` com `var(--veneer)` e filete interno de latão; herói da Início e "Sessão em andamento" com `.cedro`; `.lat` sob o cabeçalho.
- [ ] Step 5: `theme-color` novos no `<meta>`, no script do `<head>` e no `temaTroca`.
- [ ] Step 6: Medir no navegador o contraste de `--fg`, `--muted`, `--faint` e do botão principal sobre `--surface`, `--bg` e o cedro nos dois temas (4,5:1); ajustar tokens até passar.
- [ ] Step 7: Rodar os 11 testes Node e os 14 de interface; versão 2.32.0; commit.

### Task 2: 2.33.0, barra de 5 abas e cabeçalho de uma linha

**Files:** Modify `index.html` (`viewHeader`, `viewHome`, `CONTA_SECS`/`contaTabs`, caso `tab` do clique, `viewEstudo` e o Voltar dele, CSS da barra); `tests/ui-guia.js` (navegação), `tests/ui-tema.js`, `tests/ui-inicio.js`, `tests/ui-catalogo.js`; CLAUDE.md.

**Interfaces:**
- Produces `ABAS=[['inicio','Hoje'],['diario','Diário'],['cesta','Cesta'],['catalogo','Catálogo'],['aprender','Aprender']]` e `DIARIO_SECS=[['historico','Sessões'],['acervo','Acervo'],['paladar','Paladar']]`.
- `abaDe(tab: string) -> string`: qual botão da barra fica marcado (`historico|acervo|paladar → diario`; `conta|clube → ''`), no `@pure:inicio`, com teste em `inicio.test.js`.
- `state.diarioSec` (só na memória, padrão `historico`): a parte do Diário aberta por último, como o `contaSec` de hoje.
- `state.tab='aprender'` mostra, nesta versão, o Guia de bolso e a Escola como estão (a Task 4 troca pelo hub).

- [ ] Step 1: `inicio.test.js`: `abaDe('acervo')==='diario'`, `abaDe('conta')===''`, `abaDe('inicio')==='inicio'`, `abaDe('catalogo')==='catalogo'`; ver falhar; implementar; passar.
- [ ] Step 2: Cabeçalho de uma linha: "Diário" (Fraunces), nível e pontos (abre o Paladar), botões de 44 px Tema, Clube e Perfil (`data-act="tab" data-id="conta"`, com o ponto de `novaMsg()` e rótulo "Perfil, nova mensagem").
- [ ] Step 3: Barra fixa embaixo (`nav.barra`, `aria-label="Seções"`, 5 botões de 64 px com ícone SVG e rótulo, `aria-current="page"` no marcado), fora das telas com Voltar; `body` ganha `padding-bottom` da altura da barra mais `env(safe-area-inset-bottom)`.
- [ ] Step 4: Diário com as sub-abas de `DIARIO_SECS` (o mesmo `.minitabs`); a Conta deixa de existir como hub. Mensagem nova sem a Conta: o desvio do `msgNaoVista` passa a valer no toque do ícone do Perfil (admin abre em Mensagens).
- [ ] Step 5: Catálogo como aba: o toque abre o Catálogo de estudo com a barra e sem Voltar (`estudo.de==='barra'`); vindo de outro lugar, continua com Voltar.
- [ ] Step 6: Atualizar os testes de interface que conferem a navegação da Conta para a navegação nova; rodar todos; versão 2.33.0; commit.

> **Decisão na execução (11/12/2026):** as Tasks 3 e 4 saíram juntas na 2.34.0, porque as duas tiram conteúdo da Início e mexem nos mesmos testes; a Task 5 passa a ser a 2.35.0. A Roda de sabores "só para explorar" ficou fora das Ferramentas: hoje ela só existe dentro da sessão, e abrir sem sessão pede uma tela nova. A Dica do dia saiu (o "Continue de onde parou" ocupa o lugar).

### Task 3: 2.34.0, Hoje com cartões dinâmicos

**Files:** Modify `index.html` (`viewInicio`, nova `hojeCartoes`), `tests/inicio.test.js`, `tests/ui-inicio.js`; CLAUDE.md.

**Interfaces:** `hojeCartoes(d: {enviados, sessoes, licoesLidas, guiaLidos, jornada}) -> Array<{tipo:'pedido'|'licao'|'nivel', titulo, texto, act, id}>`, pura, no `@pure:inicio`, no máximo 2, nessa prioridade.

- [ ] Step 1: Testes: pedido enviado ainda com item sem "Chegou" → primeiro cartão `pedido`; família mais marcada nas 3 últimas sessões com lição ou tópico não lido ligado → `licao`; faltam 15 pontos ou menos → `nivel`; nada disso → `[]`; nunca mais de 2.
- [ ] Step 2: Implementar; a ligação família → conteúdo é uma tabela fixa (`HOJE_FAMILIA`) que aponta para o tópico ou lição de Paladar, e para "Treinando o paladar" como padrão.
- [ ] Step 3: `viewInicio` passa a ser herói, cartões, Fumando agora, missão (de `diarioInicioHtml`) e Clube; Guia e Régua saem (estão no Aprender).
- [ ] Step 4: Atualizar a ordem conferida no `ui-inicio.js`; rodar todos; versão 2.34.0; commit.

### Task 4: 2.35.0, Aprender com trilhas

**Files:** Modify `index.html` (nova `viewAprender`, `TRILHAS`, `lessonsHtml` sai do `viewPaladar`), `tests/guia.test.js`, `tests/ui-guia.js`, `tests/ui-regua.js` (entrada pela Escola), `tests/ui-sabores.js`; CLAUDE.md.

**Interfaces:** `TRILHAS=[{nome, itens:[{tipo:'guia'|'licao', titulo}]}]` com as 3 trilhas e os 21 conteúdos da tabela do spec; `trilhaProgresso(trilha, guiaLidos, licoesLidas) -> {lidos, total}` pura no `@pure:guia`.

- [ ] Step 1: `guia.test.js`: as 3 trilhas somam 21 itens, cada título existe em `GUIDE` ou `LESSONS`, nenhum repetido, e `trilhaProgresso` conta pelos selos de hoje (`guiaChave` e as chaves de `diario-licoes`).
- [ ] Step 2: `viewAprender`: progresso geral, "Continue de onde parou" (o primeiro item não lido da trilha com mais lidos), as 3 trilhas (cada item abre o tópico ou a lição como hoje, com "Lido" ou "5 pts") e a grade de ferramentas (Régua, Mapas, Roda de sabores só para explorar, Conservação).
- [ ] Step 3: A Escola sai do Paladar; o Voltar do tópico e da lição devolve ao Aprender.
- [ ] Step 4: Atualizar os testes de interface que entram pela Escola ou pela Início; rodar todos; versão 2.35.0; commit.

> **Decisão na execução:** a Task 5 saiu como 2.35.0. Os botões do Catálogo e dos Mapas ficaram no Acervo, depois da lista, em vez de sair: vários fluxos de Voltar (Catálogo, Régua, Mapas) e seus testes entram por eles.

### Task 5: 2.36.0, enxugar

**Files:** Modify `index.html` (`viewAcervo`, `resumoHtml`, `viewPaladar`), `tests/ui-paladar.js`, `tests/ui-mapas.js`; CLAUDE.md.

- [ ] Step 1: Acervo: filtros e lista primeiro; resumo do diário num `<details>` fechado ("Resumo do diário") depois da lista; botões do Catálogo e dos Mapas saem do Acervo (são aba e ferramenta).
- [ ] Step 2: Paladar: cada painel da análise vira `<details>` com resumo de 44 px; a jornada e a mandala ficam abertas.
- [ ] Step 3: Testes de interface do Paladar e dos Mapas atualizados para abrir o painel antes de conferir; rodar todos; versão 2.36.0; commit.

### Task 6: revisão e publicação

- [ ] Revisão do ramo inteiro com um revisor novo; corrigir o que for crítico ou importante com teste.
- [ ] 360 e 390 px nos dois temas, capturas de tela.
- [ ] `git push` (OK do Felipe em 11/12/2026: "Aprovo tudo, faça a publicação"); conferir no ar.
