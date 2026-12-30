import express from "express";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { limitFromEnv, rateLimit } from "./rate-limit";

function appWith(limiter: express.RequestHandler) {
  const app = express();
  app.get("/", limiter, (_req, res) => {
    res.json({ ok: true });
  });
  return app;
}

describe("rateLimit", () => {
  it("deixa passar até o limite e devolve 429 depois", async () => {
    const app = appWith(rateLimit({ windowMs: 60_000, max: 2 }));

    expect((await request(app).get("/")).status).toBe(200);
    const second = await request(app).get("/");
    expect(second.status).toBe(200);
    expect(second.headers["ratelimit-remaining"]).toBe("0");

    const third = await request(app).get("/");
    expect(third.status).toBe(429);
    expect(third.headers["retry-after"]).toBeDefined();
    expect(third.body.error).toBeTypeOf("string");
  });

  it("zera o contador quando a janela vira", async () => {
    let now = 0;
    const app = appWith(rateLimit({ windowMs: 1000, max: 1, now: () => now }));

    expect((await request(app).get("/")).status).toBe(200);
    expect((await request(app).get("/")).status).toBe(429);

    now = 1000;
    expect((await request(app).get("/")).status).toBe(200);
  });

  it("conta cada chave separado", async () => {
    const app = appWith(
      rateLimit({ windowMs: 60_000, max: 1, keyGenerator: (req) => String(req.headers["x-key"]) }),
    );

    expect((await request(app).get("/").set("x-key", "a")).status).toBe(200);
    expect((await request(app).get("/").set("x-key", "b")).status).toBe(200);
    expect((await request(app).get("/").set("x-key", "a")).status).toBe(429);
  });
});

describe("limitFromEnv", () => {
  const original = process.env.RATE_LIMIT_TESTE;
  afterEach(() => {
    if (original === undefined) delete process.env.RATE_LIMIT_TESTE;
    else process.env.RATE_LIMIT_TESTE = original;
  });

  it("usa o valor da variável quando ela existe", () => {
    process.env.RATE_LIMIT_TESTE = "7";
    expect(limitFromEnv("RATE_LIMIT_TESTE", 10)).toBe(7);
  });

  it("desliga o limite nos testes quando a variável não existe", () => {
    delete process.env.RATE_LIMIT_TESTE;
    expect(limitFromEnv("RATE_LIMIT_TESTE", 10)).toBe(Infinity);
  });

  it("ignora valor inválido", () => {
    process.env.RATE_LIMIT_TESTE = "abc";
    expect(limitFromEnv("RATE_LIMIT_TESTE", 10)).toBe(Infinity);
  });
});
