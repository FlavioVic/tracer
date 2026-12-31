import { generateSlug } from "./slug";

export interface DemoClick {
  timestamp: Date;
  dispositivo: string;
  referrer: string | null;
  pais: string | null;
}

export interface DemoLink {
  slug: string;
  urlOriginal: string;
  ativo: boolean;
  createdAt: Date;
  clicks: DemoClick[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

type Weighted = [value: string | null, weight: number][];

const DEVICES: [string, number][] = [["mobile", 62], ["desktop", 33], ["tablet", 5]];
const COUNTRIES: Weighted = [["BR", 86], ["PT", 7], ["US", 4], [null, 3]];

const SOURCES = {
  linkedin: "https://www.linkedin.com/",
  instagram: "https://l.instagram.com/",
  google: "https://www.google.com/",
  github: "https://github.com/",
};

const LINKS: {
  urlOriginal: string;
  dias: number;
  mediaPorDia: number;
  ativo: boolean;
  origens: Weighted;
}[] = [
  {
    urlOriginal: "https://github.com/FlavioVic",
    dias: 21,
    mediaPorDia: 7,
    ativo: true,
    origens: [[SOURCES.linkedin, 58], [SOURCES.google, 17], [null, 25]],
  },
  {
    urlOriginal: "https://dystopia-fv.vercel.app",
    dias: 14,
    mediaPorDia: 5,
    ativo: true,
    origens: [[SOURCES.github, 45], [SOURCES.linkedin, 35], [null, 20]],
  },
  {
    urlOriginal: "https://agenda-peso-nine.vercel.app",
    dias: 10,
    mediaPorDia: 4,
    ativo: true,
    origens: [[SOURCES.instagram, 60], [null, 40]],
  },
  {
    urlOriginal: "https://www.linkedin.com/in/flaviovictor",
    dias: 28,
    mediaPorDia: 1,
    ativo: false,
    origens: [[SOURCES.github, 50], [null, 50]],
  },
];

function pick<T>(options: [T, number][], random: () => number): T {
  const total = options.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = random() * total;
  for (const [value, weight] of options) {
    roll -= weight;
    if (roll < 0) return value;
  }
  return options[options.length - 1]![0];
}

/**
 * Monta os links e cliques de exemplo da conta de demonstração.
 * `now` e `random` entram por parâmetro para o teste ser determinístico.
 */
export function buildDemoLinks(now: Date, random: () => number = Math.random): DemoLink[] {
  return LINKS.map(({ urlOriginal, dias, mediaPorDia, ativo, origens }) => {
    const clicks: DemoClick[] = [];
    for (let diasAtras = dias - 1; diasAtras >= 0; diasAtras--) {
      const quantidade = Math.max(1, Math.round(mediaPorDia * (0.4 + random() * 1.3)));
      for (let i = 0; i < quantidade; i++) {
        clicks.push({
          // Sempre no passado: recua o dia inteiro e mais um pedaço dele.
          timestamp: new Date(now.getTime() - (diasAtras + random()) * DAY_MS),
          dispositivo: pick(DEVICES, random),
          referrer: pick(origens, random),
          pais: pick(COUNTRIES, random),
        });
      }
    }
    return {
      slug: generateSlug(),
      urlOriginal,
      ativo,
      createdAt: new Date(now.getTime() - (dias + 1) * DAY_MS),
      clicks,
    };
  });
}
