# Gabarito pela câmera na Régua (2.26.0): plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** trocar o medidor de ring na tela (2.25.0) por um gabarito sobre a câmera traseira, que mede o comprimento e o ring usando um cartão de banco como escala e leva o resultado à Régua.

**Architecture:** a conta fica em funções puras no `@pure:regua`, testadas em Node. A tela é uma camada fora do `#app`, `#regua-cam`, no padrão de `#estudo-folha`: o `#app` fica `inert` e o `body` sem rolagem. O gabarito guarda coordenadas em **pixels do vídeo** e só as converte para CSS ao desenhar. O stream fica numa variável do módulo, nunca no `state`.

**Tech Stack:** HTML, CSS e JS ES5 num arquivo só (`index.html`), com `getUserMedia`, Pointer Events e `deviceorientation`. Sem biblioteca nova.

**Spec:** `docs/superpowers/specs/2026-12-04-regua-camera-design.md`

## Global Constraints

- O JS do app é ES5: sem arrow function, `let`/`const` nem template string no `index.html`. As Promises nativas podem ser usadas.
- Alvos de toque de 44 px. Tudo que se arrasta também se ajusta por botão.
- `aria-live` anuncia só a mudança de passo e o "Usar na régua", nunca a cada pixel.
- A imagem nunca é gravada nem enviada. A câmera é desligada (`track.stop()`) ao fechar a camada, ao sair da Régua e quando a página fica oculta.
- Sem número na tela antes de o cartão ser mexido no passo atual.
- O cartão é ISO/IEC 7810 ID-1, `RG_CARTAO = {w:85.6, h:53.98, raio:3.18}`, que já existe.
- A medida vai para a Régua por `reguaLimita`, e `REGUA_LIM` fica como está: 76–241 mm, ring 26–70.
- Versão **2.26.0**; `APP_BUILD` vem do `date` no dia da entrega.
- 360 px sem rolagem horizontal; temas claro e escuro pelos tokens.
- Nenhuma chave nova no `localStorage`. A `diario-regua-pxmm` é apagada uma vez, no carregamento.

## Review Focus

1. **Câmera esquecida ligada:** sair pelo Voltar da Régua, trocar de aba do app, a página ficar oculta ou um `render()` em segundo plano. Em todos esses casos as trilhas precisam parar e a camada precisa sumir ou continuar coerente.
2. **Sem câmera:** `navigator.mediaDevices` ausente, permissão negada, nenhuma câmera ou câmera ocupada. Precisa aparecer uma mensagem curta, a camada precisa fechar e o foco volta ao botão.
3. **Celular girado:** o `videoWidth`/`videoHeight` muda com a camada aberta. O gabarito volta ao padrão do passo, e a conta não pode usar a proporção antiga.
4. **`render()` em segundo plano** (sincronização) com a camada aberta: a camada fica fora do `#app`, então não pode ser destruída nem duplicada.
5. **Passos pulados e trocados:** Pular o comprimento, voltar ao comprimento depois do ring e "Usar na régua" só com uma das medidas. Só o que foi medido muda, e a nota segue a medida.

---

### Task 1: Conta da câmera (funções puras)

**Files:**
- Modify: `index.html`, no bloco `@pure:regua`, logo antes de `/* @end:regua */` (~linha 1857)
- Modify: `docs/superpowers/specs/2026-12-04-regua-camera-design.md`, a fórmula do f
- Test: `tests/regua.test.js`

**Interfaces:**
- Produces:
  - `RG_CAM_TAN = 0.66535`, que é `0.8 × tan 39,75°`;
  - `reguaCamFocalPx(vw, vh, zoom) → number|null`;
  - `reguaCamDistMm(cartaoPx, f) → number|null`;
  - `reguaCamRingMm(linhasPx, cartaoPx, f) → number|null`;
  - `reguaCamLenMm(pontasPx, cartaoPx, f, dMm) → number|null`;
  - `reguaCamLinhasPx(dMm, cartaoPx, f) → number|null`;
  - `reguaRingDoMm(mm) → number|null`.

**Ruling** (corrige o desenho): para uma câmera de 26 mm equivalentes, o lado maior do quadro nunca é cortado, nem no 4:3 nem no 16:9. Por isso a fórmula fica uma só: `f = max(vw, vh) · zoom ÷ (2 · RG_CAM_TAN)`. O "34,4°" do desenho estava errado. O certo é atan(0,66535) = 33,64°. Corrija a linha do desenho no mesmo commit.

