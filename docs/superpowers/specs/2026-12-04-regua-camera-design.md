# Régua de bitola: gabarito pela câmera (2.26.0)

## Intenção

Na 2.25.0 a Régua ganhou um medidor de ring na tela: a tela era calibrada com um cartão e o pé do charuto era encostado num círculo. O Felipe testou e disse que "não funcionou", sem detalhar. Ele quer medir pela câmera do celular, com um gabarito sobre a imagem. Entre as três formas apresentadas, escolheu o **gabarito ao vivo** (opção 2) e pediu que ele meça **o ring e o comprimento**.

O pedido original era "reconhecer bitola", ou seja, as duas medidas. O medidor na tela só dava o ring, porque o comprimento não cabe na tela.

## Objetivos

- Medir o comprimento e o ring de um charuto real pela câmera traseira, usando um cartão de banco na mesma imagem como escala.
- Levar as medidas para a Régua, como faz o item da busca pela anilha. Formato, mapa, corte e "No catálogo" acompanham sem nada novo.
- Ficar dentro de 1 ring e de 2 mm no comprimento quando usado como as instruções pedem. Isso é uma **meta a conferir com charutos reais**, não um número já provado (veja "Aceite").

## Não objetivos e antiobjetivos

- Sem reconhecimento automático. Não há IA nem detecção de bordas: o Felipe alinha o gabarito com o dedo e os botões.
- Sem biblioteca nova e sem servidor. A imagem **nunca sai do celular**: não é gravada, enviada nem guardada no backup.
- Sem rotação do gabarito. O cartão e o charuto ficam na horizontal da imagem, e o texto pede isso.
- **Antiobjetivo:** mostrar uma medida sem o cartão ajustado na mesma imagem. Sem cartão ajustado, não há número.
- **Antiobjetivo:** deixar a câmera ligada depois de sair da tela. Ela é desligada (`track.stop()`) ao fechar, ao trocar de aba do app e quando a página fica oculta.

## Abordagens

1. **Foto de cima com marcas arrastáveis:** tira-se uma foto e marcam-se as bordas. Foi a recomendada, por ser mais precisa e não depender de mão firme, mas não foi a escolhida.
2. **Gabarito ao vivo sobre a câmera:** **escolhida pelo Felipe.** O retângulo do cartão e as linhas da medida ficam desenhados sobre a imagem da câmera.
3. **Foto do pé, de frente, com um círculo:** só mede o ring, e o cartão em pé no plano do pé é difícil de montar. Descartada.

A mão tremendo, ponto fraco da opção 2, é tratada com um botão **Congelar** *(escolha do Claude)*. Ele para a imagem para o ajuste fino, e a imagem ao vivo continua servindo para mirar.

## A conta que define o desenho *(achado do Claude)*

A precisão vem dos pixels na tela, não da câmera. Em retrato, a câmera principal de um celular (equivalente a uns 26 mm) vê cerca de 30 cm de largura a 30 cm da mesa. Um charuto inteiro de 150 mm mais o cartão cabem nessa imagem, mas numa tela de 360 px isso dá **~1,2 px por mm**. Um ring é 0,4 mm, ou seja, meio pixel. **Medir o ring com o charuto inteiro na imagem é impossível na prática.**

Por isso a medida tem **dois passos, cada um com a sua escala**:

| Passo | Enquadramento | Escala aproximada na tela | O que mede |
|---|---|---|---|
| 1. Comprimento | charuto inteiro + cartão, celular a ~30 cm | ~1,2 px/mm (1 mm ≈ 1 px) | comprimento |
| 2. Ring | corpo do charuto + cartão, celular a ~20 cm com zoom 2× (ou ~15 cm sem zoom), com o quadro congelado ampliado | ~3 px/mm (1 ring ≈ 1,2 px); ampliado 2× a 3×, ~6 a 9 px/mm (1 ring ≈ 2,4 a 3,6 px) | ring |

O cartão é ajustado de novo em cada passo, porque a escala muda com a distância.

### Correção do ângulo (paralaxe)

O cartão fica na mesa. As bordas do charuto deitado, vistas de cima, ficam a cerca de meio diâmetro acima da mesa, mais perto da lente, e por isso parecem maiores. A 12 cm, um ring 50 (19,8 mm) parece uns 8% maior: ring 54. A correção usa a distância H da lente até a mesa, estimada pelo próprio cartão:

- `s` = px por mm no plano do cartão = largura do cartão em px ÷ 85,6.
- `f` = distância focal em px do quadro de vídeo, a partir de um campo de visão nominal da câmera principal equivalente a 26 mm. O vídeo é pedido em **4:3** (a proporção do sensor), porque o 16:9 corta o sensor e deixaria o f calculado pela diagonal uns 8% baixo. f = diagonal do quadro 4:3 ÷ (2 · tan 39,75°). Se o celular devolver outra proporção, f sai do **lado maior** do quadro, que no 16:9 é o mesmo lado maior do sensor: f = lado maior ÷ (2 · tan 34,4°), com 34,4° = metade do campo de visão do lado de 36 mm equivalente (2·atan(18/26)). *(achado da revisão)*
- `H` = f · 85,6 ÷ largura do cartão em px (no quadro de vídeo).
- Ring: com `a` = largura entre as linhas ÷ s (mm aparentes), o diâmetro é `d = a ÷ (1 + a ÷ (2H))`. As bordas estão na altura d/2.
- Comprimento: com `c` = distância entre as pontas ÷ s, o comprimento é `L = c · (H − d/2) ÷ H`. Usa o d do passo 2 se já existir; senão, o ring atual da Régua.

