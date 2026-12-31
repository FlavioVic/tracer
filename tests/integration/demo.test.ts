import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app";
import { DEMO_TTL_MS } from "../../src/services/demo.service";
import { prisma } from "../../src/utils/prisma";
import { createAuthenticatedUser, resetDatabase } from "./helpers";

function startDemo() {
  return request(app).post("/api/auth/demo");
}

describe("POST /api/auth/demo", () => {
  beforeEach(resetDatabase);

  it("abre uma conta com links e cliques prontos, sem cadastro", async () => {
    const res = await startDemo().expect(201);
    expect(res.body.user.demo).toBe(true);
    expect(res.headers["set-cookie"]?.[0]).toContain("refreshToken=");
    expect(res.body.refreshToken).toBeUndefined();

    const auth = { Authorization: `Bearer ${res.body.accessToken}` };
    const links = await request(app).get("/api/links").set(auth).expect(200);
    expect(links.body).toHaveLength(4);

    const link = links.body.find((l: { totalCliques: number }) => l.totalCliques > 0);
    const analytics = await request(app)
      .get(`/api/links/${link.id}/analytics`)
      .set(auth)
      .expect(200);
    expect(analytics.body.totalCliques).toBe(link.totalCliques);
    expect(analytics.body.porDia.length).toBeGreaterThan(1);
  });

  it("não deixa entrar na conta de demonstração pelo login", async () => {
    const { body } = await startDemo();
    await request(app)
      .post("/api/auth/login")
      .send({ email: body.user.email, senha: "demo-sem-senha" })
      .expect(401);
  });

  it("um visitante não enxerga os links do outro", async () => {
    const a = await startDemo();
    const b = await startDemo();
    const linksA = await request(app)
      .get("/api/links")
      .set({ Authorization: `Bearer ${a.body.accessToken}` });
    await request(app)
      .get(`/api/links/${linksA.body[0].id}/analytics`)
      .set({ Authorization: `Bearer ${b.body.accessToken}` })
      .expect(404);
  });

  it("apaga só as demonstrações vencidas, nunca contas de verdade", async () => {
    const vencida = await startDemo();
    const recente = await startDemo();
    const real = await createAuthenticatedUser(app);
    const antiga = new Date(Date.now() - DEMO_TTL_MS - 1000);
    await prisma.user.updateMany({
      where: { id: { in: [vencida.body.user.id, real.userId] } },
      data: { createdAt: antiga },
    });

    await startDemo().expect(201);

    const ids = (await prisma.user.findMany({ select: { id: true } })).map((u) => u.id);
    expect(ids).not.toContain(vencida.body.user.id);
    expect(ids).toContain(recente.body.user.id);
    expect(ids).toContain(real.userId);
    expect(await prisma.click.count({ where: { link: { userId: vencida.body.user.id } } })).toBe(0);
  });
});