- [ ] **Step 1: Write the failing tests.** Acrescente os 6 nomes à lista `NOMES` e os casos abaixo (padrão `ok(nome, cond)` do arquivo):

```js
ok('reguaCamFocalPx: lado maior / (2*0,66535)', near(reguaCamFocalPx(1080,1920,1),1442.84,0.05) && near(reguaCamFocalPx(1920,1080),1442.84,0.05));
ok('reguaCamFocalPx: zoom multiplica', near(reguaCamFocalPx(1080,1920,2),2885.68,0.1));
ok('reguaCamDistMm: f*85,6/cartao', near(reguaCamDistMm(856,1442.84),144.284,0.01));
ok('reguaCamRingMm: 213,09 px com cartao de 856 px -> ring 50 (19,844 mm)', near(reguaCamRingMm(213.09,856,1442.84),19.844,0.01));
ok('reguaCamLinhasPx: inversa do ring', near(reguaCamLinhasPx(19.8438,856,1442.84),213.09,0.02) &&
   near(reguaCamRingMm(reguaCamLinhasPx(15,700,2000),700,2000),15,1e-6));
ok('reguaCamLenMm: 1610,77 px com d=19,844 -> 150 mm', near(reguaCamLenMm(1610.77,856,1442.84,19.8438),150,0.02));
ok('reguaRingDoMm: 19,844 mm -> 50; 23,8 -> 60', reguaRingDoMm(19.844)===50 && reguaRingDoMm(23.8)===60);
ok('entradas invalidas devolvem null', [reguaCamFocalPx(0,0,1), reguaCamDistMm(0,1000), reguaCamRingMm(NaN,856,1442), reguaCamRingMm(100,-1,1442),
   reguaCamLenMm(100,856,0,20), reguaCamLinhasPx('x',856,1442), reguaRingDoMm(-3)].every(function(v){return v===null;}));
```

(`near(a,b,tol)` → `Math.abs(a-b)<=tol`; crie-a se o arquivo ainda não tiver.)

- [ ] **Step 2:** `node tests/regua.test.js`. Esperado: FAIL nos casos novos (a função não existe).

- [ ] **Step 3: Implement** as 6 funções e a constante no `@pure:regua`.
  - `s = cartaoPx/85.6` e `H = reguaCamDistMm(...)`.
  - Ring: `a = linhasPx/s`, `d = a/(1+a/(2H))`.
  - Linhas: `d·H/(H−d/2)·s`.
  - Comprimento: `(pontasPx/s)·(H−dMm/2)/H`.
  - Ring do mm: `Math.round(mm·64/25.4)`.
  - Qualquer entrada não finita ou ≤ 0 devolve `null`. Com `zoom` ausente, vale 1.

- [ ] **Step 4:** `node tests/regua.test.js`. Esperado: todos os casos ok, 0 falha.

- [ ] **Step 5: Commit** `index.html`, `tests/regua.test.js` e o desenho: `feat: conta do gabarito pela câmera (2.26.0)`.

---

### Task 2: Tirar o medidor na tela da 2.25.0

**Files:**
- Modify: `index.html`
- Test: `tests/ui-regua-medir.js` e `tests/regua.test.js`

**Interfaces:**
- Consumes: nada da Task 1.
- Produces: `#regua-tela` passa a conter só o texto e o botão `data-act="regua-cam" data-id="abrir"` "Medir com a câmera". O handler fica para a Task 3; até lá, o clique não faz nada.

- [ ] **Step 1: Atualize os testes.**
  - No `ui-regua-medir.js`, apague as seções "calibração" e "medidor", com o backup e a restauração de `diario-regua-pxmm`.
  - Acrescente:

```js
check('sem medidor na tela: nada de calibração nem círculo', !q('#regua-cal') && !q('#regua-circ') && !act('regua-tela','abrir'));
var bc = act('regua-cam','abrir');
check('o botão "Medir com a câmera" existe e tem 44 px', !!bc && /Medir com a câmera/.test(bc.textContent) && alto44(bc));
check('a chave antiga diario-regua-pxmm foi apagada', localStorage.getItem('diario-regua-pxmm') === null);
```

  - No `regua.test.js`, tire `reguaPxMmValido`, `reguaPxMmDaLargura` e `reguaCirculoPx` da lista e apague os casos deles. `RG_CARTAO` fica.