**Sensibilidade (conferida pela revisão):** um f 20% menor que o real muda o ring 50 em 1,0 ring a 12 cm e em 0,4 ring a 30 cm; um f 20% maior, em 0,7 e 0,25. Celulares vão de 24 a 28 mm equivalentes (±8%), o que dá uns 0,4 ring a 12 cm. A constante nominal basta só com o vídeo em 4:3 ou com o f tirado do lado maior, como acima; mesmo assim, é a maior fonte de erro do passo 2, e o aceite real decide se ela precisa de ajuste.

O texto pede para segurar o celular **paralelo à mesa** e para deixar o charuto e o cartão **no centro da imagem**, onde a distorção da lente é menor.

### Inclinação *(achado da revisão; escolhas do Claude)*

Com o celular inclinado, a escala muda ao longo da imagem. Se o centro do charuto fica a 37 mm do centro do cartão, a 12 cm, cada 3° de inclinação somam ~1,6%, ou ~0,8 ring. Segurar "paralelo" a olho costuma errar uns ±5°. Duas medidas reduzem isso:

- **O charuto encosta no cartão.** No passo 2, o charuto fica deitado **encostado na borda de cima do cartão**, para a distância entre os dois ser a menor possível.
- **Indicador de nível.** Um pequeno nível de bolha no canto da imagem fica verde dentro de ±2°, lido de `deviceorientation`. Onde o navegador pede permissão (iPhone), ela é pedida junto com a câmera. Sem sensor ou sem permissão, o nível não aparece, e nada mais muda.

### Comprimento também ampliado *(achado da revisão)*

No passo 1, o cartão tem só ~100 px na tela. Errar 1 px já dá ±1%, ou ±1,5 mm em 150 mm. Por isso o **Ampliar 2× / 3×** com o quadro congelado vale nos dois passos, e cada ponta da barra se ajusta ampliada.

## Desenho *(escolhas do Claude, salvo onde diz Felipe)*

### Onde

- No painel "Medir o seu charuto", a parte "Sem anilha?" troca o medidor na tela pelo botão **"Medir com a câmera"**. A busca pelo nome da anilha fica como está.
- O medidor na tela da 2.25.0 **sai**: calibração, círculo, chave `diario-regua-pxmm` e testes dele. O motivo é que ele não funcionou para o Felipe e manter os dois medidores confunde. A chave antiga no `localStorage` é apagada uma vez, sem aviso.
- A câmera abre numa **camada de tela cheia** sobre o app, como uma folha. Ela tem a imagem em cima e os controles embaixo, e o botão Fechar devolve o foco ao botão que a abriu.

### Fluxo

1. **Abrir:** `getUserMedia({video:{facingMode:'environment'}})`, sem zoom e na maior resolução que o celular der.
   - Permissão negada, celular sem câmera ou computador sem câmera: uma mensagem curta diz o que houve e aponta a busca pela anilha. A camada não fica presa.
2. **Passo 1, Comprimento.** O texto pede: "Deite o charuto ao lado do cartão, os dois na horizontal. Segure o celular paralelo à mesa, a uns 30 cm, com os dois inteiros na imagem."
   - Sobre o vídeo vão o **retângulo do cartão**, na proporção 85,6 × 53,98, com os cantos de 3,18 mm na escala, e a **barra do comprimento**, uma linha horizontal com uma marca vertical em cada ponta.
   - **Congelar / Voltar ao vivo.**
   - O cartão se ajusta arrastando (mover) e com −/+ (tamanho), até o contorno laranja cobrir o cartão real.
   - A barra se ajusta arrastando cada ponta e com −/+ de 1 mm, que movem a ponta da direita.
   - A leitura "Comprimento: N mm" aparece só quando o cartão foi mexido pelo menos uma vez neste passo.
   - Botões **"Próximo: ring"** e **"Pular"**.
3. **Passo 2, Ring.** O texto pede: "Encoste o charuto na borda de cima do cartão. Aproxime até os dois encherem a imagem (uns 20 cm com o zoom 2×, ou 15 cm sem zoom), com o celular paralelo à mesa."
   - Sobre o vídeo vão o retângulo do cartão, ajustado de novo, e **duas linhas horizontais** paralelas.
   - **Congelar** e, congelado, **Ampliar 2× / 3×** em torno do gabarito.
   - As linhas se movem juntas por arrasto, e o ring muda com −/+ de 1 ring, mudando a distância entre elas pelo cálculo inverso da correção.
   - A leitura "Ring N (D mm)" segue a mesma regra de aparecer só depois de mexer no cartão.
   - Botões **"Usar na régua"** e **"Voltar ao comprimento"**.
