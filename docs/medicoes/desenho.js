// Repete os números do ../system-design.md: tamanho por clique, leitura do painel e soma na mesma instrução.
// APAGA e recria tabelas. Só roda em banco local cujo nome termine em _descartavel:
//   createdb tracer_descartavel && npm i pg && BANCO=postgres://postgres@127.0.0.1:5432/tracer_descartavel node desenho.js
const alvo = new URL(process.env.BANCO || "x:/");
if (!["127.0.0.1", "localhost"].includes(alvo.hostname) || !alvo.pathname.endsWith("_descartavel")) {
  console.error("Recusado: use um banco local terminado em _descartavel.");
  process.exit(1);
}
const { Pool } = require("pg"),
  { randomUUID } = require("crypto");
const p = new Pool({ connectionString: process.env.BANCO, max: 10 });
const ms = () => Number(process.hrtime.bigint()) / 1e6,
  q = (a, x) => a.sort((m, n) => m - n)[Math.floor(a.length * x)].toFixed(2);
const S = `drop table if exists resumo_dia,clique,link,pagina cascade;
create table pagina(id text primary key,destino text not null);
create table link(id text primary key,pagina_id text not null references pagina on delete cascade,lugar text not null,slug text unique not null,ativo bool not null default true,expira_em timestamptz);
create index on link(pagina_id);
create table clique(id uuid primary key,link_id text not null references link on delete cascade,em timestamptz not null,gravado_em timestamptz not null default now(),origem text,origem_como text not null,pais text,aparelho text,robo bool not null,robo_motivo text,regra smallint not null,check(robo=(robo_motivo is not null)));
create table resumo_dia(link_id text references link on delete cascade,dia date,origem text,aparelho text,pais text,total int not null check(total>0),primary key(link_id,dia,origem,aparelho,pais));
insert into pagina select 'p'||g,'https://exemplo.com/'||g from generate_series(1,250) g;
insert into link(id,pagina_id,lugar,slug) select 'l'||g,'p'||(1+(g-1)/4),(array['WhatsApp','Instagram','Cartaz','Curriculo'])[1+g%4],'s'||g from generate_series(1,1000) g;
insert into clique(id,link_id,em,origem,origem_como,pais,aparelho,robo,robo_motivo,regra) select gen_random_uuid(),case when g<=200000 then 'l1' else 'l'||(2+g%999) end,now()-random()*interval '90 days',o,case when o is null then 'nenhuma' else 'navegador' end,(array['BR','BR','BR','PT'])[1+(random()*3)::int],(array['celular','celular','computador'])[1+(random()*2)::int],g%10=0,case when g%10=0 then 'previa' end,1 from (select g,(array['instagram.com',null,'google.com',null])[1+(random()*3)::int] o from generate_series(1,1000000) g) x;
create index on clique(link_id,em);
insert into resumo_dia select link_id,(em at time zone 'America/Sao_Paulo')::date,coalesce(origem,''),coalesce(aparelho,''),coalesce(pais,''),count(*) from clique where not robo group by 1,2,3,4,5;`;
const UMA = `with l as (select l.id,p.destino,l.ativo and (l.expira_em is null or l.expira_em>now()) ok from link l join pagina p on p.id=l.pagina_id where l.slug=$1),
c as (insert into clique(id,link_id,em,origem,origem_como,pais,aparelho,robo,robo_motivo,regra) select $2::uuid,id,$3::timestamptz,$4,case when $4::text is null then 'nenhuma' else 'navegador' end,$5,$6,$7::text is not null,$7,1 from l where ok on conflict(id) do nothing returning *),
r as (insert into resumo_dia select link_id,(em at time zone 'America/Sao_Paulo')::date,coalesce(origem,''),coalesce(aparelho,''),coalesce(pais,''),1 from c where not robo on conflict(link_id,dia,origem,aparelho,pais) do update set total=resumo_dia.total+1)
select destino,ok from l`;
const DIF = `select count(*)::int n from (select link_id,(em at time zone 'America/Sao_Paulo')::date dia,coalesce(origem,'') o,coalesce(aparelho,'') a,coalesce(pais,'') p,count(*) n from clique where not robo group by 1,2,3,4,5) b full join resumo_dia r on (b.link_id,b.dia,b.o,b.a,b.p)=(r.link_id,r.dia,r.origem,r.aparelho,r.pais) where b.n is distinct from r.total::bigint`;
(async () => {
  await p.query(S);
  await p.query("vacuum analyze");
  const z = (
    await p.query(
      `select pg_total_relation_size('clique')::bigint c,pg_total_relation_size('resumo_dia')::bigint r,(select count(*) from resumo_dia)::int nr`,
    )
  ).rows[0];
  console.log(
    "bytes por clique",
    Math.round(z.c / 1e6),
    "| resumo MB",
    (z.r / 1048576).toFixed(1),
    "linhas",
    z.nr,
    "bytes/linha",
    Math.round(z.r / z.nr),
  );
  for (const [n, s] of [
    [
      "bruto",
      `select count(*)::int from clique where link_id='l1' and not robo group by grouping sets(((em at time zone 'America/Sao_Paulo')::date),(origem),(aparelho),(pais))`,
    ],
    [
      "resumo",
      `select sum(total)::int from resumo_dia where link_id='l1' group by grouping sets((dia),(origem),(aparelho),(pais))`,
    ],
  ]) {
    const l = [];
    for (let i = 0; i < 41; i++) {
      const t = ms();
      await p.query(s);
      if (i) l.push(ms() - t);
    }
    console.log("link com 200 mil, via", n, "p50", q(l, 0.5), "p95", q(l, 0.95), "ms");
  }
  const go = (i, id, rob) =>
    p.query({
      name: "u",
      text: UMA,
      values: [
        "s" + (1 + (i % 1000)),
        id,
        new Date(),
        i % 2 ? "google.com" : null,
        "BR",
        "celular",
        rob ? "head" : null,
      ],
    });
  for (let i = 0; i < 300; i++) await go(i, randomUUID(), false);
  const a = (await p.query("select count(*)::int b,(select sum(total) from resumo_dia)::int r from clique"))
    .rows[0];
  const ids = Array.from({ length: 10000 }, () => randomUUID()),
    l = [];
  let k = 0;
  const fila = [...ids, ...ids.slice(0, 500)];
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      while (k < fila.length) {
        const i = k++;
        const t = ms();
        await go(i % 10000, fila[i], (i % 10000) % 5 === 0);
        l.push(ms() - t);
      }
    }),
  );
  const b = (await p.query("select count(*)::int b,(select sum(total) from resumo_dia)::int r from clique"))
    .rows[0];
  console.log(
    "10.500 envios (500 repetidos, 1 em 5 robo), 10 conexoes: gravados",
    b.b - a.b,
    "somados",
    b.r - a.r,
    "p50",
    q(l, 0.5),
    "p95",
    q(l, 0.95),
    "ms | linhas diferentes resumo x bruto:",
    (await p.query(DIF)).rows[0].n,
  );
  await p.end();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
