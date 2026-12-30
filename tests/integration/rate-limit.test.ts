import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Express } from "express";
import { resetDatabase } from "./helpers";

// O limite fica desligado nos outros testes; aqui ele é ligado e o app é
// carregado de novo para os limitadores lerem as variáveis.
describe("Limite de tentativas", () => {
  let app: Express;

  beforeAll(async () => {
    process.env.RATE_LIMIT_LOGIN_MAX = "3";
    process.env.RATE_LIMIT_REDIRECT_MAX = "2";
    vi.resetModules();
    app = (await import("../../src/app")).default;
  });

  afterAll(() => {
    delete process.env.RATE_LIMIT_LOGIN_MAX;
    delete process.env.RATE_LIMIT_REDIRECT_MAX;
    vi.resetModules();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("bloqueia o login depois de 3 tentativas do mesmo IP", async () => {
    const tentativa = () =>
      request(app).post("/api/auth/login").send({ email: "ninguem@example.com", senha: "errada123" });

    for (let i = 0; i < 3; i++) {
      expect((await tentativa()).status).toBe(401);
    }
    const bloqueada = await tentativa();
    expect(bloqueada.status).toBe(429);
    expect(bloqueada.headers["retry-after"]).toBeDefined();
  });

  it("bloqueia o redirecionamento em excesso sem registrar o clique", async () => {
    const hit = () => request(app).get("/naoexiste");

    expect((await hit()).status).toBe(404);
    expect((await hit()).status).toBe(404);
    expect((await hit()).status).toBe(429);
  });
});
