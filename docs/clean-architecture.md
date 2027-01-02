# Como o código se organiza

**Hoje** está no repositório. **Planejado** ainda não. **Testado em cópia** rodou numa cópia do projeto que não está no repositório.

## 1. A regra

**O código de dentro não conhece o de fora.** Toda dependência aponta para a regra do negócio.

Alvo **planejado**:

```mermaid
flowchart LR
  E[Entrada<br/>Express, Zod] --> C[Casos de uso<br/>abrir link, criar links]
  A[Adaptadores<br/>Postgres, bcrypt] --> C
  C --> D[Domínio<br/>link, clique, análise]
  M[montagem.ts] -.->|liga as peças| E
  M -.-> A
```

Uma **porta** é a lista do que o caso de uso precisa, como "ache o link e conte o clique". O **adaptador** cumpre a lista.

| O que se ganha | Exemplo |
|---|---|
| Trocar de hospedagem | `app.ts` não abre porta; quem abre é [`server.ts:11`](../src/server.ts). Para a Vercel bastaram um arquivo de duas linhas e um de configuração (testado em cópia, não no ar) |
| Trocar o acesso ao banco | Muda só o adaptador |
| Testar sem banco | 20 testes em cerca de 1 segundo, com o banco desligado (testado em cópia) |

## 2. Hoje

```mermaid
flowchart LR
  R[routes] --> C[controllers] --> S[services] --> P[repositories] --> DB[(Prisma)]
  S -.->|dois vazamentos| DB
```

**Já vale:**

- Nenhum service importa Express.
- Nenhum controller importa Prisma.
- Só `repositories/` consulta o banco.

**Ainda quebra a regra:**

| Onde | Problema |
|---|---|
| [`link.service.ts:2`](../src/services/link.service.ts) | Importa o repositório concreto. Os testes dos seis services precisam trocar o arquivo com `vi.mock` |
| [`link.service.ts:30`](../src/services/link.service.ts) | Conhece `P2002`, código de erro do Prisma |
| [`auth.service.ts:3`](../src/services/auth.service.ts) | Usa o tipo `User` gerado pelo Prisma |
| [`app-error.ts:4`](../src/errors/app-error.ts) | Erro de negócio carrega número HTTP |
| [`redirect.controller.ts:7`](../src/controllers/redirect.controller.ts) | Decide a ordem: achar, redirecionar, gravar. Isso é regra |
| [`link.service.ts:84`](../src/services/link.service.ts) | Lê o relógio direto; fica difícil testar vencimento |
| [`analytics.service.ts:34`](../src/services/analytics.service.ts) | Traz todos os cliques para a memória |

## 3. Pastas (planejado)

```text
src/
  dominio/          link.ts  clique.ts  analise.ts  erros.ts
  casos-de-uso/     portas.ts  abrir-link.ts  criar-links.ts
                    pausar-link.ts  ver-analise.ts  sessao.ts  conta.ts
  adaptadores/
    postgres/       links.ts  analises.ts  contas.ts
    memoria/        links.ts        (porta falsa dos testes)
    senha.ts        checagem-de-destino.ts
  entrada/http/     rotas, esquemas Zod, cookie, erros
  montagem.ts       server.ts
api/index.ts        (entrada da Vercel)
```

- Casos de uso são funções, e `montagem.ts` passa as peças na mão.
- Porta só para o que sai do processo ou muda sozinho: banco, relógio, sorteio, serviço externo.
- A análise vem do SQL já somada, sem passar por objetos do domínio.
- Prisma fica no cadastro. Abrir link e análise usam SQL escrito à mão.

## 4. Casos de uso (planejado)

