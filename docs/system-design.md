# Como o sistema funciona

**Hoje** está no código e no ar. **Planejado** ainda não foi programado. Situação em 1º de janeiro de 2027.

## 1. O que é

O Tracer encurta um endereço e mostra de onde vêm os cliques. É para quem divulga uma página sem entender de análise de dados.

- **Hoje:** encurta, redireciona, desativa e mostra cliques por dia, origem, aparelho e país.
- **Planejado:** um link para cada lugar. O WhatsApp [não informa a origem](https://docs.mapp.com/docs/are-links-from-whatsapp-tracked-as-referrer), então um link só não basta.

## 2. Metas (planejado)

Nenhuma foi medida na Vercel nem no Neon.

| # | Meta | Número |
|---|---|---|
| 1 | Servidor responde ao link curto, banco acordado | p95 até 50 ms |
| 2 | O mesmo, banco dormindo | p95 até 1,5 s |
| 3 | Clique aparece na tela, no primeiro minuto | 95% em até 2 s |
| 4 | Link abre | 99% das sondas do mês |
| 5 | Análise de um link com 200 mil cliques | p95 até 150 ms |
| 6 | Diferença entre o resumo e os cliques | zero |

p95: 95 de cada 100 pedidos ficam abaixo disso.

## 3. Quanto aguenta (planejado)

Uso esperado (hipótese): mil cliques por mês.

| Conta | Mil por mês | Um milhão por mês |
|---|---|---|
| Cliques por segundo, em média | 0,0004 | 0,39 |
| Cliques guardados por 3 meses (cerca de 180 bytes cada) | 0,5 MB | 540 MB |
| Resumo, a cada mês (50 bytes por clique) | 0,05 MB | 50 MB |

Os bytes vêm de um [teste local](./medicoes/desenho.js) com um milhão de cliques inventados. Um milhão é o teto de [chamadas grátis da Vercel](https://vercel.com/docs/plans/hobby), e o painel gasta do mesmo saldo.

**O primeiro limite é o tempo de banco acordado.** O Neon grátis dá [400 horas por mês](https://neon.com/docs/introduction/plans) no menor tamanho e dorme após 5 minutos parado. Mil cliques isolados gastam 83 horas; um a cada 5 minutos esgota a cota.

## 4. Desenho geral

**Hoje:** site estático e API Express separados no Render, com Postgres no Neon ([`render.yaml`](../render.yaml)). A API dorme sem uso, e a primeira visita espera ela acordar.

**Planejado:**

```mermaid
flowchart LR
  D[Dono do link] -->|abre o painel| S[Site React<br/>na Vercel]
  S -->|/api| F[API Express<br/>na Vercel]
  V[Visitante] -->|abre o link curto| F
  R[Render<br/>links antigos] -->|manda ao endereço novo| F
  G[GitHub Actions] -->|sonda de hora em hora| F
  F --> B[(Postgres no Neon)]
```

Site, API e links curtos no mesmo endereço. Usar a mesma conta Vercel da DYSTOPIA é **proposta, aguarda confirmação** ([decisão 2](./decisoes.md#2-um-endereço-só-na-vercel)).

## 5. O caminho de um clique

**Hoje:** acha o link, redireciona e só depois grava ([`redirect.controller.ts`](../src/controllers/redirect.controller.ts)). Se o processo morrer no meio, o clique some.

**Planejado:**

```mermaid
sequenceDiagram
  participant V as Visitante
  participant A as API
  participant B as Postgres
  participant T as Tela do dono
  V->>A: abre o link curto
  A->>A: é robô? que país e aparelho?
  A->>B: uma instrução
  Note over B: acha o link<br/>grava o clique<br/>soma no dia
  B-->>A: destino
  A-->>V: 302 para o destino
  loop a cada 1,5 s no começo
    T->>A: chegou clique?
    A-->>T: últimos 20, a tela ignora repetidos
  end
```

Os três passos valem juntos, ou nenhum. Se a API repetir a gravação, o `id` impede contar duas vezes. No teste local, 10.500 envios, com 500 repetidos e um robô em cada cinco, deram 10.000 gravados e 8.000 somados.

Link de conta nova abre antes uma página com o domínio de destino. O clique conta quando a pessoa continua. O redirecionamento direto depende de liberação manual da conta.

| Se cair | O visitante vê | O que se perde |
|---|---|---|
| Só a gravação | O destino: a segunda tentativa apenas lê | O clique |
| Banco, ou a cota dele | "Tente de novo", em até 2 s | Os cliques do período |
| Vercel | Nada | Tudo, até voltar |
| Render | Só os links antigos falham | Nada nos novos |

## 6. Dados

**Hoje:** `User`, `RefreshToken`, `Link` e `Click` ([`schema.prisma`](../prisma/schema.prisma)). Para contar, a API carrega todos os cliques do link na memória ([`analytics.service.ts:34`](../src/services/analytics.service.ts)).

**Planejado:**

```mermaid
erDiagram
  USUARIO ||--o{ SESSAO : abre
  USUARIO ||--o{ PAGINA : divulga
  PAGINA ||--|{ LINK : "um por lugar"
  LINK ||--o{ CLIQUE : recebe
  LINK ||--o{ RESUMO_DIA : soma
  PAGINA {
    text destino
    bool suspensa
  }
  LINK {
    text lugar
    text slug
    bool ativo
  }
  CLIQUE {
    uuid id
    datetime em
    text origem
    bool robo
  }
  RESUMO_DIA {
    date dia
    text origem
    text aparelho
    text pais
    int total
  }
```

Só os campos principais; limites, denúncias e conferência têm tabelas de apoio. Campos do clique em [qualidade de dados](./qualidade-de-dados.md#dicionário-do-clique).

**Por que um resumo por dia?** Com 200 mil cliques, contar tudo levou perto de 200 ms, e ler o resumo, cerca de 1 ms (mediana, [teste local](./medicoes/desenho.js)). Ele também permite apagar os cliques após 90 dias sem perder o histórico.

## 7. API

**Hoje:** doze rotas em [`src/routes/`](../src/routes/), mais `/health` e `/:slug`.

**Planejado:**

| Rota | Faz |
|---|---|
| `/api/contas`, `/api/contas/eu` | Cria, muda, exporta e exclui a conta |
| `/api/sessao` | Entra e sai |
| `/api/paginas`, `/api/paginas/:id/links` | Cria páginas e lugares |
| `PATCH /api/links/:id` | Pausa ou reativa |
| `GET /api/paginas/:id/analise?dias=28` | O que a tela mostra |
| `GET /api/paginas/:id/recentes` | Últimos 20 cliques |
| `/api/testes` | Clique de teste, sem conta |
| `POST /api/denuncias` | Denuncia um link |
| `GET` e `POST /:slug` | Abre; continua após a conferência |

## 8. Segurança e privacidade

**Hoje:**

- O banco guarda navegador e origem completos.
- Os limites de pedidos ficam na memória e zeram a cada reinício ([`rate-limit.ts`](../src/middlewares/rate-limit.ts)).

**Planejado:**

- **Golpe:** só `http` e `https`; destino checado; conferência para conta nova; até 20 links por conta e 100 por dia no site (a testar); denúncia; chave que fecha a criação.
- **Sem conta:** ninguém cria link para fora ([decisão 3](./decisoes.md#3-visitante-sem-conta-não-cria-link-para-fora)). O clique de teste só leva ao Tracer, vence em 1 hora e mostra a cada um o próprio teste.
- **Sessão:** um cookie que o JavaScript não lê.
- **IP:** não fica guardado com o clique. O limite de pedidos passa para o Postgres e usa um código do IP por até 24 h.

## 9. O que ficou de fora

[Kafka](./decisoes.md#1-kafka-fora-da-versão-1) (**proposta, aguarda confirmação**) e [cache do link](./decisoes.md#4-gravar-e-somar-antes-de-redirecionar).

## 10. Como medir (planejado)

| Meta | Medição |
|---|---|
| 1 e 2 | A sonda abre um link duas vezes: banco dormindo e banco acordado |
| 3 | 40 cliques no celular, em 4G, do toque até a tela |
| 4 | Sondas certas ÷ sondas feitas, três tentativas cada |
| 5 | 200 mil cliques gerados no CI |
| 6 | Conferência noturna ([regra Q4](./qualidade-de-dados.md#regras-de-conferência)) |

A sonda gasta 60 das 400 horas do banco (720 × 5 minutos).