- [ ] **Step 2:** rode o `ui-regua-medir.js` no preview, depois de `localStorage.setItem('diario-regua-pxmm','6')` e de recarregar. Esperado: FAIL nas 3 verificações novas.

- [ ] **Step 3: Implement.** Apague do `index.html`:
  - `reguaPxMmValido`, `reguaPxMmDaLargura` e `reguaCirculoPx`;
  - `RG_PXMM_KEY`, `RG_CAL_MIN`, `RG_CAL_MAX` e `reguaPxMmSalvo`;
  - `reguaCalInicial`, `reguaCalMax`, `reguaCalLimita`, `reguaCalTxt`, `reguaCalEstilo`, `reguaCalAtualiza` e `reguaCircTxt`;
  - os ramos `calib`/`medir` de `reguaTelaHtml`;
  - os `case` `regua-tela`, `regua-cal` e `regua-tela-passo`;
  - o ramo `#regua-cal` do listener de input;
  - os ganchos de `resize` e do `render()` da calibração;
  - `'regua-cal'` em `reguaFocoSel`;
  - a atualização de `#regua-circ` em `reguaAtualiza`;
  - o CSS de `.rg-cal-*` e `.rg-med-*`;
  - `state.regua.tela` e `.cal`.

  Depois:
  - `reguaTelaHtml(r)` passa a devolver "Meça o comprimento e o ring pela câmera traseira, com um cartão de banco ao lado do charuto." e o botão `regua-cam`/`abrir`, classe `btn`.
  - No carregamento: `try{localStorage.removeItem('diario-regua-pxmm');}catch(e){}`.

- [ ] **Step 4:** rode os testes `node tests/regua.test.js`, `ui-regua-medir.js`, `ui-regua.js` e `ui-inicio.js`. Esperado: 0 falha.

- [ ] **Step 5: Commit:** `refactor: tira o medidor de ring na tela (2.26.0)`.

---

### Task 3: Camada da câmera e gabarito

**Files:**
- Modify: `index.html`. São 5 pontos:
  - o elemento `<div id="regua-cam"></div>` ao lado de `#estudo-folha`, na linha ~616;
  - o código novo depois de `reguaMedirHtml`;
  - os `case` no handler de clique;
  - o `visibilitychange`;
  - o fim do `render()`.
- Create: `tests/ui-regua-camera.js`
- Modify: `CLAUDE.md`, na seção "Medir o seu charuto", no `@pure:regua` dos testes e na lista de testes de interface.

**Interfaces:**
- Consumes: as funções da Task 1 e o botão `regua-cam`/`abrir` da Task 2.
- Produces:
  - **Estado:** `state.regua.cam`, só na memória, ou `null` com a camada fechada:

```
{ passo:'len'|'ring', ao:true|false (ao vivo), amp:1|2|3, vw, vh, zoom,
  cartao:{x,y,w}  (canto sup. esq. e largura, px do vídeo; altura = w*53.98/85.6),
  barra:{x1,x2,y}, linhas:{y,gap}  (px do vídeo), mexeu:false (cartão mexido neste passo),
  lenMm:null|n, dMm:null|n, erro:null|'negada'|'sem'|'ocupada', nivel:null|true|false }
```

  - **Ganchos de teste:** `__t.reguaCamStream()` devolve o MediaStream atual ou `null`, e `__t.reguaCamPara(x, y)` devolve `{left, top}` em px de CSS do ponto (x, y) do vídeo.
  - **Ações:** `regua-cam`, com data-id:
    - abrir, fechar, congelar, ampliar, lente;
    - cartao-, cartao+, len-, len+, ring-, ring+;
    - proximo, pular, voltar, usar.
  - **Arrasto:** `data-cam-drag`, com `cartao`, `p1`, `p2` ou `linhas`.

