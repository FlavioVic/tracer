# Plano

Nada abaixo está pronto. Cada mudança entra por PR, com CI verde e aprovação do dono do projeto. As fases 0 a 3 são o mínimo para apresentar o projeto.

## Fase 0: documentos

- **Entrega:** esta pasta `docs/`.
- **Pronto quando:** os diagramas abrem no GitHub, "hoje" está separado de "planejado" e cada diagrama pode ser explicado em 2 minutos.
- **Depende do dono:** ler, aprovar e escrever o trecho sobre uso de IA.

## Fase 1: porta fechada

Corre junto com a fase 0.

- **Entrega:** o site atual, com regras mais fechadas para criar link.
- **Pronto quando:** testes provam o que é recusado, na conta comum e na demonstração; PR com CI vermelho não entra; o CI cobre também o site.
- **Depende do dono:** autorizar a trava da `main`.

## Fase 2: rápido e certo

- **Entrega:** um endereço só, sem espera para acordar e com a conta correta. Inclui os [passos do código](./clean-architecture.md#8-passos-da-mudança-planejado).
- **Pronto quando:** o link curto responde em p95 até 50 ms com o banco acordado e até 1,5 s dormindo; as travas da [decisão 3](./decisoes.md#3-visitante-sem-conta-não-cria-link-para-fora) valem antes de publicar na Vercel; o resumo bate com os cliques; as [regras Q1 a Q6](./qualidade-de-dados.md#regras-de-conferência) rodam no CI; os links antigos abrem.
- **Depende do dono:** confirmar a conta da Vercel, criar o projeto, pôr as senhas e autorizar a exclusão dos dados antigos, que não tem volta.

## Fase 3: caminhos

- **Entrega:** o [novo design](./design.md), o clique de teste, um link por lugar, aviso de privacidade e exclusão de conta.
- **Pronto quando:** 95% dos cliques aparecem em até 2 s, em 40 tentativas no 4G; 4 de 5 pessoas entendem a tela em 5 segundos; 4 de 5 copiam o link certo.
- **Depende do dono:** achar 5 pessoas e testar no celular.

## Fase 4: prova

- **Entrega:** sonda de hora em hora e teste de Kafka no GitHub, limitado a um dia de trabalho.
- **Pronto quando:** 99% das sondas do mês dão certo e 10 mil cliques são contados uma vez no Kafka real. Se o teste não passar em um dia, sai.
- **Depende do dono:** acompanhar o resultado e saber explicar o teste.

## Decisões que aguardam confirmação

| Proposta | O que muda | Trava |
|---|---|---|
| [Kafka fora da versão 1](./decisoes.md#1-kafka-fora-da-versão-1) | Fica só o teste da fase 4 | Fase 2 |
| [Primeira tela sem "Grátis e sem cadastro"](./decisoes.md#3-visitante-sem-conta-não-cria-link-para-fora) | "Teste agora, sem cadastro" no lugar | Fase 3 |
| [Mesma conta Vercel da DYSTOPIA](./decisoes.md#2-um-endereço-só-na-vercel) | Um bloqueio pode derrubar os dois projetos | Fase 2 |

## O que ainda não se sabe

- Se as metas de tempo se confirmam na Vercel e no Neon.
- Se o serviço que checa destinos perigosos pede cartão.
- Se os limites de 20 links por conta e 100 por dia são adequados.
