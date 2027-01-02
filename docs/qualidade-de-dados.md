# Qualidade de dados

O que é um clique, como conferir a conta e o que a tela pode dizer. Fora a seção "Hoje", tudo é **planejado**.

## Hoje

- `Click` guarda hora, hash do IP, país, origem completa, navegador completo e aparelho ([`schema.prisma:48`](../prisma/schema.prisma)).
- Robôs e prévias de mensagem contam como clique ([`click.service.ts:14`](../src/services/click.service.ts)).
- O dia é cortado em UTC ([`analytics.service.ts:19`](../src/services/analytics.service.ts)), e dia sem clique não aparece.
- Nada confere os dados.

## Dicionário do clique

**Valor estranho nunca impede o link de abrir:** o campo fica vazio.

| Campo | O que é | Aceita |
|---|---|---|
| `id`* | Identidade do clique | UUID criado no servidor; repetido é ignorado |
| `link_id`* | Link aberto | Link existente |
| `em`* | Hora do clique | Hora do servidor |
| `gravado_em`* | Hora da gravação | Hora do banco |
| `origem` | Site anterior | Só o domínio, sem `www.`, `l.` ou `lm.` |
| `origem_como`* | Como se soube | `navegador`, `aplicativo`, `nenhuma` |
| `pais` | País aproximado | Duas letras |
| `aparelho` | Tipo de tela | `celular`, `tablet`, `computador` |
| `robo`* | Acesso automático | sim ou não |
| `robo_motivo` | Por quê | `head`, `vazio`, `previa`, `lista` |
| `regra`* | Versão da regra de robô | Número; 0 para cliques antigos |

\* obrigatório. Cada clique fica 90 dias. O total por dia, origem, aparelho e país fica em `resumo_dia` até a conta ser excluída.

**Nunca entram:** IP, navegador e endereço completo de origem. Não dá para saber se dez cliques são de uma pessoa só; por isso a tela diz "cliques", nunca "pessoas". Site desconhecido com menos de 5 cliques aparece como "Outros".

## Regras de conferência

Rodam a cada PR e toda noite, nos três últimos dias fechados. **Nenhuma linha: passou.**

```sql
set time zone 'America/Sao_Paulo';
create temp view fechado as select *, em::date as dia from clique
where em >= current_date - 3 and em < current_date;

-- Q1 completude: com 30 cliques ou mais, 90% têm aparelho
select count(*), count(aparelho) from fechado where not robo
having count(*) >= 30 and count(aparelho) < 0.9 * count(*);

-- Q2 unicidade: o mesmo clique não entrou duas vezes
select link_id, em from fechado
group by link_id, em, origem, aparelho having count(*) > 1;

-- Q3 validade: hora possível e origem limpa
select c.id from fechado c join link l on l.id = c.link_id
where c.em > c.gravado_em + interval '5 s' or c.em < l.criado_em
   or c.origem ~ '^(www|l|lm)\.';

-- Q4 resumo igual aos cliques
select * from (
  select link_id, dia, coalesce(origem, '') origem,
         coalesce(aparelho, '') aparelho, coalesce(pais, '') pais, count(*) n
  from fechado where not robo group by 1, 2, 3, 4, 5) c
full join (select * from resumo_dia
  where dia between current_date - 3 and current_date - 1) r
using (link_id, dia, origem, aparelho, pais)
where n is distinct from total;

-- Q6 atualidade: gravado em até 60 segundos
select id from fechado where gravado_em - em > interval '60 s';
```

**Q5, partes iguais ao todo,** não usa SQL: o resumo tem uma linha por combinação e sempre fecha. O teste é na resposta da API: origem, aparelho e dia têm de dar o mesmo total.

[`medicoes/qualidade.js`](./medicoes/qualidade.js) lê o SQL desta página, planta defeitos e confirma que só a regra esperada acusa.

**Se falhar à noite:**

- **Q1:** a tela esconde o aparelho.
- **Q2 e Q3:** uma pessoa decide. Dois cliques no mesmo milésimo podem ser reais.
- **Q4:** refaz o dia, só enquanto os cliques dele existirem. Depois de 90 dias, zeraria o histórico.
- **Q6:** a tela mostra "atualizado há".

## Cliques antigos

Nesta ordem, porque o último passo não tem volta:

1. Parar de guardar IP, navegador e origem completa.
2. Classificar robôs antigos pelo navegador, com `regra = 0`.
3. Reduzir a origem ao domínio, montar o resumo e conferir os totais.
4. Com autorização do dono do projeto, apagar os campos antigos.

O gráfico marca a data da mudança: "Antes daqui, parte dos robôs pode estar na conta."

## Regras das frases

Vale a primeira que servir:

1. **Sem clique:** diz isso.
2. **De 1 a 4:** só o total. Hora e aparelho poderiam apontar a pessoa.
3. **De 5 a 29:** total e números.
4. **Metade ou mais sem informação:** admite que não sabe.
5. **Metade ou mais num dia só,** em link com 7 dias ou mais: fala do dia.
6. **Dá nome ao primeiro** se houver 50 cliques ou mais, ele tiver o dobro do segundo, e ainda o dobro sem o melhor dia dele.
7. **Senão:** total e números.

Se os "sem informação" pudessem mudar o primeiro lugar, a frase começa com "Dos que informaram".

| Entrada | Frase |
|---|---|
| 0, e 9 robôs | Nenhum clique ainda. 9 acessos de robôs conhecidos não contam. |
| LinkedIn 9, sem informação 3 | 12 cliques até agora. |
| Instagram 35, Google 7, Facebook 6, sem informação 23 | Quase metade veio do Instagram. |
| 50, todos sem informação | Nenhum clique disse de onde veio. |
| 60, sendo 44 em 22 de dezembro | Mais da metade chegou num dia só: 22 de dez. |
| Instagram 84, Google 30, Facebook 26, sem informação 60 | Dos que informaram, a maior parte veio do Instagram. |
| Link do Currículo 58, link do Cartaz 14 | A maior parte foi no link do Currículo. |

**Dois verbos.** "Veio do Instagram" só quando o navegador informou. "Foi no link do WhatsApp" quando o clique usou o link daquele lugar. Origem desconhecida é sempre "Sem informação".

**Nunca:** causa ("graças a"), "visitantes", "subiu" ou "caiu".

**Quanto a regra 6 erra.** Em [simulação](./medicoes/regra-do-lider.mjs), com lugares iguais ela nomeou alguém em até 7,0% das rodadas. Com um líder de 60%, acertou 55,0% com 100 cliques e 86,7% com 400. Falta testar com cliques reais.
