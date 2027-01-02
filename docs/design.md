# Design

Cada lugar tem uma cor e corre até o link. **Caminho mais grosso, mais cliques.**

- **Hoje:** o site usa fonte Inter, um azul de destaque e cartões com gráfico ([`index.css`](../frontend/src/index.css)).
- **Planejado:** tudo que está abaixo. Existe só como protótipo, fora do repositório.

## Regra dos caminhos

**Grossura = cliques × k**, com o mesmo k para todos os caminhos da tela, robôs inclusive.

1. k vem de degraus: 8, 6, 4, 3, 2,5, 2, 1,5, 1 e menores, em pixels por clique. Vale o maior que couber em 284 px no computador ou 192 px no celular.
2. k é calculado com 28 dias e não muda ao trocar para 7. Com 71 cliques em 28 dias e 21 em 7, k é 4 nos dois: o feixe afina de 284 para 84 px.
3. Uma legenda mostra a grossura de 5 cliques na escala real.
4. Não há grossura mínima. Abaixo de 24 px, o nome sai do caminho.
5. Até quatro nomes, contando "Sem informação", mais "Outros", que é a soma exata do resto e abre em lista. Quem teria menos de 3 px vai para "Outros".
6. Ordem: maiores, "Sem informação", "Outros".
7. Na lista de links, um k só para todos.
8. Pontilhado quer dizer que ninguém passou ou que o dado não chegou. Nunca é quantidade.
9. Robôs: caminho claro que para antes do link.
10. Sem escala só em duas telas: "Chegou" e link indisponível.

## Cores

| Nome | Claro | Escuro | Uso |
|---|---|---|---|
| `fundo` | #FFFFFF | #071533 | Página |
| `nevoa` | #EEF4FF | #10244F | Botão secundário, formulário |
| `texto` | #0A1F4D | #EAF1FF | Texto |
| `texto2` | #3D5585 | #A9BFE8 | Apoio |
| `no` | #0A1F4D | #EAF1FF | Total e botão principal |
| `borda` | #6F8CC4 | #6F8CC4 | Campos |
| `erro` | #B3204A | #FF9DB4 | Erro e apagar |
| `foco` | #1457E6 | #8DBBFF | Contorno de foco |

**Cor viva só significa origem ou lugar.** Não muda no escuro:

| Cor | Quem prefere | Texto em cima | Contraste |
|---|---|---|---|
| Rosa #F4587F | Instagram | #0A1F4D | 5,0 |
| Amarelo #F5A300 | Google, Currículo | #0A1F4D | 7,7 |
| Azul #1457E6 | Facebook, LinkedIn | branco | 5,9 |
| Verde #00A08A | WhatsApp | #0A1F4D | 4,9 |
| Céu #62AEF7 | Sem informação, sempre | #0A1F4D | 6,8 |

"Outros" usa #3D5585 no claro e #C9D5EC no escuro. Se a cor já foi usada, o próximo pega a que sobrou. A escolha é feita com 28 dias e não muda ao trocar o período.

Amarelo e céu têm menos de 3:1 contra o branco, e verde e rosa ficam próximos para quem não distingue bem cores. Por isso nome e número aparecem sempre ao lado.

## Letra

Google Sans Flex (licença SIL OFL), hospedada no próprio site. Pesos 400, 500, 600 e 700.

| Papel | Computador | Celular |
|---|---|---|
| Número do total | 156 | 92 |
| Capa | 68 | 39 |
| Manchete | 52 | 36 |
| Título | 24 | 24 |
| Corpo | 18 | 17 |
| Apoio | 16 | 16 |

O nome do caminho tem sempre 20 px no computador: letra maior exageraria o primeiro.

## Espaço e forma

- Espaços: 4, 8, 12, 16, 24, 36, 56, 88. Margem de 96 no computador e 24 no celular.
- Cantos: linha 28, total 44 (36 no celular), botões em pílula.
- A partir de 1280 px os caminhos correm da esquerda. Abaixo disso, descem.

## Componentes

| Peça | Estados |
|---|---|
| Botão principal (um por tela), secundário, perigo | normal, ponteiro, foco, "Copiado" |
| Campo | normal, foco, erro com texto |
| Caminho | normal, destacado, apagado, desativado |
| Total | número, buscando, erro com "Tentar de novo" |
| Linha de lugar | "Criar link", criado com Copiar (Cartaz tem QR), com cliques |
| Linha da lista | com cliques, zero, desativada, carregando |
| Janela | QR, desativar, apagar conta; Esc fecha |

## Textos

- **Título da primeira tela:** "Encurte um link e veja de onde vêm os cliques."
- **Abaixo do campo:** "Grátis. Teste agora, sem cadastro", com o botão "Fazer um clique de teste". **Proposta, aguarda confirmação** ([decisão 3](./decisoes.md#3-visitante-sem-conta-não-cria-link-para-fora)).
- **Exemplo da primeira tela:** Instagram 35, Google 7, Facebook 6, Sem informação 23. Sempre com o selo "Exemplo".
- **Carregando:** nunca mostra número, nem zero.
- **Manchete:** vem pronta da API ([regras das frases](./qualidade-de-dados.md#regras-das-frases)).

## Acessibilidade

- Texto com contraste de 4,5:1 ou mais; menor calculado, 4,9.
- Foco de 3 px em tudo que se toca. Cada caminho é um botão com nome e número.
- Chegada e cópia são anunciadas ao leitor de tela.
- Com movimento reduzido, tudo aparece pronto.
- **Falta fazer:** tabela dos dias, setas do teclado no gráfico e busca na lista.
- **Falta testar:** leitor de tela, Safari, celular real e QR impresso.
