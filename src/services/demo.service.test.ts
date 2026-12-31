import { beforeEach, describe, expect, it, vi } from "vitest";
import { demoRepository } from "../repositories/demo.repository";
import { authService } from "./auth.service";
import { DEMO_TTL_MS, demoService } from "./demo.service";

vi.mock("../repositories/demo.repository");
vi.mock("./auth.service");

describe("demoService.start", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ now: new Date("2027-01-15T12:00:00Z") });
    return () => vi.useRealTimers();
  });

  it("apaga as contas com mais de 24 horas antes de criar a nova", async () => {
    await demoService.start();
    expect(demoRepository.deleteCreatedBefore).toHaveBeenCalledWith(
      new Date(Date.now() - DEMO_TTL_MS),
    );
  });

  it("cria uma conta diferente por visitante e abre a sessão dela", async () => {
    const user = { id: "u1", nome: "Visitante", email: "x", demo: true };
    vi.mocked(demoRepository.createUserWithLinks).mockResolvedValue(user as never);

    await demoService.start();
    await demoService.start();

    const [a, b] = vi.mocked(demoRepository.createUserWithLinks).mock.calls;
    expect(a![0].email).not.toBe(b![0].email);
    expect(a![0].links.length).toBeGreaterThan(0);
    expect(authService.createSession).toHaveBeenCalledWith(user);
  });
});