- [ ] **Step 1: Write `tests/ui-regua-camera.js`** no padrão do `ui-regua-medir.js`: IIFE async, `check`, backup e restauração de `state` e de `navigator.mediaDevices.getUserMedia`/`enumerateDevices` num `finally`.
  - **Câmera falsa:** um `<canvas>` 1080×1920 desenha um retângulo de 856 × 539,8 px, que é o cartão a 10 px/mm, e uma faixa horizontal de 213 px de altura e 1611 px de largura, que é o charuto. O `getUserMedia` falso devolve `canvas.captureStream(10)`. O `enumerateDevices` falso devolve duas `videoinput`, "camera2 0, facing back" e "camera2 2, facing back".
  - **Verificações**, uma linha cada:
    1. abrir → `#regua-cam` visível, `#app.inert`, `getUserMedia` chamado com `facingMode` 'environment', passo 'len' e um botão Fechar de 44 px;
    2. sem número antes de mexer no cartão (`/\d+ mm/` não aparece na leitura);
    3. `cartao+` → `mexeu` vira true e a leitura mostra mm;
    4. o `__t.reguaCamPara` do canto do cartão casa com o `getBoundingClientRect` de `[data-cam-drag="cartao"]` (±1 px);
    5. Congelar → aparece um `canvas` com `width === vw` e para de usar o vídeo; Voltar ao vivo desfaz;
    6. Ampliar 2× → o ponto do cartão continua sobre o mesmo ponto do quadro, pelo `reguaCamPara` contra o rect;
    7. ajustar o cartão a 856 px e a barra a 1610,77 px, com d da Régua 19,84 → a leitura diz 150 mm;
    8. Próximo → passo 'ring', `mexeu` false, `aria-live` com o texto do passo;
    9. linhas de 213 px com cartão de 856 → "Ring 50";
    10. `ring+` → o gap das linhas aumenta e a leitura diz "Ring 51";
    11. Usar na régua → `state.regua.len === 150`, `ring === 51`, a nota `#regua-fonte` com "Medida pela câmera" e "(estimativa)", a camada fechada, as trilhas `readyState === 'ended'` e o foco no botão abrir;
    12. Pular → Usar → só o ring muda;
    13. `document.dispatchEvent(new Event('visibilitychange'))` com `visibilityState` 'hidden' simulado → trilhas paradas e camada fechada;
    14. `__t.rerender()` com a camada aberta → um só `#regua-cam` com conteúdo e o stream o mesmo;
    15. Voltar da Régua com a camada aberta → trilhas paradas;
    16. `getUserMedia` rejeitando com `NotAllowedError` → mensagem com "permissão", sem número, e Fechar funciona;
    17. `navigator.mediaDevices` sem `getUserMedia` → mensagem "sem câmera";
    18. mudar o canvas para 1920×1080 com a camada aberta (evento `resize` do vídeo) → o gabarito volta ao padrão e `mexeu` volta a false;
    19. todos os botões da camada com 44 px;
    20. 360 px sem rolagem horizontal (`scrollWidth <= clientWidth`).
  - Para simular a página oculta: `Object.defineProperty(document,'visibilityState',{configurable:true,get:function(){return 'hidden';}})`, desfeito no `finally`.

- [ ] **Step 2:** rode-o no preview. Esperado: FAIL desde "abrir".