| Caso | Resposta | Erros |
|---|---|---|
| Criar links por lugar | Página com um link por lugar | `DESTINO_RECUSADO`, `LUGAR_REPETIDO`, `LIMITE_ATINGIDO`, `CRIACAO_FECHADA` |
| Abrir link e contar | Redirecionar, conferir, pausado, suspenso, vencido ou inexistente | `INDISPONIVEL` |
| Ver análise | Total, por dia, origem e lugar, robôs, frase | `NAO_ENCONTRADO`, `PERIODO_INVALIDO` |
| Entrar | Sessão nova | `CREDENCIAL_INVALIDA`, `LIMITE_ATINGIDO` |
| Trocar senha | Sessão nova; as outras caem | `SENHA_INCORRETA`, `SENHA_FRACA` |
| Pausar ou reativar | Situação do link | `NAO_ENCONTRADO` |
| Excluir conta | Nada sobra | `SENHA_INCORRETA` |

- Link de outra pessoa responde `NAO_ENCONTRADO`, para não revelar que existe. Hoje já é assim.
- "Pausado" é resposta normal, não erro: vira página.
- Só a entrada traduz código em número HTTP, numa tabela única.

## 5. Abrir link, camada por camada (planejado)

```mermaid
sequenceDiagram
  participant H as Entrada HTTP
  participant U as abrirLink
  participant D as Domínio
  participant P as Adaptador Postgres
  H->>U: slug, visita, navegador
  U->>D: é robô? que dia é em São Paulo?
  D-->>U: motivo ou nada, dia
  U->>P: acharEContar(slug, clique)
  alt gravou
    P-->>U: link
  else falhou
    U->>P: achar(slug)
    P-->>U: link, sem o clique
  end
  U->>D: aberto, pausado ou vencido?
  U-->>H: redirecionar, conferir ou avisar
```

O navegador só serve para reconhecer robô: não chega ao banco.

"Continuar", na página de conferência, é `POST` com origem conferida: um parâmetro no endereço deixaria pular a página.

**O preço:** achar, decidir e contar acontecem numa instrução SQL. Por isso "pausado não conta" existe no domínio **e** no SQL. Um teste de contrato roda igual na porta falsa e no Postgres e acusa se divergirem. Na cópia, 50 aberturas simultâneas, uma repetida e um robô deram o mesmo total nos dois.

## 6. Como o CI garante (planejado)

Um teste lê os `import` de cada arquivo e falha se a camada usar o que não pode:

| Camada | Pode importar |
|---|---|
| domínio | só domínio |
| casos de uso | domínio |
| adaptadores, entrada | casos de uso, domínio, bibliotecas |

Entrada não importa adaptador. Só `montagem.ts` conhece todos. Na cópia, ele acusou um `import` de `pg` dentro de um caso de uso.

## 7. O site

**Hoje:** 11 chamadas à API espalhadas por páginas, componentes e um hook.

**Planejado:** três pastas.

- `api/`: único lugar que conhece endereço e `fetch`.
- `telas/`: pedem dados e tratam carregando, erro e vazio.
- `componentes/`: recebem dados prontos e desenham.

## 8. Passos da mudança (planejado)

Cada passo é um PR pequeno.

| # | Passo | Testes de hoje |
|---|---|---|
| 1 | `dominio/link`, `abrir-link`, `montagem` e teste de camadas | 104 verdes, nenhum alterado (testado em cópia) |
| 2 | Portas nos outros services | Porta falsa no lugar de `vi.mock` |
| 3 | Tirar `P2002`, tipo do Prisma e número HTTP de dentro | Muda o preparo de alguns |
| 4 | Mover pastas, sem mexer em lógica | Só caminhos de `import` |
| 5 | Entrada da Vercel | Nenhum muda |
| 6 | SQL único, robôs, cookie de sessão | **A regra muda** |

Nos passos 1 a 5, quem usa não nota nada. No 6, testes de refresh e de hash de IP saem no mesmo PR em que entram os substitutos.

## 9. O que não fazer

- Interface para tudo, classe base ou repositório genérico.
- Microsserviços ou barramento de eventos.
- Mover pasta e mudar regra no mesmo PR.
