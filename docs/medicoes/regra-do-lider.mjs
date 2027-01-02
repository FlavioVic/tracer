// Testa a regra que dá nome ao lugar mais clicado: 50 cliques ou mais, o dobro do segundo,
// e ainda o dobro sem o melhor dia dele. Uso: node regra-do-lider.mjs (sem banco, sem instalar nada).
// Mundo inventado: 28 dias, cliques em grupos de 3 em média; "pico" soma de 15 a 40 cliques num dia e lugar sorteados.
let s = 20270101;
const R = () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const sorteia = (media) => {
    let k = 0,
      t = 0;
    while ((t -= Math.log(1 - R())) < media) k++;
    return k;
  },
  N = 10000,
  NOMES = ["A", "B", "C"];
function mundo(partes, cliques, pico) {
  const dias = Array.from({ length: 28 }, () => ({})),
    total = {};
  const soma = (nome, q) => {
    const d = dias[Math.floor(R() * 28)];
    for (; q-- > 0;) {
      R();
      d[nome] = (d[nome] ?? 0) + 1;
      total[nome] = (total[nome] ?? 0) + 1;
    }
  };
  partes.forEach((p, i) => {
    for (let j = sorteia((cliques * p) / 3); j > 0; j--) soma(NOMES[i], 1 + sorteia(2));
  });
  if (pico) soma(NOMES[Math.floor(R() * partes.length)], 15 + Math.floor(R() * 26));
  return { total, dias };
}
export function lider({ total, dias }) {
  const [a, b] = Object.entries(total).sort((x, y) => y[1] - x[1]),
    n = Object.values(total).reduce((x, y) => x + y, 0);
  if (!a || n < 50 || a[1] < 2 * (b?.[1] ?? 0)) return null;
  const d = dias.reduce((x, y) => ((y[a[0]] ?? 0) > (x[a[0]] ?? 0) ? y : x)),
    resto = a[1] - (d[a[0]] ?? 0);
  const segundo = Math.max(
    0,
    ...Object.entries(total)
      .filter(([k]) => k !== a[0])
      .map(([k, v]) => v - (d[k] ?? 0)),
  );
  return resto > 0 && resto >= 2 * segundo ? a[0] : null;
}
const tercos = [1 / 3, 1 / 3, 1 / 3];
console.log("caso | cliques | nomeou alguém (no último caso, nomeou o líder certo)");
for (const [caso, partes, pico, certo] of [
  ["3 lugares iguais", tercos, 0],
  ["3 iguais, com pico", tercos, 1],
  ["2 lugares iguais", [0.5, 0.5], 0],
  ["líder de verdade, 60/20/20", [0.6, 0.2, 0.2], 0, 1],
])
  for (const cliques of [30, 60, 100, 200, 400]) {
    let n = 0;
    for (let i = 0; i < N; i++) {
      const l = lider(mundo(partes, cliques, pico));
      if (l && (!certo || l === "A")) n++;
    }
    console.log(caso, "|", cliques, "|", ((n / N) * 100).toFixed(1) + "%");
  }
