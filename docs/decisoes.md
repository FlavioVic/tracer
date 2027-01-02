# Decisões

Todas são **planejadas**: nenhuma está no código. As três primeiras são **proposta, aguarda confirmação** do dono do projeto.

## 1. Kafka fora da versão 1

**Proposta, aguarda confirmação.**

- **Problema:** clique é um fluxo de eventos, o caso clássico de Kafka.
- **Escolha:** não há fila. O clique é gravado e somado na mesma instrução que acha o destino; nada espera. Também não foi encontrado Kafka gerenciado que seja grátis, permanente e sem cartão (pesquisa de 01/01/2027). Depois do lançamento, um teste à parte no GitHub, limitado a um dia de trabalho: com o banco fora, 10 mil cliques esperam no Kafka e cada um é contado uma vez.
- **Perde-se:** Kafka em produção e os cliques feitos com o banco fora do ar.
- **Mudaria a ideia:** outro sistema precisar dos cliques, com servidor grátis disponível.

## 2. Um endereço só, na Vercel

**Proposta, aguarda confirmação:** usar a mesma conta Vercel da DYSTOPIA.

- **Problema:** hoje site e API ficam em endereços separados no Render, e a API dorme.
- **Escolha:** site, API e links curtos num projeto só, com as travas da decisão 3. O Render continua no ar apenas para mandar os links antigos ao endereço novo.
- **Perde-se:** isolamento. A conta [responde pelo que os usuários do site fazem](https://vercel.com/legal/acceptable-use-policy) e, se for pausada no plano grátis, [não volta sozinha](https://vercel.com/docs/functions/usage-and-pricing). Um golpe no Tracer pode derrubar a DYSTOPIA e todos os links já divulgados.
- **Mudaria a ideia:** aviso de abuso, ou metade da cota gasta num mês. O plano B é tirar só os links curtos da Vercel; por isso eles ficam num módulo separado.

## 3. Visitante sem conta não cria link para fora

**Proposta, aguarda confirmação:** trocar "Grátis e sem cadastro" por "Teste agora, sem cadastro" na primeira tela.

- **Problema:** encurtador aberto vira ferramenta de golpe.
- **Escolha:** sem conta, um botão faz um clique de teste que só leva ao Tracer. Quem cola um endereço cria conta, e o endereço fica guardado no navegador. Link de conta nova mostra o destino antes de abrir, e há limite de criação, denúncia e chave que fecha tudo.
- **Perde-se:** encurtar o próprio link em segundos, sem cadastro.
- **Mudaria a ideia:** em teste com 5 pessoas, 3 colarem um endereço e desistirem no cadastro.

## 4. Gravar e somar antes de redirecionar

- **Problema:** hoje o clique é gravado depois do redirecionamento e pode sumir. O painel conta tudo de novo a cada visita.
- **Escolha:** uma instrução acha o link, grava o clique e soma no dia. Se a gravação falhar, a segunda tentativa só lê e redireciona. Sem cache do link.
- **Perde-se:** com o banco fora, nenhum link abre. A meta é 99%, não mais.
- **Mudaria a ideia:** um teste na Vercel mostrar que o cache economiza mais de 300 ms.

## 5. A tela pergunta se chegou clique

- **Problema:** ver o clique chegar sem gastar a cota grátis.
- **Escolha:** perguntar a cada 1,5 s no primeiro minuto, 5 s até o segundo e 10 s até o quinto. Depois, botão "Continuar". Aba escondida não pergunta.
- **Perde-se:** o instantâneo.
- **Mudaria a ideia:** a medição em 4G passar de 2 s. Aí, perguntar a cada 1 s no começo.

## 6. Sessão num cookie só

- **Problema:** hoje são dois tokens, e a troca lê e só depois revoga ([`auth.service.ts:67`](../src/services/auth.service.ts)): dois pedidos ao mesmo tempo podem passar. Trocar a senha não derruba as outras sessões.
- **Escolha:** um cookie aleatório que o JavaScript não lê, com só o hash no banco. Vale 30 dias, ou 7 sem uso. Trocar a senha derruba as outras sessões.
- **Perde-se:** JWT no projeto, e uma consulta a mais por pedido.
- **Mudaria a ideia:** um aplicativo usar a API.

## 7. Um link para cada lugar

- **Problema:** o WhatsApp [não informa a origem](https://docs.mapp.com/docs/are-links-from-whatsapp-tracked-as-referrer), e um cartaz também não.
- **Escolha:** uma página de destino e um link por lugar.
- **Perde-se:** simplicidade na hora de divulgar: é preciso copiar o link certo. Se alguém encaminhar, o clique continua contando no lugar original.
- **Mudaria a ideia:** em teste com 5 pessoas, menos de 4 copiarem o link certo.

## 8. Guardar pouco e por 90 dias

- **Problema:** hoje ficam para sempre o hash do IP sem segredo, o navegador e a origem completa.
- **Escolha:** só o que a tela e a conferência usam, listado em [qualidade de dados](./qualidade-de-dados.md#dicionário-do-clique). Cliques somem em 90 dias; o resumo fica.
- **Perde-se:** saber se dez cliques são de dez pessoas.
- **Mudaria a ideia:** usuários reais pedirem essa informação.
