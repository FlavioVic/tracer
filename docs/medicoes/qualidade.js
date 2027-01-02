// Prova as regras Q1 a Q4 e Q6 de ../qualidade-de-dados.md: lê o SQL da própria página, confere que o dado bom
// passa, planta um defeito por vez e exige que só a regra esperada acuse. Confere também o contrato do clique.
// APAGA e recria tabelas. Só roda em banco local cujo nome termine em _descartavel:
//   createdb tracer_descartavel && npm i pg && BANCO=postgres://postgres@127.0.0.1:5432/tracer_descartavel node qualidade.js
const alvo = new URL(process.env.BANCO || "x:/");
if (!["127.0.0.1", "localhost"].includes(alvo.hostname) || !alvo.pathname.endsWith("_descartavel")) {
  console.error("Recusado: use um banco local terminado em _descartavel.");
  process.exit(1);
}
const { Client } = require("pg"),
  fs = require("fs"),
  path = require("path");
const pagina = fs.readFileSync(path.join(__dirname, "../qualidade-de-dados.md"), "utf8");
const [preparo, ...regras] = pagina.match(/```sql\n([\s\S]*?)```/)[1].split(/^-- (?=Q\d)/m);
const ESQUEMA = `drop table if exists resumo_dia,clique,link,pagina cascade;
create table link(id text primary key,slug text unique not null,criado_em timestamptz not null);
create table clique(id uuid primary key,link_id text not null references link on delete cascade,em timestamptz not null,gravado_em timestamptz not null default now(),
 origem text check(origem ~ '^[a-z0-9.-]{3,253}$'),origem_como text not null check(origem_como in('navegador','aplicativo','nenhuma')),
 pais text check(pais ~ '^[A-Z]{2}$' and pais<>'XX'),aparelho text check(aparelho in('celular','tablet','computador')),
 robo bool not null,robo_motivo text check(robo_motivo in('head','vazio','previa','lista')),regra smallint not null,
 check(robo=(robo_motivo is not null)),check((origem is null)=(origem_como='nenhuma')));
create table resumo_dia(link_id text references link on delete cascade,dia date,origem text,aparelho text,pais text,total int not null check(total>0),primary key(link_id,dia,origem,aparelho,pais));
insert into link select 'l'||g,'s'||g,now()-interval '60 days' from generate_series(1,20) g;
insert into clique select gen_random_uuid(),'l'||(1+g%20),t,t+interval '40 ms',o,case when o is null then 'nenhuma' else 'navegador' end,case when g%33>0 then 'BR' end,(array['celular','celular','computador','tablet'])[1+g%4],g%8=0,case when g%8=0 then 'lista' end,1
 from (select g,now()-random()*interval '59 days' t,(array['instagram.com','google.com','facebook.com',null])[1+floor(random()*4)::int] o from generate_series(1,20000) g) x;`;
const resumo = (fuso) =>
  `delete from resumo_dia;insert into resumo_dia select link_id,(em at time zone '${fuso}')::date,coalesce(origem,''),coalesce(aparelho,''),coalesce(pais,''),count(*) from clique where not robo group by 1,2,3,4,5`;
const ONTEM = "em>=current_date-1 and em<current_date and not robo";
const DEFEITOS = [
  [
    "aparelho parou de ser lido",
    "Q1",
    `update clique set aparelho=null where em>=current_date-3;${resumo("America/Sao_Paulo")}`,
  ],
  [
    "5 cliques gravados e somados em dobro",
    "Q2",
    `insert into clique select gen_random_uuid(),link_id,em,gravado_em,origem,origem_como,pais,aparelho,robo,robo_motivo,regra from clique where id in(select id from clique where ${ONTEM} limit 5);${resumo("America/Sao_Paulo")}`,
  ],
  [
    "3 origens com www.",
    "Q3",
    `update clique set origem='www.google.com' where id in(select id from clique where ${ONTEM} and origem='google.com' limit 3);${resumo("America/Sao_Paulo")}`,
  ],
  ["dia cortado em UTC", "Q4", resumo("UTC")],
  [
    "um clique a mais no resumo",
    "Q4",
    `update resumo_dia set total=total+1 where (link_id,dia,origem,aparelho,pais)=(select link_id,dia,origem,aparelho,pais from resumo_dia where dia=current_date-2 limit 1)`,
  ],
  [
    "4 gravações com 2 minutos de atraso",
    "Q6",
    `update clique set gravado_em=em+interval '2 min' where id in(select id from clique where ${ONTEM} limit 4)`,
  ],
];
const RUINS = [
  "'javascript:alert(1)','navegador','BR','celular',false,null",
  "'google.com','navegador','Brasil','celular',false,null",
  "'google.com','navegador','BR','geladeira',false,null",
  "'google.com','navegador','BR','celular',true,null",
  "null,'navegador','BR','celular',false,null",
];
(async () => {
  const c = new Client({ connectionString: process.env.BANCO });
  await c.connect();
  let ruim = 0;
  const diz = (ok, t) => {
    if (!ok) ruim++;
    console.log(ok ? "ok   " : "ERRO ", t);
  };
  await c.query(ESQUEMA);
  await c.query(preparo);
  await c.query(resumo("America/Sao_Paulo"));
  const acusa = async () => {
    const r = [];
    for (const q of regras) {
      const n = (await c.query("-- " + q)).rows.length;
      if (n) r.push([q.slice(0, 2), n]);
    }
    return r;
  };
  let r = await acusa();
  diz(!r.length, "dado bom: nenhuma regra acusa " + r);
  for (const [nome, esperada, sql] of DEFEITOS) {
    await c.query("begin");
    await c.query(sql);
    r = await acusa();
    await c.query("rollback");
    diz(
      r.length === 1 && r[0][0] === esperada,
      `${nome}: ${r.map(([q, n]) => `${q} (${n} linhas)`) || "ninguém acusou"}`,
    );
  }
  for (const v of RUINS) {
    const e = await c
      .query(
        `insert into clique(id,link_id,em,origem,origem_como,pais,aparelho,robo,robo_motivo,regra) values(gen_random_uuid(),'l1',now(),${v},1)`,
      )
      .then(
        () => null,
        (e) => e,
      );
    diz(e?.code === "23514", "contrato recusa " + v);
  }
  await c.end();
  process.exit(ruim ? 1 : 0);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