4. **Usar na régua:**
   - leva o comprimento e o ring por `reguaLimita`, com a nota de medida real quando a medida passa dos limites;
   - fecha a camada e desliga a câmera;
   - mostra a nota "Medida pela câmera: N mm x ring N (estimativa)." até a medida mudar, como a nota da anilha;
   - quem pulou um passo leva só o que mediu.

- Todo controle tem 44 px, e tudo que se arrasta também se ajusta por botão, para teclado e leitor de tela.
- A leitura tem `aria-live` só na mudança de passo e no "Usar na régua", nunca a cada pixel (era o achado #7 da 2.25.0).
- As coordenadas do gabarito ficam no **espaço de pixels do vídeo** (`videoWidth × videoHeight`). A tela só as converte, inclusive com o `object-fit` e a ampliação, para a conta não depender do tamanho da tela.

### Funções puras (no `@pure:regua`)

- `reguaCamFocalPx(vw, vh)` → f em px do quadro: pela diagonal quando o quadro é 4:3, senão pelo lado maior (ver "Correção do ângulo").
- `reguaCamDistMm(cartaoPx, f)` → H em mm.
- `reguaCamRingMm(linhasPx, cartaoPx, f)` → d corrigido, em mm.
- `reguaCamLenMm(pontasPx, cartaoPx, f, dMm)` → L corrigido, em mm.
- `reguaCamLinhasPx(ringMm, cartaoPx, f)` → inversa do ring, para o −/+ desenhar as linhas.
- `reguaRingDoMm(mm)` → ring inteiro (mm · 64 ÷ 25,4, arredondado), se ainda não existir.

Entradas inválidas (zero, negativo, NaN) devolvem `null`, e a tela não mostra número nesse caso.

## Testes

- **No `regua.test.js`:**
  - as funções com números calculados à mão: um cartão de 856 px num quadro de 1080 × 1920 dá um H conhecido, e a correção de um ring 50 a 12 cm e a 30 cm sai conferida;
  - ida e volta `reguaCamLinhasPx` ↔ `reguaCamRingMm`;
  - as entradas inválidas.
- **No `tests/ui-regua-camera.js`** (substitui o `ui-regua-medir.js` na parte do medidor; a parte da busca continua):
  - a câmera é simulada com um `canvas.captureStream()` que desenha um cartão e um charuto de tamanhos conhecidos;
  - a camada abre e fecha, e a trilha é parada ao fechar e ao ocultar a página;
  - a permissão negada mostra a mensagem;
  - Congelar e Voltar ao vivo funcionam, e Ampliar mantém o gabarito sobre o mesmo ponto do vídeo;
  - os botões −/+ e o arrasto funcionam, os alvos têm 44 px e não há número antes de ajustar o cartão;
  - "Usar na régua" muda a Régua e mostra a nota, e Pular funciona;
  - não há rolagem horizontal em 360 px.

## Aceite

Os testes automáticos provam a conta e a tela, **não a precisão real**. O aceite final é do Felipe, no celular dele: medir 3 charutos de bitola conhecida (do Acervo ou da caixa) e conferir se ficam dentro de 1 ring e de 2 mm. Se não ficarem, a próxima versão ajusta o campo de visão nominal ou o texto, antes de qualquer coisa maior.

## Celular do Felipe: Android com Chrome *(respondido em 04/12/2026; escolhas do Claude)*

- **Lente:** o Chrome do Android lista as câmeras com rótulos como "camera2 0, facing back". O app prefere a traseira de menor número, que é a principal na maioria dos aparelhos, em vez de confiar só em `facingMode:'environment'`, que em alguns abre a grande-angular. A troca de câmera fica num botão "Trocar lente" na camada, para o caso de o palpite errar.
- **Zoom:** quando a trilha oferece `zoom` (`getCapabilities().zoom`), o passo 2 pede **2×** e manda segurar a **~20 cm**. Isso fica acima da distância mínima de foco e quase corta a paralaxe pela metade. O f da conta é multiplicado pelo zoom aplicado. Sem zoom, o passo 2 manda segurar a **~15 cm**, distância em que a maioria das câmeras principais ainda foca.
- **Nível:** no Chrome do Android, o `deviceorientation` não pede permissão.
- O modelo do aparelho não foi informado. O aceite real (3 charutos de bitola conhecida) é que confirma a lente, o zoom e o campo de visão nominal.

## Deixado ao construtor

- O desenho exato da camada e dos marcadores, seguindo o visual da Régua (laranja `--ember` para o cartão e outra cor do tema para a medida).
- Como fazer o arrasto: Pointer Events, com captura e limites dentro do quadro.
- O passo das teclas −/+ ao segurar o botão: repetição, se fizer sentido.
- O texto final das instruções, curto e em PT-BR.
- A versão é a **2.26.0**, sem SQL, com APP_BUILD conferido por `date`.
