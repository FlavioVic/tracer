import { randomBytes } from "node:crypto";
import { demoRepository } from "../repositories/demo.repository";
import { buildDemoLinks } from "../utils/demo-data";
import { authService } from "./auth.service";

export const DEMO_TTL_MS = 24 * 60 * 60 * 1000;

// Não é um hash bcrypt válido, então nenhuma senha bate com ele: só se entra
// numa conta de demonstração pelo botão, nunca pelo formulário de login.
const SENHA_IMPOSSIVEL = "demo-sem-senha";

export const demoService = {
  /**
   * Cada visitante ganha uma conta própria, já com links e cliques de exemplo,
   * para um não mexer no que o outro está vendo. As contas com mais de 24 horas
   * são apagadas aqui mesmo, sem precisar de um agendador (ver decisão #32).
   */
  async start() {
    const now = new Date();
    await demoRepository.deleteCreatedBefore(new Date(now.getTime() - DEMO_TTL_MS));

    const user = await demoRepository.createUserWithLinks({
      nome: "Visitante",
      email: `demo-${randomBytes(8).toString("hex")}@tracer.invalid`,
      senhaHash: SENHA_IMPOSSIVEL,
      links: buildDemoLinks(now),
    });

    return authService.createSession(user);
  },
};
