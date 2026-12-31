interface Item {
  valor: string;
  total: number;
}

const UNKNOWN = "desconhecido"; // valor que a API usa para campo vazio

const DEVICES: Record<string, string> = {
  mobile: "Celular",
  desktop: "Computador",
  tablet: "Tablet",
};

// Do mais específico para o mais geral: a primeira regra que casar vence.
const SOURCES: [RegExp, string][] = [
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "LinkedIn"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)github\.com$/, "GitHub"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "WhatsApp"],
  [/(^|\.)(facebook\.com|fb\.com)$/, "Facebook"],
  [/(^|\.)google\.[a-z.]+$/, "Google"],
];

const countryNames = new Intl.DisplayNames(["pt-BR"], { type: "region", fallback: "code" });

function deviceLabel(valor: string) {
  return DEVICES[valor] ?? "Não identificado";
}

function sourceLabel(valor: string) {
  if (valor === UNKNOWN) return "Direto";
  try {
    const host = new URL(valor).hostname;
    return SOURCES.find(([rule]) => rule.test(host))?.[1] ?? host.replace(/^www\./, "");
  } catch {
    return valor;
  }
}

function countryLabel(valor: string) {
  if (valor === UNKNOWN) return "Não identificado";
  try {
    return countryNames.of(valor) ?? valor;
  } catch {
    return valor;
  }
}

/** Troca o valor cru pelo nome e soma os que viraram o mesmo nome (ex: dois endereços do LinkedIn). */
function relabel(items: Item[], label: (valor: string) => string): Item[] {
  const totals = new Map<string, number>();
  for (const { valor, total } of items) {
    const nome = label(valor);
    totals.set(nome, (totals.get(nome) ?? 0) + total);
  }
  return [...totals]
    .map(([valor, total]) => ({ valor, total }))
    .sort((a, b) => b.total - a.total);
}

export const byDevice = (items: Item[]) => relabel(items, deviceLabel);
export const bySource = (items: Item[]) => relabel(items, sourceLabel);
export const byCountry = (items: Item[]) => relabel(items, countryLabel);
