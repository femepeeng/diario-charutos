# Aviso de atualização dentro do app (2.42.1)

Pedido do Felipe (31/12/2026): "em toda atualização, quero um aviso automático para os membros com os detalhes da atualização de forma clara e resumida para ajudar na experiência do usuário". Desenho, texto e publicação aprovados no mesmo dia ("Pode seguir").

## Caminhos

1. **Dentro do app (escolhido).** O texto vai na própria versão: funciona sem internet, chega também a quem não tem conta e não disputa espaço com os recados do administrador.
2. **Avisos do clube.** Já existe, mas a Hoje mostra só o aviso não lido mais recente, cortado em 160 letras: a novidade esconderia um recado, e alguém teria de postar a cada versão.

## Como funciona

- `NOVIDADES`, ao lado do `APP_VERSION`: uma entrada por versão publicada, a mais nova primeiro, com 1 a 4 linhas `[título, texto]`.
- Cartão "Novidades da versão N" no topo da Hoje, com "Entendi". Com sessão aberta, fica abaixo dela. Não é janela por cima da tela.
- Quem pulou versões vê as que não viu, até 3. Quem acabou de instalar não vê nada.
- Tocar na versão, no rodapé, abre de novo as 3 últimas.
- A última versão vista fica em `localStorage diario-novidades`. É do aparelho: fora do backup, do clube e da troca de conta.

## Regra para toda entrega

Sem entrada em `NOVIDADES` para o `APP_VERSION`, o `inicio.test.js` falha. O texto é para quem usa: o que há de novo e onde fica, sem termo técnico, sem preço, sem nome de loja. Ele vai ao Felipe junto com o pedido de autorização para publicar.

## Fora do escopo

Notificação na tela do celular (exige permissão de cada membro e um serviço de envio) e tela com o histórico completo.

## Passos

- [x] Testes: `novidadesPendentes` e o texto da versão atual (`inicio.test.js`); cartão, "Entendi", rodapé, sessão aberta e instalação nova (`ui-novidades.js`).
- [x] Código, versão 2.42.1 e CLAUDE.md.
- [x] Todas as suítes a 390 px claro e 360 px escuro; publicar e conferir no ar.
