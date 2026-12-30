import type { NextFunction, Request, Response } from "express";

type RateLimitOptions = {
  /** Tamanho da janela em milissegundos. */
  windowMs: number;
  /** Quantas requisições cada chave pode fazer dentro da janela. */
  max: number;
  /** Mensagem devolvida no 429. */
  message?: string;
  /** De onde vem a chave do contador (padrão: IP do cliente). */
  keyGenerator?: (req: Request) => string;
  /** Relógio injetável, para os testes não dependerem de esperar de verdade. */
  now?: () => number;
};

type Bucket = { count: number; resetAt: number };

/**
 * Limite de requisições em janela fixa, em memória (ver decisão #31).
 * Uma instância por rota: cada uma tem o próprio contador.
 */
export function rateLimit(options: RateLimitOptions) {
  const {
    windowMs,
    max,
    message = "Muitas requisições. Tente de novo em instantes.",
    keyGenerator = (req) => req.ip ?? "desconhecido",
    now = Date.now,
  } = options;

  const buckets = new Map<string, Bucket>();
  let nextSweep = now() + windowMs;

  // Varre chaves vencidas de tempos em tempos para o Map não crescer sem limite.
  function sweep(at: number) {
    if (at < nextSweep) return;
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= at) buckets.delete(key);
    }
    nextSweep = at + windowMs;
  }

  return function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
    if (!Number.isFinite(max)) {
      next();
      return;
    }

    const at = now();
    sweep(at);

    const key = keyGenerator(req);
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= at) {
      bucket = { count: 0, resetAt: at + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count++;

    const remaining = Math.max(0, max - bucket.count);
    const resetSeconds = Math.ceil((bucket.resetAt - at) / 1000);
    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(resetSeconds));

    if (bucket.count > max) {
      res.setHeader("Retry-After", String(resetSeconds));
      res.status(429).json({ error: message });
      return;
    }

    next();
  };
}

/**
 * Lê o limite de uma variável de ambiente. Nos testes o limite fica desligado
 * por padrão, para a suíte de integração (que faz muitos logins do mesmo IP)
 * não esbarrar nele; os testes do próprio limite ligam a variável.
 */
export function limitFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw !== undefined && raw !== "") {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return process.env.NODE_ENV === "test" ? Infinity : fallback;
}
