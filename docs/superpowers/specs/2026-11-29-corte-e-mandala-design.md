# Tipo de corte na sessão e mandala do perfil gustativo (2.21.0)

O Felipe pediu dois recursos e respondeu "Siga" à proposta de 29/11/2026: o corte segue a proposta como foi feita, e o desenho da mandala ficou a cargo do Claude. As decisões marcadas *(escolha do Claude)* são do Claude e podem ser corrigidas pelo Felipe.

## 1. Tipo de corte

### Intenção

Registrar como o charuto foi cortado e, com o tempo, ver se o corte muda a nota. O app já sabe recomendar o corte pela bitola (`cutTipOf` no Guia), então o campo também ensina.

### Comportamento

- **Opções:** um seletor de uma escolha com Reto (guilhotina), Diagonal, Em V, Furador (punch) e Outro.
  - O valor guardado é o rótulo curto: `'Reto'`, `'Diagonal'`, `'Em V'`, `'Furador'` ou `'Outro'`. Vazio quer dizer não informado.
  - O "serrote" cai em Outro *(escolha do Claude; o Felipe não respondeu se era brincadeira)*.
- **Onde aparece:**
  - na folha "Iniciar sessão", abaixo do Momento;
  - na tela da sessão, ao lado do Momento, para quem começa pelo Acervo, que não passa pela folha.
  - Tocar de novo na opção marcada desmarca.
- **Sugestão:** ao escolher um charuto na folha, vem marcado o corte que o Guia recomenda para a bitola dele: Diagonal para figurado, Reto para parejo, a mesma regra do `cutTipOf`. Um texto curto diz "Sugerido pela bitola". O charuto avulso, sem bitola, vem sem marcação.
- **Paladar:** o painel "Corte e nota" mostra a nota média por corte. Aparece só quando 2 cortes ou mais têm pelo menos 2 sessões com nota cada.
- **Detalhe da sessão no Histórico e degustação no clube:** a linha "Corte: Diagonal" aparece quando o corte foi informado.

### Dados e sincronização

- A sessão ganha o campo `cut` (texto, opcional). Ele vai no backup, que já exporta a sessão inteira, e um backup antigo sem o campo continua válido.
- **SQL fase 4** (`supabase/supabase-clube-fase4.sql`, fora do Git como as outras fases): `alter table public.sessions add column if not exists cut text check (cut is null or char_length(cut) <= 20)` e `notify pgrst, 'reload schema'`. Pode rodar de novo sem erro. Testes em `supabase/tests/fase4.test.mjs` no PGlite: a coluna existe, a checagem recusa texto longo, rodar duas vezes não quebra, e a leitura de sessões do clube (`sessions_club_read`) devolve o `cut`.
- **No app:**
  - `sessionRow` manda `cut` enquanto `cloud.cutMissing` for falso.
  - `rowToSession` lê `r.cut||''`.
  - `subirSessoes`: num erro de coluna inexistente (PGRST204 ou 42703), a mensagem diz qual coluna falta. Se ela cita `cut`, o app marca `cutMissing`; senão, marca `liveMissing`, como hoje. Depois envia de novo, até duas vezes (as duas colunas podem faltar).
  - O campo aparece sempre: ele grava no aparelho mesmo sem a fase 4, só não sobe para a nuvem.
- **Ordem de publicação:** o SQL vai antes do app. O app tolera a ordem inversa.

## 2. Mandala do perfil gustativo

### Intenção

Transformar as notas que o Felipe marca na roda, sessão após sessão, num retrato do paladar dele: um desenho que se reconhece de relance e frases que digam algo que as barras de hoje não dizem. *(O Felipe não respondeu à pergunta sobre o que quer descobrir; o recorte abaixo é escolha do Claude.)*

### Onde

Conta › Paladar, num painel novo, "Sua mandala de sabores", entre "Sua jornada" e a análise.

### Quando aparece

A partir de 3 sessões concluídas com ao menos uma nota marcada. Antes disso, um texto vazio explica quantas faltam.

### Dados

Função pura `perfilGustativo(sessions, opt)`, no `@pure:sabores`. Ela recebe as sessões concluídas com nota marcada.

