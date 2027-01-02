# Documentação do Tracer

O Tracer encurta links e mostra de onde vêm os cliques.

**Hoje** quer dizer no código e no ar. **Planejado** quer dizer que ainda não foi programado. A maior parte desta pasta é plano.

## Ordem de leitura

1. [Como o sistema funciona](./system-design.md): desenho, metas, limites e API.
2. [Decisões](./decisoes.md): o que foi escolhido e o que se perde.
3. [Como o código se organiza](./clean-architecture.md): camadas de hoje e o alvo.
4. [Qualidade de dados](./qualidade-de-dados.md): o que é um clique e o que a tela pode dizer.
5. [Design](./design.md): cores, letra e a regra dos caminhos.
6. [Plano](./plano.md): fases e critério de pronto.

Com pouco tempo, leia o 1 e o 2.

## Aguardam confirmação do dono do projeto

- [Kafka fora da versão 1](./decisoes.md#1-kafka-fora-da-versão-1)
- [Mesma conta Vercel da DYSTOPIA](./decisoes.md#2-um-endereço-só-na-vercel)
- [Primeira tela sem "Grátis e sem cadastro"](./decisoes.md#3-visitante-sem-conta-não-cria-link-para-fora)

## Como repetir os números

Em [`medicoes/`](./medicoes/). Os dois testes com banco apagam tabelas e só aceitam um banco local com nome terminado em `_descartavel`.

| Arquivo | Prova |
|---|---|
| [`desenho.js`](./medicoes/desenho.js) | Tamanho por clique, ganho do resumo e contagem sem repetição |
| [`qualidade.js`](./medicoes/qualidade.js) | As regras Q1 a Q4 e Q6 acusam os defeitos plantados |
| [`regra-do-lider.mjs`](./medicoes/regra-do-lider.mjs) | Quanto erra a regra que dá nome ao primeiro lugar |

Para rodar o projeto, veja o [README principal](../README.md).