- [ ] **Step 3: Implement.**
  - **Abrir:**
    - `getUserMedia({video:{facingMode:'environment', aspectRatio:4/3, width:{ideal:1920}}, audio:false})`.
    - Depois da permissão, `enumerateDevices`: entre as `videoinput` com "back" ou "traseira" no rótulo, se a de menor número em `camera2 N` não for a atual, reabra com `deviceId` exato.
    - "Trocar lente" passa para a próxima traseira.
    - Erros: `NotAllowedError` → `'negada'`; `NotFoundError` ou sem `mediaDevices` → `'sem'`; `NotReadableError` → `'ocupada'`.
  - **Zoom no passo ring:** se `track.getCapabilities && caps.zoom`, aplique `applyConstraints({advanced:[{zoom:Math.min(2, caps.zoom.max)}]})` e guarde em `cam.zoom` o valor lido de `getSettings().zoom`. No passo len, volte a 1. O `f` usa `reguaCamFocalPx(vw, vh, cam.zoom)`.
  - **Gabarito padrão do passo**, em px do vídeo:
    - cartão centrado embaixo, com `w = 0,30·vw` no passo len e `0,55·vw` no passo ring;
    - barra de `0,1·vw` a `0,9·vw`, na altura de um terço;
    - linhas centradas no terço de cima, com `gap = 0,12·vw`.
  - **Desenho:**
    - uma caixa com `object-fit: contain` (o quadro inteiro visível, para a conta valer em toda a imagem);
    - o vídeo, ou o canvas congelado, e os marcadores absolutos, todos dentro de um contêiner com `transform: scale(amp)` centrado no gabarito do passo;
    - `reguaCamPara` faz a conversão.
  - **Arrasto:** Pointer Events com `setPointerCapture`, convertendo o delta de CSS para px do vídeo (÷ escala exibida ÷ amp) e limitando ao quadro.
  - **Botões:**
    - `cartao±`: ±1 px de CSS convertido, com o mínimo de 0,1·vw;
    - `len±`: ±1 mm, pela conta inversa via s e H, movendo `x2`;
    - `ring±`: ±1 ring, por `reguaCamLinhasPx(mmDoRing(ring±1), …)`.
    - Todo ajuste do cartão marca `mexeu = true`.
  - **Leitura:**
    - "Comprimento: N mm", com `reguaCamLenMm` usando `cam.dMm`, ou o ring atual da Régua via `mmDoRing`;
    - "Ring N (D mm)", com `reguaRingDoMm(reguaCamRingMm(...))`;
    - sem `mexeu`, a leitura mostra "Ajuste o cartão primeiro."
  - **Nível:** `deviceorientation` enquanto a camada está aberta; `nivel = abs(beta)≤2 && abs(gamma)≤2`. Sem evento, o nível não aparece. Remova o listener ao fechar.
  - **Fechar:** `track.stop()` em todas as trilhas, `cam = null`, a camada vazia, o `#app.inert` false, o `body` com overflow liberado e o foco no botão abrir.
    - Chame fechar no `visibilitychange` hidden e no fim do `render()` quando `state.view !== 'regua'`.
    - O `render()` com a camada aberta não mexe nela.
    - No evento `resize` do `<video>` com `vw`/`vh` diferentes, volte ao gabarito padrão.
  - **Usar na régua:**
    - `reguaLimita(lenMm ?? len, ring ?? ring)`, com a nota de medida real quando limitada, como o `regua-busca-item`;
    - `origem = {nome:'', cam:true, len, ring}`;
    - o `reguaFonteTxt` diz "Medida pela câmera: N mm x ring N (estimativa)." quando `origem.cam`;
    - `reguaAtualiza()` e rolagem até `#regua-sil`.
  - **Textos dos passos**, os do desenho: "Deite o charuto ao lado do cartão, os dois na horizontal…" e "Encoste o charuto na borda de cima do cartão…", com a distância de 20 cm com zoom ou 15 cm sem zoom.
  - **CSS:** a camada é fixa em tela cheia, com fundo `--bg` e a imagem em cima. Os controles ficam embaixo, em grade, com 44 px. O cartão tem borda `--ember` e cantos `w·3,18/85,6`; a barra e as linhas usam outro token de destaque do tema.

- [ ] **Step 4:** rode `ui-regua-camera.js`, `ui-regua-medir.js`, `ui-regua.js`, `ui-inicio.js` e os 8 testes Node. Esperado: 0 falha. O `catalogo.test.js` tem um teste de tempo que pode falhar com a máquina ocupada; nesse caso, rode-o de novo.

- [ ] **Step 5:** atualize o `CLAUDE.md`:
  - a versão 2.26.0;
  - a seção da Régua, trocando "Sem anilha? Meça o ring na tela" pela câmera;
  - os casos do `regua.test.js`;
  - o `ui-regua-camera.js` na lista;
  - o `ui-regua-medir.js` sem o medidor.

  Suba `APP_VERSION`/`APP_BUILD`, com a data do `date`.

- [ ] **Step 6: Commit:** `feat: gabarito pela câmera na Régua (2.26.0)`.

---

### Task 4: Conferência visual

- [ ] **Step 1:** no preview, em 360×740 e 390×844, nos temas claro e escuro, com a câmera falsa do teste, tire uma captura da camada em cada passo, ao vivo, congelada e ampliada 2×. Esperado: nada cortado, os controles à vista sem rolar e os rótulos legíveis.
- [ ] **Step 2:** corrija o que aparecer, rode os testes da Task 3 de novo e faça o commit, se houver mudança: `fix: ajustes visuais da câmera`.

Depois das tarefas: revisão final de toda a branch por um revisor novo, uma rodada de correção e o OK do Felipe antes do `git push`. O aceite real (3 charutos de bitola conhecida no celular dele) vem depois de publicado.