- **Contagem:** cada nota conta uma vez por sessão (`sessNotes`). A nota média vem das sessões em que a nota apareceu.
- **Top N:** as N notas mais marcadas, com N = 8, 12 ou 16 e padrão 12. O empate se resolve pela sessão mais recente e depois pelo nome.
- **Famílias:** a parte de cada família no total de marcações, por `famOf`.
- **Tipos:** a parte de aroma, gosto e sensação, por `NOTA_INFO[n].k`.
- **Por terço:** a família que mais cresce do 1º para o 3º terço, em pontos percentuais.
- **Famílias de aroma nunca marcadas:** entre as de `MISSION_FAMS`.

Retorno: `{n, top:[{n, c, fam, avg}], fams:[{id, label, color, c, pct}], tipos:{aroma, gosto, sensacao}, terco:{fam, de, para}|null, nunca:[famId], insights:[texto]}`.

### Desenho

Função pura `mandalaSvg(perfil, opt)`, que devolve uma string SVG. Estrutura:

- uma pétala por nota do top, em volta do centro;
- o comprimento da pétala é proporcional à contagem (a maior chega à borda), e a cor é a da família;
- o rótulo da nota fica do lado de fora;
- um anel interno é dividido em arcos pela parte de cada família;
- no centro, as 2 famílias dominantes.

Requisitos do SVG:

- usa `viewBox`, cabe a 360 px e funciona nos dois temas, com o texto por token;
- cada pétala é um `<g>` com `role="button"`, `tabindex="0"`, `data-act="mandala-nota"`, `data-v` com o nome e `aria-label` com o nome e a contagem;
- o alvo de toque é de pelo menos 44 px: a área clicável é a fatia inteira, não só a pétala.

### Interação

- Tocar numa pétala abre, abaixo da mandala, um cartão da nota: o nome, a família, quantas sessões, a nota média e "Lembra: …" (o `NOTA_INFO.l`).
- Os chips "8 · 12 · 16" trocam o N.
- O estado fica só na memória: `state.mandalaN` e `state.mandalaNota`.

### Leituras

As frases saem de `perfilGustativo().insights`, no máximo 5, conservadoras e terminadas na ressalva que o Paladar já usa ("trate como pista"):

1. **Perfil dominante:** "Seu paladar puxa para Madeira e Terra: 58% das notas que você marca."
2. **Aroma × gosto:** "82% do que você registra é aroma, sentido pelo nariz: o retrohale é o que mais revela o seu charuto." O app já ensina o retrohale e não fala em tragar.
3. **Evolução no charuto:** "No último terço aparecem mais notas de Especiarias (+15 pontos em relação ao primeiro)." Só com 3 sessões ou mais que tenham o 1º e o 3º terços marcados, e com diferença de pelo menos 10 pontos.
4. **Nota que acompanha as melhores sessões:** a nota do top com a maior média, se ela estiver pelo menos 0,5 acima da média geral e tiver aparecido em pelo menos 2 sessões.
5. **Território a explorar:** "Você ainda não marcou nada de Flores e Frutas: boas famílias para treinar nas próximas missões."

## Fora do escopo

- A mandala não vai para o clube e não pode ser compartilhada como imagem.
- O corte não influencia a curadoria nem a Cesta.

## Restrições

- ES5, `esc()`, 44 px, 360 a 390 px sem rolagem horizontal, os dois temas, sem emoji.
- Nada que ensine a tragar.
- A versão sobe para 2.21.0, com `date` conferido antes do `APP_BUILD`.
- Os testes de interface não gravam nada: o corte na sessão é conferido com o gravador falso (`__t.setSessionSaver`), como no `ui-sabores.js`.
- Commits na `main` local. O push e o SQL em produção só com o OK do Felipe.

## Abordagens consideradas

- **Corte:**
  - Escolhida: um campo próprio sincronizado (fase 4).
  - Alternativa recusada: só no aparelho, como a `mission`. Perderia o corte em outro aparelho.
  - Alternativa recusada: guardar o corte dentro de um JSON que já existe (`timer`). Misturaria assuntos.
- **Mandala:**
  - Escolhida: SVG desenhado pelo app, no mesmo traço da roda (`rodaSvg`).
  - Alternativa recusada: biblioteca de gráficos radar. O app não tem build nem dependência de terceiros.
  - Alternativa recusada: só melhorar as barras de famílias. Não daria o "mapa" que o Felipe pediu.
