import type { User } from "../generated/prisma/client";
import { prisma } from "../utils/prisma";
import type { DemoLink } from "../utils/demo-data";

export const demoRepository = {
  /** Cria usuário, links e cliques de uma vez: ou grava tudo, ou nada. */
  createUserWithLinks(data: {
    nome: string;
    email: string;
    senhaHash: string;
    links: DemoLink[];
  }): Promise<User> {
    const { links, ...user } = data;
    return prisma.user.create({
      data: {
        ...user,
        demo: true,
        links: {
          create: links.map(({ clicks, ...link }) => ({
            ...link,
            clicks: { createMany: { data: clicks } },
          })),
        },
      },
    });
  },

  /** Apaga as contas de demonstração criadas antes de `before`, na ordem das FKs. */
  async deleteCreatedBefore(before: Date): Promise<number> {
    const demo = { demo: true, createdAt: { lt: before } };
    const [, , , users] = await prisma.$transaction([
      prisma.click.deleteMany({ where: { link: { user: demo } } }),
      prisma.link.deleteMany({ where: { user: demo } }),
      prisma.refreshToken.deleteMany({ where: { user: demo } }),
      prisma.user.deleteMany({ where: demo }),
    ]);
    return users.count;
  },
};
