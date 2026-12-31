# Ficha e "Antes de acender" do charuto da sessão (2.41.0)

Aprovado pelo Felipe em 30/12/2026 ("aprovado, pode pesquisar os recheios e programar"). Publicar fica para uma aprovação à parte.

## Por quê

Durante a sessão, o cartão "Antes de acender" diz a mesma coisa para qualquer charuto, e a ficha logo abaixo fica fechada, só existe no 1º terço e não traz recheio. O Felipe quer olhar a tela no meio da sessão e ver os dados básicos daquele charuto: país, capa e recheio.

## O que muda

Durante a sessão (não ao editar um registro):

```
ANTES DE ACENDER                          (só no 1º terço)
Corte reto, no máximo 2 a 3 mm.
Ring 52, grosso: gire mais tempo até o pé acender por igual.
Encorpado (4 de 5): coma antes e vá devagar.
Na sua última vez: tiragem presa. Confira antes de acender.

FICHA                                     (nos três terços, aberta)
País      Nicarágua
Capa      Sumatra, cultivada no Equador
Capote    Nicarágua
Recheio   Nicarágua (Jalapa)
Formato   Robusto, 127 mm, ring 52
[ ver ficha completa ]
```

- A mesma função desenha a ficha no Acervo, no Histórico e no Catálogo, então os três ganham capote e recheio.
- "Última vez" vem das sessões concluídas do próprio Felipe com aquele charuto; sem problema registrado, a linha não aparece.
- Uma linha só entra em "Antes de acender" quando há dado para ela.

## Regras dos dados

1. O que o Felipe escreveu no charuto vale mais que o catálogo (país, capa, bitola, força).
2. Sem isso, vale o catálogo: item de mesmo nome; se não houver, marca e linha reconhecidas no nome digitado.
3. Capa, capote e recheio pesquisados só entram com fonte pública. Fontes que se contradizem: fica só a parte em que concordam.
4. Sem fonte: "sem informação". Capa deduzida só pelo nome continua marcada como "estimada".
5. Uma versão diferente da pesquisada (nome com "Maduro", "Connecticut" etc. que a composição não cobre) não herda a composição da linha.
6. As fontes com endereço ficam fora do repositório, em `dados-catalogo/blends/`, porque nome de loja não entra no app nem no Git.

## Formas consideradas

- **Tabela de composição por linha, com regra por palavra do nome** (escolhida): 102 das 199 linhas são só a marca e misturam blends; a palavra do nome ("Maduro", "Inspirado Red") é o que separa um do outro. Cobre também o nome digitado na sessão.
- Composição item por item: 1.437 registros para manter, com muita repetição, e não ajuda quem digitou um nome parecido.
- Campo para digitar o recheio: exige mudar o banco do clube. Fica de fora.

## Fora desta entrega

Campo de recheio no cadastro, dicas do 2º e do 3º terço, mudança de dados ou de SQL.
